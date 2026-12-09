// Guardado local (sin cuentas ni servidor). Todo vive en este navegador.
const KEY = 'fv_designs_v1';
const LAST = 'fv_last_v1';
export const SCHEMA = 1;

const uid = (p) => p + '_' + Math.random().toString(36).slice(2, 9);
export { uid };

export function newDesign(name = 'Mi parcela') {
  return {
    schema: SCHEMA, id: uid('d'), name, isSample: false,
    createdAt: Date.now(), updatedAt: Date.now(), savedAt: null,
    region: 'canarias',
    location: { mode: 'none' },
    frost: 'nose',
    site: { vertiente: 'nose', zona: 'nose', altitud: null },
    plot: { width: 12, depth: 10 },
    windFrom: [],
    elements: [],
    focusId: null,
    stage: 'hoy',
    forecast: null,
  };
}

export function sampleDesigns() {
  const a = newDesign('EJEMPLO FICTICIO · Ladera abierta con viento del NE');
  a.id = 'sample_a';
  a.isSample = true;
  a.location = { mode: 'manual', island: 'Ficticia (datos de ejemplo)', lat: 28.3, lon: -15.6, approx: true };
  a.frost = 'no';
  a.site = { vertiente: 'norte', zona: 'medianias', altitud: 450 };
  a.plot = { width: 20, depth: 14 };
  a.windFrom = ['NE'];
  a.elements = [
    { id: 'a_lim', kind: 'plant', speciesId: 'limonero', x: 7, y: 6, exposure: 'auto', wind: 'auto' },
    { id: 'a_oli', kind: 'plant', speciesId: 'olivo', x: 16, y: 11, exposure: 'auto', wind: 'auto' },
    { id: 'a_agua', kind: 'water', label: 'Grifo', x: 2, y: 2, width: 1 },
  ];
  a.focusId = 'a_lim';

  const b = newDesign('EJEMPLO FICTICIO · Rincón resguardado tras un muro');
  b.id = 'sample_b';
  b.isSample = true;
  b.location = { mode: 'manual', island: 'Ficticia (datos de ejemplo)', lat: 28.3, lon: -15.6, approx: true };
  b.frost = 'no';
  b.site = { vertiente: 'sur', zona: 'costa', altitud: 60 };
  b.plot = { width: 10, depth: 8 };
  b.windFrom = [];
  b.elements = [
    { id: 'b_muro', kind: 'shade', label: 'Muro', x: 5, y: 0.3, height: 2.5, width: 10 },
    { id: 'b_lim', kind: 'plant', speciesId: 'limonero', x: 5, y: 2, exposure: 'auto', wind: 'auto' },
    { id: 'b_agua', kind: 'water', label: 'Depósito', x: 9, y: 7, width: 1 },
  ];
  b.focusId = 'b_lim';
  return [a, b];
}

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export function listDesigns() {
  return Object.values(readAll()).sort((x, y) => (y.savedAt || 0) - (x.savedAt || 0));
}

export function saveDesign(d) {
  const all = readAll();
  d.savedAt = Date.now();
  d.updatedAt = d.savedAt;
  all[d.id] = d;
  localStorage.setItem(KEY, JSON.stringify(all));
  localStorage.setItem(LAST, d.id);
  return d;
}

export function loadDesign(id) {
  const d = readAll()[id];
  return d ? migrate(d) : null;
}

export function deleteDesign(id) {
  const all = readAll();
  delete all[id];
  localStorage.setItem(KEY, JSON.stringify(all));
}

export function lastDesignId() {
  return localStorage.getItem(LAST);
}

function migrate(d) {
  const base = newDesign();
  return { ...base, ...d, plot: { ...base.plot, ...(d.plot || {}) }, site: { ...base.site, ...(d.site || {}) } };
}

export function exportJSON(d) {
  return JSON.stringify({ app: 'finca-viva-beta', schema: SCHEMA, exportedAt: new Date().toISOString(), design: d }, null, 2);
}

export function importJSON(text) {
  const data = JSON.parse(text);
  const d = data && data.design;
  if (!d || !Array.isArray(d.elements) || !d.plot) throw new Error('El archivo no es un diseño de Finca Viva.');
  const copy = migrate(d);
  copy.id = uid('d');
  copy.isSample = false;
  return copy;
}
