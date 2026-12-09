// Fotos del usuario: se guardan como Blob en IndexedDB (no en localStorage).
// Nunca salen del dispositivo salvo en la copia de seguridad que el propio usuario exporta.
const DB = 'fv_media_v1';
const STORE = 'photos';
const MAX_SIDE = 1600; // px: reducimos para no llenar el móvil
const QUALITY = 0.82;

let dbp = null;
function db() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      if (!('indexedDB' in self)) { reject(new Error('Este navegador no permite guardar fotos (IndexedDB no disponible).')); return; }
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('No se pudo abrir el almacén de fotos.'));
    });
  }
  return dbp;
}

function tx(mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    let out;
    let t;
    try {
      t = d.transaction(STORE, mode);
      out = fn(t.objectStore(STORE));
    } catch (e) { reject(e); return; }
    t.oncomplete = () => resolve(out && 'result' in out ? out.result : out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Operación cancelada'));
  }));
}

export class StorageFullError extends Error {}

export function friendlyError(e) {
  const name = (e && (e.name || '')) + ' ' + (e && e.message ? e.message : '');
  if (e instanceof StorageFullError || /Quota/i.test(name)) return 'No queda espacio en el móvil para esta foto. Lo que ya tenías guardado sigue intacto. Libera espacio o exporta una copia de seguridad y borra fotos antiguas.';
  return 'No se pudo guardar la foto: ' + (e && e.message ? e.message : 'error desconocido') + '. Lo ya guardado sigue intacto.';
}

async function loadBitmap(file) {
  if ('createImageBitmap' in self) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* sigue */ }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve(img); URL.revokeObjectURL(url); };
    img.onerror = () => { reject(new Error('No se pudo leer la imagen')); URL.revokeObjectURL(url); };
    img.src = url;
  });
}

export async function shrink(file) {
  const bmp = await loadBitmap(file);
  const w = bmp.width;
  const h = bmp.height;
  const k = Math.min(1, MAX_SIDE / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', QUALITY));
  if (!blob) throw new Error('No se pudo procesar la imagen');
  return blob;
}

export async function hasRoomFor(bytes) {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      if (quota && quota - usage < bytes * 2) return false;
    }
  } catch { /* si no se puede estimar, intentamos guardar y capturamos el error */ }
  return true;
}

let persistAsked = false;
async function askPersist() {
  if (persistAsked) return;
  persistAsked = true;
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch { /* opcional */ }
}

// Guarda un archivo de imagen. Devuelve el id.
export async function savePhotoFile(file, id) {
  const blob = file.type === 'image/jpeg' && file.size < 400000 ? file : await shrink(file);
  if (!(await hasRoomFor(blob.size))) throw new StorageFullError('sin espacio');
  await tx('readwrite', (s) => s.put(blob, id));
  askPersist();
  return id;
}

export function putBlob(id, blob) {
  return tx('readwrite', (s) => s.put(blob, id));
}

export function getBlob(id) {
  return tx('readonly', (s) => s.get(id));
}

export function deleteBlob(id) {
  return tx('readwrite', (s) => s.delete(id));
}

const urlCache = new Map();
export async function photoURL(id) {
  if (!id) return null;
  if (id.startsWith('asset:')) return './' + id.slice(6);
  if (urlCache.has(id)) return urlCache.get(id);
  const b = await getBlob(id);
  if (!b) return null;
  const u = URL.createObjectURL(b);
  urlCache.set(id, u);
  return u;
}

export function forgetURL(id) {
  const u = urlCache.get(id);
  if (u) { URL.revokeObjectURL(u); urlCache.delete(id); }
}

// Rellena <img data-photo="id"> tras cada render.
export function hydrate(root = document) {
  root.querySelectorAll('img[data-photo]').forEach(async (img) => {
    const id = img.dataset.photo;
    try {
      const u = await photoURL(id);
      if (u) img.src = u;
      else img.replaceWith(Object.assign(document.createElement('span'), { className: 'ph-missing', textContent: 'Foto no encontrada en este dispositivo' }));
    } catch {
      img.alt = 'No se pudo cargar la foto';
    }
  });
}

export async function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export async function dataURLToBlob(u) {
  const res = await fetch(u);
  return res.blob();
}
