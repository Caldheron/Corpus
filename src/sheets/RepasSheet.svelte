<script>
  import { S, enregistrerRepas, supprimerRepas, refaireRepas, repasVersAVenir, closeSheet, toast } from '../app.svelte.js';
  import { enregistrerPhoto, urlPhoto } from '../lib/photos.js';
  import { delPhoto } from '../lib/db.js';
  import { today } from '../lib/util.js';
  import Icon from '../ui/Icon.svelte';
  let { id } = $props();
  const m = id ? S.repas.find(x => x.id === id) : null, orig = m?.photo ?? null;
  const d = $state({ type: m?.type ?? 'Petit-déj', texte: m?.texte ?? '', kcal: m?.kcal ?? null, photo: m?.photo ?? null });
  let url = $state(null), fichier;
  $effect(() => { let vivant = true; if (d.photo) urlPhoto(d.photo).then(u => { if (vivant) url = u; }); else url = null; return () => { vivant = false; }; });
  async function choisir(e) { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { d.photo = await enregistrerPhoto(f); } catch { toast('Photo illisible'); } }
  function ok() { enregistrerRepas({ ...d, kcal: +d.kcal || null }, id); if (orig && d.photo !== orig) delPhoto(orig).catch(() => {}); closeSheet(); toast('Repas enregistré'); }
</script>
<h2>{id ? 'Repas' : 'Nouveau repas'}</h2>
{#if m}<div class="sub">{m.d === today() ? 'Aujourd’hui' : m.d} · {m.h}</div>{/if}
<div class="chips">{#each ['Petit-déj', 'Déjeuner', 'Dîner', 'Collation'] as t}<button class="chip" class:on={d.type === t} onclick={() => { d.type = t; }}>{t}</button>{/each}</div>
<label class="f" for="mt">Contenu</label><textarea id="mt" rows="2" placeholder="Qu’as-tu mangé ?" bind:value={d.texte}></textarea>
<label class="f" for="mk">Estimation calorique (facultatif, indicative)</label><input id="mk" type="number" inputmode="numeric" placeholder="kcal" bind:value={d.kcal} />
<button class="ghost w" disabled style="margin:6px 0">Estimation par Céleste · bientôt</button>
<input class="fi" type="file" accept="image/*" capture="environment" bind:this={fichier} onchange={choisir} />
{#if d.photo}
  <div class="ph img">{#if url}<img src={url} alt="Photo du repas" />{:else}<span>Photo…</span>{/if}</div>
  <div class="row2"><button class="ghost" onclick={() => fichier.click()}>Reprendre</button><button class="ghost" onclick={() => { d.photo = null; }}>Retirer la photo</button></div>
{:else}<button class="ghost w" onclick={() => fichier.click()}><Icon n="cam" /> Ajouter une photo</button>{/if}
<button class="pri w" style="margin-top:8px" onclick={ok}>Enregistrer</button>
{#if id}
  <div class="row2" style="margin-top:8px">
    {#if m.d === today()}<button onclick={() => { repasVersAVenir(id); closeSheet(); }}>Remettre à venir</button>{:else}<button onclick={() => { refaireRepas(id); closeSheet(); }}>Refaire aujourd’hui</button>{/if}
    <button class="dng" onclick={() => { supprimerRepas(id); closeSheet(); }}>Supprimer</button>
  </div>
{/if}
