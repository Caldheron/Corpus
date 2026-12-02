import test from 'node:test';
import assert from 'node:assert/strict';
import { age, bmr, depense } from '../src/lib/bmr.js';
import { lisse } from '../src/lib/poids.js';
import { couleur, metrics } from '../src/lib/equilibre.js';
import { cumulSemaine } from '../src/lib/semaine.js';
import { records } from '../src/lib/records.js';
import { defaultState, migrate, validate, exportJSON, importJSON, purge } from '../src/lib/store.js';
import { status, newMeta, outgoing } from '../src/lib/sync.js';
import { buildSteps } from '../src/lib/chrono.js';
import { mondayOf, addDays, stamp } from '../src/lib/util.js';
import { exoById, niveauConseille, proposer, dureeS, defaultInst, formeDuJour, allEx } from '../src/lib/calc.js';
import { EX } from '../src/lib/data.js';

const NOW = new Date(2026, 10, 25, 14, 0); // mercredi 25/11/2026
test('âge et BMR (Mifflin-St Jeor)', () => {
  assert.equal(age('1985-06-15', NOW), 41);
  assert.equal(age('1985-12-01', NOW), 40);
  const b = bmr({ sexe: 'h', kg: 74, cm: 178, age: 41 });
  assert.ok(Math.abs(b - 1652.5) < 0.01);
  assert.ok(Math.abs(depense(b, 1.375) - 2272.19) < 0.1);
  assert.equal(bmr({ sexe: 'f', kg: 60, cm: 165, age: 30 }), 10 * 60 + 6.25 * 165 - 150 - 161);
  assert.equal(bmr({ sexe: 'h', kg: null, cm: 178, age: 41 }), null);
});
test('poids : moyenne mobile sur 3 pesées', () => {
  const l = lisse([{ d: '2026-11-01', kg: 75 }, { d: '2026-11-08', kg: 74 }, { d: '2026-11-15', kg: 73 }, { d: '2026-11-22', kg: 72 }]);
  assert.equal(l[0].lisse, 75); assert.equal(l[1].lisse, 74.5); assert.equal(l[2].lisse, 74); assert.equal(l[3].lisse, 73);
});
test('couleurs des barres', () => {
  assert.equal(couleur('repos', 60), 'braise'); assert.equal(couleur('repos', 80), 'or'); assert.equal(couleur('repos', 95), 'vert');
  assert.equal(couleur('repas', 120), 'vert'); assert.equal(couleur('repas', 140), 'or'); assert.equal(couleur('reps', 131), 'or');
  assert.equal(couleur('repos', 140), 'vert'); assert.equal(couleur('repos', null), 'gris');
});
test('semaine : repart à zéro le lundi', () => {
  assert.equal(mondayOf('2026-11-25'), '2026-11-23'); assert.equal(mondayOf('2026-11-29'), '2026-11-23'); assert.equal(mondayOf('2026-11-30'), '2026-11-30');
  const S = defaultState();
  S.sommeil.push({ id: 'a', d: '2026-11-22', heures: 8 }, { id: 'b', d: '2026-11-23', heures: 7 }, { id: 'c', d: '2026-11-24', heures: 6 });
  S.seances.push({ id: 's', date: '2026-11-24', type: 'f', dureeReelleS: 1800, exercices: [] }, { id: 't', date: '2026-11-24', type: 'e', dureeReelleS: 600, exercices: [] });
  const c = cumulSemaine(S, '2026-11-25', 2270);
  // le temps de fitness est le temps total des séances (fitness 30 min + étirements 10 min) ; cible hebdomadaire : 150 min
  assert.equal(c.sommeil, 13); assert.equal(c.sport, 40); assert.equal(c.cibles.sommeil, 52.5); assert.equal(c.cibles.sport, 150);
});
function fixture() {
  const S = defaultState();
  S.fiche = { nom: 'Camille', sexe: 'h', naissance: '1985-06-15', tailleCm: 178, activite: 1.375, mod: 1 };
  S.poids.push({ id: 'p1', d: '2026-11-20', kg: 74, mod: 5 });
  for (let i = 1; i <= 7; i++) { S.sommeil.push({ id: 's' + i, d: addDays('2026-11-25', -i + 1), heures: 7.5, mod: i }); S.repas.push({ id: 'r' + i, d: addDays('2026-11-25', -i), h: '12', type: 'Déjeuner', texte: 'x', kcal: 2265, mod: i }); }
  return S;
}
test('équilibre : tout à 100 % donne le Cap équilibré', () => {
  const S = fixture(); S.seances.push({ id: 'z', date: '2026-11-24', type: 'f', dureeReelleS: 9000, exercices: [] });   // 150 min = la cible hebdomadaire
  const m = metrics(S, NOW);
  assert.ok(Math.abs(m.pr - 100) < 0.01); assert.ok(Math.abs(m.pm - 100) < 1); assert.equal(Math.round(m.pe), 100);
  assert.equal(m.cap.ok, true);
});
test('équilibre : le Cap retient la plus grande déviation', () => {
  const S = fixture(); const m = metrics(S, NOW);   // aucun sport : pe = 0
  assert.equal(m.cap.ok, false); assert.match(m.cap.texte, /mouvement/);
});
test('états déduits et rappels', () => {
  const S = fixture(); S.sommeil.forEach(x => { x.heures = 5; }); const m = metrics(S, NOW);
  assert.equal(m.etats.repos.t, 'Fatigué'); assert.equal(m.etats.reps.t, 'Tendu');
  S.seances.push({ id: 'e', date: '2026-11-25', type: 'e', dureeReelleS: 1500, exercices: [] });
  assert.equal(metrics(S, NOW).etats.reps.t, 'Détendu');
  const dernier = Math.max(...S.sommeil.map(x => x.mod));
  assert.equal(metrics(S, new Date(dernier + 3600e3)).glowSommeil, false);
  assert.equal(metrics(S, new Date(dernier + 25 * 3600e3)).glowSommeil, true);
  assert.equal(metrics(S, new Date(5 + 6 * 864e5)).glowPoids, false); assert.equal(metrics(S, new Date(5 + 8 * 864e5)).glowPoids, true);
});
test('données insuffisantes : moins de 3 jours', () => {
  const S = defaultState(); S.sommeil.push({ id: 'a', d: '2026-11-25', heures: 7, mod: 1 });
  const m = metrics(S, NOW); assert.equal(m.pr, null); assert.equal(m.pm, null);
});
test('records : charge max, séance la plus longue', () => {
  const S = defaultState(); const id = EX.find(e => e.chargeAvec).id;
  S.seances.push({ id: 'a', date: '2026-11-10', type: 'f', lieu: 'Salle', dureeReelleS: 3600, exercices: [{ exoId: id, charge: 20, series: 3, reps: 10, fait: true }] },
    { id: 'b', date: '2026-11-21', type: 'f', lieu: 'Salle', dureeReelleS: 4200, exercices: [{ exoId: id, charge: 30, series: 3, reps: 8, fait: true }] });
  const r = records(S, i => exoById(S, i));
  assert.equal(r[0].n, 'Séance la plus longue'); assert.equal(r[0].d, '2026-11-21');
  assert.equal(r[1].v, '30 kg'); assert.equal(r[1].d, '2026-11-21');
});
test('export, import, migration, validation', () => {
  const S = fixture(); S.seanceLibre = { f: [] }; S.repas[0].photo = 'ph1';
  const o = JSON.parse(exportJSON(S));
  assert.equal(o.app, 'corpus'); assert.equal(o.format, 2); assert.ok(!('seanceLibre' in o)); assert.equal(o.repas[0].photo, null);
  const r = importJSON(exportJSON(S)); assert.equal(r.ok, true); assert.equal(r.state.fiche.nom, 'Camille');
  assert.equal(importJSON('{"app":"fitness"}').ok, false); assert.equal(importJSON('pas du json').ok, false);
  assert.equal(validate({ ...o, schemaVersion: 99, format: 99 }) !== null, true);
  assert.equal(migrate(null).app, 'corpus'); assert.equal(migrate({ fiche: { nom: 'x' } }).fiche.sexe, 'h');
});
test('purge : suppressions douces et photos de plus de 30 jours', () => {
  const S = defaultState(); const now = new Date(2026, 10, 25).getTime();
  S.repas.push({ id: 'a', d: '2026-10-01', photo: 'p-old', del: true, delAt: now - 40 * 864e5 }, { id: 'b', d: '2026-10-01', photo: 'p-vieille' }, { id: 'c', d: '2026-11-20', photo: 'p-ok' });
  const drop = purge(S, now);
  assert.deepEqual(drop.sort(), ['p-vieille']); assert.equal(S.repas.length, 2); assert.equal(S.repas.find(r => r.id === 'c').photo, 'p-ok');
});
const marquerEnvoye = (S, M) => { const o = outgoing(S, M); for (const [c, l] of Object.entries(o.items)) l.forEach(e => { M.map[c + ':' + e.id] = e.mod; }); if (o.docs.fiche) M.docMap.fiche = o.docs.fiche.mod; };
test('synchro : voyant vert, doré, braise', () => {
  const S = fixture(), M = newMeta();
  assert.equal(status(S, M).state, 'off');
  M.url = 'https://x'; M.key = 'k'; assert.equal(status(S, M).state, 'wait');
  M.lastSyncAt = 1; assert.equal(status(S, M).state, 'wait');            // des éléments n'ont pas encore été envoyés
  marquerEnvoye(S, M); assert.equal(status(S, M).state, 'sync');
  S.poids.push({ id: 'p2', d: '2026-11-25', kg: 73, mod: 99 }); assert.equal(status(S, M).state, 'wait'); assert.equal(status(S, M).pending, 1);
  marquerEnvoye(S, M); assert.equal(status(S, M).state, 'sync');
  S.repas[0].photo = 'ph-1'; const st = status(S, M); assert.equal(st.state, 'wait'); assert.equal(st.photos, 1);   // une photo attend son envoi
  M.photos['ph-1'] = 'envoyee'; assert.equal(status(S, M).state, 'sync');
  M.err = 'x'; assert.equal(status(S, M).state, 'off');
});
test('synchro : les repas à venir ne sont jamais envoyés', () => {
  const S = fixture(), M = newMeta(); S.plans.push({ id: 'pl1', type: 'Dîner', texte: 'x', mod: 3 });
  assert.ok(!('plans' in outgoing(S, M).items));
});
test('estampille : mod strictement croissant', () => {
  const o = { mod: 10 }; stamp(o, 5); assert.equal(o.mod, 11); stamp(o, 100); assert.equal(o.mod, 100);
});
test('forme et niveaux : conseillé = médian + forme − 1, borné ; remise à normal chaque jour', () => {
  const S = defaultState(); const e3 = { niveaux: ['a', 'b', 'c'] }, e1 = { niveaux: ['a'] };
  assert.equal(niveauConseille(e3, 0), 0); assert.equal(niveauConseille(e3, 1), 1); assert.equal(niveauConseille(e3, 2), 2); assert.equal(niveauConseille(e1, 2), 0);
  S.forme = { v: 0, d: '2026-11-25' }; assert.equal(formeDuJour(S, '2026-11-25'), 0); assert.equal(formeDuJour(S, '2026-11-26'), 1);
});
test('niveau mémorisé prioritaire sur la forme (comme PersoFit)', () => {
  const S = defaultState(); const exo = allEx(S).find(e => e.niveaux.length > 2 && !e.materiel.length), lieu = S.lieux[0];
  assert.equal(defaultInst(S, exo, lieu, 0).niveau, 0); assert.equal(defaultInst(S, exo, lieu, 0).man, false);
  S.etat[exo.id] = { niveau: 2 }; const i = defaultInst(S, exo, lieu, 0); assert.equal(i.niveau, 2); assert.equal(i.man, true);
});
test('séance : durée déduite, séance libre possible, séance de départ sans doublon de famille', () => {
  const S = defaultState(); const exo = allEx(S).find(e => e.mode === 'reps');
  assert.equal(dureeS(exo, { series: 3, reps: 10, repos: 60 }, S.reglages, false), 3 * (30 + 20) + 120);
  const p = proposer(S, 'f', 'Maison'); assert.ok(p.length >= 3);
  const fams = p.map(i => exoById(S, i.exoId).famille).filter(Boolean); assert.equal(new Set(fams).size, fams.length);
  assert.ok(proposer(S, 'm', 'Maison').length === 1 && proposer(S, 'e', 'Vacances').length >= 1);
});
