<script>
  import { S, ui, openSheet, planVersRepas } from '../app.svelte.js';
  import { metrics, couleur } from '../lib/equilibre.js';
  import { live, nf, sum, addDays, labelJour } from '../lib/util.js';
  import { CV } from '../ui/cv.js';
  import Icon from '../ui/Icon.svelte';
  import Jauge from '../ui/Jauge.svelte';
  import { status } from '../lib/sync.js';
  const sy = $derived(status(S, ui.meta));
  const M = $derived.by(() => { ui.tick; return metrics(S, new Date()); });
  const aujourdhui = $derived(live(S.repas).filter(r => r.d === M.jour));
  const plans = $derived(live(S.plans));
  const passes = $derived([1, 2, 3].map(i => addDays(M.jour, -i)).map(d => ({ d, l: live(S.repas).filter(r => r.d === d) })).filter(x => x.l.length));
</script>

{#snippet carte(m)}
  <div class="card meal" role="button" tabindex="0" onclick={() => openSheet('repas', { id: m.id })} onkeydown={e => e.key === 'Enter' && openSheet('repas', { id: m.id })}>
    <span class="pill o">{m.type}</span> <small>{m.h}</small>{#if m.photo} <Icon n="cam" />{/if}
    <div>{m.texte}</div>{#if m.kcal}<small>≈ {m.kcal} kcal</small>{/if}
  </div>
{/snippet}

<section class="on">
  <div class="ptitle">Repas</div>
  <Jauge lab="calories" v={M.semaine.kcal} t={M.semaine.cibles.kcal} f={v => nf(v) + ' kcal'} />
  <div class="rap" style="--c:{CV[couleur('repas', M.pm)]}">
    {#if M.pm != null}Moyenne sur 7 jours : <b>{nf(M.avgKcal)} kcal</b>{:else}Pas encore assez de jours renseignés (3 minimum, calories notées).{/if}
  </div>
  <button class="pri w" onclick={() => openSheet('repas', { id: null })}><Icon n="cam" /> Photographier un repas</button>

  <div class="sep">✦ Pris aujourd’hui ✦</div>
  {#each aujourdhui as m}{@render carte(m)}{:else}<div class="sub">Rien de noté.</div>{/each}

  <div class="sep">✦ À venir ✦</div>
  <div class="row"><span class="sub">Repas planifiés</span><button class="ghost" onclick={() => openSheet('plan', { id: null })}>＋ Planifier</button></div>
  {#each plans as p, i}
    <div class="card row" class:attention={i === 0} role="button" tabindex="0" onclick={() => openSheet('plan', { id: p.id })} onkeydown={e => e.key === 'Enter' && openSheet('plan', { id: p.id })}>
      <div><span class="pill">{p.type}</span><div>{p.texte}</div>{#if p.kcal}<small class="sub">≈ {p.kcal} kcal</small>{/if}</div>
      <button class="vert" onclick={e => { e.stopPropagation(); planVersRepas(p.id); }}>Fait</button>
    </div>
  {:else}<div class="sub">Rien de prévu.</div>{/each}

  <div class="sep">✦ Repas passés ✦</div>
  {#each passes as j}
    <div class="row dayh"><h2>{labelJour(j.d)}</h2><span class="sub">{nf(sum(j.l.map(x => x.kcal || 0)))} kcal</span></div>
    {#each j.l as m}{@render carte(m)}{/each}
  {:else}<div class="sub">Aucun repas des derniers jours.</div>{/each}
  {#if sy.photos}<div class="sub" style="margin-top:8px">{sy.photos} photo{sy.photos > 1 ? 's' : ''} en attente d’envoi à Céleste.</div>{/if}
  <div class="note">Touche un repas pour le modifier, voir sa photo ou ajuster l’estimation. Les photos sont effacées après 30 jours.</div>
</section>
