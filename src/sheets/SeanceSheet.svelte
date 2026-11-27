<script>
  import { S, closeSheet } from '../app.svelte.js';
  import { exoById, lieuDe, detail } from '../lib/calc.js';
  import { labelJour } from '../lib/util.js';
  import { TYPES } from '../lib/data.js';
  let { id } = $props();
  const h = $derived(S.seances.find(x => x.id === id));
  const FORMES = ['gêne', 'normale', 'pleine forme'];
</script>
{#if h}
  <h2>{labelJour(h.date)} · {TYPES[h.type]}</h2>
  <div class="sub">{h.lieu} · {Math.round(h.dureeReelleS / 60)} min · forme : {FORMES[h.forme ?? 1]}</div>
  <div style="margin:8px 0">
    {#each h.exercices.filter(e => e.fait) as e}{@const x = exoById(S, e.exoId)}<div class="ex"><div class="n">{x ? x.nom : e.exoId}<small>{x ? detail(x, e, lieuDe(S, h.lieu)) : ''}</small></div></div>{/each}
  </div>
{/if}
<button class="ghost w" onclick={closeSheet}>Fermer</button>
