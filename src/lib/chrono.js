// Chrono (repris de PersoFit, adapté à un exercice à la fois). Étapes : minuteur, ou étape libre (« manuel ») qui attend l'appui.
export const C = { steps: [], i: 0, run: false, started: false, endTs: 0, remMs: 0, fin: false, sid: null };
let timer = null, ctx = null, lock = null, notify = () => {};
export const setNotify = f => { notify = f; };

export function buildSteps(exo, e, reg) {
  const steps = [], nom = exo.nom;
  if (exo.mode === 'fixe') {
    const tot = Math.round(e.minutes * 60);
    if (exo.intervalles) {
      const [v, f, lv, lf] = exo.intervalles, n = Math.floor(tot / (v + f));
      if (n === 0) return [{ nom, sous: '', s: tot }];
      for (let k = 1; k <= n; k++) { steps.push({ nom, sous: `${lv} (${k} sur ${n})`, s: v }); steps.push({ nom, sous: lf, s: f }); }
      const rest = tot - n * (v + f); if (rest >= 10) steps.push({ nom, sous: lf, s: rest });
      return steps;
    }
    return [{ nom, sous: '', s: tot }];
  }
  const rep = e.repos ?? reg.repos;
  // Exercice à poids : la charge de la ligne en cours est annoncée à chaque série (deux lignes du même exercice peuvent avoir des charges différentes)
  const kg = exo.chargeAvec && e.charge != null ? String(e.charge).replace('.', ',') + ' kg' : '';
  for (let k = 1; k <= e.series; k++) {
    if (exo.mode === 'chrono') steps.push({ nom, sous: `Série ${k} sur ${e.series}${kg ? ' · ' + kg : ''}`, s: e.secondes });
    else steps.push({ nom, sous: `Série ${k} sur ${e.series} · ${e.reps} répétitions${kg ? ', ' + kg : ''}, à ton rythme`, manuel: true });
    if (k < e.series && rep > 0) steps.push({ nom: 'Repos', sous: nom, s: rep });
  }
  return steps;
}
export function init(steps, sid) {
  stop(); release();
  Object.assign(C, { steps, i: 0, run: false, started: false, endTs: 0, fin: false, sid, remMs: steps[0] && !steps[0].manuel ? steps[0].s * 1000 : 0 });
}
export const cur = () => C.steps[C.i];
export function remaining(now = Date.now()) {
  const s = cur(); if (!s || s.manuel || C.fin) return 0;
  return C.run ? Math.max(0, (C.endTs - now) / 1000) : C.remMs / 1000;
}
function beep() {
  try { if (!ctx) return; [0, 0.22].forEach(d => { const o = ctx.createOscillator(), g = ctx.createGain(); o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.2; o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.15); }); } catch { /* son indisponible */ }
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch { /* vibration indisponible */ }
}
async function acquire() { try { if ('wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { lock = null; } }
function release() { try { if (lock) lock.release(); } catch { /* rien */ } lock = null; }
function stop() { clearInterval(timer); timer = null; }
export const arreter = () => { stop(); release(); C.run = false; };
export function tick() {
  if (!C.run || C.fin) { notify(); return; }
  const now = Date.now(); let changed = false;
  while (C.run && !C.fin) {
    const s = cur(); if (s.manuel || now < C.endTs) break;
    changed = true;
    if (C.i >= C.steps.length - 1) { finish(); break; }
    C.i++; const n = cur();
    if (n.manuel) break;
    C.remMs = n.s * 1000; C.endTs += n.s * 1000;
  }
  if (changed) beep();
  notify();
}
function finish() { C.fin = true; C.run = false; stop(); release(); }
export function toggle() {
  try { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; }
  if (C.fin) init(C.steps, C.sid);
  if (!C.run) { C.run = true; C.started = true; if (!cur().manuel) C.endTs = Date.now() + C.remMs; timer = setInterval(tick, 250); acquire(); }
  else { if (!cur().manuel) C.remMs = Math.max(0, C.endTs - Date.now()); C.run = false; stop(); release(); }
  notify();
}
export function next() {
  if (C.fin) return;
  if (C.i >= C.steps.length - 1) { finish(); beep(); notify(); return; }
  C.i++; const n = cur();
  if (!n.manuel) { C.remMs = n.s * 1000; if (C.run) C.endTs = Date.now() + C.remMs; }
  notify();
}
export function reset() { init(C.steps, C.sid); notify(); }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); if (C.run) acquire(); } });
