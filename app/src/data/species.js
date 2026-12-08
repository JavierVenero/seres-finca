// Catálogo de especies.
// - Los rasgos (alturas, anchuras, luz...) vienen de la ficha citada en `source`.
//   Se convierten de pies a metros (×0,3048, redondeo a 0,1 m).
// - `water` es una clasificación de la app a partir del texto de la fuente:
//   'baja' si la fuente la da como tolerante a la sequía, 'alta' si pide
//   humedad constante de forma explícita, 'media' en el resto. null = la fuente no lo dice.
// - `regions` separa lo que sabemos por territorio. Hoy ningún rasgo está
//   validado específicamente para Canarias: se dice en la interfaz.
// - Un campo null significa "no hay base" y el motor lo trata así: nunca se rellena por defecto.

import { NCSU_BASE } from './sources.js';

const ncsu = (slug) => ({ id: 'ncsu', url: NCSU_BASE + slug + '/' });
const canariasSinValidar = { canarias: { validated: false, notes: [] } };

export const SPECIES = [
  {
    id: 'limonero', name: 'Limonero', sci: 'Citrus × limon', icon: '🍋', lifecycle: 'perenne',
    height: { min: 3.0, max: 6.1 }, width: { min: 3.0, max: 4.6 },
    light: 'sol', water: 'media', growth: 'medio', frost: 'sensible',
    wind: 'proteger', drainage: 'buena',
    notes: ['Pide sol pleno (6 h o más de sol directo) y protección del viento.', 'Tiene espinas.'],
    source: ncsu('citrus-x-limon'), regions: canariasSinValidar,
  },
  {
    id: 'aguacatero', name: 'Aguacatero', sci: 'Persea americana', icon: '🥑', lifecycle: 'perenne',
    height: { min: 9.1, max: 18.3 }, width: { min: 6.1, max: 9.1 },
    light: 'sol', water: 'media', growth: 'rapido', frost: 'sensible',
    wind: 'resistente_segun_fuente', drainage: 'buena',
    notes: ['Tolera algo de sombra, pero florece y fructifica mejor al sol.', 'No tolera heladas.', 'Los ejemplares cultivados suelen quedarse por debajo del máximo silvestre.'],
    source: ncsu('persea-americana'), regions: canariasSinValidar,
  },
  {
    id: 'cafeto', name: 'Cafeto', sci: 'Coffea arabica', icon: '☕', lifecycle: 'perenne',
    height: { min: 1.8, max: 4.6 }, width: { min: 1.8, max: 4.6 },
    light: 'semisombra', water: 'alta', growth: 'medio', frost: 'sensible',
    wind: null, drainage: 'buena',
    notes: ['Al aire libre prefiere sombra parcial o luz filtrada.', 'Suelo húmedo de forma constante, sin encharcar.'],
    source: ncsu('coffea-arabica'), regions: canariasSinValidar,
  },
  {
    id: 'higuera', name: 'Higuera', sci: 'Ficus carica', icon: '🌿', lifecycle: 'perenne',
    height: { min: 3.0, max: 9.1 }, width: { min: 3.0, max: 9.1 },
    light: 'sol_o_semisombra', water: 'media', growth: 'rapido', frost: 'tolera_algo',
    wind: null, drainage: 'buena',
    notes: ['Echa muchos chupones que pueden formar matorral: deja espacio y vigílalos.'],
    source: ncsu('ficus-carica'), regions: canariasSinValidar,
  },
  {
    id: 'olivo', name: 'Olivo', sci: 'Olea europaea', icon: '🫒', lifecycle: 'perenne',
    height: { min: 6.1, max: 9.1 }, width: { min: 4.6, max: 7.6 },
    light: 'sol', water: 'baja', growth: 'lento', frost: 'tolera_algo',
    wind: null, drainage: 'buena',
    notes: ['Tolerante a la sequía una vez establecido.'],
    source: ncsu('olea-europaea'), regions: canariasSinValidar,
  },
  {
    id: 'nispero', name: 'Níspero', sci: 'Eriobotrya japonica', icon: '🍑', lifecycle: 'perenne',
    height: { min: 3.0, max: 7.6 }, width: { min: 3.0, max: 7.6 },
    light: 'sol_o_semisombra', water: 'baja', growth: 'rapido', frost: 'tolera_algo',
    wind: 'cortavientos', drainage: 'buena',
    notes: ['La fuente lo da como tolerante a la sequía y lista el uso como cortavientos.'],
    source: ncsu('eriobotrya-japonica'), regions: canariasSinValidar,
  },
  {
    id: 'platanera', name: 'Platanera', sci: 'Musa acuminata', icon: '🍌', lifecycle: 'perenne',
    height: { min: 3.7, max: 6.1 }, width: { min: 1.8, max: 3.0 },
    light: 'sol_o_semisombra', water: 'media', growth: 'rapido', frost: 'sensible',
    wind: 'proteger', drainage: 'buena',
    notes: ['El viento fuerte rompe sus hojas grandes: protégela.', 'Crece rápido: da sombra y biomasa pronto.'],
    source: ncsu('musa-acuminata'), regions: canariasSinValidar,
  },
  {
    id: 'romero', name: 'Romero', sci: 'Salvia rosmarinus', icon: '🌿', lifecycle: 'perenne',
    height: { min: 1.2, max: 1.5 }, width: { min: 0.9, max: 1.2 },
    light: 'sol', water: 'baja', growth: 'medio', frost: 'tolera_algo',
    wind: null, drainage: 'buena',
    notes: ['Muy tolerante a la sequía y a la sal.', 'Sus flores atraen abejas y mariposas.'],
    source: ncsu('salvia-rosmarinus'), regions: canariasSinValidar,
  },
  {
    id: 'consuelda', name: 'Consuelda', sci: 'Symphytum officinale', icon: '🍃', lifecycle: 'perenne',
    height: { min: 0.3, max: 0.9 }, width: { min: 0.2, max: 0.8 },
    light: 'sol_o_semisombra', water: 'media', growth: 'rapido', frost: null,
    wind: null, drainage: 'buena', spreads: true,
    notes: ['Se extiende rápido y rebrota de cualquier trozo de raíz: ponla donde no vayas a cavar.', 'Sus raíces son tóxicas.'],
    source: ncsu('symphytum-officinale'), regions: canariasSinValidar,
  },
  {
    id: 'capuchina', name: 'Capuchina', sci: 'Tropaeolum majus', icon: '🏵️', lifecycle: 'anual',
    height: { min: 0.3, max: 3.0 }, width: { min: 0.3, max: 0.9 },
    light: 'sol_o_semisombra', water: 'baja', growth: 'rapido', frost: null,
    wind: null, drainage: 'buena', climber: true,
    notes: ['Tolera la sequía y el suelo pobre.', 'Se resiembra sola.', 'Hojas, flores y semillas comestibles.'],
    source: ncsu('tropaeolum-majus'), regions: canariasSinValidar,
  },
  {
    id: 'batata', name: 'Batata', sci: 'Ipomoea batatas', icon: '🍠', lifecycle: 'anual',
    height: { min: 0.3, max: 0.3, conflict: 'La ficha da 1,8–3 m en sus atributos y 0,3 m en su descripción (como cobertura). Usamos 0,3 m.' },
    width: { min: 0.9, max: 1.5 },
    light: 'sol_o_semisombra', water: 'baja', growth: 'rapido', frost: 'sensible',
    wind: null, drainage: 'buena', groundcover: true,
    notes: ['Cubre el suelo con sus guías.', 'Tolera la sequía.'],
    source: ncsu('ipomoea-batatas'), regions: canariasSinValidar,
  },
  {
    id: 'tomatero', name: 'Tomatero', sci: 'Solanum lycopersicum', icon: '🍅', lifecycle: 'anual',
    height: { min: 0.3, max: 3.0 }, width: { min: 0.3, max: 1.2 },
    light: 'sol', water: 'alta', growth: 'rapido', frost: null,
    wind: null, drainage: 'buena',
    notes: ['Riego constante para evitar podredumbre apical y frutos rajados.', 'Necesita tutor o jaula.'],
    source: ncsu('solanum-lycopersicum'), regions: canariasSinValidar,
  },
  {
    id: 'judia', name: 'Judía', sci: 'Phaseolus vulgaris', icon: '🫘', lifecycle: 'anual',
    height: null, width: null,
    light: 'sol', water: null, growth: null, frost: null,
    wind: null, drainage: 'buena', fixesN: true,
    notes: ['Fija nitrógeno en el suelo.', 'Hay variedades de mata baja y de enrame (necesitan soporte).', 'La fuente no da altura: no podemos situarla por estratos.'],
    source: ncsu('phaseolus-vulgaris'), regions: canariasSinValidar,
  },
  {
    id: 'calabacin', name: 'Calabacín', sci: 'Cucurbita pepo', icon: '🥒', lifecycle: 'anual',
    height: { min: 0.3, max: 0.9 }, width: { min: 0.6, max: 7.6 },
    light: 'sol', water: 'media', growth: null, frost: null,
    wind: null, drainage: 'buena', groundcover: true,
    notes: ['Planta rastrera que cubre suelo. La anchura que da la fuente es para toda la especie (incluye calabazas de guía larga).'],
    source: ncsu('cucurbita-pepo'), regions: canariasSinValidar,
  },
  {
    id: 'maiz', name: 'Maíz', sci: 'Zea mays', icon: '🌽', lifecycle: 'anual',
    height: { min: 1.5, max: 2.4 }, width: { min: 0.3, max: 0.6 },
    light: 'sol', water: 'alta', growth: null, frost: null,
    wind: null, drainage: 'buena',
    notes: ['Siémbralo en bloque o círculo de al menos 12 plantas, no en una fila: se poliniza con el viento.', 'Pide nitrógeno y agua constantes.'],
    source: ncsu('zea-mays'), regions: canariasSinValidar,
  },
];

