<script>
  import { S, ui, go, openSheet } from '../app.svelte.js';
  import { metrics, couleur, ETATS } from '../lib/equilibre.js';
  import { nf, dc, hh } from '../lib/util.js';
  import Icon from '../ui/Icon.svelte';
  import { CV, remplissage } from '../ui/cv.js';
  const M = $derived.by(() => { ui.tick; return metrics(S, new Date()); });
  const incomplet = $derived(!S.fiche.naissance || !S.fiche.tailleCm);
  const bars = $derived([
    { k: 'repos', p: M.pr, page: 'repos', t: M.pr == null ? 'Données insuffisantes' : `${hh(M.avgSleep)} · moy. 7 nuits` },
    { k: 'repas', p: M.pm, page: 'repas', t: M.pm == null ? (M.tdee ? 'Données insuffisantes' : 'Renseigne ta fiche') : `${nf(M.avgKcal)} kcal · moy. 7 jours` },
    { k: 'reps', p: M.pe, page: 'reps', t: `${Math.round(M.sportTotal / 7)} min · moy. 7 jours` }
  ]);
</script>

<section class="on">
  <div class="card cap" style="--c:{M.cap.ok ? 'var(--ok)' : 'var(--gold)'}">
    <small class="f" style="margin:0 0 4px">Cap</small>
    <div style="font-style:italic">{M.cap.texte}</div>
    {#if M.planProchain}<div class="sub" style="margin-top:6px">Prochain repas prévu : {M.planProchain.type} · {M.planProchain.texte}</div>{/if}
  </div>

  {#if incomplet}
    <div class="note">Bienvenue. Commence par ta fiche personnelle (touche le C), puis renseigne les charges de tes haltères dans Réglages, Lieux et équipement.</div>
  {/if}

  <div class="fiche">
    <div class="fh">
      <button class="pf" onclick={() => openSheet('fiche')} aria-label="Modifier ma fiche">{(S.fiche.nom || 'C')[0]}</button>
      <div style="flex:1;min-width:0">
        <b>{S.fiche.nom || 'Ma fiche'}</b>
        <div class="sub">{S.fiche.sexe === 'f' ? 'Femme' : 'Homme'} · {M.age ?? '—'} ans · {S.fiche.tailleCm ?? '—'} cm</div>
      </div>
      <button class="ib" class:attention={M.glowSommeil} onclick={() => openSheet('sommeil')} aria-label="Noter ma nuit"><Icon n="cloud" /></button>
      <button class="ib" class:attention={M.glowPoids} onclick={() => openSheet('poids')} aria-label="Noter mon poids"><Icon n="scale" /></button>
    </div>
    <div class="g2">
      <div><small>Poids</small><span>{M.kg ? dc(M.kg) + ' kg' : '—'}</span></div>
      <div><small>BMR · dépense</small><span>{M.bmr ? nf(M.bmr) : '—'} <span class="sub">· {M.tdee ? nf(M.tdee) : '—'} kcal</span></span></div>
    </div>
    <div class="g3">
      {#each [['repos', 'Repos'], ['repas', 'Repas'], ['reps', 'Reps']] as [k, nom]}
        <div role="button" tabindex="0" onclick={() => openSheet('info', { etat: k })} onkeydown={e => e.key === 'Enter' && openSheet('info', { etat: k })}>
          <small>{nom}</small>{#if M.etats[k]}<em class="st{M.etats[k].c}">{M.etats[k].t}</em>{:else}<em>—</em>{/if}
        </div>
      {/each}
    </div>
  </div>

  <div class="sep">✦ Équilibre ✦</div>
  <div class="eq">
    {#each bars as b}
      {@const c = couleur(b.k, b.p)}
      <div class="col" role="button" tabindex="0" onclick={() => go(b.page)} onkeydown={e => e.key === 'Enter' && go(b.page)}>
        <small>{b.t}</small>
        <div class="bar"><span class="z"></span>{#if b.p != null}<i style="height:{Math.min(b.p, 130) / 130 * 100}%;background:{remplissage(c)}"></i>{/if}<span class="tg"></span></div>
      </div>
    {/each}
  </div>
</section>
