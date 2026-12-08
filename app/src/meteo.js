// Previsión de esta semana (Open-Meteo). Se pide solo con permiso del usuario,
// se envían coordenadas redondeadas (~1 km) y se guarda con su hora de descarga.
export const VALID_HOURS = 6; // regla de la app: pasado este tiempo, la previsión se marca como caducada

export function roundCoord(v) {
  return Math.round(v * 100) / 100;
}

export function forecastUrl(lat, lon) {
  const p = new URLSearchParams({
    latitude: String(roundCoord(lat)),
    longitude: String(roundCoord(lon)),
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant',
    timezone: 'auto',
    forecast_days: '7',
  });
  return 'https://api.open-meteo.com/v1/forecast?' + p.toString();
}

export async function fetchForecast(lat, lon, placeLabel, fetchImpl = fetch) {
  const res = await fetchImpl(forecastUrl(lat, lon), { signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined });
  if (!res.ok) throw new Error('El servicio respondió ' + res.status);
  const j = await res.json();
  const d = j.daily;
  if (!d || !Array.isArray(d.time)) throw new Error('Respuesta sin previsión diaria');
  return {
    source: 'openmeteo',
    lat: roundCoord(lat), lon: roundCoord(lon), placeLabel,
    elevation: typeof j.elevation === 'number' ? j.elevation : null,
    fetchedAt: Date.now(),
    days: d.time.map((t, i) => ({
      date: t,
      tmax: d.temperature_2m_max?.[i], tmin: d.temperature_2m_min?.[i],
      rain: d.precipitation_sum?.[i], wind: d.wind_speed_10m_max?.[i],
      gust: d.wind_gusts_10m_max?.[i], dir: d.wind_direction_10m_dominant?.[i],
    })),
  };
}

export function forecastStatus(fc, now = Date.now()) {
  if (!fc) return { state: 'none' };
  const ageH = (now - fc.fetchedAt) / 3600000;
  const today = new Date(now).toISOString().slice(0, 10);
  const days = fc.days.filter((d) => d.date >= today);
  if (ageH > VALID_HOURS) return { state: 'stale', ageH, days };
  return { state: 'fresh', ageH, days };
}

const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
export function dirLabel(deg) {
  if (typeof deg !== 'number') return '—';
  return DIRS[Math.round(deg / 45) % 8];
}
