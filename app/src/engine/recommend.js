// Motor de recomendación sintrópica.
// Cada razón lleva `kind`: 'documentada' (fuente sobre el par), 'inferida'
// (comparando necesidades con datos de fuente) o 'sin_base' (faltan datos).
import { ALL_SPECIES, WATER_LABEL, forRegion } from '../data/species.js';
import { speciesOf, regionOf, regionalRules } from './region.js';
import { documentedBetween } from '../data/relations.js';
import { adultSize, sizeAt, stageById, yearsToAdult, STAGES } from './growth.js';
import {
  effectiveLight, lightAt, lightFit, windExposed, windExposedAuto, nearestWater, insidePlot, LIGHT_ENV_LABEL,
} from './site.js';

export { speciesOf, regionOf };

const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const WATER_IDX = { baja: 0, media: 1, alta: 2 };

const DIRS = {
  N: [0, 1], NE: [0.707, 0.707], E: [1, 0], SE: [0.707, -0.707],
  S: [0, -1], SO: [-0.707, -0.707], O: [-1, 0], NO: [-0.707, 0.707],
};
export const DIR_LABEL = {
  N: 'al norte', NE: 'al noreste', E: 'al este', SE: 'al sureste', S: 'al sur', SO: 'al suroeste', O: 'al oeste', NO: 'al noroeste',
};
const ORDER_BY_LIGHT = {
  sol: ['S', 'SE', 'SO', 'E', 'O', 'NE', 'NO', 'N'],
  semisombra: ['N', 'NE', 'NO', 'E', 'O', 'SE', 'SO', 'S'],
  sol_o_semisombra: ['E', 'O', 'S', 'SE', 'SO', 'N', 'NE', 'NO'],
};

// Supuesto de la app: estrato distinto si una adulta mide ≤ 3/4 de la otra.
export const STRATUM = { lower: 0.75, taller: 1.5 };

const RANK = { sol: 0, sombra_invierno: 1, media: 2, bajo_copa: 2, sombra: 3 };
const OVERRIDE_ENV = { sol: 'sol', manana: 'media', tarde: 'media', sombra: 'sombra' };
// La luz que el usuario indica en el punto de la planta foco se aplica a su entorno
// (radio de 4 m, supuesto de la app): manda la peor de la calculada y la indicada.
export const AREA_RADIUS = 4;
function envAt(design, x, y, st, plantH, focusEl) {
  const calc = lightAt(design, x, y, st, null, plantH).light;
  const ov = focusEl && OVERRIDE_ENV[focusEl.exposure];
  if (ov && Math.hypot(x - focusEl.x, y - focusEl.y) <= AREA_RADIUS && RANK[ov] > RANK[calc]) return ov;
  return calc;
}

export function missingData(sp) {
  const m = [];
  if (!sp) return ['especie'];
  if (!sp.height) m.push('altura');
  if (!sp.width) m.push('anchura de copa');
  if (!sp.light) m.push('luz');
  return m;
}

