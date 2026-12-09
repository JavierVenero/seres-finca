import './styles.css';
import { SOURCES } from './data/sources.js';
import { searchSpecies, getSpecies, customSpecies, LIGHT_LABEL, WATER_LABEL, GROWTH_LABEL, SPECIES } from './data/species.js';
import { STAGES, sizeAt, adultSize, ASSUMPTIONS, yearsToAdult } from './engine/growth.js';
import { inCanarias, EXPOSURE_LABEL, WIND_DIRS, WIND_BAND } from './engine/site.js';
import { recommend, speciesOf, planChecks, DIR_LABEL, evaluateElement, missingData } from './engine/recommend.js';
import { firstActions, speciesInDesign } from './engine/plan.js';
import { newDesign, sampleDesigns, listDesigns, saveDesign, loadDesign, deleteDesign, exportJSON, importJSON, uid, lastDesignId, setLast } from './store.js';
import { exampleFarm, EXAMPLE_ID } from './example.js';
import { savePhotoFile, deleteBlob, forgetURL, hydrate, friendlyError } from './photos.js';
import { buildBackup, parseBackup, restoreBackup } from './backup.js';
import { isoDate, addDays, liveElements, tparse, tkey, placeName, OBS_TAGS, ACTION_LABEL } from './journal.js';
import { fincaHTML, placeHTML, compareHTML, diaryHTML, noteSheetHTML, coverSheetHTML, photoViewHTML, masHTML } from './ui/farm.js';
import { fetchForecast } from './meteo.js';
import { planSVG, profileSVG } from './ui/svg.js';
import { esc, fmt, timeLabel, download, srcLink } from './ui/util.js';
import { energyView, bindEnergy } from './ui/energy.js';
import { applyDerived, fetchElevation, elevationUrl, MEDIANIAS } from './engine/locate.js';

const ISLANDS = {
  'Gran Canaria': [27.96, -15.6], Tenerife: [28.29, -16.52], 'La Palma': [28.68, -17.86], 'La Gomera': [28.1, -17.23],
  'El Hierro': [27.74, -18.02], Fuerteventura: [28.4, -14.0], Lanzarote: [29.04, -13.63], 'La Graciosa': [29.25, -13.5],
};

const S = {
  design: null,
  tab: 'finca',
  place: null, // {type,id} en la pestaña «lugar»
  compare: null, // {t, a, b}
  diaryF: {}, // filtro del diario
  note: null, // hoja «Anotar algo»
  noteFiles: [], // {file, url}
  coverFor: null, // lugar al que se elige portada
  photoView: null,
  mode: 'hoy', // hoy | ysi | antes (en Diseño)
  antesDate: null,
  trialOf: null, // {design, dirty} mientras se prueba «¿Y si…?»
  dirty: false,
  sheet: null, // {type:'species', target:'add'|'focus'}
  openReason: new Set(),
  msg: null,
  geo: null, // {state, text}
};

const $ = (sel, root = document) => root.querySelector(sel);
// Vista viva del diseño: sin elementos quitados (o como era en la fecha de «Antes»).
const V = () => ({ ...S.design, elements: liveElements(S.design, S.mode === 'antes' ? S.antesDate : null) });
const R = () => (S.trialOf ? { ...S.trialOf.design, elements: liveElements(S.trialOf.design) } : V());
const app = () => $('#app');

function setMsg(text, kind = 'info') {
  S.msg = { text, kind, at: Date.now() };
  const box = $('#toast');
  if (box) {
    box.textContent = text;
    box.className = 'toast show ' + kind;
    clearTimeout(setMsg.t);
    setMsg.t = setTimeout(() => box.classList.remove('show'), 3500);
  }
}

function touch() {
  S.dirty = true;
  if (S.design) S.design.updatedAt = Date.now();
}

// ---------- Render raíz ----------
const NAV = [['finca', 'Mi finca', '🏡'], ['diseno', 'Diseño', '🌳'], ['diario', 'Diario', '📔'], ['plan', 'Plan', '✅'], ['mas', 'Más', '☰']];
const NAV_OF = { lugar: 'finca', comparar: 'finca', parcela: 'mas', energia: 'mas' };

function render() {
  if (!S.design) { renderHome(); hydrate(app()); return; }
  const d = S.design;
  const trial = !!S.trialOf;
  const navOn = NAV_OF[S.tab] || S.tab;
  app().innerHTML = `
    <header class="top">
      <div class="top-row">
        <button class="link" data-act="home" aria-label="Mis fincas">☰</button>
        <input class="name" id="designName" value="${esc(d.name)}" aria-label="Nombre de la finca" ${trial ? 'disabled' : ''}/>
        ${trial ? '<span class="trial-pill">Modo prueba</span>' : `<button class="btn small ${S.dirty ? 'primary' : ''}" data-act="save" id="saveBtn">${S.dirty ? 'Guardar' : 'Guardado'}</button>`}
      </div>
      ${d.isSample ? '<div class="sample-banner">EJEMPLO FICTICIO · no es una parcela real. Puedes tocarlo todo; para conservarlo se guardará como copia tuya.</div>' : ''}
      <div class="status-row"><span id="netState">${navigator.onLine ? '' : '⚠ Sin conexión · trabajas con lo guardado'}</span>${trial ? '<span>Nada de esta prueba se guarda</span>' : d.savedAt ? `<span>Guardado: ${timeLabel(d.savedAt)}</span>` : '<span>Sin guardar</span>'}</div>
    </header>
    <main id="view">${viewHTML()}</main>
    ${!trial && !S.note && !S.sheet && ['finca', 'lugar', 'diario', 'diseno', 'plan', 'comparar'].includes(S.tab) ? '<button class="fab" data-act="noteOpen" id="fab">✎ Anotar algo</button>' : ''}
    <nav class="tabs">
      ${NAV.map(([id, l, ic]) => `<button data-tab="${id}" class="${navOn === id ? 'on' : ''}"><span aria-hidden="true">${ic}</span>${l}</button>`).join('')}
    </nav>
    ${S.sheet ? sheetHTML() : ''}
    ${S.note ? noteSheetHTML(R(), S.note, S.noteFiles.map((f) => f.url)) : ''}
    ${S.coverFor ? coverSheetHTML(R(), S.coverFor) : ''}
    ${S.photoView ? photoViewHTML(R(), S.photoView) : ''}
    <div id="toast" class="toast"></div>`;
  bind();
  hydrate(app());
  if (S.tab === 'mas') storageInfo();
}

async function storageInfo() {
  const box = $('#storageInfo');
  if (!box) return;
  try {
    const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
    const persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false;
    const mb = (x) => (x / 1048576).toLocaleString('es-ES', { maximumFractionDigits: 1 });
    box.textContent = est ? `Espacio usado por la app: ${mb(est.usage || 0)} MB de ${mb(est.quota || 0)} MB disponibles para este navegador.${persisted ? ' El navegador ha aceptado no borrar estos datos por su cuenta.' : ''}` : 'Este navegador no informa del espacio disponible.';
  } catch {
    box.textContent = 'Este navegador no informa del espacio disponible.';
  }
}

function viewHTML() {
  if (S.tab === 'finca') return fincaHTML(R());
  if (S.tab === 'lugar') return placeHTML(R(), S.place);
  if (S.tab === 'comparar') return compareHTML(R(), S.compare);
  if (S.tab === 'diario') return diaryHTML(R(), S.diaryF);
  if (S.tab === 'mas') return masHTML(S.design);
  if (S.tab === 'parcela') return '<div class="place-top"><button class="link" data-tab="mas">← Más</button></div>' + parcelaHTML();
  if (S.tab === 'diseno') return disenoHTML();
  if (S.tab === 'plan') return planHTML();
  if (S.tab === 'energia') return '<div class="place-top"><button class="link" data-tab="mas">← Más</button></div>' + energyView(R());
  return '';
}

// ---------- Mis fincas ----------
function renderHome() {
  const saved = listDesigns();
  app().innerHTML = `
    <main class="home">
      <h1 class="brand">Finca Viva <small>beta · diseño sintrópico y diario de tu finca</small></h1>
      <p class="scope">Datos pensados para <strong>Canarias</strong>. Fuera de Canarias puedes diseñar y llevar el diario, pero los consejos no están validados.</p>
      <button class="btn primary big" data-act="new">Nueva finca</button>
      <div class="card">
        <h2>Mis fincas</h2>
        ${saved.length ? saved.map((x) => `<div class="saved"><button class="link" data-act="open" data-id="${x.id}">${x.cover ? `<img data-photo="${esc(x.cover)}" class="mini" alt="">` : '🏡'} ${esc(x.name)}${x.isExample ? ' <em class="badge sin_base">ficticia</em>' : ''}</button><span class="muted small">${timeLabel(x.savedAt)}</span><button class="link danger" data-act="del" data-id="${x.id}" aria-label="Borrar ${esc(x.name)}">Borrar</button></div>`).join('') : '<p class="muted">Aún no hay ninguna. Se guardan solo en este dispositivo.</p>'}
        ${saved.some((x) => x.id === EXAMPLE_ID) ? '' : '<button class="btn small" data-act="example">Abrir la finca de ejemplo</button>'}
        <label class="btn ghost">Restaurar copia de seguridad o diseño (.json)<input type="file" accept="application/json,.json" id="importFile" hidden></label>
      </div>
      <div class="card">
        <h2>Comparar dos terrenos</h2>
        <p class="muted">Dos parcelas ficticias con el mismo limonero: verás que el consejo cambia según el terreno.</p>
        <button class="btn" data-act="sample" data-id="sample_a">Ejemplo A · ladera abierta con viento</button>
        <button class="btn" data-act="sample" data-id="sample_b">Ejemplo B · rincón tras un muro</button>
      </div>
      <p class="muted small">Sin cuentas, sin analítica. Tus datos y tus fotos se quedan en este navegador salvo que tú pidas la previsión del tiempo (te avisamos antes).</p>
    </main>
    <div id="toast" class="toast"></div>`;
  app().querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', onAct));
  $('#importFile')?.addEventListener('change', onImport);
}

