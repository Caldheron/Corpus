<script>
  import { closeSheet, importer, toutSupprimer } from '../app.svelte.js';
  let { mode, f = null } = $props();
</script>
{#if mode === 'import'}
  <h2>Importer des données</h2>
  <div class="note">Remplacer toutes les données de ce téléphone par celles du fichier ? Tu pourras annuler juste après.</div>
  <div class="row2"><button onclick={closeSheet}>Annuler</button><button class="pri" onclick={() => { importer(f); closeSheet(); }}>Importer</button></div>
{:else}
  <h2>Tout supprimer</h2>
  <div class="note">Sommeil, poids, repas, séances, réglages et photos seront effacés de ce téléphone. Fais d’abord un export si tu veux les garder. Cette action est définitive.</div>
  <div class="row2"><button onclick={closeSheet}>Annuler</button><button class="dng" onclick={toutSupprimer}>Tout supprimer</button></div>
{/if}
