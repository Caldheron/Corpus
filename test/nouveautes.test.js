import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSteps } from '../src/lib/chrono.js';
import { metrics } from '../src/lib/equilibre.js';
import { CIBLES } from '../src/lib/semaine.js';
import { defaultState, migrate, purge } from '../src/lib/store.js';
import { defaultInst, dureeS, allEx } from '../src/lib/calc.js';

const NOW = new Date(2026, 10, 25, 14, 0);
const reg = { repos: 60, tempo: 3, miseEnPlace: 20, demo: 90 };

test('chrono : le poids de la série en cours est annoncé', () => {
  const gob = { nom: 'Goblet squat', mode: 'reps', chargeAvec: 'kettlebell' };
  const s = buildSteps(gob, { series: 3, reps: 10, charge: 5, repos: 60 }, reg);
  assert.equal(s[0].sous, 'Série 1 sur 3 · 10 répétitions, 5 kg, à ton rythme'); assert.equal(s.length, 5);
  assert.equal(buildSteps(gob, { series: 1, reps: 8, charge: 12.5 }, reg)[0].sous, 'Série 1 sur 1 · 8 répétitions, 12,5 kg, à ton rythme');
  assert.equal(buildSteps({ nom: 'Pompes', mode: 'reps' }, { series: 2, reps: 12, charge: null }, reg)[0].sous, 'Série 1 sur 2 · 12 répétitions, à ton rythme');
  assert.equal(buildSteps({ nom: 'Gainage lesté', mode: 'chrono', chargeAvec: 'halteres' }, { series: 2, secondes: 30, charge: 8 }, reg)[0].sous, 'Série 1 sur 2 · 8 kg');
  assert.equal(buildSteps({ nom: 'Étirement', mode: 'fixe' }, { minutes: 3 }, reg)[0].s, 180);
});
test('chrono : étirements et méditation en séries marchent comme les exercices', () => {
  const s = buildSteps({ nom: 'Cercles de nuque', mode: 'reps' }, { series: 2, reps: 8, repos: 15 }, reg);
  assert.equal(s.length, 3); assert.equal(s[1].nom, 'Repos'); assert.equal(s[1].s, 15);
  assert.equal(buildSteps({ nom: 'Souffle', mode: 'chrono' }, { series: 2, secondes: 60 }, reg)[0].s, 60);
});
test('fitness : le temps total compte fitness, étirements et méditation ; cible de 150 min', () => {
  assert.equal(CIBLES.sportMin, 150);
  const S = defaultState(); S.fiche = { nom: 'C', sexe: 'h', naissance: '1985-06-15', tailleCm: 178, activite: 1.375, mod: 1 };
  S.seances.push({ id: 'a', date: '2026-11-25', type: 'f', dureeReelleS: 3600, exercices: [] }, { id: 'b', date: '2026-11-24', type: 'e', dureeReelleS: 900, exercices: [] }, { id: 'c', date: '2026-11-23', type: 'm', dureeReelleS: 600, exercices: [] });
  const m = metrics(S, NOW);
  assert.equal(m.sportTotal, 85); assert.equal(m.semaine.sport, 85); assert.equal(Math.round(m.pe), 57);
  assert.equal(m.detente, 25);   // la détente (étirements + méditation) reste comptée à part
});
test('migration : identifiants et dates pour la synchro', () => {
  const m = migrate({ lieux: [{ nom: 'Maison', equipement: ['halteres'] }, { nom: 'Salle', equipement: [] }, { nom: 'Garage', equipement: [] }], lieuActif: 'Maison',
    equipementPerso: [{ id: 'perso-a', nom: 'Sangle' }], exercicesPerso: [{ id: 'perso-x', nom: 'Marche', bloc: 'corps', materiel: [], mode: 'fixe', minutes: 20, niveaux: ['Standard'] }], exercicesSupprimes: ['pompes'] });
  assert.deepEqual(m.lieux.map(l => l.id).slice(0, 2), ['lieu-maison', 'lieu-salle']); assert.match(m.lieux[2].id, /^lieu-/);
  assert.ok(m.lieux.every(l => l.mod > 0) && m.equipementPerso[0].mod > 0 && m.exercicesPerso[0].mod > 0);
  assert.equal(m.supprimesMod.pompes.del, false); assert.deepEqual(m.traces, { lieux: [], exercices: [], equip: [] });
  const ids = migrate(m).lieux.map(l => l.id); assert.deepEqual(ids, m.lieux.map(l => l.id));   // stable d'une migration à l'autre
});
test('purge : une photo non envoyée à Céleste est gardée', () => {
  const S = defaultState(), now = new Date(2026, 10, 25).getTime();
  S.repas.push({ id: 'a', d: '2026-10-01', photo: 'ph-a' }, { id: 'b', d: '2026-10-01', photo: 'ph-b' }, { id: 'c', d: '2026-10-01', photo: null });
  assert.deepEqual(purge(S, now, new Set(['ph-a'])), ['ph-a']); assert.equal(S.repas[1].photo, 'ph-b');
  assert.deepEqual(purge(S, now, null), ['ph-b']);                    // synchro non configurée : purge comme avant
  S.traces.lieux.push({ id: 'z', del: true, delAt: now - 40 * 864e5 }, { id: 'y', del: true, delAt: now });
  purge(S, now); assert.deepEqual(S.traces.lieux.map(x => x.id), ['y']);
});
test('exercice personnalisé : pause propre, séries et répétitions pour tous les types', () => {
  const S = defaultState(), lieu = S.lieux[0];
  const exo = { id: 'perso-1', nom: 'Cercles', bloc: 'etirements', materiel: [], mode: 'reps', series: 2, reps: 8, repos: 15, niveaux: ['Standard'], perso: true };
  const i = defaultInst(S, exo, lieu); assert.equal(i.series, 2); assert.equal(i.reps, 8); assert.equal(i.repos, 15);
  assert.equal(defaultInst(S, { ...exo, repos: undefined }, lieu).repos, S.reglages.repos);   // sans pause propre : réglage général
  S.etat['perso-1'] = { repos: 30 }; assert.equal(defaultInst(S, exo, lieu).repos, 30);          // le réglage mémorisé reste prioritaire
  assert.equal(dureeS(exo, i, S.reglages, false), 2 * (8 * 3 + 20) + 15);
  assert.ok(allEx({ ...S, exercicesPerso: [exo] }).some(e => e.id === 'perso-1'));
});
