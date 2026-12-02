// Logique de l'appli (src/app.svelte.js) : séance libre, exercices en double, création d'exercices.
// Le module utilise les runes de Svelte : on le compile pour les tests, dans un fichier temporaire supprimé ensuite.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compileModule } from 'svelte/compiler';

const dir = path.dirname(fileURLToPath(import.meta.url)), tmp = path.join(dir, 'app.compiled.tmp.js');
let code = compileModule(fs.readFileSync(path.join(dir, '../src/app.svelte.js'), 'utf8'), { filename: 'app.svelte.js', generate: 'client' }).js.code;
code = code.replace(/(from\s+['"])\.\/lib\//g, '$1../src/lib/');
fs.writeFileSync(tmp, code);
after(() => { try { fs.unlinkSync(tmp); } catch { /* déjà supprimé */ } });
globalThis.document ??= { addEventListener() {}, getElementById() { return null; }, visibilityState: 'visible' };
const A = await import(pathToFileURL(tmp).href);
const { S, ensureSessions, ajouter, itemsDe, dureeItem, demoCompte, pas, creerExo, modifierExo, terminer, supprimerExo, nouveauLieu, supprimerLieu, ui } = A;

S.lieux[0].charges = { halteres: [8, 10, 12, 14], kettlebell: [8, 12], barre: [20] };
S.lieux[0].equipement = ['halteres', 'barre', 'tractions', 'banc', 'kettlebell', 'corde', 'velo', 'rameur', 'elastiques', 'tapis', 'machines'];
S.seanceLibre = { f: { items: [], retires: [] }, e: { items: [], retires: [] }, m: { items: [], retires: [] } };
let curl;

test('création : étirement en répétitions, avec pause propre', () => {
  const id = creerExo({ nom: 'Cercles de nuque', bloc: 'etirements', mode: 'reps', series: 2, reps: 8, secondes: 30, minutes: 5, repos: 15, chargeAvec: '', materiel: [], description: 'Lentement.' });
  const e = S.exercicesPerso.find(x => x.id === id);
  assert.equal(e.mode, 'reps'); assert.equal(e.series, 2); assert.equal(e.repos, 15); assert.ok(e.mod > 0); assert.ok(!('minutes' in e) && !('chargeAvec' in e));
  ajouter('e', id); const i = itemsDe('e')[0]; assert.equal(i.series, 2); assert.equal(i.reps, 8); assert.equal(i.repos, 15);
});
test('création : méditation chronométrée, fitness avec charge', () => {
  const m = creerExo({ nom: 'Souffle', bloc: 'meditation', mode: 'chrono', series: 4, reps: 10, secondes: 60, minutes: 5, repos: null, materiel: [], description: '' });
  assert.equal(S.exercicesPerso.find(x => x.id === m).secondes, 60); assert.ok(!('repos' in S.exercicesPerso.find(x => x.id === m)));
  curl = creerExo({ nom: 'Curl marteau', bloc: 'corps', mode: 'reps', series: 3, reps: 12, secondes: 30, minutes: 5, repos: 45, chargeAvec: 'halteres', materiel: ['halteres'], description: '' });
  ajouter('f', curl); const i = itemsDe('f')[0]; assert.equal(i.charge, 8); assert.equal(i.repos, 45);
});
test('même exercice sur deux lignes : la 2e reprend la 1re, réglages indépendants', () => {
  const a = itemsDe('f')[0]; pas('f', a.uid, 'charge', 1); pas('f', a.uid, 'charge', 1); assert.equal(a.charge, 12);
  ajouter('f', curl); assert.equal(itemsDe('f').length, 2);
  const b = itemsDe('f')[1]; assert.notEqual(a.uid, b.uid); assert.equal(b.charge, 12); assert.equal(b.fait, false);
  pas('f', b.uid, 'charge', -1); pas('f', b.uid, 'series', -1); pas('f', b.uid, 'series', -1);
  assert.equal(b.charge, 10); assert.equal(b.series, 1); assert.equal(a.charge, 12); assert.equal(a.series, 3);
});
test('mémoire des réglages : seule la 1re ligne compte', () => { assert.equal(A.S.etat[curl].charge, 12); assert.equal(A.S.etat[curl].series, 3); });
test('durée : la démo d\'un exercice nouveau ne compte qu\'une fois', () => {
  const [a, b] = itemsDe('f'); assert.equal(demoCompte(a), true); assert.equal(demoCompte(b), false);
  const avecDemo = dureeItem({ ...JSON.parse(JSON.stringify(b)), uid: a.uid });   // mêmes réglages que la 2e ligne, mais en 1re position
  assert.equal(avecDemo - dureeItem(b), S.reglages.demo);
});
test('fin de séance : les deux lignes sont enregistrées, la mémoire garde la 1re', () => {
  const [a, b] = itemsDe('f'); a.fait = true; b.fait = true; S.debut = {}; terminer('f');
  const h = S.seances[S.seances.length - 1], l = h.exercices.filter(e => e.exoId === curl);
  assert.deepEqual(l.map(e => e.charge), [12, 10]); assert.deepEqual(l.map(e => e.series), [3, 1]); assert.equal(S.etat[curl].charge, 12);
});
test('modification d\'un exercice : lignes de séance reconstruites', () => {
  ajouter('f', curl); const i = itemsDe('f').find(x => x.exoId === curl);
  assert.ok(modifierExo(curl, { nom: 'Curl marteau', bloc: 'corps', mode: 'chrono', series: 2, reps: 12, secondes: 40, minutes: 5, repos: 30, chargeAvec: '', materiel: [], description: 'x' }));
  const e = S.exercicesPerso.find(x => x.id === curl); assert.equal(e.mode, 'chrono'); assert.equal(e.secondes, 40); assert.ok(!('reps' in e));
  const j = itemsDe('f').find(x => x.exoId === curl); assert.equal(j.uid, i.uid); assert.equal(j.secondes, 40); assert.equal(j.series, 2); assert.equal(j.repos, 30);
});
test('suppression d\'un exercice et d\'un lieu : une trace est gardée pour Céleste', () => {
  supprimerExo(curl); assert.ok(S.traces.exercices.some(t => t.id === curl && t.del === true)); assert.ok(!S.exercicesPerso.some(x => x.id === curl));
  supprimerExo('pompes'); assert.equal(S.supprimesMod.pompes.del, false); assert.ok(S.exercicesSupprimes.includes('pompes'));
  ui.lieuEdit = 'Maison'; nouveauLieu('Garage', false); const id = S.lieux.find(l => l.nom === 'Garage').id; assert.match(id, /^lieu-/); assert.ok(S.lieux.find(l => l.id === id).mod > 0);
  ui.lieuEdit = 'Garage'; supprimerLieu(); assert.ok(S.traces.lieux.some(t => t.id === id && t.del === true)); assert.ok(!S.lieux.some(l => l.id === id));
});
