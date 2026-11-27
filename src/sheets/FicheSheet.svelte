<script>
  import { S, enregistrerFiche, closeSheet, toast } from '../app.svelte.js';
  import { ACTIVITES, age, bmr, depense } from '../lib/bmr.js';
  import { live, nf } from '../lib/util.js';
  const f = $state({ nom: S.fiche.nom, sexe: S.fiche.sexe, naissance: S.fiche.naissance, tailleCm: S.fiche.tailleCm, activite: S.fiche.activite });
  const kg = $derived(live(S.poids).sort((a, b) => a.d < b.d ? -1 : 1).at(-1)?.kg ?? null);
  const a = $derived(age(f.naissance)), b = $derived(bmr({ sexe: f.sexe, kg, cm: f.tailleCm, age: a }));
  function ok() { enregistrerFiche({ nom: f.nom.trim(), sexe: f.sexe, naissance: f.naissance, tailleCm: +f.tailleCm || null, activite: +f.activite }); closeSheet(); toast('Fiche mise à jour'); }
</script>
<h2>Fiche personnelle</h2>
<label class="f" for="en">Nom</label><input id="en" type="text" bind:value={f.nom} />
<label class="f" for="es">Sexe</label>
<div class="seg" id="es"><button class:on={f.sexe === 'h'} onclick={() => { f.sexe = 'h'; }}>Homme</button><button class:on={f.sexe === 'f'} onclick={() => { f.sexe = 'f'; }}>Femme</button></div>
<label class="f" for="ed">Date de naissance</label><input id="ed" type="date" bind:value={f.naissance} />
<label class="f" for="eh">Taille (cm)</label><input id="eh" type="number" inputmode="numeric" bind:value={f.tailleCm} />
<label class="f" for="ev">Niveau d’activité</label>
<select id="ev" bind:value={f.activite}>{#each ACTIVITES as [nom, k]}<option value={k}>{nom}</option>{/each}</select>
<div class="note">
  {#if a != null}Âge : <b>{a} ans</b>.{/if}
  {#if b}BMR (Mifflin-St Jeor) : <b>{nf(b)} kcal</b>. Dépense totale : <b>{nf(depense(b, f.activite))} kcal</b>. Ordre de grandeur, environ ±10 %.{:else}Le BMR se calcule avec ta date de naissance, ta taille et ta première pesée.{/if}
</div>
<button class="pri w" onclick={ok}>Enregistrer</button>
