// Plano superior y perfil en SVG.
import { getSpecies } from '../data/species.js';
import { sizeAt, adultSize } from '../engine/growth.js';
import { shadowFactor, designLat, windExposedAuto, WIND_BAND, noonElevation } from '../engine/site.js';
import { speciesOf } from '../engine/recommend.js';
import { esc } from './util.js';

const PAD = 1.2;

function windBandRects(design) {
  const { width: W, depth: D } = design.plot;
  const b = WIND_BAND;
  const dirs = new Set(design.windFrom || []);
  const r = [];
  const has = (...k) => k.some((x) => dirs.has(x));
  // y en coordenadas SVG (norte arriba): ySvg = D - y
  if (has('N', 'NE', 'NO')) r.push([0, 0, W, D * b]);
  if (has('S', 'SE', 'SO')) r.push([0, D * (1 - b), W, D * b]);
  if (has('E', 'NE', 'SE')) r.push([W * (1 - b), 0, W * b, D]);
  if (has('O', 'NO', 'SO')) r.push([0, 0, W * b, D]);
  return r;
}

export function planSVG(design, stageId, opts = {}) {
  const { width: W, depth: D } = design.plot;
  const fs = Math.max(W, D) / 28;
  const k = shadowFactor(designLat(design));
  const Y = (y) => D - y;
  const parts = [];
  parts.push(`<rect x="0" y="0" width="${W}" height="${D}" class="plot" />`);
  // rejilla de 1 m (o 5 m si es grande)
  const step = Math.max(W, D) > 30 ? 5 : 1;
  for (let x = step; x < W; x += step) parts.push(`<line x1="${x}" y1="0" x2="${x}" y2="${D}" class="grid"/>`);
  for (let y = step; y < D; y += step) parts.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" class="grid"/>`);
  windBandRects(design).forEach(([x, y, w, h]) => parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="windband"/>`));

  // sombras de invierno a mediodía
  for (const el of design.elements) {
    let h; let r; let wall = false;
    if (el.kind === 'shade') { h = el.height || 2; r = (el.width || 2) / 2; wall = true; }
    else if (el.kind === 'plant') {
      const sp = speciesOf(el, design);
      const s = sizeAt(sp, stageId);
      if (!s || sp.lifecycle === 'anual') continue;
      h = s.h; r = s.w / 2;
    } else continue;
    const len = (wall ? 0.2 : r) + h * k;
    const top = Math.min(D, el.y + len);
    if (top > el.y) parts.push(`<rect x="${el.x - r}" y="${Y(top)}" width="${2 * r}" height="${top - el.y}" class="shadow"/>`);
  }

  // elementos
  for (const el of design.elements) {
    const sel = el.id === design.focusId ? ' selected' : '';
    const common = `data-id="${el.id}" class="el el-${el.kind}${sel}"`;
    if (el.kind === 'shade') {
      const w = el.width || 2;
      parts.push(`<g ${common}><rect x="${el.x - w / 2}" y="${Y(el.y) - 0.25}" width="${w}" height="0.5" class="shade-body"/><text x="${el.x}" y="${Y(el.y) + fs * 1.4}" font-size="${fs * 0.8}" class="lbl">${esc(el.label || 'Sombra')} · ${String(el.height || 2).replace('.', ',')} m</text></g>`);
    } else if (el.kind === 'water') {
      parts.push(`<g ${common}><circle cx="${el.x}" cy="${Y(el.y)}" r="${Math.max(0.4, (el.width || 1) / 2)}" class="water-body"/><text x="${el.x}" y="${Y(el.y) + fs * 0.35}" font-size="${fs}" class="ico">💧</text></g>`);
    } else if (el.kind === 'plant') {
      const sp = speciesOf(el, design);
      const s = sizeAt(sp, stageId);
      const ad = adultSize(sp);
      const r = s ? s.w / 2 : 0.4;
      const ghost = ad && stageId !== 'adulto' && sp.lifecycle !== 'anual' ? `<circle cx="${el.x}" cy="${Y(el.y)}" r="${ad.w / 2}" class="ghost"/>` : '';
      const unknown = !s ? ' unknown' : '';
      parts.push(`<g ${common}>${ghost}<circle cx="${el.x}" cy="${Y(el.y)}" r="${r}" class="crown${unknown}"/><circle cx="${el.x}" cy="${Y(el.y)}" r="${Math.max(fs * 0.9, 0.3)}" class="hit"/><text x="${el.x}" y="${Y(el.y) + fs * 0.35}" font-size="${fs}" class="ico">${sp?.icon || '❓'}</text><text x="${el.x}" y="${Y(el.y) + fs * 1.6}" font-size="${fs * 0.7}" class="lbl">${esc(sp?.name || '')}</text></g>`);
    }
  }
  // huecos sugeridos para vecinos de la planta seleccionada
  (opts.suggestions || []).forEach((sg) => {
    parts.push(`<g class="sug ${sg.later ? 'later' : ''}" data-sug="${sg.id}" data-x="${sg.x}" data-y="${sg.y}"><circle cx="${sg.x}" cy="${Y(sg.y)}" r="${fs * 0.85}" class="sug-ring"/><text x="${sg.x}" y="${Y(sg.y) + fs * 0.3}" font-size="${fs * 0.8}" class="ico">${sg.icon}</text></g>`);
  });
  // sugerencia
  if (opts.preview) {
    parts.push(`<circle cx="${opts.preview.x}" cy="${Y(opts.preview.y)}" r="${fs * 0.9}" class="preview"/>`);
  }
  // norte y escala
  parts.push(`<g class="north"><text x="${W + PAD * 0.5}" y="${-PAD * 0.2}" font-size="${fs}" text-anchor="middle">N ↑</text></g>`);
  parts.push(`<text x="0" y="${D + PAD * 0.8}" font-size="${fs * 0.75}" class="scale">${String(W).replace('.', ',')} m (oeste → este) × ${String(D).replace('.', ',')} m (sur → norte)</text>`);
  return `<svg id="planSvg" viewBox="${-PAD} ${-PAD} ${W + PAD * 2} ${D + PAD * 2}" role="img" aria-label="Plano superior de la parcela, norte arriba">${parts.join('')}</svg>`;
}

export function profileSVG(design, stageId) {
  const { depth: D } = design.plot;
  const items = [];
  let maxH = 3;
  for (const el of design.elements) {
    if (el.kind === 'shade') { items.push({ el, h: el.height || 2, w: 0.4, wall: true, label: el.label || 'Sombra' }); maxH = Math.max(maxH, el.height || 2); }
    if (el.kind === 'plant') {
      const sp = speciesOf(el, design);
      const s = sizeAt(sp, stageId);
      items.push({ el, sp, h: s ? s.h : null, w: s ? s.w : null, label: sp?.name || '?', icon: sp?.icon || '❓' });
      if (s) maxH = Math.max(maxH, s.h);
    }
  }
  const H = Math.max(maxH * 1.25 + 1, D * 0.35);
  const fs = Math.max(D, H) / 26;
  const Y = (h) => H - h;
  const parts = [`<line x1="0" y1="${H}" x2="${D}" y2="${H}" class="ground"/>`];
  const el = noonElevation(designLat(design), 'invierno');
  const t = Math.tan((el * Math.PI) / 180);
  // rayos de sol de invierno a mediodía, entrando desde el sur (izquierda)
  for (let x0 = -H / t; x0 < D; x0 += Math.max(2, D / 6)) {
    parts.push(`<line x1="${x0}" y1="0" x2="${x0 + H / t}" y2="${H}" class="ray"/>`);
  }
  for (const it of items) {
    const x = it.el.y;
    const sel = it.el.id === design.focusId ? ' selected' : '';
    if (it.wall) {
      parts.push(`<rect x="${x - 0.2}" y="${Y(it.h)}" width="0.4" height="${it.h}" class="p-wall"/><text x="${x}" y="${Y(it.h) - fs * 0.4}" font-size="${fs * 0.7}" class="lbl">${esc(it.label)}</text>`);
    } else if (it.h == null) {
      parts.push(`<text x="${x}" y="${H - fs * 0.3}" font-size="${fs}" class="ico">${it.icon}</text><text x="${x}" y="${H - fs * 1.6}" font-size="${fs * 0.65}" class="lbl">${esc(it.label)}: altura sin datos</text>`);
    } else {
      const crownH = Math.max(0.3, it.h * 0.55);
      parts.push(`<g class="p-plant${sel}"><line x1="${x}" y1="${H}" x2="${x}" y2="${Y(it.h - crownH / 2)}" class="trunk"/><ellipse cx="${x}" cy="${Y(it.h - crownH / 2)}" rx="${Math.max(0.2, it.w / 2)}" ry="${crownH / 2}" class="p-crown"/><text x="${x}" y="${Y(it.h) - fs * 0.4}" font-size="${fs * 0.7}" class="lbl">${esc(it.label)} ≈${String(Math.round(it.h * 10) / 10).replace('.', ',')} m</text></g>`);
    }
  }
  parts.push(`<text x="0" y="${H + fs * 1.3}" font-size="${fs * 0.7}" class="scale">Sur ← ${String(D).replace('.', ',')} m → Norte · rayos: sol a mediodía en invierno (${Math.round(el)}°)</text>`);
  return `<svg viewBox="-0.5 -0.5 ${D + 1} ${H + fs * 2}" class="profile" role="img" aria-label="Perfil de sur a norte">${parts.join('')}</svg>`;
}
