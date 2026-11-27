// Photos de repas : réduites (1280 px max, JPEG), gardées dans IndexedDB, supprimées après 30 jours (voir store.purge)
import { putPhoto, getPhoto } from './db.js';
import { uid } from './util.js';
export async function enregistrerPhoto(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.72)), id = 'ph-' + uid();
  await putPhoto(id, { blob, w: c.width, h: c.height, at: Date.now() });
  return id;
}
export async function urlPhoto(id) { const r = await getPhoto(id); return r ? URL.createObjectURL(r.blob) : null; }
