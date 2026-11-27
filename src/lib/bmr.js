// Métabolisme de base (Mifflin-St Jeor) : ordre de grandeur, précision annoncée d'environ ±10 %
export const ACTIVITES = [['Sédentaire', 1.2], ['Légèrement actif', 1.375], ['Modérément actif', 1.55], ['Très actif', 1.725]];
export function age(naissance, now = new Date()) {
  if (!naissance) return null;
  const [y, m, d] = naissance.split('-').map(Number);
  return now.getFullYear() - y - ((now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) ? 1 : 0);
}
export function bmr({ sexe, kg, cm, age: a }) {
  if (!(kg > 0) || !(cm > 0) || a == null) return null;
  return 10 * kg + 6.25 * cm - 5 * a + (sexe === 'f' ? -161 : 5);
}
export const depense = (b, facteur) => b == null ? null : b * (facteur || 1.375);
