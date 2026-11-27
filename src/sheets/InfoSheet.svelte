<script>
  import { REGLES } from '../lib/equilibre.js';
  import { closeSheet } from '../app.svelte.js';
  let { k } = $props();
</script>
<h2>{k[0].toUpperCase() + k.slice(1)}</h2><div class="note">{REGLES[k]}</div>
<button class="ghost w" onclick={closeSheet}>Fermer</button>
