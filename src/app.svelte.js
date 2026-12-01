// État réactif de l'application, annulation, persistance et actions. Les calculs vivent dans lib/ (modules purs).
import { defaultState, migrate, purge, exportJSON, importJSON } from './lib/store.js';
import { load, save, loadMeta, saveMeta, delPhoto, clearAll } from './lib/db.js';
import { today, uid, stamp, live, sum } from './lib/util.js';
import { allEx, exoById, lieuDe, formeDuJour, niveauConseille, proposer, nouvelItem, memo, stepCharge, chargeActive, chargesDe, dureeS, estNouveau } from './lib/calc.js';
import { newMeta, status, runSync, envoyerPhotos, nettoyerPhotos } from './lib/sync.js';
import { assurerMiniature } from './lib/photos.js';
import { EX, TYPES, typeDe } from './lib/data.js';

export const S = $state(defaultState());
export const ui = $state({ ready: false, page: 'home', sub: null, sheet: null, snack: '', toast: '', error: '', tick: 0, typ: 'f', lt: 'f', lieuEdit: '', chrono: null, needUpdate: false, syncing: false, meta: newMeta() });

/* ---------- persistance ---------- */
let saveT = null;
export function commit(auto = true) {
  clearTimeout(saveT);
  saveT = setTimeout(() => save($state.snapshot(S)).then(() => { if (ui.error.startsWith('Sauvegarde')) ui.error = ''; }).catch(e => { ui.error = 'Sauvegarde impossible : ' + (e && e.message || e); }), 150);
  if (auto) planifierSync();
}
export const commitMeta = () => saveMeta($state.snapshot(ui.meta)).catch(() => {});
export async function boot() {
  try { Object.assign(S, migrate(await load())); } catch (e) { ui.error = 'Lecture impossible : ' + (e && e.message || e); }
  try { const m = await loadMeta(); if (m) Object.assign(ui.meta, m); } catch { /* facultatif */ }
  purgerPhotos();
  ensureSessions(); ui.ready = true; commit(false);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') auto(120000); });
  window.addEventListener('online', () => auto(30000));
  setTimeout(() => auto(0), 1500);
  setInterval(() => { ui.tick++; }, 60000);
  try { navigator.storage?.persist?.(); } catch { /* facultatif */ }
}

