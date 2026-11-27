<script>
  import { S, supprimerExo, closeSheet } from '../app.svelte.js';
  import { exoById, equipNom } from '../lib/calc.js';
  let { id } = $props();
  const x = $derived(exoById(S, id));
</script>
{#if x}
  <h2>{x.nom}</h2>
  <div class="sub">{x.materiel.length ? x.materiel.map(m => equipNom(S, m)).join(', ') : 'Sans matériel'}{x.muscles.length ? ' · ' + x.muscles.join(', ') : ''}</div>
  {#if x.niveaux.length > 1}<label class="f">Niveaux</label>{#each x.niveaux as v, i}<div class="ex"><div class="n">{i + 1}. {v}</div></div>{/each}<div class="sub" style="margin:8px 0">Le niveau se règle dans la séance, selon ta forme du jour.</div>{/if}
  {#if x.description}<p class="desc" style="margin:8px 0">{x.description}</p>{/if}
  <button class="ghost w dng" onclick={() => { supprimerExo(x.id); closeSheet(); }}>Supprimer</button>
{/if}
<button class="ghost w" style="margin-top:8px" onclick={closeSheet}>Fermer</button>
