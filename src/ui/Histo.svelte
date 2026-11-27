<script>
  // Histogramme à ligne pointillée (nuits, calories, sport). L'échelle s'adapte aux données ; la ligne suit la cible.
  let { vals, cible } = $props();
  const mx = $derived(Math.max(cible * 1.2, ...vals.map(v => v || 0)));
</script>
<div class="nights" style="--t:{cible / mx * 100}%">
  {#each vals as v}<div style="height:{(v || 0) / mx * 100}%"></div>{/each}
</div>
