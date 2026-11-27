// Stockage local : IndexedDB « corpus » (ne jamais renommer). Clés « state » et « sync » ; photos dans un magasin séparé.
let dbp = null;
const open = () => dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open('corpus', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('photos'); };
  r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
}));
const get = (store, key) => open().then(db => new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).get(key); q.onsuccess = () => res(q.result ?? null); q.onerror = () => rej(q.error); }));
const put = (store, key, val) => open().then(db => new Promise((res, rej) => { const t = db.transaction(store, 'readwrite'); t.objectStore(store).put(val, key); t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }));
const del = (store, key) => open().then(db => new Promise((res, rej) => { const t = db.transaction(store, 'readwrite'); t.objectStore(store).delete(key); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }));
export const load = () => get('kv', 'state');
export const save = s => put('kv', 'state', JSON.parse(JSON.stringify(s)));
export const loadMeta = () => get('kv', 'sync');
export const saveMeta = m => put('kv', 'sync', JSON.parse(JSON.stringify(m)));
export const putPhoto = (id, rec) => put('photos', id, rec);
export const getPhoto = id => get('photos', id);
export const delPhoto = id => del('photos', id);
export const clearAll = () => open().then(db => new Promise((res, rej) => { const t = db.transaction(['kv', 'photos'], 'readwrite'); t.objectStore('kv').clear(); t.objectStore('photos').clear(); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }));
