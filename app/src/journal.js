// Diario de la finca: hechos, observaciones y pendientes, por lugar (finca, zona, nido o ser).
import { speciesOf } from './engine/region.js';

export const ACTIONS = [
  ['plante', 'Planté'], ['sembre', 'Sembré'], ['pode', 'Podé'], ['regue', 'Regué'],
  ['compost', 'Hice compost'], ['observe', 'Observé algo'], ['otra', 'Otra cosa'],
];
export const ACTION_LABEL = Object.fromEntries(ACTIONS);
export const ACTION_TODO = { plante: 'Plantar', sembre: 'Sembrar', pode: 'Podar', regue: 'Regar', compost: 'Compost', observe: 'Observar', otra: 'Tarea' };
export const KINDS = [['hecho', 'Hecho'], ['observado', 'Observado'], ['pendiente', 'Pendiente']];
export const KIND_LABEL = Object.fromEntries(KINDS);

// Observaciones que la app sabe traducir a una condición del sitio (y por tanto cambian el consejo).
// Cualquier otra observación se guarda, pero no cambia nada: no hay regla fiable para ella.
export const OBS_TAGS = {
  sombra: { label: 'Aquí hay sombra casi todo el día', field: 'exposure', value: 'sombra' },
  sol: { label: 'Aquí da el sol todo el día', field: 'exposure', value: 'sol' },
  manana: { label: 'Aquí solo da el sol por la mañana', field: 'exposure', value: 'manana' },
  tarde: { label: 'Aquí solo da el sol por la tarde', field: 'exposure', value: 'tarde' },
  viento: { label: 'Aquí pega el viento fuerte', field: 'wind', value: 'expuesto' },
  resguardo: { label: 'Aquí está resguardado del viento', field: 'wind', value: 'resguardado' },
};

