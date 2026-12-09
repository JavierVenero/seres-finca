import { describe, it, expect } from 'vitest';
import { newDesign, sampleDesigns, exportJSON, importJSON } from '../../src/store.js';
import { recommend, evaluateElement } from '../../src/engine/recommend.js';
import { firstActions } from '../../src/engine/plan.js';
import { sizeAt } from '../../src/engine/growth.js';
import { noonElevation, inCanarias } from '../../src/engine/site.js';
import { getSpecies, customSpecies, SPECIES } from '../../src/data/species.js';
import { SOURCES } from '../../src/data/sources.js';
import { forecastStatus, VALID_HOURS, forecastUrl } from '../../src/meteo.js';
import { rainHarvest, batteryKWh } from '../../src/ui/energy.js';

const plotWithLemon = () => {
  const d = newDesign();
  d.plot = { width: 12, depth: 10 };
  d.elements = [{ id: 'l', kind: 'plant', speciesId: 'limonero', x: 6, y: 5, exposure: 'auto', wind: 'auto' }];
  d.focusId = 'l';
  return d;
};
const names = (arr) => arr.map((r) => r.species.id);

describe('datos', () => {
  it('cada especie con datos cita su fuente', () => {
    SPECIES.forEach((s) => { expect(s.source?.url).toMatch(/^https:\/\/(plants\.ces\.ncsu\.edu|ask\.ifas\.ufl\.edu)\//); });
  });
  it('solo se marcan con fuente canaria las especies que la tienen, y cada nota canaria cita una fuente canaria', () => {
    const conFuente = SPECIES.filter((s) => s.regions.canarias.validated).map((s) => s.id).sort();
    expect(conFuente).toEqual(['aguacatero', 'cafeto', 'mango', 'papayo', 'platanera']);
    expect(getSpecies('limonero').regions.canarias.validated).toBe(false);
    SPECIES.forEach((s) => (s.regions.canarias.notes || []).forEach((n) => expect(SOURCES[n.source].region).toMatch(/Canarias/)));
  });
});

describe('crecimiento', () => {
  it('el limonero de hoy es más pequeño que el adulto', () => {
    const lim = getSpecies('limonero');
    expect(sizeAt(lim, 'hoy').h).toBeLessThan(sizeAt(lim, 'adulto').h);
    expect(sizeAt(lim, 'adulto').h).toBeCloseTo((3.0 + 6.1) / 2);
  });
  it('sin datos no inventa tamaño', () => {
    expect(sizeAt(getSpecies('almendro'), 'hoy')).toBeNull();
  });
});

describe('recomendación', () => {
  it('limonero al sol: sitio adecuado y vecinos explicados', () => {
    const r = recommend(plotWithLemon(), 'l', 'hoy');
    expect(r.evalFocus.issues).toHaveLength(0);
    expect(names(r.groups.cerca)).toContain('romero');
    expect(names(r.groups.separar)).toContain('aguacatero');
    expect(names(r.groups.sin_base)).toContain('almendro');
    r.groups.cerca.forEach((c) => expect(c.reasons.length).toBeGreaterThan(0));
  });
  it('el cafeto cambia entre hoy (aún no) y cuando crece el limonero (cerca)', () => {
    const d = plotWithLemon();
    expect(names(recommend(d, 'l', 'hoy').groups.mas_tarde)).toContain('cafeto');
    expect(names(recommend(d, 'l', 'adulto').groups.cerca)).toContain('cafeto');
  });
  it('cambiar la luz del punto cambia el resultado', () => {
    const d = plotWithLemon();
    const before = recommend(d, 'l', 'hoy');
    d.elements[0].exposure = 'manana';
    const after = recommend(d, 'l', 'hoy');
    expect(after.evalFocus.issues.length).toBeGreaterThan(0);
    expect(names(before.groups.cerca)).toContain('tomatero');
    expect(names(after.groups.cerca)).not.toContain('tomatero');
    expect(names(after.groups.cerca)).toContain('cafeto');
  });
  it('mover el limonero junto a un muro al norte de este lo deja en sombra de invierno', () => {
    const d = plotWithLemon();
    d.elements.push({ id: 'm', kind: 'shade', x: 6, y: 1, height: 2.5, width: 6 });
    expect(evaluateElement(d, d.elements[0], 'hoy').issues).toHaveLength(0);
    d.elements[0].y = 2;
    expect(evaluateElement(d, d.elements[0], 'hoy').issues.length).toBeGreaterThan(0);
  });
  it('viento: limonero expuesto pide protección', () => {
    const d = plotWithLemon();
    d.elements[0].wind = 'expuesto';
    const ev = evaluateElement(d, d.elements[0], 'hoy');
    expect(ev.issues.some((i) => i.factor === 'Viento')).toBe(true);
    expect(firstActions(d).actions.some((a) => /viento/i.test(a.title))).toBe(true);
  });
  it('heladas: con heladas el aguacatero se evita', () => {
    const d = plotWithLemon();
    d.frost = 'si';
    const r = recommend(d, 'l', 'hoy');
    expect(names(r.groups.evitar)).toContain('aguacatero');
  });
  it('especie desconocida: no hay base, no inventa vecinos', () => {
    const d = plotWithLemon();
    d.elements.push({ id: 'c', kind: 'plant', custom: customSpecies('Chirimoyo'), x: 3, y: 3 });
    const r = recommend(d, 'c', 'hoy');
    expect(r.insufficient).toBe(true);
    expect(r.groups.cerca).toHaveLength(0);
    expect(r.observe.length).toBeGreaterThan(0);
  });
  it('la misma planta da decisiones distintas en los dos ejemplos', () => {
    const [a, b] = sampleDesigns();
    const ra = recommend(a, a.focusId, 'hoy');
    const rb = recommend(b, b.focusId, 'hoy');
    expect(ra.evalFocus.issues).toHaveLength(0);
    expect(rb.evalFocus.issues.length).toBeGreaterThan(0);
    expect(names(ra.groups.mas_tarde)).toContain('cafeto');
    expect(names(rb.groups.cerca)).toContain('cafeto');
  });
  it('relación documentada platanera–cafeto prevalece sobre la regla de estratos', () => {
    const d = newDesign();
    d.plot = { width: 12, depth: 10 };
    d.elements = [{ id: 'p', kind: 'plant', speciesId: 'platanera', x: 6, y: 5 }];
    const r = recommend(d, 'p', 'adulto');
    const caf = [...r.groups.cerca, ...r.groups.mas_tarde].find((x) => x.species.id === 'cafeto');
    expect(caf).toBeTruthy();
    expect(caf.reasons.some((x) => x.kind === 'documentada')).toBe(true);
  });
});

describe('propuesta de sitio', () => {
  it('en el ejemplo B propone mover el limonero fuera de la sombra del muro', () => {
    const b = sampleDesigns()[1];
    const ev = evaluateElement(b, b.elements.find((e) => e.id === b.focusId), 'hoy');
    expect(ev.better).toBeTruthy();
    expect(ev.better.y).toBeGreaterThan(2);
    const moved = { ...b, elements: b.elements.map((e) => (e.id === b.focusId ? { ...e, x: ev.better.x, y: ev.better.y } : e)) };
    expect(evaluateElement(moved, moved.elements.find((e) => e.id === b.focusId), 'hoy').issues).toHaveLength(0);
  });
});

describe('capa canaria', () => {
  const withPlant = (id, site, loc) => {
    const d = newDesign();
    d.plot = { width: 20, depth: 16 };
    d.site = site;
    if (loc) d.location = loc;
    d.elements = [{ id: 'p', kind: 'plant', speciesId: id, x: 10, y: 8 }];
    d.focusId = 'p';
    return d;
  };
  it('el mango usa el techo de altura canario (10 m) y no el de Florida', () => {
    const r = recommend(withPlant('mango', { vertiente: 'sur', zona: 'costa', altitud: 50 }), 'p', 'adulto');
    expect(r.evalFocus.size.h).toBe(10);
  });
  it('mismo mango: vertiente sur sin avisos, vertiente norte con aviso canario', () => {
    const sur = evaluateElement(withPlant('mango', { vertiente: 'sur', zona: 'costa' }), { id: 'p', kind: 'plant', speciesId: 'mango', x: 10, y: 8 }, 'hoy');
    const norte = evaluateElement(withPlant('mango', { vertiente: 'norte', zona: 'costa' }), { id: 'p', kind: 'plant', speciesId: 'mango', x: 10, y: 8 }, 'hoy');
    expect(sur.issues.filter((i) => i.factor === 'Canarias')).toHaveLength(0);
    expect(norte.issues.some((i) => i.factor === 'Canarias' && i.kind === 'documentada')).toBe(true);
  });
  it('papayo: al aire libre se evita fuera de la costa sur; en costa sur no; sin saberlo, sin base', () => {
    const lim = (site) => recommend({ ...plotWithLemon(), site }, 'l', 'hoy');
    expect(names(lim({ vertiente: 'norte', zona: 'medianias' }).groups.evitar)).toContain('papayo');
    expect(names(lim({ vertiente: 'sur', zona: 'costa' }).groups.evitar)).not.toContain('papayo');
    const unk = lim({ vertiente: 'nose', zona: 'nose' });
    const pap = Object.values(unk.groups).flat().find((r) => r.species.id === 'papayo');
    expect(pap.reasons.some((x) => x.kind === 'sin_base' && x.factor === 'Canarias')).toBe(true);
  });
  it('aguacatero por encima de 400 m: recomendación de variedad con fuente del Cabildo', () => {
    const ev = recommend(withPlant('aguacatero', { vertiente: 'norte', zona: 'medianias', altitud: 600 }), 'p', 'hoy').evalFocus;
    expect(ev.infos.some((i) => /Hass/.test(i.text) && i.sources.includes('cabildoTfAguacate2011'))).toBe(true);
  });
  it('fuera de Canarias no se aplican datos canarios', () => {
    const d = withPlant('mango', { vertiente: 'norte', zona: 'costa' }, { mode: 'manual', lat: 40.4, lon: -3.7 });
    const r = recommend(d, 'p', 'adulto');
    expect(r.evalFocus.size.h).toBeGreaterThan(10);
    expect(r.evalFocus.issues.some((i) => i.factor === 'Canarias')).toBe(false);
    expect(r.evalFocus.infos.some((i) => i.factor === 'Región')).toBe(true);
  });
  it('café a la sombra de frutales en Agaete aparece como práctica canaria documentada', () => {
    const r = recommend(withPlant('aguacatero', { vertiente: 'sur', zona: 'costa' }), 'p', 'adulto');
    const caf = [...r.groups.cerca, ...r.groups.mas_tarde].find((x) => x.species.id === 'cafeto');
    expect(caf.reasons.some((x) => x.kind === 'documentada' && x.sources.includes('cabildoGcCafe2022'))).toBe(true);
  });
});

describe('plan', () => {
  it('siempre da exactamente tres acciones', () => {
    expect(firstActions(plotWithLemon()).actions).toHaveLength(3);
    expect(firstActions(newDesign()).actions).toHaveLength(3);
  });
});

describe('sitio y clima', () => {
  it('altura del sol a mediodía en invierno a 28° N ≈ 38,6°', () => {
    expect(noonElevation(28, 'invierno')).toBeCloseTo(38.56, 1);
  });
  it('detecta fuera de Canarias', () => {
    expect(inCanarias(28.1, -15.4)).toBe(true);
    expect(inCanarias(40.4, -3.7)).toBe(false);
  });
  it('una previsión antigua se marca caducada', () => {
    const now = Date.parse('2026-12-08T12:00:00Z');
    const fc = { fetchedAt: now - (VALID_HOURS + 1) * 3600000, days: [{ date: '2026-12-08' }] };
    expect(forecastStatus(fc, now).state).toBe('stale');
    expect(forecastStatus({ ...fc, fetchedAt: now - 3600000 }, now).state).toBe('fresh');
  });
  it('envía coordenadas redondeadas', () => {
    expect(forecastUrl(28.123456, -15.654321)).toContain('latitude=28.12');
    expect(forecastUrl(28.123456, -15.654321)).toContain('longitude=-15.65');
  });
});

describe('agua y energía', () => {
  it('calcula con supuestos y no inventa si falta dato', () => {
    expect(rainHarvest(50, 300, 0.8)).toBe(12000);
    expect(rainHarvest(50, undefined, 0.8)).toBeNull();
    expect(batteryKWh(3, 2, 0.8)).toBeCloseTo(7.5);
  });
});

describe('exportar / importar', () => {
  it('ida y vuelta conserva el diseño', () => {
    const d = plotWithLemon();
    const back = importJSON(exportJSON(d));
    expect(back.elements).toEqual(d.elements);
    expect(back.id).not.toBe(d.id);
  });
  it('rechaza archivos ajenos', () => {
    expect(() => importJSON('{"hola":1}')).toThrow();
  });
});
