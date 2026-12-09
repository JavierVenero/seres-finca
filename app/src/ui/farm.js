// Vistas de «Mi finca», lugares (zona, nido, ser), diario, comparar fechas y hojas auxiliares.
import { esc, fmt, timeLabel, srcLink } from './util.js';
import { speciesOf } from '../engine/region.js';
import { forecastStatus, VALID_HOURS, dirLabel } from '../meteo.js';
import {
  ACTIONS, ACTION_LABEL, ACTION_TODO, KINDS, KIND_LABEL, OBS_TAGS, ALERT_RULE, placesOf, placeName, placeIcon, tkey, liveElements,
  entriesFor, photosFor, lastAction, between, seasonOf, weatherAlert, stratumOf, dateLabel, isoDate,
} from '../journal.js';

const img = (id, cls = 'thumb', alt = 'Foto') => `<img data-photo="${esc(id)}" class="${cls}" alt="${esc(alt)}" loading="lazy">`;
const isFicticia = (d) => d.isSample || d.isExample || String(d.location?.island || '').startsWith('Ficticia');

// ---------- Tiempo ----------
export function weatherHTML(d) {
  const st = forecastStatus(d.forecast);
  const loc = d.location || {};
  if (isFicticia(d)) return '<p class="muted" id="fcState">Finca ficticia: no pedimos previsión para un lugar inventado. En tu propia finca sí podrás.</p>';
  const hasLoc = loc.lat != null;
  const btn = hasLoc && !navigator.onLine
    ? '<p class="note warn" id="needsNet-fc">Sin conexión: pedir o actualizar la previsión necesita red. El diario, las fotos y el diseño funcionan sin red.</p>'
    : hasLoc
    ? `<button class="btn small" data-act="forecast">${st.state === 'none' ? 'Pedir previsión' : 'Actualizar previsión'}</button>
       <p class="muted small">Al pulsar, se envían coordenadas redondeadas (~1 km: ${fmt(loc.lat, 2)}, ${fmt(loc.lon, 2)}) a ${srcLink('openmeteo')}. Nada más.</p>`
    : '<p class="muted">Elige dónde está la finca (Más → Terreno y ubicación) para poder pedir la previsión.</p>';
  if (st.state === 'none') return `<p class="muted" id="fcState">No hay previsión guardada.</p>${btn}`;
  const f = d.forecast;
  const head = `<p class="muted small">Lugar: ${esc(f.placeLabel || '')} (${fmt(f.lat, 2)}, ${fmt(f.lon, 2)}${f.elevation != null ? `, ${Math.round(f.elevation)} m de altitud del modelo` : ''}) · Descargada: ${timeLabel(f.fetchedAt)} · Fuente: ${srcLink('openmeteo')}</p>`;
  if (st.state === 'stale') {
    return `<p class="verdict bad" id="fcState">Dato antiguo: previsión descargada hace ${Math.round(st.ageH)} h (la damos por válida ${VALID_HOURS} h). No la uses para decidir.</p>${head}${btn}`;
  }
  return `<p class="verdict good" id="fcState">Previsión vigente · actualizada hace ${st.ageH < 1 ? 'menos de 1' : Math.round(st.ageH)} h</p>${head}
    <table class="fc"><thead><tr><th>Día</th><th>Mín/máx</th><th>Lluvia</th><th>Viento (rachas)</th></tr></thead><tbody>
    ${st.days.map((x) => `<tr><td>${new Date(x.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' })}</td><td>${fmt(x.tmin, 0)}° / ${fmt(x.tmax, 0)}°</td><td>${fmt(x.rain)} mm</td><td>${fmt(x.wind, 0)} (${fmt(x.gust, 0)}) km/h ${dirLabel(x.dir)}</td></tr>`).join('')}
    </tbody></table><p class="muted small">Modelo a escala de kilómetros: no ve el microclima de tu finca.</p>${btn}`;
}

function alertHTML(d) {
  const st = forecastStatus(d.forecast);
  if (st.state !== 'fresh') return '';
  const a = weatherAlert(st.days);
  if (!a) return '';
  return `<span class="alert-chip" id="wxAlert" title="Regla de la app: lluvia ≥ ${ALERT_RULE.rainMm} mm o rachas ≥ ${ALERT_RULE.gustKmh} km/h en ${ALERT_RULE.days} días. No es un aviso oficial.">⚠ ${esc(a.join(' y '))}</span>`;
}

// ---------- Mi finca ----------
export function fincaHTML(d) {
  const today = isoDate();
  const loc = d.location || {};
  const site = d.site || {};
  const where = loc.lat == null ? '<button class="link light" data-tab="parcela">Sin ubicación · elegir</button>'
    : `${esc(loc.island || 'Ubicación fijada')}${site.zona && site.zona !== 'nose' ? ` · ${{ costa: 'costa', medianias: 'medianías', cumbre: 'cumbre' }[site.zona]}` : ''}${site.vertiente && site.vertiente !== 'nose' ? ` · vertiente ${site.vertiente}` : ''}`;
  const pend = entriesFor(d, { type: 'finca' }, { kind: 'pendiente' }).reverse();
  const recent = entriesFor(d, { type: 'finca' }).filter((j) => j.kind !== 'pendiente').slice(0, 3);
  const looseNests = d.nests.filter((n) => !d.zones.some((z) => z.id === n.zoneId));
  return `
  <section class="hero" id="hero">
    ${d.cover ? img(d.cover, 'hero-img', 'Portada de la finca') : '<div class="hero-img hero-empty">🏡</div>'}
    <div class="hero-txt">
      <h1 id="farmTitle">${esc(d.name)}</h1>${alertHTML(d)}
      <p>${seasonOf(today, loc.lat)} · ${where}</p>
    </div>
    <div class="hero-btns"><button class="btn small glass" data-act="coverPick" data-t="finca">📷 Cambiar portada</button>${d.cover ? '<button class="btn small glass" data-act="coverRemove" data-t="finca">Quitar portada</button>' : ''}</div>
  </section>
  ${d.isExample ? '<p class="sample-banner" id="exampleBanner">FINCA DE EJEMPLO FICTICIA · zonas, plantas y diario inventados para enseñar la app. Puedes tocarlo todo; se guarda en este móvil. Tu finca: ☰ → Nueva finca.</p>' : ''}
  <section class="card" id="weather"><h2>Tiempo</h2>${weatherHTML(d)}</section>
  ${pend.length ? `<section class="card" id="pendientes"><h2>Pendiente</h2><ul class="entries">${pend.slice(0, 4).map((j) => entryHTML(d, j, { place: true })).join('')}</ul></section>` : ''}
  <section class="card" id="zonas"><h2>Zonas y nidos</h2>
    <div class="tiles">${d.zones.map((z) => zoneTile(d, z)).join('')}${looseNests.map((n) => nestTile(d, n)).join('')}</div>
    ${d.zones.length + looseNests.length === 0 ? '<p class="muted">Aún no hay zonas. Ponles el nombre que quieras: «Bosque», «Huerta de la abuela», «Bancal 3»…</p>' : ''}
    <div class="inline-add"><input id="newZone" placeholder="Nombre de una zona nueva" aria-label="Nombre de una zona nueva"><button class="btn small" data-act="addZone">+ Zona</button></div>
  </section>
  <section class="card" id="recientes"><h2>Últimas notas</h2>
    ${recent.length ? `<ul class="entries">${recent.map((j) => entryHTML(d, j, { place: true })).join('')}</ul>` : '<p class="muted">Aún no hay notas. Pulsa «Anotar algo».</p>'}
    <button class="link" data-tab="diario">Ver todo el diario →</button>
  </section>`;
}

function zoneTile(d, z) {
  const nests = d.nests.filter((n) => n.zoneId === z.id);
  const seres = liveElements(d).filter((e) => e.kind === 'plant' && nests.some((n) => n.id === e.nestId)).length;
  return `<button class="zone-tile" data-act="openPlace" data-t="zone:${z.id}">${z.cover ? img(z.cover, 'zone-img', 'Portada de ' + z.name) : '<span class="zone-img zone-ph">🗺️</span>'}
    <span class="zone-name">${esc(z.name)}</span><span class="zone-meta">${nests.length} ${nests.length === 1 ? 'nido' : 'nidos'} · ${seres} ${seres === 1 ? 'ser' : 'seres'}</span></button>`;
}

function nestTile(d, n) {
  const seres = liveElements(d).filter((e) => e.kind === 'plant' && e.nestId === n.id);
  return `<button class="zone-tile" data-act="openPlace" data-t="nest:${n.id}">${n.cover ? img(n.cover, 'zone-img', 'Portada de ' + n.name) : `<span class="zone-img zone-ph">${seres.slice(0, 3).map((e) => speciesOf(e, d)?.icon || '🌱').join('') || '🪺'}</span>`}
    <span class="zone-name">${esc(n.name)}</span><span class="zone-meta">${seres.length} ${seres.length === 1 ? 'ser' : 'seres'}</span></button>`;
}

function beingTile(d, el) {
  const sp = speciesOf(el, d);
  const st = stratumOf(sp);
  const cov = photosFor(d, { type: 'el', id: el.id }, { exact: true });
  return `<button class="being-tile" style="--strata-color:${st.color}" data-act="openPlace" data-t="el:${el.id}" title="Estrato ${st.label}">
    ${el.cover ? img(el.cover, 'tile-img', sp?.name) : `<span class="tile-icon">${sp?.icon || '🌱'}</span>`}
    <span class="tile-name">${esc(sp?.name || '?')}</span>${cov.length ? `<span class="tile-badge">📷${cov.length}</span>` : ''}</button>`;
}

// ---------- Lugar: zona, nido o ser ----------
export function placeHTML(d, t, ui = {}) {
  const name = placeName(d, t);
  let obj = null;
  let parent = { tab: 'finca' };
  if (t.type === 'zone') obj = d.zones.find((z) => z.id === t.id);
  if (t.type === 'nest') { obj = d.nests.find((n) => n.id === t.id); if (obj?.zoneId && d.zones.some((z) => z.id === obj.zoneId)) parent = { t: 'zone:' + obj.zoneId }; }
  if (t.type === 'el') { obj = d.elements.find((e) => e.id === t.id); if (obj?.nestId && d.nests.some((n) => n.id === obj.nestId)) parent = { t: 'nest:' + obj.nestId }; }
  if (!obj) return '<p class="note warn">Este lugar ya no existe.</p><button class="btn" data-tab="finca">Volver a la finca</button>';
  const photos = photosFor(d, t);
  const entries = entriesFor(d, t);
  const back = parent.t ? `<button class="link" data-act="openPlace" data-t="${parent.t}">← ${esc(placeName(d, { type: parent.t.split(':')[0], id: parent.t.split(':')[1] }))}</button>` : '<button class="link" data-tab="finca">← Mi finca</button>';
  let body = '';
  if (t.type === 'zone') {
    const nests = d.nests.filter((n) => n.zoneId === t.id);
    body = `<section class="card"><h2>Nidos</h2><div class="tiles">${nests.map((n) => nestTile(d, n)).join('') || '<p class="muted">Sin nidos todavía.</p>'}</div>
      <div class="inline-add"><input id="newNest" placeholder="Nombre del nido nuevo" aria-label="Nombre del nido nuevo"><button class="btn small" data-act="addNest" data-zone="${t.id}">+ Nido</button></div></section>`;
  }
  if (t.type === 'nest') {
    const seres = liveElements(d).filter((e) => e.kind === 'plant' && e.nestId === t.id);
    const loose = liveElements(d).filter((e) => e.kind === 'plant' && !e.nestId);
    body = `<section class="card" id="nestSeres"><h2>Seres de este nido</h2><div class="tiles">${seres.map((e) => beingTile(d, e)).join('') || '<p class="muted">Aún no hay seres en este nido.</p>'}</div>
      <button class="btn small" data-act="addPlantNest" data-nest="${t.id}">+ Añadir un ser</button>
      ${loose.length ? `<label>O trae uno que ya está en el plano<select id="adoptEl" data-nest="${t.id}"><option value="">—</option>${loose.map((e) => `<option value="${e.id}">${esc(placeName(d, { type: 'el', id: e.id }))}</option>`).join('')}</select></label>` : ''}
      <p class="muted small">Colores: estrato aproximado por la altura adulta de la ficha (supuesto de la app).</p></section>`;
  }
  if (t.type === 'el') {
    const sp = obj.kind === 'plant' ? speciesOf(obj, d) : null;
    const poda = lastAction(d, obj.id, 'pode');
    const riego = lastAction(d, obj.id, 'regue');
    const st = stratumOf(sp);
    body = `<section class="card" id="serFicha"><h2>Ficha</h2>
      ${sp ? `<p>${sp.icon} <strong>${esc(sp.name)}</strong> <span class="muted small">${esc(sp.sci || '')}</span> · <span class="strata-dot" style="--strata-color:${st.color}"></span> estrato ${st.label.toLowerCase()}${sp.unverified ? ' · <em class="badge sin_base">sin datos</em>' : ''}</p>` : ''}
      <p id="lastPrune">✂️ ${poda ? `Última poda: <strong>${dateLabel(poda.date)}</strong>${poda.note ? ` · ${esc(poda.note)}` : ''}` : 'Sin podas anotadas.'}</p>
      <p>💧 ${riego ? `Último riego anotado: ${dateLabel(riego.date)}` : 'Sin riegos anotados.'}</p>
      ${obj.removedAt ? `<p class="note">Quitado del plano el ${dateLabel(obj.removedAt)}.</p>` : `<button class="btn small" data-act="focus" data-id="${obj.id}">Ver en el diseño</button>`}
      <label>Nido<select id="elNest" data-el="${obj.id}"><option value="">Sin nido</option>${d.nests.map((n) => `<option value="${n.id}" ${obj.nestId === n.id ? 'selected' : ''}>${esc(n.name)}</option>`).join('')}</select></label>
      ${obsNote(d, obj)}</section>`;
  }
  const canRename = t.type === 'zone' || t.type === 'nest';
  return `
  <div class="place-top">${back}</div>
  <section class="hero small" id="placeHero">
    ${obj.cover ? img(obj.cover, 'hero-img', 'Portada') : `<div class="hero-img hero-empty">${placeIcon(d, t)}</div>`}
    <div class="hero-txt"><h1 id="placeTitle">${esc(name)}</h1><p>${{ zone: 'Zona', nest: 'Nido', el: 'Ser' }[t.type]} · ${photos.length} ${photos.length === 1 ? 'foto' : 'fotos'} · ${entries.length} ${entries.length === 1 ? 'nota' : 'notas'}</p></div>
    <div class="hero-btns"><button class="btn small glass" data-act="coverPick" data-t="${tkey(t)}">📷 Portada</button>${obj.cover ? `<button class="btn small glass" data-act="coverRemove" data-t="${tkey(t)}">Quitar</button>` : ''}</div>
  </section>
  ${canRename ? `<div class="card"><label>Nombre<input id="placeName" data-t="${tkey(t)}" value="${esc(obj.name)}"></label>
    <button class="link danger small" data-act="delPlace" data-t="${tkey(t)}">Borrar ${t.type === 'zone' ? 'esta zona' : 'este nido'}</button></div>` : ''}
  ${body}
  <section class="card" id="placePhotos"><h2>Fotos</h2>
    ${photos.length ? `<div class="strip">${photos.map((p) => `<button class="ph" data-act="viewPhoto" data-id="${esc(p.id)}">${img(p.id, 'thumb', 'Foto del ' + dateLabel(p.takenAt))}<span>${dateLabel(p.takenAt, false)}</span></button>`).join('')}</div>` : '<p class="muted">Sin fotos. Añade una con «Anotar algo».</p>'}
    ${photos.length >= 2 ? `<button class="btn" data-act="compare" data-t="${tkey(t)}">🔍 Comparar dos fechas</button>` : '<p class="muted small">Con dos fotos de fechas distintas podrás compararlas.</p>'}
  </section>
  <section class="card" id="placeDiary"><h2>Lo anotado aquí</h2>
    ${entries.length ? `<ul class="entries">${entries.map((j) => entryHTML(d, j, { place: true })).join('')}</ul>` : '<p class="muted">Nada todavía.</p>'}
  </section>`;
}

function obsNote(d, el) {
  if (!el.obs) return '';
  const parts = Object.entries(el.obs).map(([field, jid]) => {
    const j = (d.journal || []).find((x) => x.id === jid);
    return j ? `<li>${field === 'exposure' ? 'Luz' : 'Viento'}: según tu observación del ${dateLabel(j.date)}${j.note ? ` («${esc(j.note)}»)` : ''}.</li>` : '';
  }).join('');
  return parts ? `<div class="note" id="obsNote"><strong>Tus observaciones cambian el consejo de este punto:</strong><ul>${parts}</ul><span class="small">El diseño las usa en lugar del cálculo automático.</span></div>` : '';
}

// ---------- Comparar dos fechas ----------
export function compareHTML(d, c) {
  const t = c.t;
  const photos = photosFor(d, t);
  const A = photos.find((p) => p.id === c.a) || photos[0];
  const B = photos.find((p) => p.id === c.b) || photos[photos.length - 1];
  const sel = (id, cur) => `<select id="${id}">${photos.map((p) => `<option value="${esc(p.id)}" ${p.id === cur.id ? 'selected' : ''}>${dateLabel(p.takenAt)} · ${esc(placeName(d, p.target))}</option>`).join('')}</select>`;
  const list = A && B ? between(d, t, A.takenAt, B.takenAt) : [];
  const acts = list.filter((j) => j.kind === 'hecho');
  const obs = list.filter((j) => j.kind === 'observado');
  return `
  <div class="place-top"><button class="link" data-act="openPlace" data-t="${tkey(t)}">← ${esc(placeName(d, t))}</button></div>
  <section class="card" id="compare"><h2>Comparar dos fechas</h2>
    <div class="row2"><label>Antes${sel('cmpA', A)}</label><label>Después${sel('cmpB', B)}</label></div>
    <div class="cmp">
      <figure>${img(A.id, 'cmp-img', 'Antes')}<figcaption>${dateLabel(A.takenAt)}</figcaption></figure>
      <figure>${img(B.id, 'cmp-img', 'Después')}<figcaption>${dateLabel(B.takenAt)}</figcaption></figure>
    </div>
  </section>
  <section class="card" id="between"><h2>Lo que anotaste entre esas fechas</h2>
    ${acts.length ? `<h3>Intervenciones</h3><ul class="entries">${acts.map((j) => entryHTML(d, j, { place: true, compact: true })).join('')}</ul>` : '<p class="muted">No hay intervenciones anotadas entre esas fechas.</p>'}
    ${obs.length ? `<h3>Observaciones</h3><ul class="entries">${obs.map((j) => entryHTML(d, j, { place: true, compact: true })).join('')}</ul>` : ''}
    <p class="note" id="noAttribution">La app solo ordena por fecha lo que anotaste. No sabe si el cambio de las fotos se debe a alguna de estas acciones, al tiempo, a la estación o a otra cosa.</p>
  </section>`;
}

// ---------- Diario ----------
export function diaryHTML(d, f = {}) {
  const t = f.t || { type: 'finca' };
  let list = entriesFor(d, t);
  if (f.kind) list = list.filter((j) => j.kind === f.kind);
  const groups = {};
  list.forEach((j) => {
    const k = (j.date || '').slice(0, 7);
    (groups[k] = groups[k] || []).push(j);
  });
  const places = placesOf(d);
  return `
  <section class="card" id="diaryFilters"><h2>Diario</h2>
    <label>Lugar<select id="dPlace">${places.map((p) => `<option value="${tkey(p.t)}" ${tkey(p.t) === tkey(t) ? 'selected' : ''}>${'  '.repeat(p.depth)}${esc(p.label)}</option>`).join('')}</select></label>
    <div class="chips">${[['', 'Todo'], ...KINDS].map(([k, l]) => `<button class="chip ${(f.kind || '') === k ? 'on' : ''}" data-dkind="${k}">${l}</button>`).join('')}</div>
  </section>
  <section id="diaryList">
    ${list.length ? Object.entries(groups).map(([m, items]) => `<div class="card"><h3 class="month">${new Date(m + '-15T12:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</h3><ul class="entries">${items.map((j) => entryHTML(d, j, { place: true })).join('')}</ul></div>`).join('') : '<p class="card muted">No hay notas con este filtro.</p>'}
  </section>`;
}

export function entryHTML(d, j, { place = false, compact = false } = {}) {
  const action = j.action ? (j.kind === 'pendiente' ? ACTION_TODO[j.action] : ACTION_LABEL[j.action]) : (j.photoIds?.length ? 'Foto' : 'Nota');
  return `<li class="entry k-${j.kind}" data-entry="${j.id}">
    <div class="e-date">${dateLabel(j.date, false)}<small>${(j.date || '').slice(0, 4)}</small></div>
    <div class="e-body">
      <div><em class="badge k-${j.kind}">${KIND_LABEL[j.kind]}</em> <strong>${esc(action)}</strong>${place ? ` · <button class="link inline" data-act="openPlace" data-t="${tkey(j.target)}">${placeIcon(d, j.target)} ${esc(placeName(d, j.target))}</button>` : ''}</div>
      ${j.note ? `<p class="e-note">${esc(j.note)}</p>` : ''}
      ${j.photoIds?.length ? `<div class="strip">${j.photoIds.map((id) => `<button class="ph" data-act="viewPhoto" data-id="${esc(id)}">${img(id, 'thumb', 'Foto de la nota')}</button>`).join('')}</div>` : ''}
      ${compact ? '' : `<div class="e-actions">${j.kind === 'pendiente' ? `<button class="btn small" data-act="markDone" data-id="${j.id}">✓ Hecho hoy</button>` : ''}<button class="link" data-act="editEntry" data-id="${j.id}">Editar</button></div>`}
    </div></li>`;
}

// ---------- Hoja «Anotar algo» ----------
export function noteSheetHTML(d, n, previews) {
  const places = placesOf(d);
  const last = photosFor(d, n.target).slice(-1)[0];
  const isEl = n.target && n.target.type === 'el';
  return `<div class="sheet" role="dialog" aria-label="Anotar algo"><div class="sheet-in" id="noteSheet">
    <div class="sheet-head"><strong>${n.id ? 'Editar nota' : 'Anotar algo'}</strong><button class="link" data-act="noteClose">Cerrar</button></div>
    <label>¿Dónde?<select id="nPlace">${places.map((p) => `<option value="${tkey(p.t)}" ${tkey(p.t) === tkey(n.target) ? 'selected' : ''}>${'  '.repeat(p.depth)}${esc(p.label)}</option>`).join('')}</select></label>
    <div class="chips" id="nActions" aria-label="Qué hiciste">${ACTIONS.map(([k, l]) => `<button class="chip ${n.action === k ? 'on' : ''}" data-nact="${k}">${l}</button>`).join('')}</div>
    <div class="seg" id="nKinds">${[['hecho', 'Lo hice'], ['observado', 'Lo observé'], ['pendiente', 'Pendiente']].map(([k, l]) => `<button class="${n.kind === k ? 'on' : ''}" data-nkind="${k}">${l}</button>`).join('')}</div>
    <label>Fecha<input type="date" id="nDate" value="${esc(n.date)}"></label>
    <label>Nota (opcional)<textarea id="nNote" rows="3" placeholder="Ej.: Empecé el compost · Revisarlo el domingo">${esc(n.note || '')}</textarea></label>
    ${isEl && n.kind === 'observado' ? `<div id="nObs"><p class="small"><strong>¿Tu observación cambia algo del sitio?</strong> (opcional; si no, se guarda solo como nota)</p>
      <div class="chips">${Object.entries(OBS_TAGS).map(([k, o]) => `<button class="chip ${n.obs === k ? 'on' : ''}" data-nobs="${k}">${o.label}</button>`).join('')}</div></div>` : ''}
    <div class="strip" id="nPreviews">${(n.photoIds || []).map((id) => `<span class="ph">${img(id, 'thumb', 'Foto guardada')}</span>`).join('')}${previews.map((u, i) => `<span class="ph"><img src="${u}" class="thumb" alt="Foto nueva ${i + 1}"><button class="link danger small" data-act="noteDropFile" data-i="${i}">Quitar</button></span>`).join('')}</div>
    <label class="btn" id="nPhotoBtn">📷 Añadir foto (cámara o galería)<input type="file" accept="image/*" id="nFile" multiple hidden></label>
    ${last ? `<div class="framing" id="framing">${img(last.id, 'thumb', 'Última foto de este lugar')}<p class="small">Para comparar más adelante, intenta encuadrar como esta foto del ${dateLabel(last.takenAt)}: mismo sitio, misma altura y, si puedes, a la misma hora.</p></div>` : ''}
    <p class="muted small">Las fotos se quedan en este móvil. No se envían a ningún sitio ni se analizan.</p>
    ${n.err ? `<p class="note warn" id="nErr">${esc(n.err)}</p>` : ''}
    <button class="btn primary big" data-act="noteSave" id="nSave" ${n.busy ? 'disabled' : ''}>${n.busy ? 'Guardando…' : 'Guardar nota'}</button>
    ${n.id ? `<button class="link danger" data-act="delEntry" data-id="${n.id}">Borrar esta nota</button>` : ''}
  </div></div>`;
}

// ---------- Elegir portada ----------
export function coverSheetHTML(d, t) {
  const photos = t.type === 'finca' ? photosFor(d, { type: 'finca' }) : photosFor(d, t);
  return `<div class="sheet" role="dialog" aria-label="Elegir portada"><div class="sheet-in">
    <div class="sheet-head"><strong>Portada de ${esc(placeName(d, t))}</strong><button class="link" data-act="coverClose">Cerrar</button></div>
    ${photos.length ? `<p class="small">Elige una de tus fotos (no se duplica):</p><div class="strip">${photos.map((p) => `<button class="ph" data-act="coverSet" data-id="${esc(p.id)}">${img(p.id, 'thumb', 'Foto del ' + dateLabel(p.takenAt))}<span>${dateLabel(p.takenAt, false)}</span></button>`).join('')}</div>` : '<p class="muted small">Aún no hay fotos de este lugar.</p>'}
    <label class="btn primary">📷 Hacer o elegir una foto nueva<input type="file" accept="image/*" id="coverFile" hidden></label>
    <p class="muted small">La foto se guarda solo en este móvil.</p>
  </div></div>`;
}

// ---------- Ver una foto ----------
export function photoViewHTML(d, id) {
  const p = (d.photos || []).find((x) => x.id === id);
  if (!p) return '';
  const el = p.target?.type === 'el' ? d.elements.find((e) => e.id === p.target.id) : null;
  const targets = [p.target];
  if (el?.nestId) targets.push({ type: 'nest', id: el.nestId });
  if (p.target?.type !== 'finca') targets.push({ type: 'finca' });
  return `<div class="sheet" role="dialog" aria-label="Foto"><div class="sheet-in" id="photoView">
    <div class="sheet-head"><strong>${dateLabel(p.takenAt)} · ${esc(placeName(d, p.target))}</strong><button class="link" data-act="photoClose">Cerrar</button></div>
    ${img(p.id, 'big-img', 'Foto')}
    ${p.note ? `<p class="small">${esc(p.note)}</p>` : ''}
    <div class="e-actions">${targets.map((t) => `<button class="btn small" data-act="coverSet" data-id="${esc(p.id)}" data-t="${tkey(t)}">Portada de ${esc(placeName(d, t))}</button>`).join('')}</div>
    ${p.id.startsWith('asset:') ? '' : `<button class="link danger" data-act="delPhoto" data-id="${esc(p.id)}">Borrar esta foto</button>`}
  </div></div>`;
}

// ---------- Más ----------
export function masHTML(d) {
  return `
  <section class="card" id="masMenu"><h2>Más</h2>
    <button class="btn wide" data-tab="parcela">📍 Terreno y ubicación</button>
    <button class="btn wide" data-tab="energia">💧 Agua y energía</button>
    <button class="btn wide" data-act="home">🏡 Mis fincas y ejemplos</button>
  </section>
  <section class="card" id="backupBox"><h2>Copia de seguridad</h2>
    <p>Un archivo con <strong>todas tus fincas, el diario y las fotos</strong>. Guárdalo fuera del móvil (correo, nube, ordenador). Si el navegador borra sus datos, con este archivo lo recuperas todo.</p>
    <button class="btn primary" data-act="backupExport">Exportar copia completa</button>
    <label class="btn">Restaurar una copia<input type="file" accept="application/json,.json" id="backupFile" hidden></label>
    <p class="muted small" id="storageInfo">Calculando espacio…</p>
    <p class="muted small">En iPhone, Safari puede borrar los datos de una web que no abres en 7 días. Instalar la app en la pantalla de inicio y hacer copias evita sustos.</p>
  </section>
  <details class="card" id="offlineInfo"><summary><strong>¿Funciona sin conexión?</strong></summary>
    <p>Sí, después de abrirla una vez con conexión. Sin red funcionan: el diario, las fotos, comparar fechas, el diseño, el plan, las fichas, guardar y exportar, y fijar la ubicación con el GPS.</p>
    <p>Necesitan red: la previsión del tiempo, consultar la altitud y abrir los enlaces a fuentes.</p>
    <p class="muted small">Para tenerla como una app: en Android, menú del navegador → «Instalar aplicación»; en iPhone, Compartir → «Añadir a pantalla de inicio».</p>
  </details>
  <p class="muted small card">Sin cuentas ni analítica. Las fotos no se envían a ningún servicio ni se analizan. Beta: no hay cobros activados.</p>`;
}
