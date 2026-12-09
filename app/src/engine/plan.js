// Plan útil: tres primeras acciones y lo que puede esperar.
import { recommend, planChecks, speciesOf } from './recommend.js';

const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString('es-ES');

export function firstActions(design) {
  const focusEl = design.elements.find((e) => e.id === design.focusId) || design.elements.find((e) => e.kind === 'plant');
  if (!focusEl) {
    return {
      actions: [
        { title: 'Marca en el plano lo que ya hay', text: 'Plantas, muros o árboles que den sombra, el punto de agua y el lado por donde entra el viento.' },
        { title: 'Elige una planta para empezar', text: 'Una que ya tengas o que quieras poner. Con ella calculamos qué va cerca y qué no.' },
        { title: 'Observa la luz un día entero', text: 'Anota qué rincones tienen sol por la mañana, al mediodía y por la tarde. Lo puedes indicar en cada punto.' },
      ],
      later: [],
      focus: null,
    };
  }
  const rec = recommend(design, focusEl.id, 'hoy');
  const A = rec.A;
  const where = `a ${fmt(focusEl.x)} m del borde oeste y ${fmt(focusEl.y)} m del borde sur`;
  const actions = [];

  if (rec.insufficient) {
    actions.push({ title: `Antes de plantar ${A.name.toLowerCase()}: consigue sus datos`, text: `No tenemos datos verificados. Averigua: ${rec.observe.join(' ')}`, kind: 'sin_base' });
  } else {
    const hard = rec.evalFocus.issues.filter((i) => !i.soft);
    const soft = rec.evalFocus.issues.filter((i) => i.soft);
    if (hard.length) {
      actions.push({ title: `Cambia de sitio ${A.name.toLowerCase()} o corrige su lugar`, text: `${hard.map((i) => i.text).join(' ')} ${rec.evalFocus.better ? rec.evalFocus.better.text : ''}`.trim(), kind: 'inferida' });
    } else if (soft.length && rec.evalFocus.better) {
      actions.push({ title: `Mejor, planta ${A.name.toLowerCase()} un poco más allá`, text: `${soft.map((i) => i.text).join(' ')} ${rec.evalFocus.better.text}`, kind: 'inferida' });
    } else {
      const rAd = rec.A.width ? (rec.A.width.min + rec.A.width.max) / 4 : null;
      actions.push({
        title: `Planta ${A.name.toLowerCase()} en su sitio`,
        text: `Está ${where}. ${rAd ? `Deja libre alrededor un círculo de unos ${fmt(rAd)} m de radio: es su copa adulta aproximada.` : ''} ${soft.map((i) => i.text).join(' ')} ${A.drainage === 'buena' ? 'La fuente pide buen drenaje: comprueba que ahí no se encharca el agua tras regar o llover.' : ''}`.replace(/\s+/g, ' ').trim(),
        kind: 'inferida',
      });
    }
  }

  const now = rec.groups.cerca.filter((r) => r.placement && r.placement.when === 'ahora').slice(0, 3);
  if (now.length) {
    actions.push({
      title: 'Siembra a su lado lo que funciona hoy',
      text: now.map((r) => `${r.species.name}: ${r.placement.text.charAt(0).toLowerCase()}${r.placement.text.slice(1)}`).join(' · '),
      kind: now.some((r) => r.reasons.some((x) => x.kind === 'documentada')) ? 'documentada' : 'inferida',
    });
  } else if (!rec.insufficient) {
    actions.push({ title: 'No hay vecinos claros para hoy', text: 'Con los datos que tenemos, nada encaja junto a esta planta en tu parcela ahora. Revisa sombras y viento o prueba otro punto.', kind: 'inferida' });
  }

  const windIssue = rec.evalFocus?.issues?.some((i) => i.factor === 'Viento');
  if (windIssue) {
    actions.push({ title: 'Protege del viento antes de que crezca', text: 'Pon un cortavientos (malla, piedra seca o plantas resistentes) en el lado por donde entra el viento.', kind: 'inferida' });
  } else {
    actions.push({ title: 'Cubre el suelo', text: 'Cubre la tierra alrededor con restos de poda o hierba seca. Cubrir el suelo con biomasa es una práctica central de la agricultura sintrópica.', kind: 'documentada', sources: ['andrade2020'] });
  }

  // Lo que puede esperar / no hace falta comprar todavía
  const later = [];
  rec.groups.mas_tarde.slice(0, 4).forEach((r) => later.push(`${r.species.name}: ${r.placement.text}`));
  if (!rec.insufficient) {
    const blocked = rec.groups.separar.length + rec.groups.evitar.length;
    if (blocked) later.push(`${blocked} especies del catálogo no conviene ponerlas junto a ${A.name.toLowerCase()}: no las compres para este rincón.`);
    if (rec.groups.sin_base.length) later.push(`${rec.groups.sin_base.length} especies no tienen datos verificados: espera a tenerlos antes de comprarlas para este diseño.`);
  }
  later.push('Riego automático, placas solares o baterías: antes mide tu consumo y tu agua (pestaña Agua y energía).');

  const checks = planChecks(design, 'hoy');
  return { actions: actions.slice(0, 3), later, focus: focusEl, conflicts: checks.conflicts };
}

export function speciesInDesign(design) {
  const seen = new Map();
  design.elements.filter((e) => e.kind === 'plant').forEach((e) => {
    const sp = speciesOf(e, design);
    if (sp) seen.set(sp.id, sp);
  });
  return [...seen.values()];
}
