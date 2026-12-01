// Données de base : types de séance, matériel, bibliothèque (exercices.json de PersoFit + méditation)
import base from '../data/exercices.json' with { type: 'json' };
export const TYPES = { f: 'Fitness', e: 'Étirements', m: 'Méditation' };
export const EQUIP = [['halteres', 'Haltères'], ['barre', 'Barre et disques'], ['tractions', 'Barre de tractions'], ['banc', 'Banc'], ['kettlebell', 'Kettlebell'], ['elastiques', 'Élastiques'], ['corde', 'Corde à sauter'], ['velo', 'Vélo'], ['rameur', 'Rameur'], ['tapis', 'Tapis de course'], ['machines', 'Machines guidées']];
export const CHARGE_EQUIP = ['halteres', 'kettlebell', 'barre'];
const med = (id, nom, minutes, description) => ({ id, nom, bloc: 'meditation', muscles: [], materiel: [], mode: 'fixe', minutes, niveaux: ['Standard'], adulteSeulement: false, description });
export const EX = base.exercices.concat([
  med('med-respiration', 'Respiration 4-6', 3, 'Assis, inspire quatre secondes, expire six secondes, sans forcer.'),
  med('med-coherence', 'Cohérence cardiaque', 5, 'Cinq minutes de respiration régulière, six cycles par minute.'),
  med('med-balayage', 'Balayage corporel', 8, 'Allongé, porte l\'attention sur chaque partie du corps, des pieds à la tête.')
]);
export const typeDe = e => e.bloc === 'etirements' ? 'e' : e.bloc === 'meditation' ? 'm' : 'f';
export const DEFAUT = { tempo: 3, miseEnPlace: 20, demo: 90, repos: 60 };
export const lieuxDefaut = () => {
  const ch = () => ({ halteres: [], kettlebell: [], barre: [] });
  return [
    { id: 'lieu-maison', mod: 0, nom: 'Maison', equipement: ['halteres', 'barre', 'tractions', 'corde', 'velo', 'rameur'], charges: ch() },
    { id: 'lieu-salle', mod: 0, nom: 'Salle', equipement: ['halteres', 'barre', 'tractions', 'banc', 'kettlebell', 'velo', 'rameur', 'tapis', 'machines'], charges: ch() },
    { id: 'lieu-vacances', mod: 0, nom: 'Vacances', equipement: ['corde', 'elastiques'], charges: ch() }
  ];
};
