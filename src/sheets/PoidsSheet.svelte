<script>
  import { noterPoids, closeSheet, toast } from '../app.svelte.js';
  let v = $state('');
  function ok() { const kg = parseFloat(String(v).replace(',', '.')); if (!(kg > 25 && kg < 300)) return toast('Poids invalide'); noterPoids(kg); closeSheet(); toast('Pesée notée'); }
</script>
<h2>Poids</h2>
<label class="f" for="wk">Pesée hebdomadaire, à jeun (kg)</label>
<input id="wk" type="text" inputmode="decimal" placeholder="74,0" bind:value={v} />
<button class="pri w" style="margin-top:10px" onclick={ok}>Enregistrer</button>
