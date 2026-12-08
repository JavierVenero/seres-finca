// Lectura del lugar: luz (sombras a mediodía), viento y heladas en un punto.
import { getSpecies } from '../data/species.js';
import { sizeAt } from './growth.js';

export const CANARIAS_BBOX = { latMin: 27.5, latMax: 29.5, lonMin: -18.3, lonMax: -13.3 };
export const DEFAULT_LAT = 28.3; // latitud media aproximada de Canarias

export function inCanarias(lat, lon) {
  const b = CANARIAS_BBOX;
  return lat >= b.latMin && lat <= b.latMax && lon >= b.lonMin && lon <= b.lonMax;
}

export function noonElevation(lat, season) {
  const decl = season === 'verano' ? 23.44 : -23.44;
  return 90 - Math.abs(lat - decl);
}

export function shadowFactor(lat) {
  // metros de sombra hacia el norte por metro de altura, mediodía de invierno
  const e = noonElevation(lat, 'invierno');
  return 1 / Math.tan((e * Math.PI) / 180);
}

export function designLat(design) {
  const l = design.location;
  return l && typeof l.lat === 'number' ? l.lat : DEFAULT_LAT;
}

// Elementos que proyectan sombra en una etapa: sombras marcadas + plantas con datos.
export function castersAt(design, stageId, excludeId) {
  const out = [];
  for (const el of design.elements) {
    if (el.id === excludeId) continue;
    if (el.kind === 'shade') {
      out.push({ id: el.id, x: el.x, y: el.y, h: el.height || 2, r: (el.width || 2) / 2, label: el.label || 'Sombra', wall: true });
    } else if (el.kind === 'plant') {
      const sp = getSpecies(el.speciesId) || el.custom;
      const s = sizeAt(sp, stageId);
      if (s && sp.lifecycle !== 'anual') out.push({ id: el.id, x: el.x, y: el.y, h: s.h, r: s.w / 2, label: sp.name, plant: true });
    }
  }
  return out;
}

// Luz calculada en un punto: 'sol' | 'sombra_invierno' | 'bajo_copa'
export function lightAt(design, x, y, stageId, excludeId, plantHeight = 0) {
  const k = shadowFactor(designLat(design));
  let result = 'sol';
  let by = null;
  for (const c of castersAt(design, stageId, excludeId)) {
    if (c.h <= plantHeight) continue;
    const dx = Math.abs(x - c.x);
    const dist = Math.hypot(x - c.x, y - c.y);
    if (c.plant && dist < c.r) return { light: 'bajo_copa', by: c };
    const north = y - c.y;
    const reach = (c.wall ? 0.2 : c.r) + (c.h - plantHeight) * k;
    if (dx <= c.r && north > 0 && north <= reach) {
      result = 'sombra_invierno';
      by = c;
    }
  }
  return { light: result, by };
}

export const EXPOSURE_LABEL = {
  auto: 'Calculada por el plano',
  sol: 'Sol casi todo el día',
  manana: 'Sol solo por la mañana',
  tarde: 'Sol solo por la tarde',
  sombra: 'Sombra casi todo el día',
};

export const LIGHT_ENV_LABEL = {
  sol: 'sol directo',
  sombra_invierno: 'sombra a mediodía en invierno',
  bajo_copa: 'bajo una copa (luz filtrada)',
  media: 'media sombra (indicado por ti)',
  sombra: 'sombra casi todo el día (indicado por ti)',
};

// Luz efectiva de un elemento: la que indica el usuario manda sobre la calculada.
export function effectiveLight(design, el, stageId, plantHeight = 0) {
  const ov = el.exposure || 'auto';
  if (ov === 'sol') return { light: 'sol', userSet: true };
  if (ov === 'manana' || ov === 'tarde') return { light: 'media', userSet: true };
  if (ov === 'sombra') return { light: 'sombra', userSet: true };
  return { ...lightAt(design, el.x, el.y, stageId, el.id, plantHeight), userSet: false };
}

// Encaje entre lo que pide la planta y la luz del sitio.
// Devuelve {ok: true|false|null, text}
export function lightFit(need, env) {
  if (!need) return { ok: null, text: 'No hay base: la fuente no indica cuánta luz necesita.' };
  const shaded = env === 'bajo_copa' || env === 'media' || env === 'sombra_invierno';
  if (need === 'sol') {
    if (env === 'sol') return { ok: true, text: 'Recibe el sol pleno que necesita.' };
    if (env === 'sombra_invierno') return { ok: false, soft: true, text: 'Necesita sol pleno y en invierno, a mediodía, este punto queda en sombra.' };
    return { ok: false, text: `Necesita sol pleno y aquí tendría ${LIGHT_ENV_LABEL[env]}.` };
  }
  if (need === 'semisombra') {
    if (shaded) return { ok: true, text: `Prefiere media sombra y aquí tendría ${LIGHT_ENV_LABEL[env]}.` };
    if (env === 'sol') return { ok: false, text: 'Prefiere media sombra o luz filtrada y aquí recibiría sol directo.' };
    return { ok: null, text: 'Sombra densa: la fuente habla de media sombra, no de sombra casi total. No hay base para asegurar que funcione.' };
  }
  if (need === 'sol_o_semisombra') {
    if (env === 'sombra') return { ok: false, text: 'Acepta sol o media sombra, pero no sombra casi todo el día.' };
    return { ok: true, text: `Acepta sol o media sombra; aquí tendría ${LIGHT_ENV_LABEL[env]}.` };
  }
  return { ok: null, text: 'No hay base.' };
}

const DIR_EDGES = {
  N: ['n'], NE: ['n', 'e'], E: ['e'], SE: ['s', 'e'], S: ['s'], SO: ['s', 'o'], O: ['o'], NO: ['n', 'o'],
};
export const WIND_DIRS = Object.keys(DIR_EDGES);
export const WIND_BAND = 0.25; // supuesto de la app: franja del 25 % junto al borde de barlovento

export function windExposedAuto(design, x, y) {
  const { width, depth } = design.plot;
  const edges = new Set((design.windFrom || []).flatMap((d) => DIR_EDGES[d] || []));
  if (!edges.size) return false;
  if (edges.has('n') && y >= depth * (1 - WIND_BAND)) return true;
  if (edges.has('s') && y <= depth * WIND_BAND) return true;
  if (edges.has('e') && x >= width * (1 - WIND_BAND)) return true;
  if (edges.has('o') && x <= width * WIND_BAND) return true;
  return false;
}

export function windExposed(design, el) {
  if (el.wind === 'expuesto') return { exposed: true, userSet: true };
  if (el.wind === 'resguardado') return { exposed: false, userSet: true };
  return { exposed: windExposedAuto(design, el.x, el.y), userSet: false };
}

export function nearestWater(design, x, y) {
  let best = null;
  for (const el of design.elements) {
    if (el.kind !== 'water') continue;
    const d = Math.hypot(el.x - x, el.y - y);
    if (!best || d < best.d) best = { el, d };
  }
  return best;
}

export function insidePlot(design, x, y, margin = 0) {
  return x >= margin && y >= margin && x <= design.plot.width - margin && y <= design.plot.depth - margin;
}
