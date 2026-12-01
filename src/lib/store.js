// État de l'application : schéma versionné, migration, validation, export et import (Corpus uniquement)
import { DEFAUT, lieuxDefaut } from './data.js';
import { parseD, uid } from './util.js';
export const VERSION = 2, LOCAL = ['seanceLibre', 'debut'];
export function defaultState() {
  return {
    app: 'corpus', schemaVersion: VERSION,
    fiche: { nom: '', sexe: 'h', naissance: '', tailleCm: null, activite: 1.375, mod: 0 },
    sommeil: [], poids: [], repas: [], plans: [], seances: [],
    reglages: { ...DEFAUT }, lieux: lieuxDefaut(), lieuActif: 'Maison', equipementPerso: [], exercicesPerso: [], exercicesSupprimes: [], etat: {},
    // traces de suppression (lieux, exercices, équipement) et dates de modification des exercices de base retirés : pour la synchro avec Céleste
    traces: { lieux: [], exercices: [], equip: [] }, supprimesMod: {},
    forme: { v: 1, d: '' },
    seanceLibre: null, debut: {}   // locaux : ne s'exportent ni ne se synchronisent
  };
}
export function migrate(o) {
  const d = defaultState();
  if (!o || typeof o !== 'object') return d;
  const m = Object.assign(d, o);
  m.fiche = Object.assign(defaultState().fiche, o.fiche || {});
  m.reglages = Object.assign({ ...DEFAUT }, o.reglages || {});
  for (const k of ['sommeil', 'poids', 'repas', 'plans', 'seances', 'equipementPerso', 'exercicesPerso', 'exercicesSupprimes']) if (!Array.isArray(m[k])) m[k] = [];
  if (!Array.isArray(m.lieux) || !m.lieux.length) m.lieux = lieuxDefaut();
  m.lieux.forEach(l => { l.charges = Object.assign({ halteres: [], kettlebell: [], barre: [] }, l.charges || {}); });
  if (!m.lieux.some(l => l.nom === m.lieuActif)) m.lieuActif = m.lieux[0].nom;
  if (!m.etat || typeof m.etat !== 'object') m.etat = {};
  if (!m.forme || typeof m.forme !== 'object') m.forme = { v: 1, d: '' };
  if (!m.debut || typeof m.debut !== 'object') m.debut = {};
  ancrerSynchro(m);
  m.app = 'corpus'; m.schemaVersion = VERSION;
  return m;
}
// Identifiants et dates de modification pour la synchro (migration : un état plus ancien n'en a pas).
// Les lieux gardent les identifiants que Céleste utilise : lieu-maison, lieu-salle, lieu-vacances ; les autres lieu-<uid>.
// Un élément sans date reçoit « maintenant » : au premier échange, c'est la version du téléphone qui l'emporte.
const LIEUX_BASE = { Maison: 'lieu-maison', Salle: 'lieu-salle', Vacances: 'lieu-vacances' };
export function ancrerSynchro(m, now = Date.now()) {
  const vus = new Set();
  for (const l of m.lieux) {
    if (typeof l.id !== 'string' || !l.id || vus.has(l.id)) l.id = LIEUX_BASE[l.nom] && !vus.has(LIEUX_BASE[l.nom]) ? LIEUX_BASE[l.nom] : 'lieu-' + uid();
    vus.add(l.id);
    if (typeof l.mod !== 'number') l.mod = now;
  }
  for (const k of ['equipementPerso', 'exercicesPerso']) for (const e of m[k]) if (typeof e.mod !== 'number') e.mod = now;
  if (!m.traces || typeof m.traces !== 'object') m.traces = {};
  for (const k of ['lieux', 'exercices', 'equip']) if (!Array.isArray(m.traces[k])) m.traces[k] = [];
  if (!m.supprimesMod || typeof m.supprimesMod !== 'object' || Array.isArray(m.supprimesMod)) m.supprimesMod = {};
  for (const id of m.exercicesSupprimes) if (typeof id === 'string' && !m.supprimesMod[id]) m.supprimesMod[id] = { mod: now, del: false };
}
export function validate(o) {
  const isArr = Array.isArray, isObj = x => x && typeof x === 'object' && !isArr(x);
  if (!isObj(o)) return 'Le fichier ne contient pas de données valides.';
  if (o.app !== 'corpus') return 'Ce fichier n’est pas un export Corpus.';
  if (typeof o.schemaVersion !== 'number' && typeof o.format !== 'number') return 'Version de données absente.';
  if ((o.schemaVersion ?? o.format) > VERSION) return 'Ce fichier vient d’une version plus récente de l’application.';
  if (!isObj(o.fiche)) return 'Fiche invalide.';
  for (const k of ['sommeil', 'poids', 'repas', 'plans', 'seances']) if (!isArr(o[k])) return 'Données invalides : ' + k + '.';
  if (!isObj(o.reglages) || ['tempo', 'miseEnPlace', 'demo', 'repos'].some(k => typeof o.reglages[k] !== 'number')) return 'Réglages invalides.';
  if (!isArr(o.lieux) || !o.lieux.length || o.lieux.some(l => !isObj(l) || typeof l.nom !== 'string' || !isArr(l.equipement))) return 'Lieux invalides.';
  if (o.seances.some(s => !isObj(s) || typeof s.date !== 'string' || !isArr(s.exercices))) return 'Historique invalide.';
  return null;
}
export function exportJSON(S) {
  const o = { ...S, format: VERSION }; for (const k of LOCAL) delete o[k];
  o.repas = o.repas.map(r => ({ ...r, photo: null }));   // les photos restent sur le téléphone
  return JSON.stringify(o, null, 1);
}
export function importJSON(text) {
  let o; try { o = JSON.parse(text); } catch { return { ok: false, error: 'Fichier illisible.' }; }
  const err = validate(o); if (err) return { ok: false, error: err };
  return { ok: true, state: migrate(o) };
}
// Purge : suppressions douces et traces de plus de 30 jours ; photos de plus de 30 jours (retourne les photos à effacer).
// `envoyees` : ensemble des photos déjà envoyées à Céleste. Une photo non envoyée n'est jamais purgée.
// null = la synchro n'est pas configurée : on purge comme avant, sinon les photos s'accumuleraient sans fin.
export function purge(S, nowMs = Date.now(), envoyees = null) {
  const lim = nowMs - 30 * 864e5, drop = [];
  for (const k of ['sommeil', 'poids', 'repas', 'plans', 'seances']) S[k] = S[k].filter(x => !(x.del && (x.delAt || 0) < lim));
  if (S.traces) for (const k of ['lieux', 'exercices', 'equip']) S.traces[k] = (S.traces[k] || []).filter(x => (x.delAt || 0) >= lim);
  if (S.supprimesMod) for (const [id, v] of Object.entries(S.supprimesMod)) if (v.del && (v.delAt || 0) < lim) delete S.supprimesMod[id];
  for (const r of S.repas) if (r.photo && parseD(r.d).getTime() < lim && (!envoyees || envoyees.has(r.photo))) { drop.push(r.photo); r.photo = null; }
  return drop;
}
