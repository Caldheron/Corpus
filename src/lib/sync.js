// Synchronisation avec le mode Corpus de Céleste (via Tailscale, en HTTPS). Voyant : vert = synchronisé, doré = en attente, braise = non connecté.
// Protocole (corpus_sync.py côté Céleste) :
//   POST {adresse}/sync/v1/corpus        { format, client, since, items:{coll:[…]}, docs:{fiche}, out:{clé:mod} }
//   réponse                              { app:'celeste', rev, items, docs, outbox:{clé:{mod,data}}, conflicts, skipped }
//   POST {adresse}/sync/v1/corpus/photo  JPEG brut, une requête par fichier (image puis miniature)
// Collections : sommeil, poids, repas, seances (téléphone -> Céleste, le plus récent gagne) ; lieux, exercices, equip, supprimes
// (dans les deux sens) ; fiche (document). Les repas à venir (plans) ne partent jamais ; Céleste ne renvoie que sa « boîte d'envoi »
// (repas préparés, séance préparée), appliquée par la fonction `hooks.outbox` fournie par l'appli.
// Suivi par élément (`map`) : aucune dépendance aux horloges. Un élément modifié ici pendant la synchro n'est pas écrasé.
import { live } from './util.js';
export const FORMAT = 1, CLIENT = 'corpus';
const ms = v => Number.isFinite(v) ? v : 0;
const isArr = Array.isArray, str = v => typeof v === 'string';
const k = (coll, id) => coll + ':' + id;
export const newMeta = () => ({ url: '', key: '', rev: 0, lastSyncAt: 0, err: null, map: {}, docMap: {}, out: {}, photos: {}, conflicts: [] });
const fixMeta = M => { M.map ||= {}; M.docMap ||= {}; M.out ||= {}; M.photos ||= {}; M.conflicts ||= []; return M; };

/* ---------- ce qui part ---------- */
function collect(S) {
  const T = S.traces || {};
  return {
    sommeil: S.sommeil || [], poids: S.poids || [], repas: S.repas || [], seances: S.seances || [],
    lieux: [...(S.lieux || []), ...(T.lieux || [])],
    exercices: [...(S.exercicesPerso || []), ...(T.exercices || [])],
    equip: [...(S.equipementPerso || []), ...(T.equip || [])],
    supprimes: Object.entries(S.supprimesMod || {}).map(([id, v]) => ({ id, mod: v.mod, del: !!v.del, delAt: v.delAt }))
  };
}
export function outgoing(S, M) {
  fixMeta(M);
  const items = {}; let n = 0;
  for (const [coll, list] of Object.entries(collect(S))) {
    const out = list.filter(e => e && M.map[k(coll, e.id)] !== ms(e.mod)).map(e => ({ ...e, mod: ms(e.mod) }));
    if (out.length) { items[coll] = out; n += out.length; }
  }
  const docs = {};
  if (ms(S.fiche?.mod) > 0 && M.docMap.fiche !== ms(S.fiche.mod)) { docs.fiche = { ...S.fiche, mod: ms(S.fiche.mod) }; n++; }
  return { items, docs, n };
}
// Repas avec photo (non supprimés) dont la photo n'a pas encore été traitée par Céleste.
export const photosEnAttente = (S, M) => live(S.repas).filter(r => r.photo && !(M.photos || {})[r.photo]);
export function status(S, M) {
  fixMeta(M);
  if (!M.url || !M.key) return { state: 'off', ready: false, text: !M.url && !M.key ? 'Synchro non configurée' : !M.url ? 'Adresse de Céleste manquante' : 'Clé de synchro manquante' };
  if (M.err) return { state: 'off', ready: true, text: 'Non connecté à Céleste', detail: M.err };
  if (!M.lastSyncAt) return { state: 'wait', ready: true, text: 'En attente de la première synchro' };
  const n = outgoing(S, M).n, p = photosEnAttente(S, M).length;
  if (n || p) {
    const t = [];
    if (n) t.push(n + ' changement' + (n > 1 ? 's' : '') + ' en attente');
    if (p) t.push(p + ' photo' + (p > 1 ? 's' : '') + ' en attente d’envoi');
    return { state: 'wait', ready: true, pending: n, photos: p, text: t.join(' · ') };
  }
  return { state: 'sync', ready: true, pending: 0, photos: 0, text: 'Synchronisé avec Céleste' };
}

