// Crecimiento aproximado. Los años hasta tamaño adulto y el tamaño del plantón
// son SUPUESTOS DE LA APP (no vienen de una fuente) y se muestran como tales.

export const ASSUMPTIONS = {
  yearsToAdult: { rapido: 4, medio: 7, lento: 12 },
  seedlingHeight: 1.0, // m, plantón típico de vivero
  seedlingWidth: 0.4, // m
  annualNote: 'Las anuales viven una temporada; en etapas futuras se muestran solo si se resiembran.',
};

export const STAGES = [
  { id: 'hoy', label: 'Al plantar', years: 0 },
  { id: 'y3', label: 'En 3 años', years: 3 },
  { id: 'adulto', label: 'Cuando crezca', years: Infinity },
];

export const stageById = (id) => STAGES.find((s) => s.id === id) || STAGES[0];

const mid = (r) => (r ? (r.min + r.max) / 2 : null);

export function adultSize(sp) {
  if (!sp || !sp.height || !sp.width) return null;
  return { h: mid(sp.height), w: mid(sp.width) };
}

// Devuelve {h, w, frac, assumed} o null si no hay datos.
export function sizeAt(sp, stageId) {
  const adult = adultSize(sp);
  if (!adult) return null;
  const stage = stageById(stageId);
  if (sp.lifecycle === 'anual') {
    return { h: adult.h, w: adult.w, frac: 1, assumed: false, annual: true };
  }
  if (stage.years === Infinity) return { h: adult.h, w: adult.w, frac: 1, assumed: false };
  const years = ASSUMPTIONS.yearsToAdult[sp.growth];
  if (!years) return null; // sin ritmo de crecimiento no inventamos un tamaño intermedio
  const frac = Math.min(1, stage.years / years);
  const h0 = Math.min(ASSUMPTIONS.seedlingHeight, adult.h);
  const w0 = Math.min(ASSUMPTIONS.seedlingWidth, adult.w);
  return { h: h0 + (adult.h - h0) * frac, w: w0 + (adult.w - w0) * frac, frac, assumed: true };
}

export function yearsToAdult(sp) {
  if (!sp || sp.lifecycle === 'anual') return null;
  return ASSUMPTIONS.yearsToAdult[sp.growth] || null;
}

// Año aproximado en que la copa alcanza un radio dado (para "cuándo habrá sombra").
export function yearWhenRadius(sp, radius) {
  const adult = adultSize(sp);
  const years = yearsToAdult(sp);
  if (!adult || !years) return null;
  const r0 = Math.min(ASSUMPTIONS.seedlingWidth, adult.w) / 2;
  const rA = adult.w / 2;
  if (radius <= r0) return 0;
  if (radius > rA) return null;
  return Math.ceil(((radius - r0) / (rA - r0)) * years);
}
