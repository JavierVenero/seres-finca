// Finca de ejemplo FICTICIA que se crea la primera vez. Todo es inventado para enseñar la app.
import { newDesign } from './store.js';
import { isoDate, addDays } from './journal.js';

export const EXAMPLE_ID = 'finca_ejemplo';
export const EXAMPLE_COVER = 'asset:ejemplo/cabecera.jpg';

export function exampleFarm(today = isoDate()) {
  const d = newDesign('Finca de ejemplo');
  d.id = EXAMPLE_ID;
  d.isExample = true;
  d.location = { mode: 'manual', island: 'Ficticia (datos de ejemplo)', lat: 28.3, lon: -15.6, approx: true };
  d.frost = 'no';
  d.site = { vertiente: 'norte', zona: 'medianias', altitud: 450 };
  d.plot = { width: 20, depth: 14 };
  d.windFrom = ['NE'];
  const T = (n) => addDays(today, n);
  d.zones = [
    { id: 'z_bosque', name: 'Bosque', cover: null },
    { id: 'z_huerta', name: 'Ocio cultivado', cover: null },
    { id: 'z_agua', name: 'Estanque', cover: null },
  ];
  d.nests = [
    { id: 'n_lim', zoneId: 'z_bosque', name: 'Nido del limonero', cover: null },
    { id: 'n_oli', zoneId: 'z_bosque', name: 'Nido del olivo', cover: null },
    { id: 'n_milpa', zoneId: 'z_huerta', name: 'Bancal de maíz, judía y calabacín', cover: null },
  ];
  const P = (id, speciesId, x, y, nestId, addedAt) => ({ id, kind: 'plant', speciesId, x, y, exposure: 'auto', wind: 'auto', nestId, addedAt });
  d.elements = [
    P('a_lim', 'limonero', 7, 6, 'n_lim', T(-45)),
    P('a_con', 'consuelda', 8.2, 5.2, 'n_lim', T(-45)),
    P('a_cap', 'capuchina', 6, 4.8, 'n_lim', T(-30)),
    P('a_oli', 'olivo', 15, 10, 'n_oli', T(-45)),
    P('a_rom', 'romero', 16.6, 8.6, 'n_oli', T(-30)),
    P('a_mai', 'maiz', 3, 11, 'n_milpa', T(-30)),
    P('a_jud', 'judia', 3.8, 11.6, 'n_milpa', T(-15)),
    P('a_cal', 'calabacin', 4.4, 10.2, 'n_milpa', T(-15)),
    { id: 'a_agua', kind: 'water', label: 'Grifo', x: 2, y: 2, width: 1, addedAt: T(-60) },
  ];
  d.focusId = 'a_lim';
  d.cover = EXAMPLE_COVER;
  d.photos = [
    { id: EXAMPLE_COVER, takenAt: T(-60), target: { type: 'finca' }, note: 'Ilustración del proyecto original Seres Finca Viva (no es una foto real de esta finca).' },
  ];
  const J = (id, n, kind, action, target, note) => ({ id, date: T(n), kind, action, target, note, photoIds: [], createdAt: Date.parse(T(n) + 'T10:00') });
  d.journal = [
    J('j1', -45, 'hecho', 'plante', { type: 'el', id: 'a_lim' }, 'Plantón de vivero de unos 80 cm.'),
    J('j2', -45, 'hecho', 'plante', { type: 'el', id: 'a_oli' }, ''),
    J('j3', -30, 'hecho', 'sembre', { type: 'nest', id: 'n_milpa' }, 'Sembré el maíz.'),
    J('j4', -20, 'hecho', 'pode', { type: 'el', id: 'a_lim' }, 'Quité dos chupones de la base.'),
    J('j5', -9, 'hecho', 'regue', { type: 'nest', id: 'n_lim' }, ''),
    J('j6', -3, 'hecho', 'compost', { type: 'finca' }, 'Empecé el compost junto al grifo.'),
    J('j7', -1, 'observado', 'observe', { type: 'el', id: 'a_lim' }, 'Brotes nuevos en dos ramas.'),
    J('j8', 4, 'pendiente', 'compost', { type: 'finca' }, 'Revisar el compost: humedad y olor.'),
  ];
  return d;
}
