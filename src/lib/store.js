// État de l'application : schéma versionné, migration, validation, export et import (Corpus uniquement)
import { DEFAUT, lieuxDefaut } from './data.js';
import { parseD } from './util.js';
export const VERSION = 2, LOCAL = ['seanceLibre', 'debut'];
export function defaultState() {
  return {
    app: 'corpus', schemaVersion: VERSION,
    fiche: { nom: '', sexe: 'h', naissance: '', tailleCm: null, activite: 1.375, mod: 0 },
    sommeil: [], poids: [], repas: [], plans: [], seances: [],
    reglages: { ...DEFAUT }, lieux: lieuxDefaut(), lieuActif: 'Maison', equipementPerso: [], exercicesPerso: [], exercicesSupprimes: [], etat: {},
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
  m.app = 'corpus'; m.schemaVersion = VERSION;
  return m;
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
// Purge : suppressions douces de plus de 30 jours ; photos de plus de 30 jours (retourne les photos à effacer)
export function purge(S, nowMs = Date.now()) {
  const lim = nowMs - 30 * 864e5, drop = [];
  for (const k of ['sommeil', 'poids', 'repas', 'plans', 'seances']) S[k] = S[k].filter(x => !(x.del && (x.delAt || 0) < lim));
  for (const r of S.repas) if (r.photo && parseD(r.d).getTime() < lim) { drop.push(r.photo); r.photo = null; }
  return drop;
}