/* ---------- synchro avec Céleste ---------- */
// Purge à 30 jours : les photos non envoyées à Céleste sont gardées (sauf si la synchro n'est pas configurée).
function purgerPhotos() {
  const envoyees = ui.meta.url && ui.meta.key ? new Set(Object.keys(ui.meta.photos || {})) : null;
  purge(S, Date.now(), envoyees).forEach(id => delPhoto(id).catch(() => {}));
}
let syncing = false, dernierEssai = 0, autoT = null;
function auto(minMs) {
  if (!ui.ready || !ui.meta.url || !ui.meta.key || syncing || Date.now() - dernierEssai < minMs) return;
  synchroniser();
}
function planifierSync() {
  if (!ui.ready || !ui.meta.url || !ui.meta.key || syncing) return;
  clearTimeout(autoT);
  autoT = setTimeout(() => { const st = status(S, ui.meta); if (st.pending || st.photos) auto(ui.meta.err ? 300000 : 20000); }, 30000);
}
// Repas préparés par Céleste : ceux qu'elle ne propose plus (et que tu n'as pas touchés) sont retirés, les nouveaux sont ajoutés.
function recevoirPlans(data) {
  const liste = Array.isArray(data?.list) ? data.list.filter(p => p && typeof p.id === 'string' && typeof p.texte === 'string') : [], ids = new Set(liste.map(p => p.id));
  for (const p of S.plans) if (p.src === 'celeste' && !p.del && !ids.has(p.id)) del(p);
  let n = 0;
  for (const p of liste) if (!S.plans.some(x => x.id === p.id)) { S.plans.push(stamp({ id: p.id, type: p.type || 'Repas', texte: p.texte, kcal: Number.isFinite(p.kcal) ? p.kcal : null, src: 'celeste', del: false })); n++; }
  recus.repas += n;
  return true;
}
// Séance préparée par Céleste : elle prend la place de la séance du type concerné, sauf si celle-ci est déjà commencée (réessayé plus tard).
function recevoirSeance(t, data) {
  if (S.debut[t]) return false;
  ensureSessions();
  const lieu = S.lieux.find(l => l.nom === data?.lieu || l.id === data?.lieu);
  if (lieu && lieu.nom !== S.lieuActif) utiliserLieu(lieu.nom);
  ensureSessions();
  const L = lieuDe(S, S.lieuActif), f = fi(), items = [];
  for (const o of Array.isArray(data?.items) ? data.items : []) {
    const exo = exoById(S, o.exoId); if (!exo) continue;
    const n = nouvelItem(S, exo, L, f);
    for (const c of ['series', 'reps', 'secondes', 'minutes', 'repos', 'charge', 'niveau']) if (Number.isFinite(o[c])) n[c] = o[c];
    n.man = true; n.fait = false; items.push(n);
  }
  if (items.length) { S.seanceLibre[t] = { items, retires: [], celeste: Date.now() }; recus.seances.push(TYPES[t]); }
  return true;
}
const appliquerOutbox = (key, e) => { const m = /^seance-([fem])$/.exec(key); return key === 'plans' ? recevoirPlans(e.data) : m ? recevoirSeance(m[1], e.data) : true; };
let recus = { repas: 0, seances: [] };
export async function synchroniser({ manuel = false } = {}) {
  if (syncing) return;
  if (!ui.meta.url || !ui.meta.key) { if (manuel) toast('Renseigne l’adresse et la clé de Céleste.'); return; }
  syncing = true; ui.syncing = true; dernierEssai = Date.now(); recus = { repas: 0, seances: [] };
  let msg = '';
  try {
    const r = await runSync(S, ui.meta, { hooks: { outbox: appliquerOutbox } });
    if (!r.ok) msg = r.message;
    else {
      if (!S.lieux.some(l => l.nom === ui.lieuEdit)) ui.lieuEdit = S.lieuActif;
      const p = await envoyerPhotos(S, ui.meta, { charger: assurerMiniature });
      purgerPhotos(); nettoyerPhotos(S, ui.meta);
      const bouts = [];
      if (recus.seances.length) bouts.push('séance ' + recus.seances.join(', ').toLowerCase() + ' reçue de Céleste');
      if (recus.repas) bouts.push(recus.repas + ' repas prévu' + (recus.repas > 1 ? 's' : '') + ' reçu' + (recus.repas > 1 ? 's' : ''));
      if (r.conflicts.length) bouts.push(r.conflicts.length + ' conflit' + (r.conflicts.length > 1 ? 's' : '') + ' (la version la plus récente est gardée)');
      if (p.sent) bouts.push(p.sent + ' photo' + (p.sent > 1 ? 's' : '') + ' envoyée' + (p.sent > 1 ? 's' : ''));
      if (p.refused) bouts.push(p.refused + ' photo' + (p.refused > 1 ? 's' : '') + ' refusée' + (p.refused > 1 ? 's' : '') + ' par Céleste');
      if (p.why) bouts.push('photos en pause : ' + p.why);
      msg = bouts.length ? 'Synchronisé : ' + bouts.join(' · ') : manuel ? 'Déjà à jour avec Céleste.' : '';
    }
  } catch (e) { ui.meta.err = 'erreur inattendue : ' + (e && e.message || e); msg = 'Synchro impossible : ' + ui.meta.err; }
  finally { syncing = false; ui.syncing = false; commit(false); commitMeta(); }
  if (msg && (manuel || ui.meta.err === null)) toast(msg);
}