// ----- Evaluación de un elemento en su sitio -----
export function evaluateElement(design, el, stageId) {
  const sp = speciesOf(el, design);
  const out = { el, species: sp, issues: [], goods: [], infos: [] };
  if (!sp) return out;
  const size = sizeAt(sp, stageId);
  out.size = size;
  const missing = missingData(sp);
  if (missing.length) {
    out.infos.push({ kind: 'sin_base', text: `No tenemos datos verificados de ${sp.name} (${missing.join(', ')}). No podemos decir si este sitio le conviene. Observa cuánta luz recibe y pregunta en un vivero local qué tamaño alcanza aquí.` });
  }
  const env = effectiveLight(design, el, stageId, size ? Math.min(size.h, 1) : 0);
  out.light = env;
  if (sp.light) {
    const fit = lightFit(sp.light, env.light);
    const why = env.userSet ? '' : env.by ? ` (sombra de: ${env.by.label}, calculada a mediodía)` : '';
    const reason = { kind: 'inferida', factor: 'Luz', text: fit.text + why, sources: [sp.source, env.userSet ? null : 'solar'].filter(Boolean) };
    if (fit.ok === true) out.goods.push(reason);
    else if (fit.ok === false) out.issues.push({ ...reason, soft: !!fit.soft });
    else out.infos.push({ ...reason, kind: 'sin_base' });
  }
  const w = windExposed(design, el);
  out.wind = w;
  if (w.exposed) {
    if (sp.wind === 'proteger') out.issues.push({ kind: 'inferida', factor: 'Viento', text: `Zona expuesta al viento${w.userSet ? ' (según indicas)' : ''} y la fuente pide proteger ${sp.name.toLowerCase()} del viento. Busca un sitio resguardado o pon antes un cortavientos.`, sources: [sp.source] });
    else if (sp.wind === 'cortavientos') out.goods.push({ kind: 'inferida', factor: 'Viento', text: `Zona expuesta: la fuente lista ${sp.name.toLowerCase()} como cortavientos.`, sources: [sp.source] });
    else if (sp.wind === 'fragil') out.issues.push({ kind: 'inferida', factor: 'Viento', soft: true, text: `Zona expuesta al viento${w.userSet ? ' (según indicas)' : ''}: la fuente avisa de que con viento fuerte se le rompen ramas. Mejor un sitio resguardado.`, sources: [sp.source] });
    else if (sp.wind === 'resistente_segun_fuente') out.infos.push({ kind: 'inferida', factor: 'Viento', text: 'Zona expuesta: la fuente lo lista como resistente al viento. Observa roturas de ramas en los primeros años.', sources: [sp.source] });
    else out.infos.push({ kind: 'sin_base', factor: 'Viento', text: `Zona expuesta al viento: no hay base sobre cómo afecta a ${sp.name.toLowerCase()}. Observa si se rompe o se seca por el lado del viento.` });
  }
  if (sp.frost === 'sensible') {
    if (design.frost === 'si') out.issues.push({ kind: 'inferida', factor: 'Heladas', text: `Has indicado que hay heladas y ${sp.name.toLowerCase()} es sensible a ellas según la fuente.`, sources: [sp.source] });
    else if (design.frost !== 'no') out.infos.push({ kind: 'sin_base', factor: 'Heladas', text: `Es sensible a las heladas. No sabemos si en tu parcela hiela: pregúntalo a vecinos o mira las normales de AEMET.`, sources: ['aemetAtlas'] });
  }
  if (sp.water) {
    const nw = nearestWater(design, el.x, el.y);
    const need = WATER_LABEL[sp.water].toLowerCase();
    out.infos.push({ kind: 'inferida', factor: 'Agua', text: nw ? `Agua que pide: ${need}. El punto de agua más cercano está a ${fmt(nw.d)} m.` : `Agua que pide: ${need}. No has marcado ningún punto de agua.`, sources: [sp.source] });
  }
  // Capa regional (Canarias): reglas con fuente local
  for (const r of regionalRules(sp, design, { windy: w.exposed })) {
    if (r.level === 'evitar') out.issues.push(r);
    else if (r.level === 'aviso') out.issues.push({ ...r, soft: true });
    else out.infos.push(r);
  }
  if (!regionOf(design) && sp.regions && sp.regions.canarias && sp.regions.canarias.validated) {
    out.infos.push({ kind: 'sin_base', factor: 'Región', text: 'Tu ubicación está fuera de Canarias: no aplicamos los datos canarios de esta planta y no tenemos datos validados para tu zona.' });
  }
  if (sp.width?.estimated) out.infos.push({ kind: 'inferida', factor: 'Datos', text: sp.width.estimated, sources: sp.regionApplied ? (sp.regions[sp.regionApplied].sources || []).slice(-1) : [sp.source] });
  if (sp.height?.note) out.infos.push({ kind: 'documentada', factor: 'Canarias', text: sp.height.note, sources: (sp.regions?.canarias?.sources || []).slice(0, 1) });
  const lightOrWind = out.issues.some((i) => (i.factor === 'Luz' || i.factor === 'Viento'));
  if (lightOrWind && el.exposure !== 'sol' && el.exposure !== 'manana' && el.exposure !== 'tarde' && el.exposure !== 'sombra') {
    const bs = betterSpot(design, el);
    out.better = bs;
    if (bs) out.infos.unshift({ kind: 'inferida', factor: 'Propuesta', text: bs.text, sources: ['solar'] });
    else out.infos.unshift({ kind: 'inferida', factor: 'Propuesta', text: 'En tu parcela no encontramos un punto con la luz que pide hoy y cuando crezca. Revisa las sombras marcadas o valora otra especie.' });
  }
  if (sp.spreads) out.infos.push({ kind: 'inferida', factor: 'Espacio', text: sp.notes[0], sources: [sp.source] });
  if (sp.height?.conflict) out.infos.push({ kind: 'sin_base', factor: 'Datos', text: sp.height.conflict, sources: [sp.source] });
  return out;
}

