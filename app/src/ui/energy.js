// Capa 4: agua y energía. Solo estimaciones orientativas con supuestos visibles.
import { SOURCES } from '../data/sources.js';
import { speciesOf } from '../engine/recommend.js';
import { forecastStatus } from '../meteo.js';
import { esc, fmt } from './util.js';

export const ENERGY_ASSUMPTIONS = {
  runoff: 0.8, // fracción de la lluvia que se recoge de un tejado (supuesto editable)
  dod: 0.8, // fracción de la batería que se usa sin dañarla (depende de la química: supuesto editable)
};

export function rainHarvest(roofM2, rainMm, runoff) {
  if (!(roofM2 > 0) || !(rainMm > 0) || !(runoff > 0)) return null;
  return roofM2 * rainMm * runoff; // litros/año (1 mm sobre 1 m² = 1 L)
}

export function batteryKWh(dailyKWh, days, dod) {
  if (!(dailyKWh > 0) || !(days > 0) || !(dod > 0 && dod <= 1)) return null;
  return (dailyKWh * days) / dod;
}

const link = (id) => {
  const s = SOURCES[id];
  return `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.short)}</a>`;
};
const search = (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;

export function energyView(d) {
  const e = d.energy || {};
  const runoff = e.runoff ?? ENERGY_ASSUMPTIONS.runoff;
  const dod = e.dod ?? ENERGY_ASSUMPTIONS.dod;
  const liters = rainHarvest(e.roof, e.rain, runoff);
  const batt = batteryKWh(e.daily, e.days, dod);
  const fst = forecastStatus(d.forecast);
  const maxWind = fst.state === 'fresh' && fst.days.length ? Math.max(...fst.days.map((x) => x.wind || 0)) : null;
  const island = d.location?.island && !String(d.location.island).startsWith('Ficticia') ? d.location.island : 'Canarias';
  const plants = [...new Set(d.elements.filter((x) => x.kind === 'plant').map((x) => speciesOf(x)?.name).filter(Boolean))];
  return `
  <p class="note">Estimaciones <strong>orientativas</strong>. No te decimos qué equipo comprar: te enseñamos el cálculo, sus supuestos y lo que falta medir.</p>
  <section class="card" id="water"><h2>Agua de lluvia</h2>
    <div class="row2">
      <label>Superficie de tejado que recoge (m²)<input id="en_roof" type="number" min="0" step="1" value="${e.roof ?? ''}"></label>
      <label>Lluvia anual de tu zona (mm)<input id="en_rain" type="number" min="0" step="10" value="${e.rain ?? ''}"></label>
    </div>
    <label>Fracción que se recoge (supuesto)<input id="en_runoff" type="number" min="0.1" max="1" step="0.05" value="${runoff}"></label>
    <p id="waterOut">${liters != null ? `≈ <strong>${fmt(liters / 1000, 1)} m³ al año</strong> (${fmt(liters, 0)} L) = superficie × lluvia × ${fmt(runoff, 2)}.` : 'Falta un dato. No ponemos una lluvia por defecto: busca la de tu zona en ' + link('aemetAtlas') + '.'}</p>
    <p class="muted small">Qué falta medir: cuánta agua gastas en riego (un contador en la toma) y si la lluvia llega concentrada en pocos días, que decide el tamaño del depósito. No hay base en esta beta para estimar el riego de cada planta.</p>
  </section>
  <section class="card" id="solar"><h2>Solar y baterías</h2>
    <p>Son cosas distintas: las placas <em>producen</em> de día; las baterías <em>guardan</em> para la noche o días nublados.</p>
    <div class="row2">
      <label>Consumo diario (kWh)<input id="en_daily" type="number" min="0" step="0.1" value="${e.daily ?? ''}"></label>
      <label>Días de autonomía<input id="en_days" type="number" min="0" step="0.5" value="${e.days ?? ''}"></label>
    </div>
    <label>Fracción usable de la batería (supuesto; depende del tipo)<input id="en_dod" type="number" min="0.1" max="1" step="0.05" value="${dod}"></label>
    <p id="battOut">${batt != null ? `Batería ≈ <strong>${fmt(batt, 1)} kWh</strong> = consumo × días ÷ ${fmt(dod, 2)}.` : 'Escribe tu consumo diario (mira tus facturas o un medidor de enchufe) y cuántos días quieres aguantar sin sol.'}</p>
    <p>Potencia de placas: <strong>no la calculamos</strong>, depende de las horas de sol de tu sitio, la inclinación y las sombras. Calcúlala tú en ${link('pvgis')} (gratuito; lo abres tú, no le enviamos nada).</p>
  </section>
  <section class="card" id="wind"><h2>Eólica</h2>
    <p><strong>Previsión de viento ≠ medición para dimensionar.</strong> La previsión te dice si mañana sopla; para saber si un aerogenerador compensa hace falta medir el viento en tu sitio, a la altura donde iría, durante mucho tiempo.</p>
    <p id="windOut">${maxWind != null ? `Previsión de esta semana: hasta ${fmt(maxWind, 0)} km/h de viento medio máximo diario (modelo a escala de km). No sirve para dimensionar.` : 'Sin previsión vigente. Aunque la tuvieras, no serviría para dimensionar.'}</p>
    <p class="muted small">No hay base en esta beta para recomendar eólica en tu parcela.</p>
  </section>
  <section class="card" id="buy"><h2>Buscar dónde comprar</h2>
    <p class="muted small">Búsquedas que abres tú. No mostramos precios ni catálogos, ni vendemos nada.</p>
    <ul>
      ${plants.map((p) => `<li><a href="${search(`plantón ${p} vivero ${island}`)}" target="_blank" rel="noopener">Vivero con ${esc(p.toLowerCase())} en ${esc(island)}</a></li>`).join('')}
      <li><a href="${search(`depósito agua de lluvia ${island}`)}" target="_blank" rel="noopener">Depósitos de agua de lluvia en ${esc(island)}</a></li>
      <li><a href="${search(`instalador fotovoltaica aislada ${island}`)}" target="_blank" rel="noopener">Instaladores de solar aislada en ${esc(island)}</a></li>
    </ul>
  </section>`;
}

export function bindEnergy(d, onChange, rerender) {
  const map = { en_roof: 'roof', en_rain: 'rain', en_runoff: 'runoff', en_daily: 'daily', en_days: 'days', en_dod: 'dod' };
  Object.entries(map).forEach(([id, key]) => {
    const inp = document.getElementById(id);
    if (!inp) return;
    inp.addEventListener('change', () => {
      d.energy = d.energy || {};
      const v = parseFloat(String(inp.value).replace(',', '.'));
      d.energy[key] = Number.isFinite(v) ? v : undefined;
      onChange();
      rerender();
    });
  });
}
