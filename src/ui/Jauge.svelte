<script>
  // Jauge de semaine : cumul depuis lundi sur le total de référence
  let { lab, v, t, f } = $props();
</script>
{#if t}
  <div class="wk">
    <div class="row"><span class="sub">Cette semaine · {lab}</span><span class="sub"><b>{f(v)}</b> sur {f(t)}</span></div>
    <div class="trk"><i style="width:{Math.min(100, v / t * 100)}%"></i></div>
  </div>
{/if}
