<script>
  import { noterSommeil, closeSheet, toast } from '../app.svelte.js';
  let h = $state(''), m = $state('');
  function ok() { const t = (+h || 0) + (+m || 0) / 60; if (t <= 0 || t > 16) return toast('Durée invalide'); noterSommeil(t); closeSheet(); toast('Nuit notée'); }
</script>
<h2>Sommeil</h2>
<label class="f" for="sh">Durée de la dernière nuit</label>
<div class="row2">
  <div><input id="sh" type="number" inputmode="numeric" min="0" max="16" placeholder="7" bind:value={h} /><small class="sub">heures</small></div>
  <div><input id="sm" type="number" inputmode="numeric" min="0" max="59" placeholder="30" bind:value={m} /><small class="sub">minutes</small></div>
</div>
<button class="pri w" style="margin-top:10px" onclick={ok}>Enregistrer</button>
