<script>
  import { itemsDe, terminer, closeSheet } from '../app.svelte.js';
  let { t } = $props();
  const l = $derived(itemsDe(t)), n = $derived(l.filter(i => i.fait).length), inc = $derived(n < l.length);
</script>
<h2>Terminer la séance ?</h2>
<div class="rap" style="--c:{n === 0 ? 'var(--em)' : inc ? 'var(--gold)' : 'var(--ok)'}">
  {n} exercice{n > 1 ? 's' : ''} fait{n > 1 ? 's' : ''} sur {l.length} programmé{l.length > 1 ? 's' : ''}.{n === 0 ? ' Coche au moins un exercice pour l’enregistrer.' : inc ? ' La séance est incomplète.' : ' Séance complète.'}
</div>
<div class="row2" style="margin-top:10px">
  <button onclick={closeSheet}>Continuer</button>
  <button class="vert" disabled={n === 0} onclick={() => { terminer(t); closeSheet(); }}>{inc ? 'Terminer quand même' : 'Terminer'}</button>
</div>
