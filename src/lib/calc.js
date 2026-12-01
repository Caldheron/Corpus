// Moteur de séance (repris de PersoFit) : lieux, équipement, durées, niveaux, forme du jour, séance de départ
import { EX, EQUIP, typeDe } from './data.js';
export const allEx = S => EX.concat(S.exercicesPerso || []).filter(e => !(S.exercicesSupprimes || []).includes(e.id));
export const exoById = (S, id) => allEx(S).find(e => e.id === id);
export const lieuDe = (S, nom) => S.lieux.find(l => l.nom === nom) || S.lieux[0];
export const equipNom = (S, id) => (EQUIP.find(e => e[0] === id) || [])[1] || ((S.equipementPerso || []).find(e => e.id === id) || {}).nom || id;
export const catalogue = S => EQUIP.map(e => ({ id: e[0], nom: e[1] })).concat(S.equipementPerso || []);
export const manque = (exo, lieu) => exo.materiel.filter(m => !lieu.equipement.includes(m));
export const chargeActive = (exo, lieu) => !!(exo.chargeAvec && lieu.equipement.includes(exo.chargeAvec));
export const chargesDe = (lieu, k) => [...((lieu.charges || {})[k] || [])].sort((a, b) => a - b);
export const medianNiveau = exo => Math.floor(exo.niveaux.length / 2);
export const estNouveau = (S, id) => !S.seances.some(s => !s.del && s.exercices.some(e => e.exoId === id && e.fait));

// Forme du jour : 0 gêne, 1 normal, 2 pleine forme. Remise à « normal » chaque jour.
export const formeDuJour = (S, jour) => (S.forme && S.forme.d === jour) ? S.forme.v : 1;
// Niveau conseillé : niveau médian + (forme − 1), borné
export const niveauConseille = (exo, forme) => Math.max(0, Math.min(exo.niveaux.length - 1, medianNiveau(exo) + forme - 1));

export function dureeS(exo, inst, reg, nouveau) {
  if (exo.mode === 'fixe') return Math.round(inst.minutes * 60);
  const w = exo.mode === 'chrono' ? inst.secondes : inst.reps * reg.tempo;
  const rest = inst.repos ?? reg.repos;
  return Math.round(inst.series * (w + reg.miseEnPlace) + (inst.series - 1) * rest + (nouveau ? reg.demo : 0));
}
export function detail(exo, i, lieu) {
  const p = [];
  if (exo.mode === 'reps') p.push(`${i.series} × ${i.reps}`);
  else if (exo.mode === 'chrono') p.push(`${i.series} × ${i.secondes} s`);
  else p.push(String(i.minutes).replace('.', ',') + ' min');
  if (exo.chargeAvec) {
    if (i.charge != null) p.push(`${String(i.charge).replace('.', ',')} kg`);
    else if (lieu && lieu.equipement.includes(exo.chargeAvec)) p.push('charge à régler');
  }
  if (exo.niveaux.length > 1) p.push(`niveau ${i.niveau + 1}/${exo.niveaux.length}`);
  return p.join(' · ');
}
// Réglage de départ d'un exercice : valeurs mémorisées (comme PersoFit), sinon valeurs de la bibliothèque
export function defaultInst(S, exo, lieu, forme = 1) {
  const e = (S.etat || {})[exo.id] || {};
  const i = {
    series: e.series ?? exo.series ?? 3, reps: e.reps ?? exo.reps, secondes: e.secondes ?? exo.secondes, minutes: e.minutes ?? exo.minutes,
    repos: e.repos ?? exo.repos ?? S.reglages.repos, charge: null,
    niveau: Math.min(e.niveau ?? niveauConseille(exo, forme), exo.niveaux.length - 1), man: e.niveau != null
  };
  if (chargeActive(exo, lieu)) {
    if (e.charge != null) i.charge = e.charge;
    else { const l = chargesDe(lieu, exo.chargeAvec); i.charge = l.length ? l[0] : null; }
  }
  return i;
}
// Dernière date de chaque exercice : les moins récents passent d'abord
export function candidats(S, type, lieu) {
  const last = {};
  for (const s of S.seances) if (!s.del) for (const e of s.exercices) if (e.fait && (!last[e.exoId] || s.date > last[e.exoId])) last[e.exoId] = s.date;
  return allEx(S).filter(e => typeDe(e) === type && !manque(e, lieu).length)
    .map((e, i) => ({ e, i, d: last[e.id] || '' })).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.i - b.i).map(x => x.e);
}
// Séance de départ, modifiable : au plus un exercice par famille, les moins récents d'abord
export function proposer(S, type, lieuNom, forme = 1) {
  const lieu = lieuDe(S, lieuNom), items = [], fams = new Set();
  const plan = type === 'f' ? [['echauffement', 1], ['corps', 3], ['cardio', 1]] : type === 'e' ? [['etirements', 3]] : [['meditation', 1]];
  const cands = candidats(S, type, lieu);
  for (const [bloc, n] of plan) {
    let k = 0;
    for (const exo of cands) {
      if (k >= n) break;
      if (exo.bloc !== bloc || (exo.famille && fams.has(exo.famille))) continue;
      items.push(nouvelItem(S, exo, lieu, forme)); k++;
      if (exo.famille) fams.add(exo.famille);
    }
  }
  return items;
}
let u = 0;
export const nouvelItem = (S, exo, lieu, forme = 1) => ({ uid: 'x' + Date.now().toString(36) + (u++), exoId: exo.id, ...defaultInst(S, exo, lieu, forme), fait: false });
export const memo = (S, i) => { S.etat[i.exoId] = { niveau: i.niveau, charge: i.charge, series: i.series, reps: i.reps, secondes: i.secondes, minutes: i.minutes, repos: i.repos }; };
export function stepCharge(exo, i, lieu, d) {
  const l = chargesDe(lieu, exo.chargeAvec);
  if (!l.length) { i.charge = Math.max(0, (i.charge || 0) + d); return; }
  const c = i.charge; if (c == null) { i.charge = l[0]; return; }
  let k = l.indexOf(c);
  if (k < 0) { k = d > 0 ? l.findIndex(x => x > c) : l.map(x => x < c).lastIndexOf(true); if (k < 0) k = d > 0 ? l.length - 1 : 0; } else k = Math.max(0, Math.min(l.length - 1, k + d));
  i.charge = l[k];
}