// Especies del catálogo previo (seres-finca) sin datos verificados en esta beta.
// Se pueden buscar y colocar, pero el motor responde "no hay base".
const LEGACY = [
  ['mango', 'Mango', '🥭'], ['naranjero', 'Naranjero', '🍊'], ['mandarino', 'Mandarino', '🍊'],
  ['almendro', 'Almendro', '🌸'], ['manzanero', 'Manzanero', '🍎'], ['peral', 'Peral', '🍐'],
  ['melocotonero', 'Melocotonero', '🍑'], ['guayabo', 'Guayabo', '🍈'], ['papayo', 'Papayo', '🍈'],
  ['lavanda', 'Lavanda', '🪻'], ['salvia', 'Salvia', '🌱'], ['artemisa', 'Artemisa', '🌿'],
  ['manzanilla', 'Manzanilla', '🌼'], ['lechugas', 'Lechugas', '🥬'], ['berenjena', 'Berenjena', '🍆'],
  ['pimientos', 'Pimientos', '🫑'], ['acelgas', 'Acelgas', '🥬'], ['apio', 'Apio', '🌿'],
  ['beroles', 'Beroles', '🪴'], ['patatas', 'Patatas', '🥔'], ['remolacha', 'Remolacha', '🧅'],
  ['cebollas', 'Cebollas', '🧅'], ['puerro', 'Puerro', '🧄'], ['fresas', 'Fresas', '🍓'],
  ['tomillo', 'Tomillo', '🌿'], ['oregano', 'Orégano', '🍃'], ['perejil', 'Perejil', '🌿'],
  ['cilantro', 'Cilantro', '🌱'], ['poleo', 'Poleo', '🌿'], ['fisalis', 'Fisalis', '🍒'],
  ['maracuya', 'Maracuyá', '🌸'], ['cana', 'Caña', '🎋'], ['tunera', 'Tunera', '🌵'],
  ['moringa', 'Moringa', '🌿'], ['drago', 'Drago', '🌴'], ['palmera_canaria', 'Palmera canaria', '🌴'],
  ['vid', 'Vid / parra', '🍇'], ['pitaya', 'Pitaya', '🌵'], ['tagete', 'Tagete', '🏵️'],
  ['calendula', 'Caléndula', '🌼'], ['albahaca', 'Albahaca', '🌱'], ['ajo', 'Ajo', '🧄'],
];

