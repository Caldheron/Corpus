import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultState } from '../src/lib/store.js';
import { newMeta, runSync, envoyerPhotos, outgoing, nettoyerPhotos } from '../src/lib/sync.js';
import { stamp } from '../src/lib/util.js';

// Faux Céleste : on enregistre la requête et on renvoie la réponse voulue (aucun réseau).
const reponse = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const faux = (rep, log = []) => async (url, opt) => { log.push({ url, opt }); return typeof rep === 'function' ? rep(url, opt, log) : reponse(rep); };
const meta = () => { const M = newMeta(); M.url = 'http://pc:7860/'; M.key = 'cle'; return M; };
const ok = (extra = {}) => ({ app: 'celeste', format: 1, rev: 3, items: {}, docs: {}, outbox: {}, conflicts: [], ...extra });

test('envoi : bonne adresse, clé, contenu ; rien n\'est renvoyé ensuite', async () => {
  const S = defaultState(), M = meta(), log = [];
  S.poids.push(stamp({ id: 'p-1', d: '2026-11-30', kg: 74, del: false })); S.plans.push(stamp({ id: 'pl', texte: 'x' }));
  const r = await runSync(S, M, { fetchImpl: faux(ok(), log) });
  assert.equal(r.ok, true); assert.equal(log[0].url, 'http://pc:7860/sync/v1/corpus'); assert.equal(log[0].opt.headers.Authorization, 'Bearer cle');
  const b = JSON.parse(log[0].opt.body); assert.equal(b.client, 'corpus'); assert.equal(b.items.poids[0].id, 'p-1'); assert.ok(!b.items.plans);
  assert.equal(M.rev, 3); assert.equal(M.err, null); assert.ok(M.lastSyncAt > 0); assert.equal(outgoing(S, M).n, 0);
  const log2 = []; await runSync(S, M, { fetchImpl: faux(ok(), log2) }); assert.deepEqual(JSON.parse(log2[0].opt.body).items, {});
});
test('réception : lieux, exercices, exercices retirés, repas notés dans Céleste', async () => {
  const S = defaultState(), M = meta(); stamp(S.lieux[0], 1);
  const rep = ok({ items: {
    lieux: [{ id: 'lieu-maison', nom: 'Domicile', equipement: ['halteres', 'barre'], charges: { halteres: [15, 10], barre: [20] }, mod: 9e12, del: false }],
    exercices: [{ id: 'perso-c1', nom: 'Gainage', bloc: 'corps', minutes: 3, mod: 9e12, del: false }],
    supprimes: [{ id: 'pompes', mod: 9e12, del: false }],
    repas: [{ id: 'cr-1', d: '2026-11-30', h: '19 h', type: 'Dîner', texte: 'Omelette', kcal: 450, src: 'celeste', mod: 9e12, del: false }] } });
  S.lieuActif = 'Maison';
  const r = await runSync(S, M, { fetchImpl: faux(rep) }); assert.equal(r.ok, true);
  const l = S.lieux.find(x => x.id === 'lieu-maison'); assert.equal(l.nom, 'Domicile'); assert.deepEqual(l.charges.halteres, [10, 15]); assert.equal(S.lieuActif, 'Domicile');
  const e = S.exercicesPerso.find(x => x.id === 'perso-c1'); assert.deepEqual(e.niveaux, ['Standard']); assert.deepEqual(e.materiel, []); assert.equal(e.mode, 'fixe');
  assert.ok(S.exercicesSupprimes.includes('pompes')); assert.equal(S.repas[0].src, 'celeste'); assert.equal(S.repas[0].photo, null);
  assert.equal(outgoing(S, M).items.repas, undefined);   // ce qui vient d'arriver ne repart pas
});
test('réception : suppressions de Céleste', async () => {
  const S = defaultState(), M = meta(); S.exercicesPerso.push(stamp({ id: 'perso-x', nom: 'Marche' })); S.exercicesSupprimes.push('pompes'); S.supprimesMod.pompes = { mod: 1, del: false };
  S.seanceLibre = { f: { items: [{ uid: 'u', exoId: 'perso-x' }], retires: [] } };
  const rep = ok({ items: { exercices: [{ id: 'perso-x', nom: 'Marche', mod: 9e12, del: true }], supprimes: [{ id: 'pompes', mod: 9e12, del: true }], lieux: [{ id: 'lieu-salle', nom: 'Salle', equipement: [], mod: 9e12, del: true }] } });
  await runSync(S, M, { fetchImpl: faux(rep) });
  assert.ok(!S.exercicesPerso.some(x => x.id === 'perso-x')); assert.equal(S.seanceLibre.f.items.length, 0); assert.ok(!S.exercicesSupprimes.includes('pompes')); assert.ok(!S.lieux.some(x => x.id === 'lieu-salle'));
});
test('boîte d\'envoi de Céleste : appliquée une fois, différée si la fonction refuse', async () => {
  const S = defaultState(), M = meta(); let busy = true; const vus = [];
  const rep = ok({ outbox: { plans: { mod: 5, data: { list: [{ id: 'cp-1', texte: 'Riz' }] } }, 'seance-f': { mod: 6, data: { items: [{ exoId: 'pompes' }] } } } });
  const hooks = { outbox: (k) => { vus.push(k); return k === 'seance-f' && busy ? false : true; } };
  await runSync(S, M, { fetchImpl: faux(rep), hooks }); assert.deepEqual(M.out, { plans: 5 });
  busy = false; vus.length = 0; const log = []; await runSync(S, M, { fetchImpl: faux(rep, log), hooks });
  assert.deepEqual(JSON.parse(log[0].opt.body).out, { plans: 5 }); assert.deepEqual(M.out, { plans: 5, 'seance-f': 6 });
});
test('erreurs : clé refusée, Céleste éteint, réponse inattendue', async () => {
  const S = defaultState();
  let M = meta(); assert.equal((await runSync(S, M, { fetchImpl: faux({}, []) .bind(null) && (async () => reponse({}, 401)) })).ok, false); assert.equal(M.err, 'clé refusée');
  M = meta(); await runSync(S, M, { fetchImpl: async () => { throw new TypeError('fetch failed'); } }); assert.match(M.err, /injoignable/);
  M = meta(); await runSync(S, M, { fetchImpl: faux({ app: 'autre', rev: 1, items: {} }) }); assert.equal(M.err, 'réponse inattendue');
  M = meta(); await runSync(S, M, { fetchImpl: async () => reponse({}, 500) }); assert.equal(M.err, 'erreur 500');
  M = newMeta(); assert.equal((await runSync(S, M)).ok, false);
});
test('modification faite pendant la synchro : elle n\'est pas écrasée', async () => {
  const S = defaultState(), M = meta(); S.equipementPerso.push(stamp({ id: 'perso-a', nom: 'Sangle' }));
  const rep = ok({ items: { equip: [{ id: 'perso-a', nom: 'Sangle (Céleste)', mod: 9e12, del: false }] } });
  const lent = async () => { const e = S.equipementPerso[0]; e.nom = 'Sangle locale'; stamp(e); return reponse(rep); };
  await runSync(S, M, { fetchImpl: lent }); assert.equal(S.equipementPerso[0].nom, 'Sangle locale'); assert.equal(outgoing(S, M).n, 1);
});
test('photos : image puis miniature, refus, coupure et reprise', async () => {
  const S = defaultState(), M = meta(), log = [];
  const rec = (n, thumb = true) => ({ blob: new Uint8Array(n), thumb: thumb ? new Uint8Array(5) : null, w: 800, h: 600, at: 111 });
  const base = { ph1: rec(50), ph2: rec(60), ph3: rec(70), ph4: rec(80) };
  S.repas.push({ id: 'r1', photo: 'ph1' }, { id: 'r2', photo: 'ph2' }, { id: 'r3', photo: 'ph3' }, { id: 'r4', photo: 'ph4', del: true }, { id: 'r5', photo: null });
  const charger = async id => base[id] || null;
  let p = await envoyerPhotos(S, M, { charger, fetchImpl: faux(() => reponse({ ok: true }), log) });
  assert.equal(p.sent, 3); assert.equal(p.left, 0); assert.equal(log.length, 6);   // 3 photos x (image + miniature) ; la photo d'un repas supprimé ne part pas
  const u = new URL(log[0].url); assert.equal(u.pathname, '/sync/v1/corpus/photo'); assert.equal(u.searchParams.get('kind'), 'img'); assert.equal(u.searchParams.get('repas'), 'r1'); assert.equal(u.searchParams.get('w'), '800');
  assert.equal(new URL(log[1].url).searchParams.get('kind'), 'thumb'); assert.equal(log[0].opt.headers['Content-Type'], 'image/jpeg');
  // refus (400) : on n'insiste pas ; coupure : on s'arrête et on reprend ensuite
  const S2 = defaultState(), M2 = meta(); S2.repas.push({ id: 'a', photo: 'ph1' }, { id: 'b', photo: 'ph2' });
  p = await envoyerPhotos(S2, M2, { charger, fetchImpl: faux(url => reponse({ error: 'jpeg' }, new URL(url).searchParams.get('id') === 'ph1' ? 400 : 200)) });
  assert.equal(p.refused, 1); assert.equal(p.sent, 1); assert.equal(p.left, 0);
  const S3 = defaultState(), M3 = meta(); S3.repas.push({ id: 'a', photo: 'ph1' }, { id: 'b', photo: 'ph2' }); let n = 0;
  p = await envoyerPhotos(S3, M3, { charger, fetchImpl: async () => { if (++n > 2) throw new Error('coupé'); return reponse({ ok: true }); } });
  assert.equal(p.sent, 1); assert.equal(p.left, 1); assert.match(p.why, /injoignable/); assert.equal(M3.err, null);
  p = await envoyerPhotos(S3, M3, { charger, fetchImpl: faux(() => reponse({ ok: true })) }); assert.equal(p.sent, 1); assert.equal(p.left, 0);
  S3.repas = []; nettoyerPhotos(S3, M3); assert.deepEqual(M3.photos, {});
});