// ----- Sitio mejor para una planta con problemas de luz o viento -----
export function betterSpot(design, el) {
  const sp = speciesOf(el, design);
  if (!sp || !sp.light || !adultSize(sp)) return null;
  const stages = sp.lifecycle === 'anual' ? ['hoy'] : ['hoy', 'adulto'];
  const r = adultSize(sp).w / 2;
  let best = null;
  const W = design.plot.width;
  const D = design.plot.depth;
  for (let x = 0.5; x <= W - 0.5; x += 0.5) {
    for (let y = 0.5; y <= D - 0.5; y += 0.5) {
      const dist = Math.hypot(x - el.x, y - el.y);
      if (dist < 0.5 || (best && dist >= best.d)) continue;
      if (occupied(design, x, y, [el.id], 'adulto', r)) continue;
      // margen de 0,5 m hacia el sur: no proponemos un punto que esté justo en el borde de una sombra
      const fits = stages.every((st) => {
        const h = Math.min(sizeAt(sp, st)?.h || 1, 1);
        return [y, y - 0.5].every((yy) => lightFit(sp.light, lightAt(design, x, yy, st, el.id, h).light).ok === true);
      });
      if (!fits) continue;
      if (sp.wind === 'proteger' && windExposedAuto(design, x, y)) continue;
      best = { x, y, d: dist };
    }
  }
  if (!best) return null;
  const dx = best.x - el.x;
  const dy = best.y - el.y;
  const ang = (Math.atan2(dx, dy) * 180) / Math.PI;
  const dir = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(((ang + 360) % 360) / 45) % 8];
  return { ...best, dir, text: `Hay un sitio mejor ${DIR_LABEL[dir]}, a unos ${fmt(best.d)} m (${fmt(best.x)} m desde el oeste, ${fmt(best.y)} m desde el sur): ahí tendría la luz que pide hoy y cuando crezca.` };
}

// ----- Búsqueda de hueco para un vecino -----
function occupied(design, x, y, ignoreIds, stageId, rB) {
  for (const el of design.elements) {
    if (ignoreIds.includes(el.id)) continue;
    let r = 0.5;
    if (el.kind === 'plant') {
      const s = sizeAt(speciesOf(el, design), stageId);
      r = s ? s.w / 2 : 0.5;
    } else if (el.kind === 'shade') {
      if (Math.abs(el.x - x) <= (el.width || 2) / 2 + rB * 0.6 && Math.abs(el.y - y) <= 0.3 + rB * 0.6) return el;
      continue;
    } else if (el.kind === 'water') r = (el.width || 1) / 2;
    if (Math.hypot(el.x - x, el.y - y) < r + rB * 0.6) return el;
  }
  return null;
}

function findSpot(design, focusEl, B, d, stageId, checkStages) {
  const order = ORDER_BY_LIGHT[B.light] || ORDER_BY_LIGHT.sol_o_semisombra;
  const rB = (sizeAt(B, stageId)?.w || 0.5) / 2;
  let fallback = null;
  for (const dir of order) {
    const [ux, uy] = DIRS[dir];
    const x = focusEl.x + ux * d;
    const y = focusEl.y + uy * d;
    if (!insidePlot(design, x, y, 0.2)) continue;
    if (occupied(design, x, y, [focusEl.id], stageId, rB)) continue;
    let ok = true;
    let soft = false;
    for (const st of checkStages) {
      const hB = sizeAt(B, st)?.h || 0.3;
      const env = envAt(design, x, y, st, Math.min(hB, 1), focusEl);
      const fit = lightFit(B.light, env);
      if (fit.ok === false) { ok = false; soft = soft || !!fit.soft; }
      if (fit.ok === null) ok = false;
    }
    const windy = focusEl.wind === 'expuesto' && Math.hypot(x - focusEl.x, y - focusEl.y) <= AREA_RADIUS ? true
      : focusEl.wind === 'resguardado' && Math.hypot(x - focusEl.x, y - focusEl.y) <= AREA_RADIUS ? false
        : windExposedAuto(design, x, y);
    if (windy && B.wind === 'proteger') ok = false;
    if (ok) return { dir, x, y, d, windy };
    if (soft && !fallback) fallback = { dir, x, y, d, windy, soft: true };
  }
  return fallback;
}