export const UNVERIFIED = LEGACY.map(([id, name, icon]) => ({
  id, name, icon, unverified: true, height: null, width: null, light: null, water: null,
  growth: null, frost: null, wind: null, lifecycle: null, notes: [], source: null,
  regions: { canarias: { validated: false, notes: [] } },
}));

export const ALL_SPECIES = [...SPECIES, ...UNVERIFIED];

export function getSpecies(id) {
  return ALL_SPECIES.find((s) => s.id === id) || null;
}

const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

export function searchSpecies(q) {
  const n = norm(q || '');
  if (!n) return ALL_SPECIES;
  return ALL_SPECIES.filter((s) => norm(s.name).includes(n) || (s.sci && norm(s.sci).includes(n)));
}

// Especie escrita por el usuario que no está en el catálogo: sin ningún dato.
export function customSpecies(name) {
  return {
    id: 'custom:' + norm(name).replace(/[^a-z0-9]+/g, '-'), name: name.trim(), icon: '❓', custom: true,
    unverified: true, height: null, width: null, light: null, water: null, growth: null,
    frost: null, wind: null, lifecycle: null, notes: [], source: null, regions: {},
  };
}

export const LIGHT_LABEL = {
  sol: 'Sol pleno (6 h o más)',
  sol_o_semisombra: 'Sol o media sombra',
  semisombra: 'Media sombra o luz filtrada',
};
export const WATER_LABEL = { baja: 'Poca (tolera sequía)', media: 'Media', alta: 'Constante' };
export const GROWTH_LABEL = { lento: 'Lento', medio: 'Medio', rapido: 'Rápido' };
