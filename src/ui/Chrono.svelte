<script>
  import { untrack } from 'svelte';
  import { S, ui, trouver, marquerFait, demarrer } from '../app.svelte.js';
  import { exoById } from '../lib/calc.js';
  import { C, buildSteps, init, cur, remaining, toggle, next, arreter, setNotify } from '../lib/chrono.js';
  import { clock } from '../lib/util.js';
  let n = $state(0);
  $effect(() => {
    const c = ui.chrono; if (!c) return;
    untrack(() => {
      const i = trouver(c.t, c.u), x = i && exoById(S, i.exoId); if (!x) { ui.chrono = null; return; }
      init(buildSteps(x, i, S.reglages), c.u); setNotify(() => { n++; }); n++;
    });
    return () => arreter();
  });
  const v = $derived.by(() => {
    n; const s = cur(); if (!s) return null;
    return { nom: C.fin ? 'Terminé' : s.nom, sous: C.fin ? '' : s.sous, temps: C.fin ? '00:00' : s.manuel ? 'Libre' : clock(remaining()), run: C.run, started: C.started, fin: C.fin, plusieurs: C.steps.length > 1, i: C.i, nb: C.steps.length };
  });
  function lancer() { if (ui.chrono) demarrer(ui.chrono.t); toggle(); }
  function fait() { const c = ui.chrono; ui.chrono = null; marquerFait(c.t, c.u); }
</script>
<div id="chr" class:on={!!ui.chrono && !!v}>
  {#if v}
    <div style="text-align:center"><div class="nm">{v.nom}</div><div class="sub">{v.sous}</div></div>
    <div style="text-align:center"><div class="t">{v.temps}</div><div class="sub">étape {Math.min(v.i + 1, v.nb)} sur {v.nb}</div></div>
    <div class="bt">
      <button class="pri" onclick={lancer}>{v.run ? 'Pause' : v.started && !v.fin ? 'Reprendre' : 'Démarrer'}</button>
      {#if v.plusieurs && !v.fin}<button onclick={next}>Suivant</button>{/if}
      <button class="vert" onclick={fait}>Fait</button>
      <button class="dng" onclick={() => { ui.chrono = null; }} aria-label="Arrêter">✕</button>
    </div>
  {/if}
</div>