// ---------- 1. Parcela ----------
function parcelaHTML() {
  const d = S.design;
  const loc = d.location || { mode: 'none' };
  let locText = 'Sin ubicación. No es obligatoria: sin ella usamos la latitud media de Canarias para calcular sombras.';
  if (loc.mode === 'gps') locText = `Ubicación del móvil: ${fmt(loc.lat, 5)}, ${fmt(loc.lon, 5)} · precisión ±${Math.round(loc.accuracy || 0)} m según el móvil${loc.island ? ` · ${esc(loc.island)}` : ''}.`;
  if (loc.mode === 'manual') locText = `Ubicación manual: ${esc(loc.island || '')}${loc.lat != null ? ` · ${fmt(loc.lat, 5)}, ${fmt(loc.lon, 5)}` : ''}${loc.approx ? ' (centro aproximado de la isla: no sirve para deducir vertiente ni altitud)' : ''}`;
  const outside = loc.lat != null && !inCanarias(loc.lat, loc.lon);
  const site = { vertiente: 'nose', zona: 'nose', altitud: null, ...(d.site || {}) };
  const canAskElevation = loc.lat != null && !loc.approx && !d.isSample;
  const locked = !!loc.fixedAt && !S.unlockLoc;
  return `
  <section class="card">
    <h2>¿Dónde está?</h2>
    <p class="muted">Recomendado: la posición decide qué datos regionales se aplican. No sale de tu móvil salvo que tú pidas la altitud o la previsión del tiempo (te decimos antes qué se envía).</p>
    ${locked ? `<p class="note good" id="lockedLoc">📌 Ubicación de esta finca fijada el ${timeLabel(loc.fixedAt)}. Se guarda con el diseño y no se vuelve a pedir al móvil.</p>
      <button class="btn small" data-act="unlockLoc">Cambiar la ubicación de esta finca</button>` : `<button class="btn" data-act="geo">📍 Fijar la ubicación con mi móvil</button>
    <p class="muted small">Hazlo una sola vez, de pie en tu finca y al aire libre. Queda guardada con el diseño; abrir la app en otro sitio no la cambia. Te diremos la precisión que da el móvil; con ella deducimos isla, vertiente, altitud y zona, y la latitud para calcular las sombras.</p>`}
    ${S.geo ? `<p class="note ${S.geo.state}" id="geoMsg">${esc(S.geo.text)}</p>` : ''}
    ${locked ? '' : `<label>O elige isla
      <select id="island"><option value="">—</option>${Object.keys(ISLANDS).map((i) => `<option ${loc.island === i ? 'selected' : ''}>${i}</option>`).join('')}</select>
    </label>
    <details><summary>Escribir coordenadas a mano</summary>
      <div class="row2"><label>Latitud<input id="lat" inputmode="decimal" value="${loc.lat ?? ''}"></label><label>Longitud<input id="lon" inputmode="decimal" value="${loc.lon ?? ''}"></label></div>
      <button class="btn small" data-act="setCoords">Usar estas coordenadas</button>
    </details>`}
    <p class="note" id="locText">${locText}</p>
    ${outside ? '<p class="note warn" id="outsideWarn">Fuera de Canarias: esta beta no tiene datos validados para tu zona. Puedes seguir, pero toma los consejos como orientación sin validar.</p>' : ''}
    <div class="row2">
      <label>Vertiente de la isla<select id="vertiente">${[['nose', 'No lo sé'], ['norte', 'Norte'], ['sur', 'Sur'], ['este', 'Este'], ['oeste', 'Oeste']].map(([v, l]) => `<option value="${v}" ${site.vertiente === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Zona<select id="zona">${[['nose', 'No lo sé'], ['costa', 'Costa (zona baja)'], ['medianias', 'Medianías'], ['cumbre', 'Cumbre']].map(([v, l]) => `<option value="${v}" ${site.zona === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div>
    ${originNote(d)}
    <label>Altitud aproximada (m, opcional)<input id="altitud" type="number" min="0" max="3800" step="10" value="${site.altitud ?? ''}" placeholder="Si no la sabes, déjalo vacío"></label>
    ${canAskElevation && !navigator.onLine ? '<p class="note warn" id="needsNet-elev">Consultar la altitud del terreno necesita conexión. Escríbela a mano o vuelve a esta pantalla cuando tengas cobertura.</p>' : ''}
    ${canAskElevation && navigator.onLine ? `<button class="btn small" data-act="elevation">⛰ Consultar la altitud del terreno</button>
      <p class="muted small">Envía tus coordenadas redondeadas a unos 100 m (${fmt(loc.lat, 3)}, ${fmt(loc.lon, 3)}) a ${srcLink('copernicusDem')}. Da la altitud media de una celda de 90 m.</p>` : ''}
    <p class="muted small">Con esto aplicamos los consejos de fuentes canarias (Cabildos, ICIA, Gobierno de Canarias) que dependen del lugar, por ejemplo para mango, papayo o aguacatero.</p>
    <label>¿Hiela alguna vez en tu parcela?
      <select id="frost"><option value="nose" ${d.frost === 'nose' ? 'selected' : ''}>No lo sé</option><option value="no" ${d.frost === 'no' ? 'selected' : ''}>No</option><option value="si" ${d.frost === 'si' ? 'selected' : ''}>Sí</option></select>
    </label>
  </section>

  <section class="card">
    <h2>Medidas y orientación</h2>
    <p class="muted">El plano se dibuja con el <strong>norte arriba</strong>. Si tu parcela está girada, mide el rectángulo que la contiene. Bastan medidas a pasos (un paso ≈ 0,7–0,8 m).</p>
    <div class="row2">
      <label>Ancho, de oeste a este (m)<input id="pw" type="number" min="2" max="200" step="0.5" value="${d.plot.width}"></label>
      <label>Fondo, de sur a norte (m)<input id="pd" type="number" min="2" max="200" step="0.5" value="${d.plot.depth}"></label>
    </div>
  </section>

  <section class="card">
    <h2>¿De dónde entra el viento fuerte?</h2>
    <p class="muted">Marca uno o varios. Pintamos como expuesta una franja del ${WIND_BAND * 100} % junto a ese borde (supuesto de la app; corrígelo en cada punto si tu experiencia dice otra cosa).</p>
    <div class="chips">${WIND_DIRS.map((w) => `<button class="chip ${d.windFrom.includes(w) ? 'on' : ''}" data-wind="${w}">${w}</button>`).join('')}</div>
  </section>

  <section class="card">
    <h2>¿Qué hay ya?</h2>
    <p class="muted">Plantas que ya tienes o quieres poner, lo que da sombra y el agua. Luego podrás moverlo en el plano.</p>
    <div class="row3">
      <button class="btn" data-act="addPlant">+ Planta</button>
      <button class="btn" data-act="addShade">+ Sombra</button>
      <button class="btn" data-act="addWater">+ Agua</button>
    </div>
    <ul class="elist">${liveElements(d).map(elementRow).join('') || '<li class="muted">Nada todavía.</li>'}</ul>
    <p class="muted small">Identificar por foto no está en esta beta: no hemos encontrado una fuente autorizada que funcione sin clave y sin enviar tu foto a un tercero. Usa el buscador.</p>
  </section>
  <button class="btn primary big" data-tab="diseno">Ver el diseño →</button>`;
}

const ORIGIN = { posicion: 'estimada por tu posición', altitud: `estimada por la altitud (medianías ${MEDIANIAS.min}–${MEDIANIAS.max} m)`, gps: 'del GPS del móvil', dem: 'del modelo de terreno', manual: 'indicada por ti' };
function originNote(d) {
  const src = (d.site && d.site.src) || {};
  const parts = [];
  if (src.vertiente) parts.push(`Vertiente ${ORIGIN[src.vertiente]}${src.vertiente === 'posicion' ? ' ' + srcLink('wikiCumbres') : ''}.`);
  if (d.derived && d.derived.vertienteText && src.vertiente !== 'manual') parts.push(esc(d.derived.vertienteText));
  if (src.altitud) parts.push(`Altitud ${ORIGIN[src.altitud]}${src.altitud === 'gps' && d.location?.altAccuracy != null ? ` (±${Math.round(d.location.altAccuracy)} m)` : ''}${src.altitud === 'gps' ? '; la del GPS suele ser menos fiable que la horizontal' : ''}.`);
  if (src.zona) parts.push(`Zona ${ORIGIN[src.zona]}${src.zona === 'altitud' ? ' ' + srcLink('wikiMedianias') : ''}.`);
  return parts.length ? `<p class="note" id="derivedNote">${parts.join(' ')} Puedes cambiar cualquier valor a mano.</p>` : '';
}

function elementRow(el) {
  if (el.kind === 'plant') {
    const sp = speciesOf(el, S.design);
    return `<li><span>${sp?.icon || '❓'} ${esc(sp?.name || '?')}${sp?.unverified ? ' <em class="badge sin_base">sin datos</em>' : ''}</span><button class="link" data-act="focus" data-id="${el.id}">Diseñar con esta</button></li>`;
  }
  if (el.kind === 'shade') return `<li><span>▮ ${esc(el.label || 'Sombra')} · ${fmt(el.height)} m alto</span><button class="link" data-act="select" data-id="${el.id}">Editar</button></li>`;
  return `<li><span>💧 ${esc(el.label || 'Agua')}</span><button class="link" data-act="select" data-id="${el.id}">Editar</button></li>`;
}

// ---------- 2. Diseño ----------
function modeBarHTML() {
  const modes = [['hoy', 'Hoy'], ['ysi', '¿Y si…?'], ['antes', 'Antes']];
  let extra = '';
  if (S.mode === 'ysi') extra = `<div class="note trial" id="trialBanner"><strong>Modo prueba.</strong> Mueve, añade o quita lo que quieras: el plan real y el diario no cambian. Si sales de Diseño, la prueba se descarta.
    <div class="row2"><button class="btn small" data-act="trialDiscard">Descartar prueba</button><button class="btn small primary" data-act="trialApply">Aplicar al plan real</button></div></div>`;
  if (S.mode === 'antes') extra = `<div class="note" id="antesBanner"><label>Ver el plano como estaba el<input type="date" id="antesDate" value="${S.antesDate}" max="${isoDate()}"></label>
    <span class="small">Según las fechas en que añadiste o quitaste cada elemento. Lo que no tiene fecha se muestra siempre. Solo lectura.</span></div>`;
  return `<div class="seg modebar" role="tablist" aria-label="Modo">${modes.map(([id, l]) => `<button data-mode="${id}" class="${S.mode === id ? 'on' : ''}" role="tab" aria-selected="${S.mode === id}">${l}</button>`).join('')}</div>${extra}`;
}

function disenoHTML() {
  const d = V();
  const antes = S.mode === 'antes';
  const focus = antes ? null : d.elements.find((e) => e.id === d.focusId);
  const stage = d.stage || 'hoy';
  const rec = focus && focus.kind === 'plant' ? recommend(d, focus.id, stage) : null;
  const preview = S.preview;
  return `${modeBarHTML()}
  <div class="stagebar" role="tablist" aria-label="Etapa">
    ${STAGES.map((s) => `<button data-stage="${s.id}" class="${stage === s.id ? 'on' : ''}" role="tab" aria-selected="${stage === s.id}">${s.label}</button>`).join('')}
  </div>
  <p class="muted small">Plano: norte arriba. Sombra gris = sombra a mediodía en invierno en esta etapa. Círculo punteado = copa adulta. ${d.windFrom.length ? 'Franja rayada = zona expuesta al viento.' : ''} Arrastra un elemento para moverlo; el consejo se recalcula al soltarlo.</p>
  ${rec ? summaryHTML(rec, stage) : ''}
  <div class="planwrap" id="planWrap">${planSVG(d, stage, { preview, suggestions: suggestionsOf(rec) })}</div>
  ${rec && !rec.insufficient ? '<p class="muted small">Círculos naranjas en el plano: huecos sugeridos para vecinos (discontinuo = más adelante). Tócalos para plantarlos ahí.</p>' : ''}
  ${antes ? '' : focus ? focusPanel(focus) : '<p class="note">Toca una planta del plano o añade una con el botón de abajo.</p>'}
  ${antes ? '' : '<div class="row3"><button class="btn" data-act="addPlant">+ Planta</button><button class="btn" data-act="addShade">+ Sombra</button><button class="btn" data-act="addWater">+ Agua</button></div>'}
  <details class="card" ${S.profileOpen === false ? '' : 'open'} id="profileBox"><summary><strong>Perfil (de sur a norte)</strong></summary>${profileSVG(d, stage)}
    <p class="muted small">Tamaños intermedios: ${Object.entries(ASSUMPTIONS.yearsToAdult).map(([k, v]) => `${GROWTH_LABEL[k].toLowerCase()} ≈ ${v} años hasta adulto`).join(', ')}; plantón de ${fmt(ASSUMPTIONS.seedlingHeight)} m. Son <strong>supuestos de la app</strong>, no datos de fuente. Los tamaños adultos sí vienen de la fuente.</p>
  </details>
  ${rec ? recHTML(rec, stage) : ''}
  ${legendHTML()}`;
}

function suggestionsOf(rec) {
  if (!rec || rec.insufficient) return [];
  const now = rec.groups.cerca.filter((r) => r.placement && r.placement.x != null).slice(0, 5);
  const later = rec.groups.mas_tarde.filter((r) => r.placement && r.placement.x != null).slice(0, 2);
  const out = [];
  [...now.map((r) => ({ r, later: false })), ...later.map((r) => ({ r, later: true }))].forEach(({ r, later: l }) => {
    // no dibujar dos sugerencias encima una de otra
    if (out.some((o) => Math.hypot(o.x - r.placement.x, o.y - r.placement.y) < 0.9)) return;
    out.push({ id: r.species.id, icon: r.species.icon, x: r.placement.x, y: r.placement.y, later: l });
  });
  return out;
}

function summaryHTML(rec, stage) {
  const A = rec.A;
  const st = STAGES.find((s) => s.id === stage).label.toLowerCase();
  if (rec.insufficient) return `<p class="summary unknown" id="summary">${A.icon} <strong>${esc(A.name)}</strong> · ${st}: no hay base para aconsejar (faltan datos). Te decimos qué observar abajo.</p>`;
  const ev = rec.evalFocus;
  const site = ev.issues.some((i) => !i.soft) ? 'este sitio no le conviene' : ev.issues.length ? 'sitio aceptable con reparos' : 'buen sitio';
  const g = rec.groups;
  return `<p class="summary ${ev.issues.length ? 'bad' : 'good'}" id="summary">${A.icon} <strong>${esc(A.name)}</strong> · ${st}: ${site}. ${g.cerca.length} vecinos posibles, ${g.mas_tarde.length} para más adelante, ${g.separar.length + g.evitar.length} a separar, ${g.sin_base.length} sin base.</p>`;
}

function focusPanel(el) {
  const d = S.design;
  if (el.kind !== 'plant') {
    return `<section class="card" id="focusPanel">
      <h3>${el.kind === 'shade' ? '▮ ' + esc(el.label || 'Sombra') : '💧 ' + esc(el.label || 'Agua')}</h3>
      <label>Nombre<input id="elLabel" value="${esc(el.label || '')}"></label>
      ${el.kind === 'shade' ? `<div class="row2"><label>Altura (m)<input id="elH" type="number" step="0.5" min="0.5" value="${el.height}"></label><label>Anchura (m)<input id="elW" type="number" step="0.5" min="0.5" value="${el.width}"></label></div>` : ''}
      ${moveControls(el)}
      <button class="link danger" data-act="remove" data-id="${el.id}">Quitar del plano</button>
    </section>`;
  }
  const sp = speciesOf(el, S.design);
  const obs = el.obs ? Object.entries(el.obs).map(([f, jid]) => {
    const j = (S.design.journal || []).find((x) => x.id === jid);
    return j ? `${f === 'exposure' ? 'La luz' : 'El viento'} de este punto viene de tu observación del ${new Date(j.date + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}${j.note ? ` («${esc(j.note)}»)` : ''}, no del cálculo.` : '';
  }).filter(Boolean).join(' ') : '';
  return `<section class="card" id="focusPanel">
    <h3>${sp.icon} ${esc(sp.name)} <span class="muted small">${esc(sp.sci || '')}</span></h3>
    ${S.trialOf ? '' : `<button class="link" data-act="openPlace" data-t="el:${el.id}">Ficha, fotos y diario de este ser →</button>`}
    ${obs ? `<p class="note good small" id="obsApplied">${obs}</p>` : ''}
    ${moveControls(el)}
    <div class="row2">
      <label>Luz en este punto<select id="exposure">${Object.entries(EXPOSURE_LABEL).map(([k, v]) => `<option value="${k}" ${(el.exposure || 'auto') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Viento aquí<select id="windSel"><option value="auto" ${(el.wind || 'auto') === 'auto' ? 'selected' : ''}>Según la parcela</option><option value="expuesto" ${el.wind === 'expuesto' ? 'selected' : ''}>Expuesto</option><option value="resguardado" ${el.wind === 'resguardado' ? 'selected' : ''}>Resguardado</option></select></label>
    </div>
    <button class="link danger" data-act="remove" data-id="${el.id}">Quitar del plano</button>
  </section>`;
}

function moveControls(el) {
  return `<div class="move"><span>Posición: <strong id="posTxt">${fmt(el.x)} m</strong> desde el oeste, <strong>${fmt(el.y)} m</strong> desde el sur</span>
    <div class="pad"><button data-move="0,1" aria-label="Mover al norte">↑</button><button data-move="-1,0" aria-label="Mover al oeste">←</button><button data-move="1,0" aria-label="Mover al este">→</button><button data-move="0,-1" aria-label="Mover al sur">↓</button></div></div>`;
}

const KIND_LABEL = { documentada: 'Documentado', inferida: 'Inferido', sin_base: 'Sin base' };

function reasonHTML(r) {
  const src = (r.sources || []).filter(Boolean).map((x) => srcLink(x)).join(' ');
  return `<li><em class="badge ${r.kind}">${KIND_LABEL[r.kind]}</em> ${r.factor ? `<strong>${esc(r.factor)}:</strong> ` : ''}${esc(r.text)} ${src ? `<span class="src">${src}</span>` : ''}</li>`;
}

const withSpUrls = (reasons) => reasons;

function speciesSourceLine(sp) {
  if (!sp.source) return '';
  const s = SOURCES[sp.source.id];
  const can = sp.regions?.canarias;
  const canTxt = can?.validated
    ? `<em class="badge canarias">Con fuente canaria</em> ${(can.sources || []).map((x) => srcLink(x)).join(' ')}`
    : 'Sin fuente canaria todavía.';
  return `Datos generales: ${srcLink(sp.source)} (${esc(s.region)}). ${canTxt}`;
}

function recHTML(rec, stage) {
  const A = rec.A;
  const ev = rec.evalFocus;
  const stageLabel = STAGES.find((s) => s.id === stage).label.toLowerCase();
  const own = [...ev.issues, ...ev.goods, ...ev.infos];
  let html = `<section class="card" id="sitePanel"><h2>Su sitio · ${stageLabel}</h2>
    ${ev.issues.length ? `<p class="verdict bad" id="siteVerdict">${ev.issues.some((i) => !i.soft) ? 'Este sitio no le conviene' : 'Sitio aceptable con reparos'}</p>` : `<p class="verdict good" id="siteVerdict">${rec.insufficient ? 'No hay base para valorar este sitio' : 'Este sitio le conviene'}</p>`}
    <ul class="reasons">${withSpUrls(own, A).map(reasonHTML).join('')}</ul>
    ${ev.better ? `<button class="btn small" data-act="moveBetter" data-x="${ev.better.x}" data-y="${ev.better.y}">Mover ${esc(A.name.toLowerCase())} a ese sitio</button>` : ''}
    ${A.source ? `<p class="muted small">${speciesSourceLine(A)}</p>` : ''}
  </section>`;
  if (rec.insufficient) {
    html += `<section class="card" id="noBasis"><h2>Qué puede ir a su lado</h2>
      <p class="verdict unknown">No hay base para recomendar vecinos de ${esc(A.name.toLowerCase())}.</p>
      <p>Nos faltan: ${rec.missing.join(', ')}. No vamos a inventarlo. Para avanzar, observa o pregunta:</p>
      <ul>${rec.observe.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
      <p class="muted small">Mientras, puedes seguir diseñando con otras plantas del plano.</p></section>`;
    return html;
  }
  const g = rec.groups;
  const groupHTML = (key, title, cls, items, open = true, limit = 8) => {
    if (!items.length) return '';
    return `<details class="card group ${cls}" ${open ? 'open' : ''} id="grp-${key}"><summary><h2>${title} <span class="count">${items.length}</span></h2></summary>
      <ul class="cands">${items.slice(0, limit).map((r) => candHTML(r, A, key)).join('')}</ul>
      ${items.length > limit ? `<p class="muted small">Y ${items.length - limit} más: ${items.slice(limit).map((r) => esc(r.species.name)).join(', ')}.</p>` : ''}</details>`;
  };
  html += groupHTML('cerca', `Puede ir cerca de ${esc(A.name.toLowerCase())}`, 'good', g.cerca);
  html += groupHTML('mas_tarde', 'Más adelante (aún no)', 'later', g.mas_tarde);
  html += groupHTML('separar', 'Conviene separar o evitar', 'bad', [...g.evitar, ...g.separar], true, 50);
  html += groupHTML('sin_base', 'No hay base para recomendar', 'unknown', g.sin_base, false, 50);
  return html;
}

function candHTML(r, A, key) {
  const B = r.species;
  const open = S.openReason.has(B.id);
  const canPlace = r.placement && r.placement.x != null && (key === 'cerca' || key === 'mas_tarde');
  const kinds = [...new Set(r.reasons.map((x) => x.kind))];
  return `<li class="cand" data-sp="${B.id}">
    <div class="cand-head"><button class="link" data-act="toggleReason" data-id="${B.id}" aria-expanded="${open}">${B.icon} <strong>${esc(B.name)}</strong></button>
      <span>${kinds.map((k) => `<em class="badge ${k}">${KIND_LABEL[k]}</em>`).join('')}</span></div>
    ${r.placement?.text ? `<p class="place">${esc(r.placement.text)}</p>` : ''}
    ${open ? `<ul class="reasons">${withSpUrls(r.reasons, A, B).map(reasonHTML).join('')}</ul>` : ''}
    ${canPlace ? `<button class="btn small" data-act="place" data-sp="${B.id}" data-x="${r.placement.x}" data-y="${r.placement.y}">${key === 'mas_tarde' ? 'Reservar su sitio en el plano' : 'Añadir al plano ahí'}</button>` : ''}
  </li>`;
}

function legendHTML() {
  return `<section class="card legend"><h3>Cómo leer los consejos</h3>
    <p><em class="badge documentada">Documentado</em> una fuente estudia esa relación entre las dos plantas (a veces en otro clima: se indica).</p>
    <p><em class="badge documentada">Canarias</em> si el motivo es «Canarias», viene de una fuente canaria (Cabildos, ICIA, Gobierno de Canarias) y depende de tu vertiente, zona o altitud.</p>
    <p><em class="badge inferida">Inferido</em> lo deducimos comparando altura, luz, agua y espacio que da la ficha de cada planta. Es razonable, no está probado para el par.</p>
    <p><em class="badge sin_base">Sin base</em> faltan datos. No inventamos: te decimos qué observar.</p><p class="muted small">Supuestos de la app: dos plantas están en estratos distintos si la adulta más baja mide 3/4 o menos de la otra; la luz que indicas en un punto vale para unos 4 m a su alrededor; las sombras se calculan a mediodía del solsticio de invierno.</p></section>`;
}

// ---------- 3. Plan ----------
function planHTML() {
  const d = R();
  const p = firstActions(d);
  const checks = planChecks(d, 'adulto');
  const sps = speciesInDesign(d);
  return `
  <section class="card" id="actions"><h2>Tus tres primeras acciones</h2>
    ${p.focus ? `<p class="muted small">Calculadas para ${esc(speciesOf(p.focus, S.design).name.toLowerCase())}, tal como está hoy en el plano.</p>` : ''}
    <ol class="actions">${p.actions.map((a) => `<li><strong>${esc(a.title)}</strong><br>${esc(a.text)} ${a.kind ? `<em class="badge ${a.kind}">${KIND_LABEL[a.kind]}</em>` : ''}${(a.sources || []).map((s) => ' ' + srcLink(s)).join('')}</li>`).join('')}</ol>
  </section>
  ${allPlantsHTML(d)}
  <section class="card" id="later"><h2>Puede esperar · no lo compres todavía</h2>
    <ul>${p.later.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
  ${checks.conflicts.length || checks.items.some((i) => i.issues.length) ? `<section class="card" id="conflicts"><h2>Avisos del plano cuando todo crezca</h2><ul>
    ${checks.conflicts.map((c) => `<li>${esc(c.text)}</li>`).join('')}
    ${checks.items.filter((i) => i.issues.length).map((i) => `<li><strong>${esc(i.species.name)}:</strong> ${i.issues.map((x) => esc(x.text)).join(' ')}</li>`).join('')}
  </ul></section>` : ''}
  <section class="card" id="saveBox"><h2>Guardar y compartir</h2>
    <p class="muted">Se guarda en este dispositivo y funciona sin conexión. Exportar crea un archivo que puedes abrir en otro móvil.</p>
    <div class="row3"><button class="btn primary" data-act="save">Guardar</button><button class="btn" data-act="export">Exportar (.json)</button><button class="btn" data-act="print">Imprimir / PDF</button></div>
  </section>
  <section class="card"><h2>Clima para planificar</h2>
    <p>La previsión sirve para decidir <em>cuándo</em> regar o plantar esta semana. Para decidir <em>qué</em> plantar cuenta el clima de muchos años en tu zona (normales climatológicas), y el microclima que observes tú.</p>
    <p>Esta beta no calcula el clima de tu parcela. Consulta ${srcLink('aemetAtlas')} y responde en Más → Terreno si hiela. La previsión de la semana está en «Mi finca».</p></section>
  <section class="card" id="fichas"><h2>Fichas de tus plantas</h2>
    ${sps.map(fichaHTML).join('') || '<p class="muted">Añade plantas al plano.</p>'}
  </section>`;
}

function allPlantsHTML(d) {
  const plants = d.elements.filter((e) => e.kind === 'plant');
  if (plants.length < 2) return '';
  const rows = plants.map((el) => {
    const ev = evaluateElement(d, el, 'hoy');
    const sp = ev.species;
    let v = ['good', 'Buen sitio'];
    if (missingData(sp).length) v = ['unknown', 'Sin base'];
    else if (ev.issues.some((i) => !i.soft)) v = ['bad', 'No le conviene'];
    else if (ev.issues.length) v = ['bad', 'Con reparos'];
    const why = ev.issues.map((i) => i.text).join(' ');
    return `<li><span>${sp.icon} <strong>${esc(sp.name)}</strong> <span class="verdict ${v[0]} small">${v[1]}</span></span>${why ? `<br><span class="small">${esc(why)}</span>` : ''}<br><button class="link" data-act="focus" data-id="${el.id}">Diseñar con esta</button></li>`;
  });
  return `<section class="card" id="allPlants"><h2>Todas tus plantas, hoy</h2><ul class="elist2">${rows.join('')}</ul>
    <p class="muted small">Las tres acciones se calculan para la planta seleccionada. Toca «Diseñar con esta» para cambiarla.</p></section>`;
}

function fichaHTML(sp) {
  if (sp.unverified) return `<div class="ficha"><h3>${sp.icon} ${esc(sp.name)}</h3><p class="verdict unknown">Sin datos verificados en esta beta.</p></div>`;
  const ad = adultSize(sp);
  const ya = yearsToAdult(sp);
  return `<div class="ficha"><h3>${sp.icon} ${esc(sp.name)} <span class="muted small">${esc(sp.sci)}</span></h3>
    <dl>
      <dt>Altura adulta</dt><dd>${sp.height ? `${fmt(sp.height.min)}–${fmt(sp.height.max)} m` : 'Sin datos'}</dd>
      <dt>Anchura de copa</dt><dd>${sp.width ? `${fmt(sp.width.min)}–${fmt(sp.width.max)} m` : 'Sin datos'}</dd>
      <dt>Luz</dt><dd>${LIGHT_LABEL[sp.light] || 'Sin datos'}</dd>
      <dt>Agua</dt><dd>${WATER_LABEL[sp.water] || 'Sin datos'}</dd>
      <dt>Crecimiento</dt><dd>${GROWTH_LABEL[sp.growth] || 'Sin datos'}${ya ? ` (≈${ya} años hasta adulto: supuesto de la app)` : ''}</dd>
      <dt>Ciclo</dt><dd>${sp.lifecycle === 'anual' ? 'Anual / ciclo corto' : 'Perenne'}</dd>
    </dl>
    <ul>${sp.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
    ${(sp.regions?.canarias?.notes || []).length ? `<h4>En Canarias</h4><ul>${sp.regions.canarias.notes.map((n) => `<li>${esc(n.text)} ${srcLink(n.source)}</li>`).join('')}</ul>` : ''}
    <p class="muted small">${speciesSourceLine(sp)}</p></div>`;
}

// ---------- Hoja de búsqueda de especies ----------
function sheetHTML() {
  const q = S.sheet.q || '';
  const res = searchSpecies(q).slice(0, 60);
  return `<div class="sheet" role="dialog" aria-label="Buscar planta"><div class="sheet-in">
    <div class="sheet-head"><strong>Buscar planta</strong><button class="link" data-act="closeSheet">Cerrar</button></div>
    <input id="spSearch" placeholder="Escribe: limonero, cafeto, papayo…" value="${esc(q)}" autocomplete="off">
    <ul class="splist">${res.map((s) => `<li><button class="link" data-act="pickSp" data-id="${s.id}">${s.icon} ${esc(s.name)} ${s.unverified ? '<em class="badge sin_base">sin datos</em>' : '<em class="badge inferida">con ficha</em>'}${s.regions?.canarias?.validated ? ' <em class="badge canarias">fuente canaria</em>' : ''}</button></li>`).join('')}</ul>
    ${q.trim() ? `<button class="btn" data-act="pickCustom">Añadir «${esc(q.trim())}» sin datos</button>` : ''}
    <p class="muted small">Las plantas «sin datos» se pueden colocar, pero no inventaremos consejos para ellas.</p>
  </div></div>`;
}

// ---------- Eventos ----------
function bind() {
  const root = app();
  root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', onAct));
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
    const to = b.dataset.tab;
    if (to !== 'diseno') { if (S.trialOf) exitTrial(false); S.mode = 'hoy'; }
    if (to === 'diario' && S.tab === 'lugar' && S.place) S.diaryF = { t: S.place };
    S.tab = to; S.preview = null; render(); window.scrollTo(0, 0);
  }));
  root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.mode;
    if (m === S.mode) return;
    if (S.trialOf) exitTrial(false);
    if (m === 'ysi') enterTrial();
    else S.mode = m;
    if (m === 'antes' && !S.antesDate) S.antesDate = addDays(isoDate(), -30);
    render();
  }));
  $('#antesDate')?.addEventListener('change', (e) => { S.antesDate = e.target.value || isoDate(); render(); });
  // hoja «Anotar algo»: guardar lo escrito antes de cada re-render
  const keepNote = () => { if (!S.note) return; S.note.note = $('#nNote')?.value ?? S.note.note; S.note.date = $('#nDate')?.value || S.note.date; };
  $('#nPlace')?.addEventListener('change', (e) => { keepNote(); S.note.target = tparse(e.target.value); S.note.obs = null; render(); });
  $('#nDate')?.addEventListener('change', (e) => {
    keepNote();
    if (!S.note.kindTouched) S.note.kind = e.target.value > isoDate() ? 'pendiente' : (S.note.action === 'observe' ? 'observado' : 'hecho');
    render();
  });
  root.querySelectorAll('[data-nact]').forEach((b) => b.addEventListener('click', () => {
    keepNote();
    const a = b.dataset.nact;
    S.note.action = S.note.action === a ? null : a;
    if (!S.note.kindTouched) S.note.kind = S.note.date > isoDate() ? 'pendiente' : (S.note.action === 'observe' ? 'observado' : 'hecho');
    render();
  }));
  root.querySelectorAll('[data-nkind]').forEach((b) => b.addEventListener('click', () => { keepNote(); S.note.kind = b.dataset.nkind; S.note.kindTouched = true; render(); }));
  root.querySelectorAll('[data-nobs]').forEach((b) => b.addEventListener('click', () => { keepNote(); S.note.obs = S.note.obs === b.dataset.nobs ? null : b.dataset.nobs; render(); }));
  $('#nFile')?.addEventListener('change', (e) => {
    keepNote();
    [...e.target.files].forEach((file) => S.noteFiles.push({ file, url: URL.createObjectURL(file) }));
    S.note.err = null;
    render();
  });
  $('#coverFile')?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const t = S.coverFor;
    const id = uid('p');
    try {
      await savePhotoFile(file, id);
    } catch (err) { setMsg(friendlyError(err), 'warn'); return; }
    S.design.photos.push({ id, takenAt: isoDate(), target: t, note: '' });
    setCover(t, id);
    S.coverFor = null;
    persist('Portada cambiada.');
  });
  $('#placeName')?.addEventListener('change', (e) => {
    const t = tparse(e.target.dataset.t);
    const o = (t.type === 'zone' ? S.design.zones : S.design.nests).find((x) => x.id === t.id);
    const v = e.target.value.trim();
    if (o && v) { o.name = v; persist('Nombre cambiado.'); }
  });
  $('#adoptEl')?.addEventListener('change', (e) => {
    const el = S.design.elements.find((x) => x.id === e.target.value);
    if (el) { el.nestId = e.target.dataset.nest; persist('Añadido a este nido.'); }
  });
  $('#elNest')?.addEventListener('change', (e) => {
    const el = S.design.elements.find((x) => x.id === e.target.dataset.el);
    if (el) { if (e.target.value) el.nestId = e.target.value; else delete el.nestId; persist('Nido cambiado.'); }
  });
  $('#dPlace')?.addEventListener('change', (e) => { S.diaryF = { ...S.diaryF, t: tparse(e.target.value) }; render(); });
  root.querySelectorAll('[data-dkind]').forEach((b) => b.addEventListener('click', () => { S.diaryF = { ...S.diaryF, kind: b.dataset.dkind || null }; render(); }));
  ['cmpA', 'cmpB'].forEach((id) => $('#' + id)?.addEventListener('change', (e) => { S.compare[id === 'cmpA' ? 'a' : 'b'] = e.target.value; render(); }));
  $('#backupFile')?.addEventListener('change', onRestore);
  root.querySelectorAll('[data-stage]').forEach((b) => b.addEventListener('click', () => { S.design.stage = b.dataset.stage; touch(); render(); }));
  root.querySelectorAll('[data-wind]').forEach((b) => b.addEventListener('click', () => {
    const w = b.dataset.wind;
    const set = new Set(S.design.windFrom);
    set.has(w) ? set.delete(w) : set.add(w);
    S.design.windFrom = WIND_DIRS.filter((x) => set.has(x));
    touch(); render();
  }));
  root.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', () => {
    const [dx, dy] = b.dataset.move.split(',').map(Number);
    const el = S.design.elements.find((e) => e.id === S.design.focusId);
    if (!el) return;
    el.x = clamp(el.x + dx * 0.5, 0, S.design.plot.width);
    el.y = clamp(el.y + dy * 0.5, 0, S.design.plot.depth);
    touch(); render();
  }));
  $('#designName')?.addEventListener('change', (e) => { S.design.name = e.target.value.trim() || 'Mi parcela'; touch(); render(); });
  const setSite = (k, v) => {
    const site = { ...(S.design.site || {}) };
    site[k] = v;
    site.src = { ...(site.src || {}), [k]: 'manual' };
    S.design.site = site;
  };
  ['vertiente', 'zona'].forEach((k) => $('#' + k)?.addEventListener('change', (e) => { setSite(k, e.target.value); touch(); render(); }));
  $('#altitud')?.addEventListener('change', (e) => {
    const v = parseFloat(String(e.target.value).replace(',', '.'));
    setSite('altitud', Number.isFinite(v) ? v : null);
    applyDerived(S.design);
    touch(); render();
  });
  $('#frost')?.addEventListener('change', (e) => { S.design.frost = e.target.value; touch(); render(); });
  $('#island')?.addEventListener('change', (e) => {
    const v = e.target.value;
    if (!v) return;
    const [lat, lon] = ISLANDS[v];
    S.design.location = { mode: 'manual', island: v, lat, lon, approx: true };
    S.design.derived = null;
    const src = (S.design.site && S.design.site.src) || {};
    if (src.vertiente === 'posicion') { delete src.vertiente; S.design.site.vertiente = 'nose'; }
    touch(); render();
  });
  ['pw', 'pd'].forEach((id) => $('#' + id)?.addEventListener('change', (e) => {
    const v = parseFloat(String(e.target.value).replace(',', '.'));
    if (!(v >= 2 && v <= 200)) { setMsg('Usa una medida entre 2 y 200 m.', 'warn'); return; }
    S.design.plot[id === 'pw' ? 'width' : 'depth'] = v;
    S.design.elements.forEach((el) => { el.x = clamp(el.x, 0, S.design.plot.width); el.y = clamp(el.y, 0, S.design.plot.depth); });
    touch(); render();
  }));
  $('#exposure')?.addEventListener('change', (e) => { focusEl().exposure = e.target.value; touch(); render(); setMsg('Consejo recalculado con la nueva luz.'); });
  $('#windSel')?.addEventListener('change', (e) => { focusEl().wind = e.target.value; touch(); render(); setMsg('Consejo recalculado con el viento indicado.'); });
  $('#elLabel')?.addEventListener('change', (e) => { focusEl().label = e.target.value; touch(); render(); });
  $('#elH')?.addEventListener('change', (e) => { focusEl().height = Math.max(0.5, parseFloat(e.target.value) || 2); touch(); render(); });
  $('#elW')?.addEventListener('change', (e) => { focusEl().width = Math.max(0.5, parseFloat(e.target.value) || 2); touch(); render(); });
  const sp = $('#spSearch');
  if (sp) {
    sp.addEventListener('input', (e) => {
      S.sheet.q = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const n = $('#spSearch'); n.focus(); n.setSelectionRange(pos, pos);
    });
    if (!S.sheet.focused) { sp.focus(); S.sheet.focused = true; }
  }
  bindPlanDrag();
  if (S.tab === 'energia') bindEnergy(S.design, () => { touch(); }, render);
}

function focusEl() {
  return S.design.elements.find((e) => e.id === S.design.focusId);
}

const clamp = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)) * 10) / 10;

// Si una planta nueva cae cerca (≤ 2,5 m) de un ser que ya está en un nido, va a ese nido. Supuesto de la app.
function nestNear(x, y) {
  let best = null;
  liveElements(S.design).forEach((e) => {
    if (!e.nestId) return;
    const dd = Math.hypot(e.x - x, e.y - y);
    if (dd <= 2.5 && (!best || dd < best.dd)) best = { dd, nestId: e.nestId };
  });
  return best ? best.nestId : undefined;
}

function bindPlanDrag() {
  const svg = $('#planSvg');
  if (!svg || S.mode === 'antes') return;
  let drag = null;
  const toPlot = (ev) => {
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x, y: S.design.plot.depth - p.y };
  };
  svg.addEventListener('pointerdown', (ev) => {
    const sg = ev.target.closest('[data-sug]');
    if (sg) {
      ev.preventDefault();
      const sp = getSpecies(sg.dataset.sug);
      S.design.elements.push({ id: uid('e'), kind: 'plant', speciesId: sp.id, x: +sg.dataset.x, y: +sg.dataset.y, exposure: 'auto', wind: 'auto', addedAt: isoDate(), nestId: nestNear(+sg.dataset.x, +sg.dataset.y) });
      touch(); setMsg(`${sp.name} plantado en el hueco sugerido.`); render();
      return;
    }
    const g = ev.target.closest('[data-id]');
    if (!g) return;
    const el = S.design.elements.find((e) => e.id === g.dataset.id);
    if (!el) return;
    ev.preventDefault();
    drag = { el, g, start: toPlot(ev), moved: false, ox: el.x, oy: el.y };
    svg.setPointerCapture(ev.pointerId);
  });
  svg.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const p = toPlot(ev);
    const dx = p.x - drag.start.x; const dy = p.y - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < 0.3) return;
    drag.moved = true;
    drag.el.x = clamp(drag.ox + dx, 0, S.design.plot.width);
    drag.el.y = clamp(drag.oy + dy, 0, S.design.plot.depth);
    drag.g.setAttribute('transform', `translate(${drag.el.x - drag.ox} ${-(drag.el.y - drag.oy)})`);
  });
  const end = () => {
    if (!drag) return;
    const { el, moved } = drag;
    drag = null;
    S.design.focusId = el.id;
    if (moved) { touch(); setMsg('Movido. Consejo recalculado.'); }
    render();
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
}

async function onAct(ev) {
  const b = ev.currentTarget;
  const act = b.dataset.act;
  const d = S.design;
  switch (act) {
    case 'home':
      if (S.trialOf) exitTrial(false);
      if (S.dirty && !S.design.isSample && !window.confirm('Tienes cambios sin guardar. ¿Salir igualmente?')) return;
      S.design = null; S.dirty = false; S.mode = 'hoy'; render(); break;
    case 'new':
      S.design = newDesign('Mi finca'); S.tab = 'finca'; S.dirty = true; S.geo = null; S.unlockLoc = false; S.mode = 'hoy'; render(); break;
    case 'example': openExample(); break;
    case 'sample': {
      S.design = structuredClone(sampleDesigns().find((x) => x.id === b.dataset.id));
      S.tab = 'diseno'; S.dirty = false; S.geo = null; render(); break;
    }
    case 'open': {
      const x = loadDesign(b.dataset.id);
      if (!x) { setMsg('No se encontró ese diseño.', 'warn'); return; }
      S.design = x; S.tab = 'finca'; S.dirty = false; S.geo = null; S.unlockLoc = false; S.mode = 'hoy'; setLast(x.id); render(); window.scrollTo(0, 0); break;
    }
    case 'del':
      if (window.confirm('¿Borrar este diseño de este dispositivo?')) { deleteDesign(b.dataset.id); render(); }
      break;
    case 'save': doSave(); break;
    case 'export':
      download(`${(d.name || 'diseno').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}.json`, exportJSON(d));
      setMsg('Archivo exportado.'); break;
    case 'print': window.print(); break;
    case 'geo': doGeo(); break;
    case 'setCoords': {
      const lat = parseFloat(String($('#lat').value).replace(',', '.'));
      const lon = parseFloat(String($('#lon').value).replace(',', '.'));
      if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) { setMsg('Coordenadas no válidas.', 'warn'); return; }
      d.location = { mode: 'manual', island: 'Coordenadas escritas a mano', lat, lon, fixedAt: Date.now() };
      S.unlockLoc = false;
      applyDerived(d);
      touch(); render(); break;
    }
    case 'elevation': doElevation(); break;
    case 'unlockLoc':
      if (window.confirm('La ubicación de una finca no cambia. ¿Seguro que quieres corregirla? Si estás en otra finca, mejor crea un diseño nuevo.')) { S.unlockLoc = true; render(); }
      break;
    case 'addPlant': S.sheet = { type: 'species', q: '' }; render(); break;
    case 'closeSheet': S.sheet = null; render(); break;
    case 'pickSp': addPlant(getSpecies(b.dataset.id)); break;
    case 'pickCustom': addPlant(null, customSpecies(S.sheet.q)); break;
    case 'addShade': addElement({ kind: 'shade', label: 'Muro', height: 2, width: 3 }); break;
    case 'addWater': addElement({ kind: 'water', label: 'Punto de agua', width: 1 }); break;
    case 'focus': d.focusId = b.dataset.id; S.tab = 'diseno'; render(); break;
    case 'select': d.focusId = b.dataset.id; S.tab = 'diseno'; render(); break;
    case 'remove':
      {
        const el = d.elements.find((e) => e.id === b.dataset.id);
        if (el) {
          const fresh = el.addedAt === isoDate() && !(d.journal || []).some((j) => j.target?.id === el.id) && !(d.photos || []).some((p) => p.target?.id === el.id);
          if (fresh) d.elements = d.elements.filter((e) => e.id !== el.id); // recién puesto hoy y sin historia: se quita sin rastro
          else el.removedAt = isoDate(); // con historia: queda en el diario y en «Antes»
        }
        d.focusId = liveElements(d).find((e) => e.kind === 'plant')?.id || null;
      }
      touch(); render(); break;
    case 'toggleReason': {
      const id = b.dataset.id;
      S.openReason.has(id) ? S.openReason.delete(id) : S.openReason.add(id);
      render(); break;
    }
    case 'place': {
      const sp = getSpecies(b.dataset.sp);
      const el = { id: uid('e'), kind: 'plant', speciesId: sp.id, x: +b.dataset.x, y: +b.dataset.y, exposure: 'auto', wind: 'auto', addedAt: isoDate(), nestId: nestNear(+b.dataset.x, +b.dataset.y) };
      d.elements.push(el);
      touch(); setMsg(`${sp.name} añadido. Sigue diseñando alrededor de la planta seleccionada.`); render(); break;
    }
    case 'forecast': doForecast(); break;
    case 'moveBetter': {
      const el = focusEl();
      el.x = +b.dataset.x; el.y = +b.dataset.y;
      touch(); render(); setMsg('Movido al sitio propuesto. Consejo recalculado.'); break;
    }
    // ----- Diario -----
    case 'noteOpen': openNote(); break;
    case 'noteClose': closeNote(); render(); break;
    case 'noteDropFile': {
      const f = S.noteFiles.splice(+b.dataset.i, 1)[0];
      if (f) URL.revokeObjectURL(f.url);
      render(); break;
    }
    case 'noteSave': await saveNote(); break;
    case 'editEntry': {
      const j = d.journal.find((x) => x.id === b.dataset.id);
      if (!j) return;
      S.note = { id: j.id, target: j.target, date: j.date, kind: j.kind, action: j.action || null, note: j.note || '', photoIds: [...(j.photoIds || [])], obs: j.obs || null };
      S.noteFiles = []; render(); break;
    }
    case 'delEntry':
      if (!window.confirm('¿Borrar esta nota? Sus fotos se conservan en el lugar.')) return;
      d.journal = d.journal.filter((x) => x.id !== b.dataset.id);
      closeNote(); persist('Nota borrada.'); break;
    case 'markDone': {
      const j = d.journal.find((x) => x.id === b.dataset.id);
      if (!j) return;
      j.kind = 'hecho'; j.date = isoDate();
      persist('Marcado como hecho hoy.'); break;
    }
    // ----- Lugares -----
    case 'openPlace': {
      const t = tparse(b.dataset.t);
      if (t.type === 'finca') { S.tab = 'finca'; S.place = null; } else { S.tab = 'lugar'; S.place = t; }
      if (S.trialOf) exitTrial(false, true);
      S.mode = 'hoy'; S.photoView = null; render(); window.scrollTo(0, 0); break;
    }
    case 'addZone': {
      const name = ($('#newZone').value || '').trim();
      if (!name) { setMsg('Escribe un nombre para la zona.', 'warn'); return; }
      d.zones.push({ id: uid('z'), name, cover: null });
      persist(`Zona «${name}» creada.`); break;
    }
    case 'addNest': {
      const name = ($('#newNest').value || '').trim();
      if (!name) { setMsg('Escribe un nombre para el nido.', 'warn'); return; }
      const n = { id: uid('n'), zoneId: b.dataset.zone || null, name, cover: null };
      d.nests.push(n);
      S.tab = 'lugar'; S.place = { type: 'nest', id: n.id };
      persist(`Nido «${name}» creado.`); break;
    }
    case 'delPlace': {
      const t = tparse(b.dataset.t);
      const what = t.type === 'zone' ? 'esta zona (sus nidos quedan sin zona)' : 'este nido (sus seres quedan sin nido)';
      if (!window.confirm(`¿Borrar ${what}? Las notas y fotos se conservan.`)) return;
      if (t.type === 'zone') { d.zones = d.zones.filter((z) => z.id !== t.id); d.nests.forEach((n) => { if (n.zoneId === t.id) n.zoneId = null; }); }
      if (t.type === 'nest') { d.nests = d.nests.filter((n) => n.id !== t.id); d.elements.forEach((e) => { if (e.nestId === t.id) delete e.nestId; }); }
      S.tab = 'finca'; S.place = null; persist('Borrado.'); break;
    }
    case 'addPlantNest': S.sheet = { type: 'species', q: '', nestId: b.dataset.nest }; render(); break;
    // ----- Portadas y fotos -----
    case 'coverPick': S.coverFor = tparse(b.dataset.t); render(); break;
    case 'coverClose': S.coverFor = null; render(); break;
    case 'coverSet': {
      const t = b.dataset.t ? tparse(b.dataset.t) : S.coverFor;
      setCover(t, b.dataset.id);
      S.coverFor = null; S.photoView = null;
      persist('Portada cambiada.'); break;
    }
    case 'coverRemove': setCover(tparse(b.dataset.t), null); persist('Portada quitada. La foto sigue guardada.'); break;
    case 'viewPhoto': S.photoView = b.dataset.id; render(); break;
    case 'photoClose': S.photoView = null; render(); break;
    case 'delPhoto': {
      const id = b.dataset.id;
      if (!window.confirm('¿Borrar esta foto de este móvil? No se puede deshacer (salvo desde una copia de seguridad).')) return;
      d.photos = d.photos.filter((p) => p.id !== id);
      d.journal.forEach((j) => { if (j.photoIds) j.photoIds = j.photoIds.filter((x) => x !== id); });
      [d, ...d.zones, ...d.nests, ...d.elements].forEach((o) => { if (o.cover === id) o.cover = null; });
      S.photoView = null;
      try { await deleteBlob(id); forgetURL(id); } catch { /* el registro ya no la usa */ }
      persist('Foto borrada.'); break;
    }
    case 'compare': {
      const t = tparse(b.dataset.t);
      S.compare = { t, a: null, b: null }; S.tab = 'comparar'; render(); window.scrollTo(0, 0); break;
    }
    // ----- Copia de seguridad -----
    case 'backupExport': await doBackup(); break;
    // ----- ¿Y si…? -----
    case 'trialDiscard': exitTrial(false); render(); setMsg('Prueba descartada. El plan real no ha cambiado.'); break;
    case 'trialApply': applyTrial(); break;
    default: break;
  }
}

function openExample() {
  let x = loadDesign(EXAMPLE_ID);
  if (!x) { x = exampleFarm(); try { saveDesign(x); } catch (e) { setMsg(e.message, 'warn'); } }
  S.design = x; S.tab = 'finca'; S.dirty = false; S.mode = 'hoy'; setLast(x.id);
  render();
}

function setCover(t, id) {
  const d = S.design;
  if (t.type === 'finca') d.cover = id;
  else {
    const list = t.type === 'zone' ? d.zones : t.type === 'nest' ? d.nests : d.elements;
    const o = list.find((x) => x.id === t.id);
    if (o) o.cover = id;
  }
}

// Guarda el diseño entero sin preguntar (diario, fotos, portadas). Si no cabe, avisa y no pierde lo anterior.
function persist(msg) {
  try {
    if (S.design.isSample) { doSave(); if (msg) setMsg(msg); return true; }
    saveDesign(S.design);
    S.dirty = false;
    render();
    if (msg) setMsg(msg);
    return true;
  } catch (e) {
    S.dirty = true;
    render();
    setMsg(e.message, 'warn');
    return false;
  }
}

function currentTarget() {
  if (S.tab === 'lugar' && S.place) return S.place;
  if (S.tab === 'comparar' && S.compare) return S.compare.t;
  if (S.tab === 'diario' && S.diaryF.t) return S.diaryF.t;
  if (S.tab === 'diseno' && S.design.focusId && liveElements(S.design).some((e) => e.id === S.design.focusId)) return { type: 'el', id: S.design.focusId };
  return { type: 'finca' };
}

function openNote() {
  S.note = { target: currentTarget(), date: isoDate(), kind: 'hecho', action: null, note: '', photoIds: [], obs: null, kindTouched: false };
  S.noteFiles = [];
  render();
  $('#nNote')?.focus();
}

function closeNote() {
  S.noteFiles.forEach((f) => URL.revokeObjectURL(f.url));
  S.noteFiles = [];
  S.note = null;
}

async function saveNote() {
  const n = S.note;
  const d = S.design;
  n.note = ($('#nNote')?.value || '').trim();
  n.date = $('#nDate')?.value || n.date || isoDate();
  if (!n.note && !n.action && !S.noteFiles.length && !(n.photoIds || []).length) {
    n.err = 'Escribe algo, elige qué hiciste o añade una foto.'; render(); return;
  }
  n.busy = true; n.err = null; render();
  const saved = [];
  try {
    for (const f of S.noteFiles) {
      const id = uid('p');
      await savePhotoFile(f.file, id);
      saved.push(id);
    }
  } catch (e) {
    for (const id of saved) { try { await deleteBlob(id); } catch { /* nada */ } }
    n.busy = false;
    n.err = friendlyError(e) + ' Tu nota sigue aquí: puedes quitar la foto y guardar solo el texto.';
    render(); return;
  }
  saved.forEach((id) => d.photos.push({ id, takenAt: n.date, target: n.target, note: n.note }));
  let j = n.id ? d.journal.find((x) => x.id === n.id) : null;
  if (!j) { j = { id: uid('j'), createdAt: Date.now(), photoIds: [] }; d.journal.push(j); }
  Object.assign(j, { date: n.date, kind: n.kind, action: n.action, note: n.note, target: n.target, photoIds: [...(n.photoIds || []), ...saved] });
  // las fotos de la nota toman su fecha y lugar
  d.photos.forEach((p) => { if (j.photoIds.includes(p.id)) { p.takenAt = j.date; p.target = j.target; } });
  let changed = '';
  if (n.obs && j.kind === 'observado' && j.target.type === 'el') {
    const tag = OBS_TAGS[n.obs];
    const el = d.elements.find((e) => e.id === j.target.id);
    if (el && tag) {
      el[tag.field] = tag.value;
      el.obs = { ...(el.obs || {}), [tag.field]: j.id };
      j.obs = n.obs;
      changed = ` El consejo de ${placeName(d, j.target).toLowerCase()} ahora usa tu observación: «${tag.label.toLowerCase()}».`;
    }
  }
  closeNote();
  persist(`Anotado.${changed}`);
}

async function doBackup() {
  try {
    setMsg('Preparando la copia con fotos…');
    if (S.dirty && !S.design.isSample) saveDesign(S.design);
    const all = listDesigns();
    const { text, count } = await buildBackup(all);
    download(`finca-viva-copia-${isoDate()}.json`, text);
    setMsg(`Copia exportada: ${count.designs} ${count.designs === 1 ? 'finca' : 'fincas'} y ${count.photos} fotos.${count.missing ? ` ${count.missing} fotos no estaban en este móvil.` : ''}`);
  } catch (e) {
    setMsg('No se pudo hacer la copia: ' + e.message, 'warn');
  }
}

async function onRestore(e) {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = parseBackup(await f.text());
    const existing = new Set(listDesigns().map((x) => x.id));
    const clash = data.designs.filter((x) => existing.has(x.id)).length;
    if (clash && !window.confirm(`La copia tiene ${clash} ${clash === 1 ? 'finca que ya está' : 'fincas que ya están'} en este móvil. Se sustituirán por la versión de la copia. ¿Seguir?`)) return;
    const r = await restoreBackup(data);
    const cur = S.design && loadDesign(S.design.id);
    if (cur) { S.design = cur; S.dirty = false; }
    render();
    setMsg(`Restaurado: ${r.designs} ${r.designs === 1 ? 'finca' : 'fincas'} y ${r.photos} fotos.`);
  } catch (err) {
    setMsg(err.message, 'warn');
  }
}

// ----- ¿Y si…? -----
function enterTrial() {
  S.trialOf = { design: S.design, dirty: S.dirty };
  S.design = structuredClone(S.design);
  S.dirty = false;
  S.mode = 'ysi';
}

function exitTrial(apply, quiet) {
  if (!S.trialOf) return;
  const trial = S.design;
  S.design = S.trialOf.design;
  S.dirty = S.trialOf.dirty;
  S.trialOf = null;
  S.mode = 'hoy';
  if (!apply && !quiet && trial) setMsg('Prueba descartada. El plan real no ha cambiado.');
  return trial;
}

function applyTrial() {
  const real = S.trialOf.design;
  const trial = exitTrial(true);
  const today = isoDate();
  const liveReal = new Map(liveElements(real).map((e) => [e.id, e]));
  const tasks = [];
  const name = (e) => placeName(trial, { type: 'el', id: e.id });
  trial.elements.forEach((e) => {
    const r = liveReal.get(e.id);
    if (!real.elements.some((x) => x.id === e.id)) { if (!e.removedAt) tasks.push([e, e.kind === 'plant' ? 'plante' : 'otra', `${e.kind === 'plant' ? 'Plantar' : 'Poner'} ${name(e)} (decidido en «¿Y si…?»)`]); }
    else if (r && e.removedAt) tasks.push([e, 'otra', `Quitar ${name(e)} (decidido en «¿Y si…?»)`]);
    else if (r && Math.hypot(r.x - e.x, r.y - e.y) > 0.05) tasks.push([e, 'otra', `Mover ${name(e)} (decidido en «¿Y si…?»)`]);
  });
  real.elements = trial.elements.filter((e) => !(e.removedAt && !real.elements.some((x) => x.id === e.id)));
  real.focusId = trial.focusId;
  real.stage = trial.stage;
  tasks.forEach(([e, action, note]) => real.journal.push({ id: uid('j'), date: today, kind: 'pendiente', action, note, target: { type: e.kind === 'plant' ? 'el' : 'finca', id: e.kind === 'plant' ? e.id : undefined }, photoIds: [], createdAt: Date.now() }));
  S.design = real;
  persist(tasks.length ? `Aplicado al plan. ${tasks.length} ${tasks.length === 1 ? 'tarea queda' : 'tareas quedan'} como pendiente en el diario: nada se da por hecho hasta que lo marques.` : 'No había cambios que aplicar.');
}

function addElement(base) {
  const d = S.design;
  const el = { id: uid('e'), x: d.plot.width / 2, y: d.plot.depth / 2, exposure: 'auto', wind: 'auto', addedAt: isoDate(), ...base };
  d.elements.push(el);
  d.focusId = el.id;
  touch();
  S.tab = 'diseno';
  render();
  setMsg('Añadido en el centro. Arrástralo o usa las flechas para colocarlo.');
}

function addPlant(sp, custom) {
  const nestId = S.sheet && S.sheet.nestId;
  S.sheet = null;
  if (!sp && !custom) return;
  const base = { kind: 'plant' };
  if (custom) base.custom = custom; else base.speciesId = sp.id;
  if (!nestId) { addElement(base); return; }
  // desde un nido: se coloca junto a sus seres y se queda en la página del nido
  const d = S.design;
  const mates = liveElements(d).filter((e) => e.nestId === nestId);
  const cx = mates.length ? mates.reduce((a, e) => a + e.x, 0) / mates.length : d.plot.width / 2;
  const cy = mates.length ? mates.reduce((a, e) => a + e.y, 0) / mates.length : d.plot.depth / 2;
  const ang = mates.length * 2.1;
  const el = { id: uid('e'), exposure: 'auto', wind: 'auto', addedAt: isoDate(), nestId, ...base,
    x: clamp(cx + Math.cos(ang) * 1.2, 0, d.plot.width), y: clamp(cy + Math.sin(ang) * 1.2, 0, d.plot.depth) };
  d.elements.push(el);
  persist(`${placeName(d, { type: 'el', id: el.id })} añadido al nido. Puedes ajustar su sitio en Diseño.`);
}

function doSave() {
  const d = S.design;
  if (d.isSample) {
    d.id = uid('d');
    d.isSample = false;
    d.name = d.name.replace('EJEMPLO FICTICIO · ', 'Copia de ejemplo · ');
  }
  saveDesign(d);
  S.dirty = false;
  render();
  setMsg('Guardado en este dispositivo.');
}

function doGeo() {
  if (!('geolocation' in navigator)) {
    S.geo = { state: 'warn', text: 'Tu navegador no ofrece ubicación. Elige la isla o escribe coordenadas; puedes seguir sin ellas.' };
    render(); return;
  }
  S.geo = { state: 'info', text: 'Pidiendo ubicación…' };
  render();
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude: lat, longitude: lon, accuracy, altitude, altitudeAccuracy } = pos.coords;
      S.design.location = { mode: 'gps', lat, lon, accuracy, fixedAt: Date.now() };
      S.unlockLoc = false;
      const hasAlt = typeof altitude === 'number';
      applyDerived(S.design, hasAlt ? { altitud: altitude, altitudSource: 'gps' } : {});
      S.design.location.altAccuracy = hasAlt ? altitudeAccuracy : null;
      S.geo = { state: 'good', text: `Ubicación obtenida: precisión ±${Math.round(accuracy)} m según tu móvil.${hasAlt ? ` Altitud del GPS: ${Math.round(altitude)} m${typeof altitudeAccuracy === 'number' ? ` (±${Math.round(altitudeAccuracy)} m)` : ''}.` : ' Tu móvil no da altitud: puedes consultarla abajo o escribirla.'} Revisa abajo lo que hemos deducido.` };
      touch(); render();
    },
    (err) => {
      const why = err.code === 1 ? 'no has dado permiso' : err.code === 3 ? 'ha tardado demasiado' : 'no se ha podido obtener';
      S.geo = { state: 'warn', text: `No hay ubicación (${why}). No pasa nada: elige la isla o escribe coordenadas, o sigue sin ellas.` };
      render();
    },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
  );
}

async function doElevation() {
  const loc = S.design.location;
  if (!navigator.onLine) { setMsg('Sin conexión: no se puede consultar la altitud.', 'warn'); return; }
  try {
    setMsg('Consultando altitud…');
    const alt = await fetchElevation(loc.lat, loc.lon);
    const site = S.design.site || {};
    if (site.src) delete site.src.altitud; // la consulta explícita manda sobre el valor anterior
    applyDerived(S.design, { altitud: alt, altitudSource: 'dem' });
    touch(); render(); setMsg(`Altitud del terreno: ${Math.round(alt)} m.`);
  } catch (e) {
    setMsg('No se pudo consultar la altitud: ' + e.message + '. Escríbela a mano.', 'warn');
  }
}

async function doForecast() {
  const d = S.design;
  const loc = d.location;
  if (!navigator.onLine) { setMsg('Sin conexión: no se puede actualizar la previsión.', 'warn'); return; }
  try {
    setMsg('Pidiendo previsión…');
    d.forecast = await fetchForecast(loc.lat, loc.lon, loc.island || (loc.mode === 'gps' ? 'Tu ubicación aproximada' : 'Ubicación indicada'));
    touch(); render(); setMsg('Previsión actualizada. Guarda para conservarla.');
  } catch (e) {
    setMsg('No se pudo obtener la previsión: ' + e.message, 'warn');
  }
}

async function onImport(e) {
  const f = e.target.files[0];
  if (!f) return;
  const text = await f.text();
  if (text.includes('"copia-completa"')) { await onRestore({ target: { files: [new File([text], f.name)] } }); return; }
  try {
    const d = importJSON(text);
    saveDesign(d);
    S.design = d; S.tab = 'finca'; S.dirty = false; render();
    setMsg('Diseño importado y guardado.');
  } catch (err) {
    setMsg('No se pudo abrir: ' + err.message, 'warn');
  }
}

window.addEventListener('online', () => S.design && render());
window.addEventListener('offline', () => S.design && render());
window.addEventListener('beforeunload', (e) => { if (S.dirty && S.design && !S.design.isSample) { e.preventDefault(); e.returnValue = ''; } });

// Exponer para pruebas manuales en consola (no se usa en producción)
window.__fv = { S, SPECIES };

// Arranque: abre la última finca en «Mi finca»; la primera vez, la finca de ejemplo.
(function start() {
  const last = lastDesignId();
  const x = last && loadDesign(last);
  if (x) { S.design = x; S.tab = 'finca'; }
  else if (!listDesigns().length) { openExample(); return; }
  render();
})();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
