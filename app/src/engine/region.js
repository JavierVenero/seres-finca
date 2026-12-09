// Región de un diseño y especies con su capa regional aplicada.
import { getSpecies, forRegion } from '../data/species.js';

export const CANARIAS_BBOX = { latMin: 27.5, latMax: 29.5, lonMin: -18.3, lonMax: -13.3 };

export function inCanarias(lat, lon) {
  const b = CANARIAS_BBOX;
  return lat >= b.latMin && lat <= b.latMax && lon >= b.lonMin && lon <= b.lonMax;
}

// Sin ubicación damos por hecho Canarias (ámbito de la beta). Con ubicación fuera, ninguna región.
export function regionOf(design) {
  const l = design && design.location;
  if (l && typeof l.lat === 'number' && !inCanarias(l.lat, l.lon)) return null;
  return 'canarias';
}

export function speciesOf(el, design) {
  if (!el || el.kind !== 'plant') return null;
  const base = el.custom || getSpecies(el.speciesId);
  return design ? forRegion(base, regionOf(design)) : base;
}

export const SITE_DEFAULT = { vertiente: 'nose', zona: 'nose', altitud: null };

function matches(when, site, ctx) {
  if (when.altitudMin != null && !(site.altitud != null && site.altitud >= when.altitudMin)) return false;
  if (when.vertiente && !when.vertiente.includes(site.vertiente)) return false;
  if (when.zona && !when.zona.includes(site.zona)) return false;
  if (when.windy && !ctx.windy) return false;
  const notCostaSur = (site.zona !== 'nose' && site.zona !== 'costa') || (site.vertiente !== 'nose' && site.vertiente !== 'sur');
  if (when.notCostaSur && !notCostaSur) return false;
  if (when.siteUnknown && (notCostaSur || (site.zona !== 'nose' && site.vertiente !== 'nose'))) return false;
  return true;
}

// Reglas regionales que aplican a esta especie en este diseño. ctx: {windy}
export function regionalRules(sp, design, ctx = {}) {
  const region = regionOf(design);
  if (!sp || !region) return [];
  const r = sp.regions && sp.regions[region];
  if (!r || !r.rules) return [];
  const site = { ...SITE_DEFAULT, ...(design.site || {}) };
  return r.rules.filter((rule) => matches(rule.when, site, ctx)).map((rule) => ({
    level: rule.level,
    kind: rule.level === 'sin_base' ? 'sin_base' : 'documentada',
    factor: 'Canarias',
    text: rule.text,
    sources: [rule.source],
  }));
}
