<script>
  import { S, supprimerExo, closeSheet, openSheet } from '../app.svelte.js';
  import { exoById, equipNom } from '../lib/calc.js';
  let { id } = $props();
  const x = $derived(exoById(S, id));
</script>
{#if x}
  <h2>{x.nom}</h2>
  <div class="sub">{x.materiel.length ? x.materiel.map(m => equipNom(S, m)).join(', ') : 'Sans matériel'}{x.muscles.length ? ' · ' + x.muscles.join(', ') : ''}</div>
  {#if x.niveaux.length > 1}<label class="f">Niveaux</label>{#each x.niveaux as v, i}<div class="ex"><div class="n">{i + 1}. {v}</div></div>{/each}<div class="sub" style="margin:8px 0">Le niveau se règle dans la séance, selon ta forme du jour.</div>{/if}
  {#if x.perso}<div class="sub">{x.mode === 'reps' ? `${x.series ?? 3} séries × ${x.reps ?? 10} répétitions` : x.mode === 'chrono' ? `${x.series ?? 3} séries × ${x.secondes ?? 30} s` : `${String(x.minutes ?? 5).replace('.', ',')} min`}{x.mode !== 'fixe' && x.repos != null ? ` · pause ${x.repos} s` : ''}</div>{/if}
  {#if x.description}<p class="desc" style="margin:8px 0">{x.description}</p>{/if}
  {#if x.perso}<button class="ghost w" style="margin-bottom:8px" onclick={() => openSheet('creer', { id: x.id })}>Modifier</button>{/if}
  <button class="ghost w dng" onclick={() => { supprimerExo(x.id); closeSheet(); }}>Supprimer</button>
{/if}
<button class="ghost w" style="margin-top:8px" onclick={closeSheet}>Fermer</button>
