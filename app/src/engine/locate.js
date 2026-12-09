// De latitud y longitud a datos útiles del lugar. Todo lo que sale de aquí es una
// ESTIMACIÓN que el usuario puede corregir, y se muestra con su origen.

// Cumbres con coordenadas verificadas (Wikipedia, consultada el 9-12-2026).
// Solo estimamos la vertiente en islas de forma aproximadamente cónica alrededor de su cumbre.
// La Palma, Lanzarote y Fuerteventura son alargadas y su punto más alto no está en el centro:
// ahí no hay base para estimar la vertiente por la posición, y lo decimos.
export const SUMMITS = [
  { island: 'Tenerife', name: 'Teide', lat: 28.27306, lon: -16.63944, radiusKm: 45, vertiente: true },
  { island: 'Gran Canaria', name: 'Pico de las Nieves', lat: 27.96194, lon: -15.57167, radiusKm: 30, vertiente: true },
  { island: 'La Palma', name: 'Roque de los Muchachos', lat: 28.75472, lon: -17.885, radiusKm: 12, vertiente: false },
  { island: 'Lanzarote', name: 'Peñas del Chache', lat: 29.11944, lon: -13.52083, radiusKm: 10, vertiente: false },
];

// Franja de medianías: 600–1500 m (Wikipedia, «Zona de medianías (Canarias)»). Fuente divulgativa:
// la zona derivada de la altitud es orientativa y se puede cambiar a mano.
export const MEDIANIAS = { min: 600, max: 1500 };

export function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toR = (d) => (d * Math.PI) / 180;
  const dLat = toR(lat2 - lat1);
  const dLon = toR(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toR(lat1)) * Math.cos(toR(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function bearingDeg(lat1, lon1, lat2, lon2) {
  const toR = (d) => (d * Math.PI) / 180;
  const y = Math.sin(toR(lon2 - lon1)) * Math.cos(toR(lat2));
  const x = Math.cos(toR(lat1)) * Math.sin(toR(lat2)) - Math.sin(toR(lat1)) * Math.cos(toR(lat2)) * Math.cos(toR(lon2 - lon1));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// {island, summit, distKm} o null si no podemos decir la isla con seguridad.
export function islandFromCoords(lat, lon) {
  let best = null;
  for (const s of SUMMITS) {
    const d = distanceKm(lat, lon, s.lat, s.lon);
    if (d <= s.radiusKm && (!best || d < best.distKm)) best = { island: s.island, summit: s, distKm: d };
  }
  return best;
}

// {vertiente, bearing, text} o {vertiente: null, text} si no hay base.
export function vertienteFromCoords(lat, lon) {
  const m = islandFromCoords(lat, lon);
  if (!m) return { vertiente: null, text: 'No reconocemos la isla con seguridad por la posición: elige la vertiente a mano.' };
  if (!m.summit.vertiente) return { vertiente: null, island: m.island, text: `${m.island} es alargada y su cumbre no está en el centro: no hay base para estimar la vertiente por la posición. Elígela a mano.` };
  const b = bearingDeg(m.summit.lat, m.summit.lon, lat, lon);
  const v = b >= 315 || b < 45 ? 'norte' : b < 135 ? 'este' : b < 225 ? 'sur' : 'oeste';
  return { vertiente: v, island: m.island, bearing: b, text: `Estimada: tu punto está al ${v} de ${m.summit.name} (a ${Math.round(m.distKm)} km). Corrígela si tu ladera mira a otro lado.` };
}

export function zonaFromAltitud(alt) {
  if (alt == null || !Number.isFinite(alt)) return null;
  if (alt < MEDIANIAS.min) return 'costa';
  if (alt <= MEDIANIAS.max) return 'medianias';
  return 'cumbre';
}

// Altitud del terreno: Copernicus DEM GLO-90 vía Open-Meteo. Coordenadas a 3 decimales (~100 m).
export function elevationUrl(lat, lon) {
  const r = (v) => Math.round(v * 1000) / 1000;
  return `https://api.open-meteo.com/v1/elevation?latitude=${r(lat)}&longitude=${r(lon)}`;
}

export async function fetchElevation(lat, lon, fetchImpl = fetch) {
  const res = await fetchImpl(elevationUrl(lat, lon));
  if (!res.ok) throw new Error('El servicio respondió ' + res.status);
  const j = await res.json();
  const v = j && Array.isArray(j.elevation) ? j.elevation[0] : null;
  if (typeof v !== 'number') throw new Error('Respuesta sin altitud');
  return v;
}

// Aplica a un diseño lo que se deduce de sus coordenadas, sin pisar lo que el usuario fijó a mano.
export function applyDerived(design, { altitud = undefined, altitudSource = undefined } = {}) {
  const loc = design.location || {};
  const site = { vertiente: 'nose', zona: 'nose', altitud: null, ...(design.site || {}) };
  const src = { ...(site.src || {}) };
  if (typeof loc.lat === 'number' && !loc.approx) {
    const v = vertienteFromCoords(loc.lat, loc.lon);
    design.derived = { vertienteText: v.text, island: v.island || null };
    if (v.island) loc.island = `${v.island} (por la posición)`;
    if (v.vertiente && src.vertiente !== 'manual') { site.vertiente = v.vertiente; src.vertiente = 'posicion'; }
  }
  if (altitud !== undefined && altitud !== null && src.altitud !== 'manual') {
    site.altitud = Math.round(altitud);
    src.altitud = altitudSource;
  }
  const z = zonaFromAltitud(site.altitud);
  if (z && src.zona !== 'manual') { site.zona = z; src.zona = 'altitud'; }
  site.src = src;
  design.site = site;
  design.location = loc;
  return design;
}
