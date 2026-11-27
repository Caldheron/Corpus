// Records liés aux actions (jamais au poids ni au sommeil) : séance la plus longue, meilleure charge ou meilleure série par exercice
import { live, fmt } from './util.js';
import { TYPES } from './data.js';
const nb = n => String(n).replace('.', ',');
export function records(S, exoById) {
  const best = {}; let long = null;
  for (const s of live(S.seances)) {
    if (!long || s.dureeReelleS > long.dureeReelleS) long = s;
    for (const e of s.exercices) {
      if (!e.fait) continue;
      const exo = exoById(e.exoId); if (!exo) continue;
      let val, v;
      if (e.charge != null) { val = e.charge; v = nb(e.charge) + ' kg'; }
      else if (exo.mode === 'reps') { val = e.reps; v = e.reps + ' reps'; }
      else if (exo.mode === 'chrono') { val = e.secondes; v = e.secondes + ' s'; }
      else continue;
      const key = e.exoId + (e.charge != null ? ':c' : '');
      if (!best[key] || val > best[key].val) best[key] = { val, n: exo.nom, v, d: s.date, c: `${TYPES[s.type] || 'Séance'} · ${s.lieu}` };
    }
  }
  const l = Object.values(best).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0).slice(0, 4).map(({ n, v, d, c }) => ({ n, v, d, c }));
  if (long) l.unshift({ n: 'Séance la plus longue', v: fmt(long.dureeReelleS), d: long.date, c: `${TYPES[long.type] || 'Séance'} · ${long.lieu} · ${long.exercices.filter(e => e.fait).length} exercices` });
  return l;
}
