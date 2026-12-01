<script>
  import { ui, closeSheet } from '../app.svelte.js';
  import SleepSheet from './SleepSheet.svelte'; import PoidsSheet from './PoidsSheet.svelte'; import FicheSheet from './FicheSheet.svelte';
  import RepasSheet from './RepasSheet.svelte'; import PlanSheet from './PlanSheet.svelte'; import ExoSheet from './ExoSheet.svelte';
  import AjoutSheet from './AjoutSheet.svelte'; import CreerSheet from './CreerSheet.svelte'; import LibSheet from './LibSheet.svelte';
  import FinSheet from './FinSheet.svelte'; import RecordSheet from './RecordSheet.svelte'; import SeanceSheet from './SeanceSheet.svelte';
  import AskSheet from './AskSheet.svelte'; import InfoSheet from './InfoSheet.svelte'; import ConfirmSheet from './ConfirmSheet.svelte';
  const s = $derived(ui.sheet);
</script>
<div id="scrim" class:on={!!s} onclick={closeSheet} role="presentation"></div>
<div id="sheet" class:on={!!s} role="dialog" aria-modal="true">
  {#if s}
    {#key s}
      {#if s.k === 'sommeil'}<SleepSheet />
      {:else if s.k === 'poids'}<PoidsSheet />
      {:else if s.k === 'fiche'}<FicheSheet />
      {:else if s.k === 'repas'}<RepasSheet id={s.id} />
      {:else if s.k === 'plan'}<PlanSheet id={s.id} />
      {:else if s.k === 'exo'}<ExoSheet t={s.t} u={s.u} />
      {:else if s.k === 'ajout'}<AjoutSheet t={s.t} remplace={s.remplace} />
      {:else if s.k === 'creer'}<CreerSheet id={s.id} />
      {:else if s.k === 'exolib'}<LibSheet id={s.id} />
      {:else if s.k === 'fin'}<FinSheet t={s.t} />
      {:else if s.k === 'record'}<RecordSheet r={s.r} />
      {:else if s.k === 'seance'}<SeanceSheet id={s.id} />
      {:else if s.k === 'nom'}<AskSheet titre={s.titre} cible={s.cible} valeur={s.valeur} copie={s.copie} />
      {:else if s.k === 'info'}<InfoSheet k={s.etat} />
      {:else if s.k === 'import' || s.k === 'effacer'}<ConfirmSheet mode={s.k} f={s.f} />
      {/if}
    {/key}
  {/if}
</div>
