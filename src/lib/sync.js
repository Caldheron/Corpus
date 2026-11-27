// Synchronisation avec Céleste (phase 2). En phase 1 : réglages, voyant et suivi des changements en attente seulement.
// Voyant : vert = synchronisé, doré = en attente, braise = non connecté.
export const FORMAT = 1, CLIENT = 'corpus';
const ms = v => Number.isFinite(v) ? v : 0;
export const newMeta = () => ({ url: '', key: '', rev: 0, lastSyncAt: 0, err: null, map: {} });
export function enAttente(S, M) {
  let n = 0;
  for (const k of ['sommeil', 'poids', 'repas', 'plans', 'seances']) for (const e of S[k] || []) if ((M.map || {})[e.id] !== ms(e.mod)) n++;
  return n;
}
export function status(S, M) {
  if (!M.url || !M.key) return { state: 'off', text: 'Non connecté à Céleste' };
  if (M.err) return { state: 'off', text: 'Non connecté à Céleste', detail: M.err };
  if (!M.lastSyncAt) return { state: 'wait', text: 'En attente de la première synchro' };
  const n = enAttente(S, M);
  if (n) return { state: 'wait', pending: n, text: n + ' changement' + (n > 1 ? 's' : '') + ' en attente' };
  return { state: 'sync', pending: 0, text: 'Synchronisé avec Céleste' };
}
export async function runSync() { return { ok: false, message: 'La synchronisation arrive avec le mode Corpus de Céleste.' }; }
