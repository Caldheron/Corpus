// Utilitaires purs : dates (fuseau local du téléphone), formats, identifiants, estampilles
export const pad = n => String(n).padStart(2, '0');
export const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const today = (now = new Date()) => iso(now);
export const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
export const mondayOf = s => addDays(s, -((parseD(s).getDay() + 6) % 7));
export const sum = a => a.reduce((x, y) => x + y, 0);
export const avg = a => a.length ? sum(a) / a.length : 0;
export const nf = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
export const dc = n => n.toFixed(1).replace('.', ',');
export const hh = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + pad(m % 60); };
export const clock = s => { s = Math.max(0, Math.ceil(s)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };
export const fmt = s => { s = Math.round(s); if (s < 60) return s + ' s'; const m = Math.floor(s / 60), r = s % 60; return m + ' min' + (r ? ' ' + r + ' s' : ''); };
export const fmtMin = m => String(m).replace('.', ',') + ' min';
export const labelJour = s => { const t = parseD(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
export const labelCourt = s => { const t = parseD(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', ''); return t[0].toUpperCase() + t.slice(1); };
let n = 0;
export const uid = () => Date.now().toString(36) + (n++).toString(36) + Math.random().toString(36).slice(2, 5);
// Estampille : mod = max(maintenant, ancien mod + 1), pour que la synchro ordonne toujours les modifications
export const stamp = (o, now = Date.now()) => { o.mod = Math.max(now, (o.mod || 0) + 1); return o; };
export const live = a => (a || []).filter(x => !x.del);
export const fs = fmt;
