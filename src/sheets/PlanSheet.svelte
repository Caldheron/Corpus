<script>
  import { S, enregistrerPlan, supprimerPlan, closeSheet } from '../app.svelte.js';
  let { id } = $props();
  const p = id ? S.plans.find(x => x.id === id) : null;
  const d = $state({ type: p?.type ?? 'Dîner', texte: p?.texte ?? '', kcal: p?.kcal ?? null });
  function ok() { enregistrerPlan({ ...d, kcal: +d.kcal || null }, id); closeSheet(); }
</script>
<h2>{id ? 'Repas prévu' : 'Planifier un repas'}</h2>
<div class="chips">{#each ['Petit-déj', 'Déjeuner', 'Dîner', 'Collation'] as t}<button class="chip" class:on={d.type === t} onclick={() => { d.type = t; }}>{t}</button>{/each}</div>
<label class="f" for="pt">Contenu</label><textarea id="pt" rows="2" placeholder="Repas prévu…" bind:value={d.texte}></textarea>
<label class="f" for="pk">Estimation calorique (facultatif, indicative)</label><input id="pk" type="number" inputmode="numeric" placeholder="kcal" bind:value={d.kcal} />
<button class="ghost w" disabled style="margin:6px 0">Estimation par Céleste · bientôt</button>
<button class="pri w" style="margin-top:8px" onclick={ok}>{id ? 'Enregistrer' : 'Ajouter'}</button>
{#if id}<button class="ghost w dng" style="margin-top:8px" onclick={() => { supprimerPlan(id); closeSheet(); }}>Supprimer</button>{/if}
