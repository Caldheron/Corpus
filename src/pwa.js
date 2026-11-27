// Service worker : bandeau « Nouvelle version disponible » et recherche de mise à jour (comme PersoFit)
import { registerSW } from 'virtual:pwa-register';
import { ui } from './app.svelte.js';
let maj = () => {}, reg = null;
export function initPWA() { maj = registerSW({ onNeedRefresh() { ui.needUpdate = true; }, onRegisteredSW(_u, r) { reg = r; } }); }
export const appliquer = () => maj(true);
export async function verifier() {
  if (!reg) return 'offline';
  try { await reg.update(); } catch { return 'offline'; }
  await new Promise(r => setTimeout(r, 1500));
  return ui.needUpdate ? 'update' : 'ok';
}
