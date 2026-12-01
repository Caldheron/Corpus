<script>
  import { S, trouver, pas, setNiveau, openSheet, closeSheet, dureeItem, demoCompte } from '../app.svelte.js';
  import { exoById, lieuDe, chargeActive, chargesDe, niveauConseille, formeDuJour } from '../lib/calc.js';
  import { fs, fmtMin, today } from '../lib/util.js';
  let { t, u } = $props();
  const i = $derived(trouver(t, u)), x = $derived(i && exoById(S, i.exoId));
  const lieu = $derived(lieuDe(S, S.lieuActif));
  $effect(() => { if (!i || !x) closeSheet(); });
  const conseille = $derived(x ? niveauConseille(x, formeDuJour(S, today())) : 0);
  const ligne = (l, k, v) => ({ l, k, v });
  const lignes = $derived(!x ? [] : [
    ...(x.mode === 'reps' ? [ligne('Séries', 'series', i.series), ligne('Répétitions', 'reps', i.reps)] : []),
    ...(x.mode === 'chrono' ? [ligne('Séries', 'series', i.series), ligne('Secondes', 'secondes', i.secondes)] : []),
    ...(x.mode === 'fixe' ? [ligne('Durée', 'minutes', fmtMin(i.minutes))] : []),
    ...(chargeActive(x, lieu) ? [ligne('Charge (kg)', 'charge', i.charge == null ? '-' : String(i.charge).replace('.', ','))] : []),
    ...(x.mode !== 'fixe' ? [ligne('Repos (s)', 'repos', i.repos ?? S.reglages.repos)] : [])
  ]);
</script>
{#if i && x}
  <h2>{x.nom}</h2>
  {#if x.muscles.length}<div class="sub">{x.muscles.join(', ')}</div>{/if}
  {#if x.niveaux.length > 1}
    <label class="f">Niveau (conseillé pour ta forme : {conseille + 1})</label>
    {#each x.niveaux as v, n}
      <div class="ex" class:sel={n === i.niveau} role="button" tabindex="0" onclick={() => setNiveau(t, u, n)} onkeydown={e => e.key === 'Enter' && setNiveau(t, u, n)}>
        <span class="dot">{#if n === i.niveau}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>{/if}</span><div class="n">{n + 1}. {v}<small>{n === conseille ? 'conseillé pour ta forme' : ''}</small></div>
      </div>
    {/each}
  {/if}
  {#each lignes as r}
    <div class="row" style="padding:6px 0"><span>{r.l}</span><div class="row"><button onclick={() => pas(t, u, r.k, -1)} aria-label="Moins : {r.l}">−</button><b style="min-width:42px;text-align:center;font:700 14px var(--ci);color:var(--gold)">{r.v}</b><button onclick={() => pas(t, u, r.k, 1)} aria-label="Plus : {r.l}">+</button></div></div>
  {/each}
  {#if x.chargeAvec && chargeActive(x, lieu) && !chargesDe(lieu, x.chargeAvec).length}<div class="sub">Aucune charge définie pour ce lieu : réglage libre. Ajoute tes charges dans Réglages.</div>{/if}
  <div class="row"><span class="sub">Durée estimée</span><span class="big">{fs(dureeItem(i))}</span></div>
  {#if demoCompte(i) && x.mode !== 'fixe'}<div class="sub">Exercice nouveau : {fs(S.reglages.demo)} de démonstration incluses.</div>{/if}
  {#if x.description}<p class="desc" style="margin:8px 0">{x.description}</p>{/if}
  <button class="w" onclick={() => openSheet('ajout', { t, remplace: u })}>Remplacer cet exercice</button>
  <button class="pri w" style="margin-top:8px" onclick={closeSheet}>Terminé</button>
{/if}