// ----- Evaluación de un par (foco A, candidata B) -----
export function evaluatePair(design, focusEl, B, stageId) {
  const A = speciesOf(focusEl, design);
  const reasons = [];
  const docs = documentedBetween(A.id, B.id);
  docs.forEach((r) => reasons.push({ kind: 'documentada', factor: 'Relación', text: r.text, sources: [r.source] }));
  const res = { species: B, reasons, verdict: null, placement: null, score: docs.length * 3 };

  const missB = missingData(B);
  if (missB.length) {
    reasons.push({ kind: 'sin_base', factor: 'Datos', text: B.unverified ? `No tenemos datos verificados de ${B.name} en esta beta.` : `Faltan datos de ${B.name}: ${missB.join(', ')}.` });
    if (docs.length) {
      res.verdict = 'cerca';
      res.placement = { text: `Junto a ${A.name.toLowerCase()}, como en la relación documentada. La distancia exacta: no hay base (falta ${missB.join(', ')}).` };
    } else res.verdict = 'sin_base';
    return res;
  }

  const aA = adultSize(A);
  const aB = adultSize(B);
  const rA = aA.w / 2;
  const rB = aB.w / 2;
  const sA = sizeAt(A, stageId);
  const rAstage = sA ? sA.w / 2 : rA;
  const ratio = aB.h / aA.h;
  let hard = false;

  // Capa regional de la candidata
  for (const r of regionalRules(B, design)) {
    if (r.level === 'evitar') {
      reasons.push(r);
      res.verdict = 'evitar';
      return res;
    }
    if (r.level === 'aviso' || r.level === 'sin_base') reasons.push(r);
  }

  // Heladas
  if (design.frost === 'si' && B.frost === 'sensible') {
    reasons.push({ kind: 'inferida', factor: 'Heladas', text: `Has indicado heladas y ${B.name.toLowerCase()} es sensible.`, sources: [B.source] });
    res.verdict = 'evitar';
    return res;
  }

  // Agua
  if (A.water && B.water) {
    const diff = Math.abs(WATER_IDX[A.water] - WATER_IDX[B.water]);
    if (diff === 2) {
      hard = true;
      reasons.push({ kind: 'inferida', factor: 'Agua', text: `Riego muy distinto: ${A.name} pide agua ${WATER_LABEL[A.water].toLowerCase()} y ${B.name} ${WATER_LABEL[B.water].toLowerCase()}. Mejor en zonas de riego separadas.`, sources: [A.source, B.source] });
    } else {
      res.score += 1;
      reasons.push({ kind: 'inferida', factor: 'Agua', text: `Riego compatible (${WATER_LABEL[A.water].toLowerCase()} / ${WATER_LABEL[B.water].toLowerCase()}).`, sources: [A.source, B.source] });
    }
  } else {
    reasons.push({ kind: 'sin_base', factor: 'Agua', text: `No hay base para comparar el riego (falta el dato de ${!A.water ? A.name : B.name}).` });
  }

  // Altura y estrato
  let d;
  let checkStages;
  let stratumConflict = false;
  if (ratio <= STRATUM.lower) {
    res.score += 2;
    reasons.push({ kind: 'inferida', factor: 'Altura', text: `Estratos distintos: ${B.name} adulto ronda ${fmt(aB.h)} m y ${A.name} ${fmt(aA.h)} m. No compiten por la misma altura.`, sources: [A.source, B.source] });
    if (B.lifecycle === 'anual') {
      d = rAstage + rB + 0.3;
      checkStages = [stageId];
    } else if (B.light === 'sol') {
      d = rA + rB;
      checkStages = [stageId, 'adulto'];
      reasons.push({ kind: 'inferida', factor: 'Luz futura', text: `Pide sol y vivirá años: la situamos fuera de la copa adulta de ${A.name.toLowerCase()} (≈${fmt(rA)} m de radio) para que no la sombree cuando crezca.`, sources: [A.source, 'solar'] });
    } else if (B.light === 'semisombra') {
      d = Math.max(rA * 0.7, rAstage + rB * 0.5);
      checkStages = [stageId];
    } else {
      d = Math.max(rA * 0.7, rAstage + rB + 0.2);
      checkStages = [stageId];
    }
  } else if (ratio >= STRATUM.taller) {
    if (A.light === 'sol') {
      hard = true;
      stratumConflict = true;
      d = rA + rB;
      reasons.push({ kind: 'inferida', factor: 'Altura', text: `${B.name} crecería mucho más (≈${fmt(aB.h)} m frente a ${fmt(aA.h)} m) y daría sombra a ${A.name.toLowerCase()}, que pide sol pleno. Si la pones, al norte y a ${fmt(d)} m o más.`, sources: [A.source, B.source, 'solar'] });
      res.placement = { text: `Al norte de ${A.name.toLowerCase()}, a ${fmt(d)} m o más.` };
    } else {
      res.score += 2;
      d = rA + rB * 0.5;
      checkStages = [stageId];
      reasons.push({ kind: 'inferida', factor: 'Altura', text: `${B.name} será el estrato alto (≈${fmt(aB.h)} m) y puede dar a ${A.name.toLowerCase()} la media sombra que acepta, si queda al sur de ella.`, sources: [A.source, B.source, 'solar'] });
    }
  } else {
    hard = true;
    stratumConflict = true;
    d = rA + rB;
    reasons.push({ kind: 'inferida', factor: 'Espacio', text: `Mismo estrato (≈${fmt(aA.h)} m y ≈${fmt(aB.h)} m): competirían por la misma luz y espacio. Pueden convivir en la parcela a ${fmt(d)} m o más entre troncos.`, sources: [A.source, B.source] });
    res.placement = { text: `A ${fmt(d)} m o más de ${A.name.toLowerCase()}.` };
  }

  // Buscar hueco real en la parcela
  if (!hard && checkStages) {
    let spot = null;
    if (ratio >= 2) {
      // B alto al sur de A para darle sombra
      const x = focusEl.x;
      const y = focusEl.y - d;
      if (insidePlot(design, x, y, 0.2) && !occupied(design, x, y, [focusEl.id], stageId, rB)) spot = { dir: 'S', x, y, d };
    } else spot = findSpot(design, focusEl, B, d, stageId, checkStages);

    if (spot && !spot.soft) {
      res.placement = { ...spot, when: 'ahora', text: `${capital(DIR_LABEL[spot.dir])} de ${A.name.toLowerCase()}, a unos ${fmt(spot.d)} m.` };
      if (B.lifecycle === 'anual' && stageId !== 'adulto') {
        const later = envAt(design, spot.x, spot.y, 'adulto', Math.min(aB.h, 1), focusEl);
        const fitLater = lightFit(B.light, later);
        if (fitLater.ok === false) reasons.push({ kind: 'inferida', factor: 'Luz futura', text: `Hoy funciona, pero cuando ${A.name.toLowerCase()} crezca este punto tendrá ${LIGHT_ENV_LABEL[later]}. Es de ciclo corto: resiémbrala más lejos entonces.`, sources: [A.source, 'solar'] });
      }
      if (spot.windy && B.wind == null) reasons.push({ kind: 'sin_base', factor: 'Viento', text: 'Ese punto queda en la franja expuesta al viento; no hay base sobre cómo le afecta.' });
      res.verdict = 'cerca';
    } else {
      // ¿Funciona más adelante, cuando haya sombra?
      const laterStage = STAGES.find((s) => s.years > stageById(stageId).years && findSpot(design, focusEl, B, d, s.id, [s.id]) && !findSpot(design, focusEl, B, d, s.id, [s.id]).soft);
      if (laterStage && B.light !== 'sol') {
        const yrs = laterStage.id === 'adulto' ? yearsToAdult(A) : laterStage.years;
        const sp2 = findSpot(design, focusEl, B, d, laterStage.id, [laterStage.id]);
        res.verdict = 'mas_tarde';
        const whenTxt = laterStage.id === 'adulto' ? `cuando sea adulto${yrs ? `, hacia los ${yrs} años según nuestro supuesto de crecimiento` : ''}` : `en unos ${laterStage.years} años, según nuestro supuesto de crecimiento`;
        res.placement = { ...sp2, when: laterStage.id, text: `Aún no. ${capital(DIR_LABEL[sp2.dir])} de ${A.name.toLowerCase()}, cuando su copa dé sombra (${whenTxt}).` };
        reasons.push({ kind: 'inferida', factor: 'Luz futura', text: `${B.name} pide media sombra y hoy ${A.name.toLowerCase()} es demasiado pequeño para darla. Si ya hay otra sombra en tu parcela, muévela allí.`, sources: [A.source, B.source, 'solar'] });
      } else {
        hard = true;
        reasons.push({ kind: 'inferida', factor: 'Hueco', text: spot?.soft ? `El hueco más cercano queda en sombra a mediodía en invierno y ${B.name.toLowerCase()} pide sol pleno.` : `En tu parcela no encontramos un hueco junto a ${A.name.toLowerCase()} con la luz que necesita ${B.name.toLowerCase()} (límites, otros elementos, sombras o viento).`, sources: ['solar'] });
      }
    }
  }

  if (B.spreads) reasons.push({ kind: 'inferida', factor: 'Cuidado', text: B.notes[0], sources: [B.source] });
  if (B.fixesN) reasons.push({ kind: 'inferida', factor: 'Suelo', text: 'Fija nitrógeno en el suelo (según la fuente).', sources: [B.source] });

  const waterConflict = reasons.some((r) => r.factor === 'Agua' && r.text.startsWith('Riego muy distinto'));
  if (!res.verdict && hard && docs.length && stratumConflict && !waterConflict) {
    // Una relación documentada pesa más que nuestra inferencia de estratos.
    res.verdict = 'cerca';
    reasons.push({ kind: 'inferida', factor: 'Nota', text: 'Nuestra regla de estratos diría separarlas, pero hay una relación documentada entre ambas. Ve con la documentada y observa.' });
  }
  if (!res.verdict) res.verdict = hard ? 'separar' : 'cerca';
  return res;
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function recommend(design, focusId, stageId) {
  const focusEl = design.elements.find((e) => e.id === focusId);
  const A = speciesOf(focusEl, design);
  if (!A) return null;
  const evalFocus = evaluateElement(design, focusEl, stageId);
  const miss = missingData(A);
  const groups = { cerca: [], mas_tarde: [], separar: [], evitar: [], sin_base: [] };
  if (miss.length) {
    return {
      focusEl, A, evalFocus, groups, insufficient: true, missing: miss,
      observe: [
        `Qué altura y anchura alcanza ${A.name.toLowerCase()} en tu zona (pregunta en un vivero local o a quien lo cultive cerca).`,
        'Si necesita sol pleno o aguanta media sombra.',
        'Cuánta agua pide en verano y si soporta viento.',
      ],
    };
  }
  const region = regionOf(design);
  for (const B0 of ALL_SPECIES) {
    const B = forRegion(B0, region);
    if (B.id === A.id) continue;
    const r = evaluatePair(design, focusEl, B, stageId);
    groups[r.verdict].push(r);
  }
  Object.values(groups).forEach((g) => g.sort((a, b) => b.score - a.score || a.species.name.localeCompare(b.species.name)));
  return { focusEl, A, evalFocus, groups, insufficient: false };
}

// ----- Revisión de todo el plano -----
export function planChecks(design, stageId) {
  const plants = design.elements.filter((e) => e.kind === 'plant');
  const items = plants.map((el) => evaluateElement(design, el, stageId));
  const conflicts = [];
  for (let i = 0; i < plants.length; i++) {
    for (let j = i + 1; j < plants.length; j++) {
      const A = speciesOf(plants[i], design);
      const B = speciesOf(plants[j], design);
      const aA = adultSize(A);
      const aB = adultSize(B);
      if (!aA || !aB || A.lifecycle === 'anual' || B.lifecycle === 'anual') continue;
      const ratio = aB.h / aA.h;
      if (ratio > STRATUM.lower && ratio < STRATUM.taller) {
        const need = aA.w / 2 + aB.w / 2;
        const dist = Math.hypot(plants[i].x - plants[j].x, plants[i].y - plants[j].y);
        if (dist < need) conflicts.push({ a: plants[i], b: plants[j], text: `${A.name} y ${B.name}: mismo estrato y están a ${fmt(dist)} m. Cuando crezcan necesitarán ≈${fmt(need)} m.` });
      }
    }
  }
  return { items, conflicts };
}
