<script>
  import { S, ui, openSheet } from '../app.svelte.js';
  import { metrics, couleur } from '../lib/equilibre.js';
  import { records } from '../lib/records.js';
  import { lisse } from '../lib/poids.js';
  import { exoById } from '../lib/calc.js';
  import { live, nf, dc, hh, labelCourt, fs } from '../lib/util.js';
  import { CV } from '../ui/cv.js';
  import Icon from '../ui/Icon.svelte';
  import Jauge from '../ui/Jauge.svelte';
  import Histo from '../ui/Histo.svelte';
  const M = $derived.by(() => { ui.tick; return metrics(S, new Date()); });
  const dernier = $derived(live(S.sommeil).sort((a, b) => a.d < b.d ? -1 : 1).at(-1));
  const pts = $derived(lisse(live(S.poids)).slice(-8));
  const lo = $derived(Math.min(...pts.map(p => Math.min(p.kg, p.lisse))) - 0.5), hi = $derived(Math.max(...pts.map(p => Math.max(p.kg, p.lisse))) + 0.5);
  const X = i => pts.length > 1 ? 20 + i * 260 / (pts.length - 1) : 150, Y = v => 90 - (v - lo) / (hi - lo || 1) * 75;
  const recs = $derived(records(S, id => exoById(S, id)));
  const hist = $derived(live(S.seances).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
</script>

<section class="on">
  <div class="ptitle">Repos</div>
  <Jauge lab="sommeil" v={M.semaine.sommeil} t={M.semaine.cibles.sommeil} f={hh} />
  <div class="rap" style="--c:{CV[couleur('repos', M.pr)]}">
    {#if M.pr != null}Moyenne sur 7 nuits : <b>{hh(M.avgSleep)}</b>{:else}Pas encore assez de nuits notées (3 minimum).{/if}
  </div>

  <div class="sep">✦ Sommeil ✦</div>
  <div class="card">
    <div class="row">
      <div><span class="big">{dernier ? hh(dernier.heures) : '—'}</span><div class="sub">dernière nuit · cible 7 h 30</div></div>
      <button class="ib" class:attention={M.glowSommeil} onclick={() => openSheet('sommeil')} aria-label="Noter ma nuit"><Icon n="cloud" /></button>
    </div>
    <Histo vals={M.nuitsJours.map(x => x.v)} cible={7.5} />
    <div class="sub">7 derniers jours · pointillé : 7 h 30</div>
  </div>

  <div class="sep">✦ Poids ✦</div>
  <div class="card">
    <div class="row">
      <div><span class="big">{pts.length ? dc(pts.at(-1).lisse) + ' kg' : '—'}</span><div class="sub">moyenne lissée · pesée hebdomadaire à jeun</div></div>
      <button class="ib" class:attention={M.glowPoids} onclick={() => openSheet('poids')} aria-label="Noter mon poids"><Icon n="scale" /></button>
    </div>
    {#if pts.length}
      <svg viewBox="0 0 300 100" style="width:100%;margin-top:8px"><line x1="14" x2="290" y1="94" y2="94" stroke="#4A3B2A" />
        {#each pts as p, i}<circle cx={X(i)} cy={Y(p.kg)} r="3" fill="#A89777" opacity=".6" />{/each}
        <polyline fill="none" stroke="#C9A227" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points={pts.map((p, i) => X(i) + ',' + Y(p.lisse)).join(' ')} />
      </svg>
    {:else}<div class="sub" style="margin-top:8px">Aucune pesée pour l’instant.</div>{/if}
  </div>

  <div class="sep">✦ Calories ✦</div>
  <div class="card">
    {#if M.tdee}
      <span class="big">{M.nKcal ? nf(M.avgKcal) + ' kcal' : '—'}</span><div class="sub">moyenne par jour · cible {nf(M.tdee)} kcal</div>
      <Histo vals={M.kcalJours.map(x => x.v)} cible={M.tdee} />
      <div class="sub">7 derniers jours complets · pointillé : cible {nf(M.tdee)} kcal</div>
    {:else}<div class="sub">Renseigne ta fiche et ton poids pour voir ta cible.</div>{/if}
  </div>

  <div class="sep">✦ Sport ✦</div>
  <div class="card">
    <span class="big">{Math.round(M.sportTotal / 7)} min</span><div class="sub">moyenne par jour · repère 120 min par semaine</div>
    <Histo vals={M.sportJours.map(x => x.v)} cible={120 / 7} />
    <div class="sub">7 derniers jours · pointillé : repère {Math.round(120 / 7)} min par jour</div>
  </div>

  <div class="sep">✦ Records ✦</div>
  {#each recs as r}
    <div class="card rec row" role="button" tabindex="0" onclick={() => openSheet('record', { r })} onkeydown={e => e.key === 'Enter' && openSheet('record', { r })}><span>{r.n}</span><b>{r.v}</b><span class="go">›</span></div>
  {:else}<div class="sub">Aucun record pour l’instant : ils apparaissent après tes premières séances.</div>{/each}

  <div class="sep">✦ Historique des séances ✦</div>
  {#each hist as h}
    <div class="card row" role="button" tabindex="0" onclick={() => openSheet('seance', { id: h.id })} onkeydown={e => e.key === 'Enter' && openSheet('seance', { id: h.id })}>
      <div><b>{labelCourt(h.date)}</b> · {({ f: 'Fitness', e: 'Étirements', m: 'Méditation' })[h.type]}<div class="sub">{h.lieu} · {Math.round(h.dureeReelleS / 60)} min · {h.exercices.filter(e => e.fait).length} exercices</div></div><span class="go">›</span>
    </div>
  {:else}<div class="sub">Aucune séance pour l’instant.</div>{/each}
</section>
