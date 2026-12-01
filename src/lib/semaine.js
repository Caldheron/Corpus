// Cumul de la semaine (du lundi au dimanche) : sommeil, calories, minutes de mouvement. Repart à zéro chaque lundi.
// Le temps de « fitness » est le temps total des séances : exercices + étirements + méditation.
import { mondayOf, sum, live } from './util.js';
export const CIBLES = { sommeilH: 7.5, sportMin: 150 };
export function cumulSemaine(S, jour, depenseJ) {
  const lundi = mondayOf(jour);
  const sommeil = sum(live(S.sommeil).filter(x => x.d >= lundi && x.d <= jour).map(x => x.heures));
  const kcal = sum(live(S.repas).filter(x => x.d >= lundi && x.d <= jour).map(x => x.kcal || 0));
  const sport = sum(live(S.seances).filter(x => x.date >= lundi && x.date <= jour).map(x => x.dureeReelleS / 60));
  return { lundi, sommeil, kcal, sport, cibles: { sommeil: 7 * CIBLES.sommeilH, kcal: depenseJ == null ? null : 7 * depenseJ, sport: CIBLES.sportMin } };
}
