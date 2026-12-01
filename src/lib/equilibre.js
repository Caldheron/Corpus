// Équilibre : moyennes sur 7 jours, états déduits, Cap, rappels. Fonctions pures des données.
import { today as td, addDays, sum, avg, live, mondayOf } from './util.js';
import { age, bmr, depense } from './bmr.js';
import { CIBLES, cumulSemaine } from './semaine.js';

// Couleur d'une barre : braise < 75 %, doré 75-90 %, vert ≥ 90 % ; doré au-delà de 130 % (repas, reps), jamais pour le repos
export function couleur(k, p) {
  if (p == null) return 'gris';
  if (p < 75) return 'braise';
  if (p < 90) return 'or';
  if (k !== 'repos' && p > 130) return 'or';
  return 'vert';
}
const PHRASES = [
  ['Le repos a de la marge cette semaine : une nuit un peu plus longue le nourrirait.', 'Beaucoup de repos cette semaine : un bon socle pour bouger.'],
  ['Les repas notés restent sous ta dépense moyenne : le prochain peut compléter l’équilibre.', 'Les repas dépassent un peu ta dépense moyenne : le mouvement peut y répondre.'],
  ['Le mouvement a de la place cette semaine : quelques minutes de fitness le nourriraient.', 'Beaucoup de mouvement cette semaine : le repos et les repas peuvent suivre.']
];
export const ETATS = {
  repos: [[0, 'Reposé'], [1, 'Un peu fatigué'], [2, 'Fatigué']],
  repas: [[0, 'Repu'], [1, 'En route'], [2, 'À jeun']],
  reps: [[0, 'Détendu'], [2, 'Tendu']]
};
export const REGLES = {
  repos: 'Reposé : moyenne des 3 dernières nuits ≥ 90 % de 7 h 30 ; un peu fatigué de 75 à 90 % ; fatigué en dessous.',
  repas: 'Repu : kcal notées aujourd’hui ≥ 85 % de ce que ta dépense prévoit à cette heure ; en route ≥ 40 % ; sinon à jeun.',
  reps: 'Détendu : au moins 20 min d’étirements ou de méditation sur 7 jours ; sinon tendu.'
};
const etat = (k, c) => ({ c, t: ETATS[k].find(x => x[0] === c)[1] });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function metrics(S, now = new Date()) {
  const jour = td(now), ms = now.getTime();
  const f = S.fiche || {}, poids = live(S.poids).sort((a, b) => a.d < b.d ? -1 : 1), somm = live(S.sommeil).sort((a, b) => a.d < b.d ? -1 : 1);
  const kg = poids.length ? poids[poids.length - 1].kg : null, a = age(f.naissance, now);
  const b = bmr({ sexe: f.sexe, kg, cm: f.tailleCm, age: a }), tdee = depense(b, f.activite);
  // Nuits : 7 derniers jours
  const nuitsJours = []; for (let i = 6; i >= 0; i--) { const d = addDays(jour, -i), e = somm.find(x => x.d === d); nuitsJours.push({ d, v: e ? e.heures : null }); }
  const nuits = nuitsJours.filter(x => x.v != null).map(x => x.v);
  // Calories : 7 jours complets précédents
  const repas = live(S.repas), kcalJours = [];
  for (let i = 7; i >= 1; i--) { const d = addDays(jour, -i), l = repas.filter(x => x.d === d && x.kcal), k = l.length ? sum(l.map(x => x.kcal)) : null; kcalJours.push({ d, v: k }); }
  const kcalOk = kcalJours.filter(x => x.v != null).map(x => x.v);
  const kcalJour = sum(repas.filter(x => x.d === jour).map(x => x.kcal || 0));
  // Fitness (temps total des séances : exercices, étirements, méditation) et détente (étirements, méditation seuls) : 7 jours, aujourd'hui compris
  const seances = live(S.seances), sportJours = [];
  for (let i = 6; i >= 0; i--) { const d = addDays(jour, -i); sportJours.push({ d, v: sum(seances.filter(s => s.date === d).map(s => s.dureeReelleS / 60)) }); }
  const sportTotal = sum(sportJours.map(x => x.v)), debut7 = addDays(jour, -6);
  const detente = sum(seances.filter(s => s.type !== 'f' && s.date >= debut7).map(s => s.dureeReelleS / 60));
  const avgSleep = avg(nuits), avgKcal = avg(kcalOk);
  const pr = nuits.length >= 3 ? avgSleep / CIBLES.sommeilH * 100 : null;
  const pm = (tdee && kcalOk.length >= 3) ? avgKcal / tdee * 100 : null;
  const pe = sportTotal / CIBLES.sportMin * 100;
  // États déduits
  const d3 = somm.slice(-3).map(x => x.heures), p3 = d3.length ? avg(d3) / CIBLES.sommeilH * 100 : null;
  const h = now.getHours() + now.getMinutes() / 60, part = clamp((h - 7) / 13, 0.15, 1), rp = tdee ? kcalJour / (tdee * part) : null;
  const etats = {
    repos: p3 == null ? null : etat('repos', p3 >= 90 ? 0 : p3 >= 75 ? 1 : 2),
    repas: rp == null ? null : etat('repas', rp >= 0.85 ? 0 : rp >= 0.4 ? 1 : 2),
    reps: etat('reps', detente >= 20 ? 0 : 2)
  };
  // Cap : la barre qui s'écarte le plus de 100 %
  const P = [pr, pm, pe], dispo = P.map((p, i) => p == null ? -1 : Math.abs(p - 100));
  const w = dispo.indexOf(Math.max(...dispo));
  const cap = Math.max(...dispo) < 0 ? { ok: false, texte: 'Renseigne ta fiche et note ta première nuit : Corpus cherchera ensuite ton équilibre.' }
    : dispo[w] <= 10 ? { ok: true, texte: 'Les trois plateaux sont en équilibre. Rien à ajuster.' }
      : { ok: false, texte: PHRASES[w][P[w] < 100 ? 0 : 1] };
  const semaine = cumulSemaine(S, jour, tdee);
  const dernier = l => l.length ? Math.max(...l.map(x => x.mod || 0)) : 0;
  const lastSleep = dernier(somm), lastWeight = dernier(poids);
  return {
    jour, age: a, kg, bmr: b, tdee, nuitsJours, avgSleep, nSleep: nuits.length, kcalJours, avgKcal, nKcal: kcalOk.length, kcalJour, sportJours, sportTotal, detente,
    pr, pm, pe, etats, cap, semaine, planProchain: live(S.plans)[0] || null,
    glowSommeil: !lastSleep || ms - lastSleep >= 24 * 3600e3, glowPoids: !lastWeight || ms - lastWeight >= 7 * 864e5,
    lundi: mondayOf(jour)
  };
}