/* ---------- ce qui arrive ---------- */
const nombres = a => (isArr(a) ? a : []).filter(x => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
const cleanLieu = r => ({ ...r, id: r.id, nom: r.nom.trim() || 'Lieu', equipement: r.equipement.filter(str), mod: ms(r.mod),
  charges: { halteres: nombres(r.charges?.halteres), kettlebell: nombres(r.charges?.kettlebell), barre: nombres(r.charges?.barre) } });
const cleanExo = r => ({ ...r, id: r.id, nom: r.nom, bloc: ['corps', 'etirements', 'meditation'].includes(r.bloc) ? r.bloc : 'corps',
  muscles: isArr(r.muscles) ? r.muscles : [], materiel: isArr(r.materiel) ? r.materiel : [], mode: str(r.mode) ? r.mode : 'fixe',
  minutes: Number.isFinite(r.minutes) ? r.minutes : 5, niveaux: isArr(r.niveaux) && r.niveaux.length ? r.niveaux : ['Standard'],
  adulteSeulement: !!r.adulteSeulement, description: str(r.description) ? r.description : '', perso: true, mod: ms(r.mod) });
const VALIDE = {
  sommeil: r => str(r.d) && Number.isFinite(r.heures), poids: r => str(r.d) && Number.isFinite(r.kg),
  repas: r => str(r.d) && str(r.type), seances: r => str(r.date) && str(r.type) && isArr(r.exercices) && Number.isFinite(r.dureeReelleS),
  lieux: r => str(r.nom) && isArr(r.equipement), exercices: r => str(r.nom), equip: r => str(r.nom), supprimes: () => true
};
const rempl = (arr, o) => { const i = arr.findIndex(x => x.id === o.id); if (i >= 0) arr[i] = o; else arr.push(o); };
const retire = (arr, id) => { const i = arr.findIndex(x => x.id === id); if (i >= 0) arr.splice(i, 1); };
const sansTrace = (S, coll, id) => retire(S.traces[coll], id);

// Applique les éléments reçus. Renvoie le nombre d'éléments pris en compte.
function recevoir(S, M, coll, list, t0) {
  let n = 0;
  for (const r of isArr(list) ? list : []) {
    if (!r || !str(r.id) || !VALIDE[coll](r)) continue;
    const mod = ms(r.mod), id = r.id;
    if (coll === 'sommeil' || coll === 'poids' || coll === 'repas' || coll === 'seances') {
      const cur = S[coll].find(x => x.id === id);
      if (cur && ms(cur.mod) > t0) continue;
      const o = { ...r, mod };
      if (coll === 'repas') { o.photo = str(r.photo) ? r.photo : null; if (o.kcal === undefined) o.kcal = null; }
      rempl(S[coll], o);
    } else if (coll === 'lieux') {
      const cur = S.lieux.find(x => x.id === id);
      if (cur && ms(cur.mod) > t0) continue;
      if (r.del) {
        if (cur) { if (S.lieux.length < 2) continue; retire(S.lieux, id); }
      } else {
        const o = cleanLieu(r);
        if (S.lieux.some(x => x.nom === o.nom && x.id !== id)) o.nom += ' (2)';       // deux lieux de même nom casseraient la recherche par nom
        if (cur && cur.nom !== o.nom && S.lieuActif === cur.nom) S.lieuActif = o.nom;
        rempl(S.lieux, o); sansTrace(S, 'lieux', id);
      }
      if (!S.lieux.some(x => x.nom === S.lieuActif)) S.lieuActif = S.lieux[0].nom;
    } else if (coll === 'exercices') {
      const cur = S.exercicesPerso.find(x => x.id === id);
      if (cur && ms(cur.mod) > t0) continue;
      if (r.del) {
        retire(S.exercicesPerso, id);
        for (const t of ['f', 'e', 'm']) { const s = S.seanceLibre?.[t]; if (s) { s.items = s.items.filter(i => i.exoId !== id); s.retires = s.retires.filter(i => i.exoId !== id); } }
      } else { rempl(S.exercicesPerso, cleanExo(r)); sansTrace(S, 'exercices', id); }
    } else if (coll === 'equip') {
      const cur = S.equipementPerso.find(x => x.id === id);
      if (cur && ms(cur.mod) > t0) continue;
      if (r.del) retire(S.equipementPerso, id); else { rempl(S.equipementPerso, { id, nom: r.nom, mod }); sansTrace(S, 'equip', id); }
    } else if (coll === 'supprimes') {
      const cur = S.supprimesMod[id];
      if (cur && ms(cur.mod) > t0) continue;
      if (r.del) { S.supprimesMod[id] = { mod, del: true, delAt: ms(r.delAt) || mod }; S.exercicesSupprimes = S.exercicesSupprimes.filter(x => x !== id); }
      else { S.supprimesMod[id] = { mod, del: false }; if (!S.exercicesSupprimes.includes(id)) S.exercicesSupprimes.push(id); }
    } else continue;
    M.map[k(coll, id)] = mod; n++;
  }
  return n;
}

const fail = (M, why) => { M.err = why; return { ok: false, message: 'Synchro impossible : ' + why }; };

// Modifie S et M en place. `hooks.outbox(clé, { mod, data })` applique un envoi de Céleste (repas préparés, séance préparée) ;
// elle renvoie false pour différer (ex. séance en cours) : l'envoi sera redonné à la synchro suivante.
export async function runSync(S, M, { fetchImpl = globalThis.fetch, now = Date.now, timeoutMs = 20000, hooks = {} } = {}) {
  fixMeta(M);
  if (!M.url || !M.key) return { ok: false, message: !M.url ? 'Adresse de Céleste manquante' : 'Clé de synchro manquante' };
  const t0 = now(), out = outgoing(S, M);
  const sent = Object.entries(out.items).flatMap(([c, l]) => l.map(e => [k(c, e.id), e.mod])), sentFiche = out.docs.fiche?.mod;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeoutMs); let res;
  try {
    res = await fetchImpl(M.url.replace(/\/+$/, '') + '/sync/v1/corpus', { method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + M.key },
      body: JSON.stringify({ format: FORMAT, client: CLIENT, since: M.rev || 0, items: out.items, docs: out.docs, out: M.out }) });
  } catch { return fail(M, 'Céleste injoignable (PC éteint ou Tailscale coupé ?)'); } finally { clearTimeout(timer); }
  if (res.status === 401 || res.status === 403) return fail(M, 'clé refusée');
  if (!res.ok) return fail(M, 'erreur ' + res.status);
  let d; try { d = await res.json(); } catch { return fail(M, 'réponse illisible'); }
  if (!d || d.app !== 'celeste' || !Number.isFinite(d.rev) || (d.items && typeof d.items !== 'object')) return fail(M, 'réponse inattendue');
  sent.forEach(([key, m]) => { M.map[key] = m; });
  if (sentFiche != null) M.docMap.fiche = sentFiche;
  let received = 0, outbox = 0;
  try {
    for (const coll of ['lieux', 'exercices', 'equip', 'supprimes', 'sommeil', 'poids', 'repas', 'seances']) received += recevoir(S, M, coll, (d.items || {})[coll], t0);
    const f = d.docs?.fiche;
    if (f && typeof f === 'object' && ms(S.fiche.mod) <= t0 && ms(f.mod) >= ms(S.fiche.mod)) { Object.assign(S.fiche, f); S.fiche.mod = ms(f.mod); M.docMap.fiche = S.fiche.mod; received++; }
    for (const [key, e] of Object.entries(d.outbox || {})) {
      if (!e || !Number.isFinite(e.mod) || e.data == null || typeof hooks.outbox !== 'function') continue;
      if (hooks.outbox(key, e) !== false) { M.out[key] = e.mod; outbox++; }
    }
  } catch (e) { return fail(M, 'données reçues inexploitables (' + (e && e.message || e) + ')'); }
  const cf = isArr(d.conflicts) ? d.conflicts : [];
  if (cf.length) M.conflicts = M.conflicts.concat(cf.map(c => ({ id: c.id, title: String(c.title || ''), kept: c.kept, at: t0 }))).slice(-20);
  M.rev = d.rev; M.lastSyncAt = t0; M.err = null;
  return { ok: true, sent: sent.length, received, outbox, conflicts: cf };
}

