<script>
  import { ui, closeSheet, toast, nouveauLieu, renommerLieu, ajouterEquip } from '../app.svelte.js';
  let { titre, cible, valeur = '', copie = false } = $props();
  let v = $state(valeur), copier = $state(true);
  function ok() {
    const n = v.trim(); if (!n) return toast('Saisis un nom');
    if (cible === 'lieu-nouveau') nouveauLieu(n, copier); else if (cible === 'lieu-renommer') renommerLieu(n); else ajouterEquip(n);
    closeSheet();
  }
</script>
<h2>{titre}</h2>
<input type="text" placeholder="Nom" aria-label="Nom" bind:value={v} onkeydown={e => e.key === 'Enter' && ok()} />
{#if copie}<label class="chk"><input type="checkbox" bind:checked={copier} /> Copier l’équipement du lieu affiché</label>{/if}
<button class="pri w" style="margin-top:10px" onclick={ok}>Valider</button>