export const pad = (n) => String(n).padStart(2, '0');
export function isoDate(t = new Date()) {
  const d = t instanceof Date ? t : new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function addDays(iso, n) {
  const d = new Date(iso + 'T12:00');
  d.setDate(d.getDate() + n);
  return isoDate(d);
}
export function dateLabel(iso, withYear = true) {
  if (!iso) return '';
  return new Date(iso + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
}

export const liveElements = (d, at) => (d.elements || []).filter((e) => {
  if (!at) return !e.removedAt;
  const added = e.addedAt || '0000-00-00';
  const removed = e.removedAt || '9999-99-99';
  return added <= at && removed > at;
});

export function placeName(d, t) {
  if (!t || t.type === 'finca') return d.name || 'La finca';
  if (t.type === 'zone') return (d.zones.find((z) => z.id === t.id) || {}).name || 'Zona borrada';
  if (t.type === 'nest') return (d.nests.find((n) => n.id === t.id) || {}).name || 'Nido borrado';
  if (t.type === 'el') {
    const el = d.elements.find((e) => e.id === t.id);
    if (!el) return 'Elemento borrado';
    if (el.kind !== 'plant') return el.label || (el.kind === 'water' ? 'Agua' : 'Sombra');
    const sp = speciesOf(el, d);
    return (sp?.name || '?') + (el.label ? ` · ${el.label}` : '');
  }
  return '?';
}

export function placeIcon(d, t) {
  if (!t || t.type === 'finca') return '🏡';
  if (t.type === 'zone') return '🗺️';
  if (t.type === 'nest') return '🪺';
  const el = d.elements.find((e) => e.id === t.id);
  if (!el) return '❔';
  if (el.kind === 'plant') return speciesOf(el, d)?.icon || '🌱';
  return el.kind === 'water' ? '💧' : '▮';
}

// Todos los lugares para elegir en el diario, en orden: finca, zonas > nidos > seres, y seres sueltos.
export function placesOf(d) {
  const out = [{ t: { type: 'finca' }, label: '🏡 ' + (d.name || 'La finca'), depth: 0 }];
  const seres = (nestId) => liveElements(d).filter((e) => e.kind === 'plant' && (e.nestId || null) === nestId);
  for (const z of d.zones) {
    out.push({ t: { type: 'zone', id: z.id }, label: '🗺️ ' + z.name, depth: 1 });
    for (const n of d.nests.filter((x) => x.zoneId === z.id)) {
      out.push({ t: { type: 'nest', id: n.id }, label: '🪺 ' + n.name, depth: 2 });
      for (const e of seres(n.id)) out.push({ t: { type: 'el', id: e.id }, label: placeIcon(d, { type: 'el', id: e.id }) + ' ' + placeName(d, { type: 'el', id: e.id }), depth: 3 });
    }
  }
  for (const n of d.nests.filter((x) => !x.zoneId || !d.zones.some((z) => z.id === x.zoneId))) {
    out.push({ t: { type: 'nest', id: n.id }, label: '🪺 ' + n.name, depth: 1 });
    for (const e of seres(n.id)) out.push({ t: { type: 'el', id: e.id }, label: placeIcon(d, { type: 'el', id: e.id }) + ' ' + placeName(d, { type: 'el', id: e.id }), depth: 2 });
  }
  const loose = liveElements(d).filter((e) => e.kind === 'plant' && (!e.nestId || !d.nests.some((n) => n.id === e.nestId)));
  for (const e of loose) out.push({ t: { type: 'el', id: e.id }, label: placeIcon(d, { type: 'el', id: e.id }) + ' ' + placeName(d, { type: 'el', id: e.id }) + ' (sin nido)', depth: 1 });
  return out;
}

export const tkey = (t) => (!t || t.type === 'finca' ? 'finca' : `${t.type}:${t.id}`);
export const tparse = (k) => (!k || k === 'finca' ? { type: 'finca' } : { type: k.split(':')[0], id: k.split(':').slice(1).join(':') });

// ¿El lugar «inner» está dentro de «outer»? (un ser está dentro de su nido y de la zona del nido)
export function within(d, inner, outer) {
  if (!outer || outer.type === 'finca') return true;
  if (!inner || inner.type === 'finca') return false;
  if (inner.type === outer.type && inner.id === outer.id) return true;
  if (inner.type === 'el') {
    const el = d.elements.find((e) => e.id === inner.id);
    if (!el || !el.nestId) return false;
    return within(d, { type: 'nest', id: el.nestId }, outer);
  }
  if (inner.type === 'nest' && outer.type === 'zone') {
    const n = d.nests.find((x) => x.id === inner.id);
    return !!n && n.zoneId === outer.id;
  }
  return false;
}

export function entriesFor(d, target, { kind } = {}) {
  return (d.journal || [])
    .filter((j) => within(d, j.target, target) && (!kind || j.kind === kind))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
}

export function photosFor(d, target, { exact = false } = {}) {
  return (d.photos || [])
    .filter((p) => (exact ? tkey(p.target) === tkey(target) : within(d, p.target, target)))
    .sort((a, b) => (a.takenAt || '').localeCompare(b.takenAt || ''));
}

export function lastAction(d, elId, action) {
  const e = entriesFor(d, { type: 'el', id: elId }).find((j) => j.action === action && j.kind === 'hecho');
  return e || null;
}

// Entradas entre dos fechas (incluidas), en el ámbito de un lugar. Sirve para «Comparar dos fechas».
export function between(d, target, from, to) {
  const [a, b] = from <= to ? [from, to] : [to, from];
  return entriesFor(d, target).filter((j) => j.date >= a && j.date <= b).reverse();
}

// Estación astronómica aproximada (hemisferio norte por defecto; sur si la latitud es negativa).
export function seasonOf(iso, lat) {
  const d = new Date(iso + 'T12:00');
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  let s;
  if (md >= 321 && md < 621) s = 0; else if (md >= 621 && md < 923) s = 1; else if (md >= 923 && md < 1221) s = 2; else s = 3;
  if (lat != null && lat < 0) s = (s + 2) % 4;
  return ['Primavera', 'Verano', 'Otoño', 'Invierno'][s];
}

// Regla de la app (no es un aviso oficial): cambio brusco de lluvia o viento en los próximos días.
export const ALERT_RULE = { rainMm: 10, gustKmh: 50, days: 3 };
export function weatherAlert(days) {
  if (!days || !days.length) return null;
  const next = days.slice(0, ALERT_RULE.days);
  const out = [];
  const rainy = next.find((x) => x.rain != null && x.rain >= ALERT_RULE.rainMm);
  if (rainy) out.push(`lluvia de ${Math.round(rainy.rain)} mm el ${new Date(rainy.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long' })}`);
  const windy = next.find((x) => x.gust != null && x.gust >= ALERT_RULE.gustKmh);
  if (windy) out.push(`rachas de ${Math.round(windy.gust)} km/h el ${new Date(windy.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long' })}`);
  return out.length ? out : null;
}

// Estrato aproximado por altura adulta: supuesto de la app para colorear (colores de la base original).
export function stratumOf(sp) {
  const h = sp && sp.height && sp.height.max;
  if (!h) return { id: 'nose', label: 'Sin datos', color: '#A0AEC0' };
  if (h >= 12) return { id: 'emergente', label: 'Emergente', color: '#059669' };
  if (h >= 5) return { id: 'alto', label: 'Alto', color: '#10B981' };
  if (h >= 2) return { id: 'medio', label: 'Medio', color: '#EAB308' };
  if (h >= 0.6) return { id: 'bajo', label: 'Bajo', color: '#84CC16' };
  return { id: 'cobertura', label: 'Cobertura', color: '#65A30D' };
}
