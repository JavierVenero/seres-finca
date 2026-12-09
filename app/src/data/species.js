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
const uf = (path) => ({ id: 'ufifas', url: 'https://ask.ifas.ufl.edu/publication/' + path });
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
    source: ncsu('persea-americana'),
    regions: { canarias: {
      validated: true, sources: ['cabildoTfAguacate2011'],
      notes: [
        { text: 'Marco de plantación orientativo en Tenerife: 4 m entre plantas y 5 m entre filas de 500 a 700 m de altitud; 5 × 6 m más abajo, donde crece más.', source: 'cabildoTfAguacate2011' },
        { text: 'Un riego cuidadoso (húmedo pero sin que el suelo suelte agua al apretarlo) evita la podredumbre de raíz por Phytophthora.', source: 'cabildoTfAguacate2011' },
      ],
      rules: [
        { when: { altitudMin: 400 }, level: 'info', text: 'Por encima de 400 m, el Cabildo de Tenerife recomienda la variedad Hass con Bacon como polinizadora: Fuerte produce mal a esa altitud.', source: 'cabildoTfAguacate2011' },
        { when: { windy: true }, level: 'info', text: 'Si pones polinizadores, el Cabildo de Tenerife aconseja situarlos en la parte más cercana al viento dominante.', source: 'cabildoTfAguacate2011' },
      ],
    } },
  },
  {
    id: 'cafeto', name: 'Cafeto', sci: 'Coffea arabica', icon: '☕', lifecycle: 'perenne',
    height: { min: 1.8, max: 4.6 }, width: { min: 1.8, max: 4.6 },
    light: 'semisombra', water: 'alta', growth: 'medio', frost: 'sensible',
    wind: null, drainage: 'buena',
    notes: ['Al aire libre prefiere sombra parcial o luz filtrada.', 'Suelo húmedo de forma constante, sin encharcar.'],
    source: ncsu('coffea-arabica'),
    regions: { canarias: {
      validated: true, sources: ['cabildoGcCafe2022'],
      notes: [{ text: 'En el valle de Agaete (Gran Canaria) se cultiva desde hace más de 150 años a la sombra de aguacates, mangos, papayas y naranjos. Es una práctica observada, no un ensayo.', source: 'cabildoGcCafe2022' }],
      rules: [],
    } },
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
    source: ncsu('musa-acuminata'),
    regions: { canarias: {
      validated: true, sources: ['iciaPlatanera2002'],
      notes: [
        { text: 'Las temperaturas medias de los meses más fríos en Canarias no llegan a 20 °C, considerada crítica para la platanera: crece más despacio que en el trópico.', source: 'iciaPlatanera2002' },
        { text: 'El invernadero la protege del viento y reduce la evapotranspiración en torno al 25 %.', source: 'iciaPlatanera2002' },
      ],
      rules: [
        { when: { windy: true }, level: 'info', text: 'En zonas cálidas con viento puntual, el ICIA presenta como alternativa eficaz los cortavientos de malla de 6 m.', source: 'iciaPlatanera2002' },
      ],
    } },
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
  {
    id: 'mango', name: 'Mango', sci: 'Mangifera indica', icon: '🥭', lifecycle: 'perenne',
    height: { min: 9.1, max: 18.3 }, width: { min: 9.1, max: 15.2 },
    light: 'sol', water: 'media', growth: 'rapido', frost: 'sensible',
    wind: 'fragil', drainage: 'buena',
    notes: ['Crece mejor a pleno sol, en suelo fértil y bien drenado, con humedad suficiente.', 'Con tormentas fuertes se le rompen ramas.'],
    source: uf('st404'),
    regions: { canarias: {
      validated: true, sources: ['iciaMango', 'galanMango'],
      override: {
        height: { min: 10, max: 10, note: 'En subtrópicos como Canarias no suele pasar de 10 m (ICIA). Usamos 10 m como techo.' },
        width: { min: 4, max: 6, estimated: 'Estimada a partir de los marcos de plantación recomendados en Canarias (de 4 × 5 m a 6 × 6 m): es una inferencia, no una medida de copa.' },
      },
      notes: [
        { text: 'Por debajo de 0 °C sufre daños en brotes y mueren plantas jóvenes; por debajo de −4 °C mueren árboles adultos.', source: 'iciaMango' },
        { text: 'Marco: 6 × 6 m para cultivares altos en buenos sitios del sur con suelo profundo; 4 × 5 o 3 × 4 m en suelos poco profundos o cultivares bajos.', source: 'galanMango' },
        { text: 'Pide suelo profundo (mínimo 80 cm) y bien drenado.', source: 'galanMango' },
      ],
      rules: [
        { when: { vertiente: ['norte'] }, level: 'aviso', text: 'Las mejores zonas en Canarias son los sitios cálidos de la costa de la vertiente sur. En la costa norte algunos cultivares crecen, pero la fuente no lo recomienda.', source: 'galanMango' },
        { when: { zona: ['medianias', 'cumbre'] }, level: 'aviso', text: 'Las fuentes canarias lo sitúan en la costa cálida. Fuera de la costa no tenemos base canaria; vigila el frío (0 °C daña plantas jóvenes).', source: 'iciaMango' },
      ],
    } },
  },
  {
    id: 'papayo', name: 'Papayo', sci: 'Carica papaya', icon: '🍈', lifecycle: 'perenne',
    height: { min: 2.0, max: 10.0, conflict: 'La fuente da hasta 10 m; en Canarias se recomienda un ciclo de 3 años como máximo porque la altura dificulta la cosecha. Usamos un rango amplio.' },
    width: { min: 2.1, max: 3.0, estimated: 'La fuente no da anchura de copa: la estimamos con la distancia mínima a otras plantas que recomienda (2,1–3 m).' },
    light: 'sol', water: 'media', growth: 'rapido', frost: 'sensible',
    wind: 'proteger', drainage: 'buena',
    notes: ['No se establece bien en sitios con viento continuo: busca un rincón protegido.', 'Tolera poco el encharcamiento.', 'Se daña por debajo de −0,6 °C; por debajo de 15 °C puede no florecer.'],
    source: uf('MG054'),
    regions: { canarias: {
      validated: true, sources: ['galanPapaya1995', 'mundoRural2016'],
      notes: [
        { text: 'En Canarias se recomienda cultivarla en invernadero por el virus de la mancha anular, que ha ido en aumento.', source: 'mundoRural2016' },
        { text: 'Separación mínima de 2 m entre plantas; ciclo comercial de 3 años como máximo.', source: 'galanPapaya1995' },
        { text: 'Donde el viento es esporádico los cortavientos son indispensables; donde es frecuente, se recomienda invernadero.', source: 'galanPapaya1995' },
      ],
      rules: [
        { when: { notCostaSur: true }, level: 'evitar', text: 'Fuera de los sitios cálidos de la costa de la vertiente sur, la fuente canaria solo la aconseja en invernadero.', source: 'galanPapaya1995' },
        { when: { siteUnknown: true }, level: 'sin_base', text: 'Depende de si tu parcela está en la costa cálida de la vertiente sur. Indícalo en «Parcela».', source: 'galanPapaya1995' },
      ],
    } },
  },
  {
    id: 'guayabo', name: 'Guayabo', sci: 'Psidium guajava', icon: '🍐', lifecycle: 'perenne',
    height: { min: 3.0, max: 6.1, conflict: 'La fuente da hasta 6,1 m y aconseja mantenerlo por debajo de 3 m con poda para que aguante el viento.' },
    width: { min: 4.6, max: 7.6, estimated: 'La fuente no da anchura de copa: usamos la distancia que recomienda a otros árboles (4,6–7,6 m).' },
    light: 'sol', water: 'baja', growth: null, frost: 'tolera_algo',
    wind: 'resistente_segun_fuente', drainage: 'buena',
    notes: ['Tolera sequías prolongadas y encharcamientos cortos (7 a 14 días).', 'Las plantas jóvenes pueden morir a −3/−2 °C.', 'Suele empezar a dar fruta a los 3–4 años.'],
    source: uf('MG045'),
    regions: { canarias: { validated: false, notes: [{ text: 'En Canarias hay pocos datos: la fuente canaria solo menciona que su fuerte olor dificulta venderlo en Europa.', source: 'mundoRural2016' }], rules: [] } },
  },
  {
    id: 'naranjero', name: 'Naranjero', sci: 'Citrus × sinensis', icon: '🍊', lifecycle: 'perenne',
    height: { min: 3.7, max: 9.1 }, width: { min: 4.6, max: 7.6 },
    light: 'sol', water: 'media', growth: 'medio', frost: null,
    wind: null, drainage: 'buena',
    notes: ['Datos del género Citrus en conjunto, no específicos del naranjo.', 'Tolerancia a la sal en el aire: baja.'],
    source: uf('ST169'), regions: canariasSinValidar,
  },
  {
    id: 'tunera', name: 'Tunera', sci: 'Opuntia spp.', icon: '🌵', lifecycle: 'perenne',
    height: { min: 0.9, max: 6.1 }, width: { min: 0.9, max: 4.6 },
    light: 'sol', water: 'baja', growth: 'medio', frost: null,
    wind: null, drainage: 'buena',
    notes: ['Datos del género Opuntia: el tamaño varía mucho según la especie.', 'Tolerancia a la sequía alta y buena a la sal del suelo.', 'Solo aguanta poco tiempo el suelo encharcado.'],
    source: uf('FP448'), regions: canariasSinValidar,
  },
  {
    id: 'lavanda', name: 'Lavanda', sci: 'Lavandula angustifolia', icon: '🪻', lifecycle: 'perenne',
    height: { min: 0.3, max: 0.6 }, width: { min: 0.6, max: 0.9 },
    light: 'sol_o_semisombra', water: 'baja', growth: 'medio', frost: 'tolera_algo',
    wind: null, drainage: 'buena',
    notes: ['Muy resistente a la sequía.', 'Atrae mariposas y otros polinizadores.', 'Datos de Lavandula angustifolia; otras lavandas pueden diferir.'],
    source: ncsu('lavandula-angustifolia'), regions: canariasSinValidar,
  },
  {
    id: 'tomillo', name: 'Tomillo', sci: 'Thymus vulgaris', icon: '🌿', lifecycle: 'perenne',
    height: { min: 0.15, max: 0.3 }, width: { min: 0.15, max: 0.4 },
    light: 'sol', water: 'baja', growth: 'medio', frost: 'tolera_algo',
    wind: null, drainage: 'buena',
    notes: ['Resistente a la sequía.'],
    source: ncsu('thymus-vulgaris'), regions: canariasSinValidar,
  },
];

