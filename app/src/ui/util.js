export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const fmt = (n, d = 1) => (n == null || Number.isNaN(n) ? '—' : (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('es-ES'));

export function timeLabel(ts) {
  return new Date(ts).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function download(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

import { SOURCES } from '../data/sources.js';
export function srcLink(ref) {
  // ref: id de SOURCES o {id, url} (ficha concreta de una especie)
  const id = typeof ref === 'object' ? ref.id : ref;
  const s = SOURCES[id];
  if (!s) return '';
  const url = (typeof ref === 'object' && ref.url) || s.url;
  return url ? `<a href="${esc(url)}" target="_blank" rel="noopener" title="${esc(s.title)}">[${esc(s.short)}]</a>` : `<span title="${esc(s.title)}">[${esc(s.short)}]</span>`;
}
