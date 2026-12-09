import { describe, it, expect } from 'vitest';
import { islandFromCoords, vertienteFromCoords, zonaFromAltitud, elevationUrl, applyDerived, fetchElevation } from '../../src/engine/locate.js';
import { newDesign } from '../../src/store.js';
import { recommend } from '../../src/engine/recommend.js';

describe('ubicación → lugar', () => {
  it('reconoce Tenerife y Gran Canaria cerca de su cumbre', () => {
    expect(islandFromCoords(28.40, -16.55).island).toBe('Tenerife');
    expect(islandFromCoords(27.85, -15.55).island).toBe('Gran Canaria');
  });
  it('no adivina la isla lejos de una cumbre conocida (ni fuera de Canarias)', () => {
    expect(islandFromCoords(28.10, -17.23)).toBeNull(); // La Gomera: cumbre sin coordenadas verificadas
    expect(islandFromCoords(40.4, -3.7)).toBeNull();
  });
  it('vertiente por posición respecto a la cumbre', () => {
    expect(vertienteFromCoords(28.40, -16.60).vertiente).toBe('norte'); // norte del Teide
    expect(vertienteFromCoords(28.10, -16.65).vertiente).toBe('sur');
    expect(vertienteFromCoords(27.85, -15.57).vertiente).toBe('sur'); // sur de Gran Canaria
  });
  it('en islas alargadas no estima la vertiente y lo dice', () => {
    const r = vertienteFromCoords(28.70, -17.86);
    expect(r.vertiente).toBeNull();
    expect(r.text).toMatch(/no hay base/);
  });
  it('zona según la altitud', () => {
    expect(zonaFromAltitud(120)).toBe('costa');
    expect(zonaFromAltitud(800)).toBe('medianias');
    expect(zonaFromAltitud(1900)).toBe('cumbre');
    expect(zonaFromAltitud(null)).toBeNull();
  });
  it('envía coordenadas redondeadas a 3 decimales para la altitud', () => {
    expect(elevationUrl(28.123456, -16.654321)).toBe('https://api.open-meteo.com/v1/elevation?latitude=28.123&longitude=-16.654');
  });
  it('lee la respuesta de altitud y rechaza una vacía', async () => {
    const ok = async () => ({ ok: true, json: async () => ({ elevation: [512.0] }) });
    expect(await fetchElevation(28, -16, ok)).toBe(512);
    const bad = async () => ({ ok: true, json: async () => ({}) });
    await expect(fetchElevation(28, -16, bad)).rejects.toThrow();
  });
  it('lo deducido respeta lo que el usuario fijó a mano', () => {
    const d = newDesign();
    d.location = { mode: 'gps', lat: 28.40, lon: -16.60 };
    d.site = { vertiente: 'sur', zona: 'nose', altitud: null, src: { vertiente: 'manual' } };
    applyDerived(d, { altitud: 750, altitudSource: 'dem' });
    expect(d.site.vertiente).toBe('sur');
    expect(d.site.altitud).toBe(750);
    expect(d.site.zona).toBe('medianias');
  });
  it('la posición cambia el consejo: mismo mango en el norte y en el sur de Tenerife', () => {
    const make = (lat, lon, alt) => {
      const d = newDesign();
      d.plot = { width: 20, depth: 16 };
      d.location = { mode: 'gps', lat, lon };
      applyDerived(d, { altitud: alt, altitudSource: 'dem' });
      d.elements = [{ id: 'm', kind: 'plant', speciesId: 'mango', x: 10, y: 8 }];
      return recommend(d, 'm', 'hoy').evalFocus;
    };
    const sur = make(28.05, -16.70, 80);
    const norte = make(28.42, -16.55, 80);
    expect(sur.issues.some((i) => i.factor === 'Canarias')).toBe(false);
    expect(norte.issues.some((i) => i.factor === 'Canarias')).toBe(true);
  });
});
