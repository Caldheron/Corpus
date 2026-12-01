<script>
  import { S, ui, openSheet, itemsDe, cycleForme, cocher, retirer, abandonner, dureeItem } from '../app.svelte.js';
  import { metrics, couleur } from '../lib/equilibre.js';
  import { exoById, lieuDe, detail, chargesDe } from '../lib/calc.js';
  import { formeDuJour } from '../lib/calc.js';
  import { today, sum } from '../lib/util.js';
  import { TYPES } from '../lib/data.js';
  import { CV } from '../ui/cv.js';
  import Jauge from '../ui/Jauge.svelte';
  const M = $derived.by(() => { ui.tick; return metrics(S, new Date()); });
  const items = $derived(itemsDe(ui.typ));
  const lieu = $derived(lieuDe(S, S.lieuActif));
  const forme = $derived.by(() => { ui.tick; return formeDuJour(S, today()); });
  const FORMES = ['Gêne', 'Normal', 'Pleine forme'];
  const total = $derived(Math.round(sum(items.map(dureeItem)) / 60));
</script>

<section class="on">
  <div class="ptitle">Reps</div>
  <Jauge lab="fitness" v={M.semaine.sport} t={M.semaine.cibles.sport} f={v => Math.round(v) + ' min'} />
  <div class="rap" style="--c:{CV[couleur('reps', M.pe)]}">Moyenne sur 7 jours : <b>{Math.round(M.sportTotal / 7)} min</b> par jour</div>

  <div class="row lieu"><div><span class="sub">Lieu</span> <b>{S.lieuActif}</b></div><button class="forme f{forme}" onclick={cycleForme} aria-label="Forme du jour">{FORMES[forme]}</button></div>
  <div class="sub" style="margin-bottom:6px">Forme du jour : elle règle le niveau conseillé des exercices.</div>
  {#if lieu.equipement.includes('halteres') && !chargesDe(lieu, 'halteres').length}
    <div class="note">Renseigne les charges de tes haltères dans Réglages, Lieux et équipement, pour que l’application propose des poids.</div>
  {/if}

  <div class="seg">{#each Object.entries(TYPES) as [k, nom]}<button class:on={k === ui.typ} onclick={() => { ui.typ = k; }}>{nom}</button>{/each}</div>
  <div class="sub">{items.length ? `${items.length} exercice${items.length > 1 ? 's' : ''} · ≈ ${total} min, déduit de ta sélection` : 'Séance vide'}</div>

  <div class="card" style="padding-top:4px;padding-bottom:4px">
    {#each items as it (it.uid)}
      {@const x = exoById(S, it.exoId)}
      {#if x}
        <div class="ex" class:ok={it.fait}>
          <button class="dot" onclick={() => cocher(ui.typ, it.uid)} aria-label="Fait : {x.nom}">{#if it.fait}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>{/if}</button>
          <div class="n" role="button" tabindex="0" onclick={() => openSheet('exo', { t: ui.typ, u: it.uid })} onkeydown={e => e.key === 'Enter' && openSheet('exo', { t: ui.typ, u: it.uid })}>{x.nom}<small>{detail(x, it, lieu)}</small></div>
          <button onclick={() => { ui.chrono = { t: ui.typ, u: it.uid }; }}>Démarrer</button>
          <button class="ghost" onclick={() => retirer(ui.typ, it.uid)} aria-label="Retirer {x.nom}">✕</button>
        </div>
      {/if}
    {:else}<div class="sub" style="padding:12px 0">Aucun exercice. Ajoute-en un, ou une simple course de 20 min.</div>{/each}
  </div>
  <button class="ghost w" onclick={() => openSheet('ajout', { t: ui.typ, remplace: null })}>＋ Ajouter un exercice</button>
  <button class="pri w" onclick={() => openSheet('fin', { t: ui.typ })} style="margin-top:10px">Terminer la séance</button>
  <button class="ghost w" onclick={() => abandonner(ui.typ)} style="margin-top:8px">Abandonner la séance</button>
</section>
