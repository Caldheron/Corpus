// Photos de repas : réduites (1280 px max, JPEG) avec une miniature (256 px max), gardées dans IndexedDB.
// Elles partent vers Céleste (voir sync.js) ; la purge à 30 jours ne touche que les photos déjà envoyées (voir store.purge).
import { putPhoto, getPhoto } from './db.js';
import { uid } from './util.js';

// 'from-image' : les photos prises à la verticale ne partent pas couchées. Repli sans option si le navigateur ne la connaît pas.
async function ouvrir(src) {
  try { return await createImageBitmap(src, { imageOrientation: 'from-image' }); } catch { return createImageBitmap(src); }
}
async function reduire(bmp, max, qualite) {
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', qualite));
  if (!blob) throw new Error('Photo illisible');
  return { blob, w: c.width, h: c.height };
}
export async function enregistrerPhoto(file) {
  const bmp = await ouvrir(file);
  try {
    const g = await reduire(bmp, 1280, 0.72), t = await reduire(bmp, 256, 0.6), id = 'ph-' + uid();
    await putPhoto(id, { blob: g.blob, thumb: t.blob, w: g.w, h: g.h, at: Date.now() });
    return id;
  } finally { bmp.close?.(); }
}
// Photos prises avant la mise à jour : la miniature est fabriquée à la première synchro, à partir de la photo déjà réduite.
export async function assurerMiniature(id) {
  const r = await getPhoto(id);
  if (!r || !r.blob) return null;
  if (!r.thumb) {
    const bmp = await ouvrir(r.blob);
    try { r.thumb = (await reduire(bmp, 256, 0.6)).blob; } finally { bmp.close?.(); }
    await putPhoto(id, r);
  }
  return r;
}
export async function urlPhoto(id) { const r = await getPhoto(id); return r ? URL.createObjectURL(r.blob) : null; }