// Especies del catálogo previo (seres-finca) sin datos verificados en esta beta.
// Se pueden buscar y colocar, pero el motor responde "no hay base".
const LEGACY = [
   ['mandarino', 'Mandarino', '🍊'],
  ['almendro', 'Almendro', '🌸'], ['manzanero', 'Manzanero', '🍎'], ['peral', 'Peral', '🍐'],
  ['melocotonero', 'Melocotonero', '🍑'], 
   ['salvia', 'Salvia', '🌱'], ['artemisa', 'Artemisa', '🌿'],
  ['manzanilla', 'Manzanilla', '🌼'], ['lechugas', 'Lechugas', '🥬'], ['berenjena', 'Berenjena', '🍆'],
  ['pimientos', 'Pimientos', '🫑'], ['acelgas', 'Acelgas', '🥬'], ['apio', 'Apio', '🌿'],
  ['beroles', 'Beroles', '🪴'], ['patatas', 'Patatas', '🥔'], ['remolacha', 'Remolacha', '🧅'],
  ['cebollas', 'Cebollas', '🧅'], ['puerro', 'Puerro', '🧄'], ['fresas', 'Fresas', '🍓'],
   ['oregano', 'Orégano', '🍃'], ['perejil', 'Perejil', '🌿'],
  ['cilantro', 'Cilantro', '🌱'], ['poleo', 'Poleo', '🌿'], ['fisalis', 'Fisalis', '🍒'],
  ['maracuya', 'Maracuyá', '🌸'], ['cana', 'Caña', '🎋'], 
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

// ----- Capa regional -----
// Aplica los datos de una región (si existen) sobre los datos generales de la especie.
export function forRegion(sp, region) {
  if (!sp || !region) return sp;
  const r = sp.regions && sp.regions[region];
  if (!r || !r.override) return sp;
  return { ...sp, ...r.override, regionApplied: region };
}
