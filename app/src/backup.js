// Copia de seguridad completa: diseños, diario y FOTOS, en un único archivo que guarda el usuario.
import { getBlob, putBlob, blobToDataURL, dataURLToBlob, friendlyError } from './photos.js';
import { migrate, putDesigns, SCHEMA } from './store.js';

export async function buildBackup(designs) {
  const photos = {};
  let missing = 0;
  for (const d of designs) {
    for (const p of d.photos || []) {
      if (p.id.startsWith('asset:') || photos[p.id]) continue;
      const b = await getBlob(p.id).catch(() => null);
      if (b) photos[p.id] = await blobToDataURL(b);
      else missing++;
    }
  }
  return {
    text: JSON.stringify({ app: 'finca-viva-beta', kind: 'copia-completa', schema: SCHEMA, exportedAt: new Date().toISOString(), designs, photos }),
    count: { designs: designs.length, photos: Object.keys(photos).length, missing },
  };
}

export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('El archivo no es una copia de Finca Viva (no se puede leer).'); }
  if (data && data.kind === 'copia-completa' && Array.isArray(data.designs)) return data;
  if (data && data.design && Array.isArray(data.design.elements)) return { designs: [data.design], photos: {} }; // export antiguo, sin fotos
  throw new Error('El archivo no es una copia de Finca Viva.');
}

// Restaura: primero las fotos (si falla una, no se toca ningún diseño), luego los diseños.
export async function restoreBackup(data) {
  const ids = Object.keys(data.photos || {});
  let done = 0;
  for (const id of ids) {
    try {
      await putBlob(id, await dataURLToBlob(data.photos[id]));
      done++;
    } catch (e) {
      throw new Error(`Se restauraron ${done} de ${ids.length} fotos y se paró: ${friendlyError(e)} No se ha cambiado ningún diseño.`);
    }
  }
  const designs = data.designs.map(migrate);
  putDesigns(designs);
  return { designs: designs.length, photos: done };
}
