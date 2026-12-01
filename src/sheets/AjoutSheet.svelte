<script>
  import { S, itemsDe, retiresDe, remettre, ajouter, trouver, closeSheet } from '../app.svelte.js';
  import { allEx, exoById, lieuDe, manque, detail, defaultInst, dureeS, estNouveau, formeDuJour } from '../lib/calc.js';
  import { typeDe } from '../lib/data.js';
  import { fs, today } from '../lib/util.js';
  let { t, remplace } = $props();
  let q = $state('');
  const lieu = $derived(lieuDe(S, S.lieuActif));
  const ref = $derived(remplace ? exoById(S, trouver(t, remplace)?.exoId) : null);
  const nb = $derived(itemsDe(t).reduce((m, i) => { m[i.exoId] = (m[i.exoId] || 0) + 1; return m; }, {}));
  const cands = $derived(allEx(S).filter(e => typeDe(e) === t && !manque(e, lieu).length && !(ref && e.id === ref.id) && (!q.trim() || e.nom.toLowerCase().includes(q.trim().toLowerCase()))));
  const groupes = $derived.by(() => {
    if (!ref) return [['', cands]];
    const meme = cands.filter(e => ref.famille && e.famille === ref.famille), reste = cands.filter(e => !meme.includes(e));
    const proche = reste.filter(e => e.muscles.some(m => ref.muscles.includes(m))), autres = reste.filter(e => !proche.includes(e));
    return [['Variantes du même exercice', meme], ['Exercices proches', proche], ['Autres exercices', autres]].filter(g => g[1].length);
  });
  const info = e => { const i = defaultInst(S, e, lieu, formeDuJour(S, today())); return [detail(e, i, lieu) + (nb[e.id] ? ' · déjà ' + nb[e.id] + ' fois dans la séance' : ''), fs(dureeS(e, i, S.reglages, estNouveau(S, e.id) && !nb[e.id]))]; };
  const choisir = e => { ajouter(t, e.id, remplace); closeSheet(); };
</script>
<h2>{ref ? 'Remplacer : ' + ref.nom : 'Ajouter à la séance'}</h2>
<div class="sub">Filtré par le lieu : {S.lieuActif}</div>
{#if !ref && retiresDe(t).length}
  <label class="f">Retirés de la séance</label>
  {#each retiresDe(t) as r}{@const x = exoById(S, r.exoId)}{#if x}<div class="ex"><div class="n">{x.nom}<small>{detail(x, r, lieu)}</small></div><button onclick={() => { remettre(t, r.uid); closeSheet(); }}>↺ Remettre</button></div>{/if}{/each}
  <label class="f">Bibliothèque</label>
{/if}
<input type="text" placeholder="Rechercher" aria-label="Rechercher" bind:value={q} />
{#each groupes as [titre, l]}
  {#if titre}<label class="f">{titre}</label>{/if}
  {#each l as e}{@const [d, du] = info(e)}<div class="ex"><div class="n">{e.nom}<small>{d}</small></div><span class="sub">{du}</span><button onclick={() => choisir(e)} aria-label="Choisir {e.nom}">＋</button></div>{/each}
{:else}<div class="sub" style="padding:10px 0">Aucun exercice disponible.</div>{/each}
