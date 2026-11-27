<script>
  import { labelJour } from '../lib/util.js';
  import { closeSheet } from '../app.svelte.js';
  let { r } = $props();
</script>
<h2>{r.n}</h2><div class="big">{r.v}</div>
<div class="note">Record établi le <b>{labelJour(r.d)}</b>.<br />{r.c}</div>
<button class="ghost w" onclick={closeSheet}>Fermer</button>