/* ---------- navigation, feuilles, messages ---------- */
export const go = p => { ui.page = p; ui.sub = null; const m = document.getElementById('main'); if (m) m.scrollTop = 0; };
export const openSheet = (k, p = {}) => { ui.sheet = { k, ...p }; };
export const closeSheet = () => { ui.sheet = null; };
let toastT = null, snackT = null;
export function toast(m) { ui.toast = m; clearTimeout(toastT); toastT = setTimeout(() => { ui.toast = ''; }, 1900); }

/* ---------- annulation (instantané en mémoire, jamais persisté) ---------- */
let UN = null;
export function act(msg, fn) {
  UN = JSON.stringify($state.snapshot(S)); fn(); commit();
  ui.snack = msg; clearTimeout(snackT); snackT = setTimeout(() => { ui.snack = ''; }, 6000);
}
export function undo() {
  if (UN) { Object.assign(S, JSON.parse(UN)); UN = null; commit(); }
  ui.snack = '';
}

/* ---------- aides ---------- */
export const jour = () => today();
const heure = () => { const d = new Date(); return d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0'); };
const del = o => { o.del = true; o.delAt = Date.now(); stamp(o); };
const fi = () => formeDuJour(S, today());

/* ---------- sommeil, poids, fiche ---------- */
function noterJour(coll, prefix, champ, v) {
  const d = today(), id = prefix + d, e = S[coll].find(x => x.id === id);
  if (e) { e[champ] = v; e.del = false; stamp(e); } else S[coll].push(stamp({ id, d, [champ]: v, del: false }));
  commit();
}
export const noterSommeil = h => noterJour('sommeil', 's-', 'heures', h);
export const noterPoids = kg => noterJour('poids', 'p-', 'kg', kg);
export function enregistrerFiche(f) { Object.assign(S.fiche, f); stamp(S.fiche); commit(); }

/* ---------- repas et repas à venir ---------- */
export function enregistrerRepas(d, id) {
  const o = { type: d.type, texte: d.texte || 'Repas noté', kcal: d.kcal || null, photo: d.photo || null };
  if (id) { const m = S.repas.find(x => x.id === id); Object.assign(m, o); stamp(m); }
  else S.repas.push(stamp({ id: uid(), d: today(), h: heure(), ...o, del: false }));
  commit();
}
export const supprimerRepas = id => act('Repas supprimé', () => { del(S.repas.find(x => x.id === id)); });
export function refaireRepas(id) { const m = S.repas.find(x => x.id === id); S.repas.push(stamp({ id: uid(), d: today(), h: heure(), type: m.type, texte: m.texte, kcal: m.kcal, photo: null, del: false })); commit(); toast('Repris aujourd’hui'); }
export const repasVersAVenir = id => act('Remis à venir', () => { const m = S.repas.find(x => x.id === id); del(m); S.plans.unshift(stamp({ id: uid(), type: m.type, texte: m.texte, kcal: m.kcal, del: false })); });
export function enregistrerPlan(d, id) {
  const o = { type: d.type, texte: d.texte || 'Repas prévu', kcal: d.kcal || null };
  if (id) { const p = S.plans.find(x => x.id === id); Object.assign(p, o); stamp(p); } else S.plans.push(stamp({ id: uid(), ...o, del: false }));
  commit();
}
export const supprimerPlan = id => act('Repas retiré', () => { del(S.plans.find(x => x.id === id)); });
export const planVersRepas = id => act('Repas noté', () => { const p = S.plans.find(x => x.id === id); del(p); S.repas.push(stamp({ id: uid(), d: today(), h: heure(), type: p.type, texte: p.texte, kcal: p.kcal, photo: null, del: false })); });

/* ---------- séance libre ---------- */
export function ensureSessions() {
  if (!S.seanceLibre) S.seanceLibre = {};
  for (const t of ['f', 'e', 'm']) if (!S.seanceLibre[t]) S.seanceLibre[t] = { items: proposer(S, t, S.lieuActif, fi()), retires: [] };
}
export const itemsDe = t => S.seanceLibre?.[t]?.items ?? [];
export const retiresDe = t => S.seanceLibre?.[t]?.retires ?? [];
export const trouver = (t, u) => itemsDe(t).find(i => i.uid === u);
// Un même exercice peut figurer plusieurs fois dans une séance (séries à charges différentes) : seule la première ligne compte la démo
// d'un exercice nouveau et sert de mémoire pour les réglages de départ.
export const premiereLigne = i => { const x = exoById(S, i.exoId), f = itemsDe(x ? typeDe(x) : 'f').find(y => y.exoId === i.exoId); return !f || f.uid === i.uid; };
export const demoCompte = i => estNouveau(S, i.exoId) && premiereLigne(i);
export const dureeItem = i => { const e = exoById(S, i.exoId); return e ? dureeS(e, i, S.reglages, demoCompte(i)) : 0; };
export const demarrer = t => { if (!S.debut[t]) S.debut[t] = Date.now(); };
export function cocher(t, u) { const i = trouver(t, u); i.fait = !i.fait; if (i.fait) demarrer(t); commit(); }
export const marquerFait = (t, u) => act('Exercice fait', () => { trouver(t, u).fait = true; demarrer(t); });
export const retirer = (t, u) => act('Exercice retiré', () => { const s = S.seanceLibre[t], i = s.items.find(x => x.uid === u); s.retires.push(i); s.items = s.items.filter(x => x !== i); });
export function remettre(t, u) { const s = S.seanceLibre[t], i = s.retires.find(x => x.uid === u); s.retires = s.retires.filter(x => x !== i); s.items.push(i); commit(); }
export function ajouter(t, exoId, remplace) {
  const exo = exoById(S, exoId), s = S.seanceLibre[t];
  let n = nouvelItem(S, exo, lieuDe(S, S.lieuActif), fi());
  const dup = !remplace && [...s.items].reverse().find(x => x.exoId === exoId);
  if (dup) n = { ...JSON.parse(JSON.stringify(dup)), uid: n.uid, fait: false };   // même exercice : on part des réglages de la ligne précédente
  if (remplace) { const k = s.items.findIndex(x => x.uid === remplace); if (k >= 0) s.items[k] = n; else s.items.push(n); } else s.items.push(n);
  commit();
}
export function pas(t, u, k, d) {
  const i = trouver(t, u), exo = exoById(S, i.exoId), lieu = lieuDe(S, S.lieuActif);
  const CFG = { series: [1, 1, 8], reps: [1, 1, 50], secondes: [5, 5, 300], repos: [15, 0, 300] };
  if (k === 'charge') stepCharge(exo, i, lieu, d);
  else if (k === 'minutes') { const st = exo.bloc === 'etirements' ? 0.5 : 1; i.minutes = Math.max(st, Math.min(120, i.minutes + d * st)); }
  else { const c = CFG[k]; i[k] = Math.max(c[1], Math.min(c[2], (i[k] ?? S.reglages.repos) + d * c[0])); }
  if (premiereLigne(i)) memo(S, i);
  commit();
}
export function setNiveau(t, u, n) {
  const i = trouver(t, u), exo = exoById(S, i.exoId), lieu = lieuDe(S, S.lieuActif), d = n - i.niveau;
  i.niveau = n; i.man = true;
  if (chargeActive(exo, lieu) && chargesDe(lieu, exo.chargeAvec).length) for (let k = 0; k < Math.abs(d); k++) stepCharge(exo, i, lieu, Math.sign(d));
  if (premiereLigne(i)) memo(S, i);
  commit();
}
export function cycleForme() {
  const v = (fi() + 2) % 3;   // pleine forme → normal → gêne → pleine forme
  S.forme = { v, d: today() };
  for (const t of ['f', 'e', 'm']) for (const i of itemsDe(t)) if (!i.man) i.niveau = niveauConseille(exoById(S, i.exoId), v);
  commit();
}
export const abandonner = t => act('Séance abandonnée', () => { S.seanceLibre[t] = null; delete S.debut[t]; ensureSessions(); });
export function terminer(t) {
  act('Séance enregistrée', () => {
    const l = itemsDe(t), faits = l.filter(i => i.fait), prevue = sum(l.map(dureeItem)), reelle = S.debut[t] ? Math.min(3 * 3600, Math.round((Date.now() - S.debut[t]) / 1000)) : sum(faits.map(dureeItem));
    const vus = new Set(); faits.forEach(i => { if (!vus.has(i.exoId)) { vus.add(i.exoId); memo(S, i); } });   // 1re ligne faite de chaque exercice
    S.seances.push(stamp({ id: today() + '-' + uid(), date: today(), type: t, lieu: S.lieuActif, forme: fi(), dureePrevueS: prevue, dureeReelleS: Math.max(60, reelle),
      exercices: l.map(i => ({ exoId: i.exoId, series: i.series, reps: i.reps, secondes: i.secondes, minutes: i.minutes, charge: i.charge, niveau: i.niveau, repos: i.repos, dureeS: dureeItem(i), fait: !!i.fait })), del: false }));
    S.seanceLibre[t] = null; delete S.debut[t]; ensureSessions();
  });
}

/* ---------- lieux, équipement, charges ---------- */
export const lieuEdite = () => S.lieux.find(l => l.nom === ui.lieuEdit) || lieuDe(S, S.lieuActif);
export function utiliserLieu(nom) {
  S.lieuActif = nom;
  for (const t of ['f', 'e', 'm']) { if (S.debut[t]) { const s = S.seanceLibre[t]; s.items = s.items.filter(i => { const e = exoById(S, i.exoId); return e && !e.materiel.some(m => !lieuDe(S, nom).equipement.includes(m)); }); } else S.seanceLibre[t] = null; }
  ensureSessions(); commit();
}
export function nouveauLieu(nom, copier) { const src = lieuEdite(); S.lieux.push({ id: 'lieu-' + uid(), mod: Date.now(), nom, equipement: copier ? [...src.equipement] : [], charges: copier ? JSON.parse(JSON.stringify(src.charges)) : { halteres: [], kettlebell: [], barre: [] } }); ui.lieuEdit = nom; commit(); }
export function renommerLieu(nom) { const l = lieuEdite(), old = l.nom; l.nom = nom; stamp(l); if (S.lieuActif === old) S.lieuActif = nom; ui.lieuEdit = nom; commit(); }
export function supprimerLieu() {
  if (S.lieux.length < 2) return toast('Il faut garder au moins un lieu.');
  const l = lieuEdite(); S.traces.lieux.push(stamp({ ...JSON.parse(JSON.stringify(l)), del: true, delAt: Date.now() }));   // trace : Céleste apprend la suppression
  S.lieux = S.lieux.filter(x => x !== l); ui.lieuEdit = S.lieux[0].nom;
  if (S.lieuActif === l.nom) utiliserLieu(S.lieux[0].nom); else commit();
}
export function basculerEquip(id) { const l = lieuEdite(), k = l.equipement.indexOf(id); k < 0 ? l.equipement.push(id) : l.equipement.splice(k, 1); stamp(l); commit(); }
export function ajouterEquip(nom) { const id = 'perso-' + uid(), l = lieuEdite(); S.equipementPerso.push(stamp({ id, nom })); l.equipement.push(id); stamp(l); commit(); }
export function ajouterCharge(k, v) { const l = lieuEdite(), c = l.charges[k]; if (!c.includes(v)) c.push(v); c.sort((a, b) => a - b); stamp(l); commit(); }
export function retirerCharge(k, i) { const l = lieuEdite(); l.charges[k].splice(i, 1); stamp(l); commit(); }
export function reglerDuree(k, d, cfg) { S.reglages[k] = Math.max(cfg[2], Math.min(cfg[3], S.reglages[k] + cfg[1] * d)); commit(); }

/* ---------- bibliothèque ---------- */
// Exercice personnalisé : même structure pour les trois types (Fitness, Étirements, Méditation).
// d : { nom, bloc, mode ('reps' | 'chrono' | 'fixe'), series, reps, secondes, minutes, repos, chargeAvec, materiel, description }
const exoDepuis = d => {
  const o = { nom: d.nom, bloc: d.bloc, muscles: [], materiel: [...(d.materiel || [])], mode: d.mode, niveaux: ['Standard'], adulteSeulement: false, description: (d.description || '').trim(), perso: true };
  if (d.mode === 'reps') { o.series = d.series; o.reps = d.reps; if (d.chargeAvec) o.chargeAvec = d.chargeAvec; }
  if (d.mode === 'chrono') { o.series = d.series; o.secondes = d.secondes; }
  if (d.mode === 'fixe') o.minutes = d.minutes;
  if (d.mode !== 'fixe' && Number.isFinite(d.repos)) o.repos = d.repos;
  return o;
};
export function creerExo(d) { const o = stamp({ id: 'perso-' + uid(), ...exoDepuis(d) }); S.exercicesPerso.push(o); commit(); return o.id; }
export function modifierExo(id, d) {
  const i = S.exercicesPerso.findIndex(e => e.id === id); if (i < 0) return false;
  S.exercicesPerso[i] = stamp({ id, mod: S.exercicesPerso[i].mod, ...exoDepuis(d) });
  delete S.etat[id];   // les anciens réglages mémorisés ne correspondent plus
  for (const t of ['f', 'e', 'm']) for (const it of [...itemsDe(t), ...retiresDe(t)].filter(x => x.exoId === id)) {
    const n = nouvelItem(S, S.exercicesPerso[i], lieuDe(S, S.lieuActif), fi());
    for (const k of Object.keys(it)) if (!['uid', 'exoId', 'fait'].includes(k)) delete it[k];
    Object.assign(it, n, { uid: it.uid, exoId: id, fait: !!it.fait });
  }
  commit(); return true;
}
export const supprimerExo = id => act('Exercice supprimé', () => {
  if (id.startsWith('perso-')) {
    const e = S.exercicesPerso.find(x => x.id === id);
    if (e) S.traces.exercices.push(stamp({ ...JSON.parse(JSON.stringify(e)), del: true, delAt: Date.now() }));
    S.exercicesPerso = S.exercicesPerso.filter(x => x.id !== id);
  } else { S.exercicesSupprimes.push(id); S.supprimesMod[id] = { mod: Math.max(Date.now(), (S.supprimesMod[id]?.mod || 0) + 1), del: false }; }
  for (const t of ['f', 'e', 'm']) { const s = S.seanceLibre[t]; s.items = s.items.filter(i => i.exoId !== id); s.retires = s.retires.filter(i => i.exoId !== id); }
});
export const bibliotheque = t => allEx(S).filter(e => (e.bloc === 'etirements' ? 'e' : e.bloc === 'meditation' ? 'm' : 'f') === t);

/* ---------- données ---------- */
export function exporter() {
  const blob = new Blob([exportJSON($state.snapshot(S))], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `corpus-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Fichier prêt');
}
export async function importer(file) {
  const r = importJSON(await file.text());
  if (!r.ok) return toast('Import refusé : ' + r.error);
  UN = JSON.stringify($state.snapshot(S)); Object.assign(S, r.state); S.seanceLibre = null; S.debut = {}; ensureSessions(); commit(); toast('Import réussi');
}
export async function toutSupprimer() {
  await clearAll().catch(() => {}); const d = defaultState(); Object.assign(S, d); Object.assign(ui.meta, newMeta()); S.seanceLibre = null; ensureSessions(); UN = null; ui.sheet = null; go('home'); commit(); toast('Données supprimées');
}
export { live, EX };
