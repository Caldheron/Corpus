<script>
  import { ui, creerExo, closeSheet, toast } from '../app.svelte.js';
  import { TYPES } from '../lib/data.js';
  let nom = $state(''), minutes = $state(5);
  function ok() { if (!nom.trim()) return toast('Donne un nom à ton exercice'); creerExo({ nom: nom.trim(), type: ui.lt, minutes: +minutes || 5 }); closeSheet(); toast('Exercice créé'); }
</script>
<h2>Nouvel exercice · {TYPES[ui.lt]}</h2>
<label class="f" for="xn">Nom</label><input id="xn" type="text" placeholder="Ex. Burpees" bind:value={nom} />
<label class="f" for="xm">Durée (min)</label><input id="xm" type="number" step="0.5" bind:value={minutes} />
<button class="pri w" style="margin-top:10px" onclick={ok}>Ajouter à la bibliothèque</button>