/* ---------- photos : image puis miniature, une photo à la fois, sans danger si répété ---------- */
// `charger(id)` rend { blob, thumb, w, h, at } (la miniature est fabriquée si elle manque) ou null si la photo n'existe plus.
export async function envoyerPhotos(S, M, { charger, fetchImpl = globalThis.fetch, timeoutMs = 60000 } = {}) {
  fixMeta(M);
  const base = M.url.replace(/\/+$/, '') + '/sync/v1/corpus/photo', res = { sent: 0, refused: 0, left: 0, why: null };
  const todo = photosEnAttente(S, M);
  for (const r of todo) {
    const id = r.photo; let rec = null;
    try { rec = await charger(id); } catch { rec = null; }
    if (!rec || !rec.blob) { M.photos[id] = 'absente'; continue; }            // photo disparue du téléphone : inutile d'insister
    let ok = true;
    for (const kind of ['img', 'thumb']) {
      const body = kind === 'img' ? rec.blob : rec.thumb;
      if (!body) continue;
      const q = new URLSearchParams({ id, kind, repas: r.id, at: String(ms(rec.at)), w: String(ms(rec.w)), h: String(ms(rec.h)) });
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeoutMs); let rs;
      try { rs = await fetchImpl(base + '?' + q, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'image/jpeg', Authorization: 'Bearer ' + M.key }, body }); }
      catch { res.why = 'Céleste injoignable'; ok = false; break; } finally { clearTimeout(timer); }
      if (rs.status === 400) { M.photos[id] = 'refusee'; res.refused++; ok = null; break; }   // pas un JPEG ou trop lourd : réessayer ne servirait à rien
      if (!rs.ok) { res.why = rs.status === 401 || rs.status === 403 ? 'clé refusée' : 'erreur ' + rs.status; ok = false; break; }
    }
    if (ok === false) break;                                                   // coupure : on reprendra à cette photo, sans doublon
    if (ok) { M.photos[id] = 'envoyee'; res.sent++; }
  }
  res.left = photosEnAttente(S, M).length;
  return res;
}
// Oublie les photos qui ne sont plus référencées par aucun repas (purgées).
export function nettoyerPhotos(S, M) {
  fixMeta(M);
  const vues = new Set(S.repas.map(r => r.photo).filter(Boolean));
  for (const id of Object.keys(M.photos)) if (!vues.has(id)) delete M.photos[id];
}
