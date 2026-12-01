<script>
  import { S, ui, openSheet, toast, utiliserLieu, supprimerLieu, basculerEquip, retirerCharge, ajouterCharge, reglerDuree, lieuEdite, bibliotheque, exporter, importer } from '../app.svelte.js';
  import { catalogue, equipNom, detail, lieuDe } from '../lib/calc.js';
  import { ETATS, REGLES } from '../lib/equilibre.js';
  import { status } from '../lib/sync.js';
  import { commitMeta, synchroniser } from '../app.svelte.js';
  import { TYPES, CHARGE_EQUIP } from '../lib/data.js';
  import { fs } from '../lib/util.js';
  import { APP_VERSION } from '../lib/version.js';
  import { verifier } from '../pwa.js';
  const CFG = { tempo: ['Temps par répétition (s)', 1, 1, 8], miseEnPlace: ['Mise en place par série (s)', 5, 0, 60], demo: ['Démo d’un nouvel exercice (s)', 15, 0, 300], repos: ['Repos par défaut (s)', 15, 0, 180] };
  const sy = $derived(status(S, ui.meta));
  const derniere = $derived(ui.meta.lastSyncAt ? new Date(ui.meta.lastSyncAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '');
  const exemple = $derived(3 * (10 * S.reglages.tempo + S.reglages.miseEnPlace) + 2 * S.reglages.repos);
  const l = $derived(lieuEdite());
  let fichier, w = $state({});
  async function maj() { toast('Recherche en cours…'); const r = await verifier(); toast(r === 'update' ? 'Une nouvelle version est disponible.' : r === 'offline' ? 'Impossible de vérifier sans connexion.' : 'Tu as la dernière version.'); }
  function ajoutCharge(k) { const v = parseFloat(String(w[k] ?? '').replace(',', '.')); if (!(v > 0)) return toast('Charge invalide'); ajouterCharge(k, v); w[k] = ''; }
</script>

<section class="on">
  {#if ui.sub === 'lieux'}
    <button class="ghost" onclick={() => { ui.sub = null; }}>‹ Réglages</button>
    <div class="ptitle">Lieux et équipement</div>
    <div class="chips">{#each S.lieux as x}<button class="chip" class:on={x.nom === l.nom} onclick={() => { ui.lieuEdit = x.nom; }}>{x.nom}{x.nom === S.lieuActif ? ' ✦' : ''}</button>{/each}</div>
    <div class="row2">
      <button onclick={() => openSheet('nom', { titre: 'Nouveau lieu', copie: true, cible: 'lieu-nouveau' })}>Nouveau</button>
      <button onclick={() => openSheet('nom', { titre: 'Renommer le lieu', valeur: l.nom, cible: 'lieu-renommer' })}>Renommer</button>
      <button onclick={supprimerLieu}>Supprimer</button>
    </div>
    <div class="row" style="margin-top:10px"><span class="sub">{l.nom === S.lieuActif ? 'Lieu actif pour tes séances' : 'Ce n’est pas le lieu actif'}</span>{#if l.nom !== S.lieuActif}<button class="pri" onclick={() => utiliserLieu(l.nom)}>Utiliser ce lieu</button>{/if}</div>
    <div class="sep">✦ Équipement ✦</div>
    {#each catalogue(S) as q}<label class="chk"><input type="checkbox" checked={l.equipement.includes(q.id)} onchange={() => basculerEquip(q.id)} /> {q.nom}</label>{/each}
    <button class="ghost w" style="margin-top:8px" onclick={() => openSheet('nom', { titre: 'Nouvel équipement', cible: 'equip-nouveau' })}>＋ Ajouter un équipement</button>
    {#each CHARGE_EQUIP.filter(k => l.equipement.includes(k)) as k}
      <div class="sep">✦ {equipNom(S, k)} ✦</div>
      <div class="sub">Charges disponibles (kg) · touche pour retirer</div>
      <div class="chips">{#each [...l.charges[k]].sort((a, b) => a - b) as c, i}<button class="pill o" onclick={() => retirerCharge(k, i)}>{String(c).replace('.', ',')} kg ✕</button>{:else}<span class="sub">Aucune charge.</span>{/each}</div>
      <div class="row2"><input type="text" inputmode="decimal" placeholder="12,5" aria-label="Nouvelle charge" bind:value={w[k]} onkeydown={e => e.key === 'Enter' && ajoutCharge(k)} /><button onclick={() => ajoutCharge(k)}>Ajouter</button></div>
    {/each}
  {:else if ui.sub === 'lib'}
    <button class="ghost" onclick={() => { ui.sub = null; }}>‹ Réglages</button>
    <div class="ptitle">Exercices</div>
    <div class="seg">{#each Object.entries(TYPES) as [k, nom]}<button class:on={k === ui.lt} onclick={() => { ui.lt = k; }}>{nom}</button>{/each}</div>
    <div class="card" style="padding-top:4px;padding-bottom:4px">
      {#each bibliotheque(ui.lt) as x}
        <div class="ex" role="button" tabindex="0" onclick={() => openSheet('exolib', { id: x.id })} onkeydown={e => e.key === 'Enter' && openSheet('exolib', { id: x.id })}>
          <div class="n">{x.nom}<small>{x.materiel.length ? x.materiel.map(m => equipNom(S, m)).join(', ') : 'sans matériel'}{x.niveaux.length > 1 ? ' · ' + x.niveaux.length + ' niveaux' : ''}</small></div><span class="go">›</span>
        </div>
      {/each}
    </div>
    <button class="ghost w" onclick={() => openSheet('creer')}>＋ Créer un exercice</button>
  {:else}
    <div class="ptitle">Réglages</div>
    <div class="sep">✦ Lieux ✦</div>
    <div class="card row" role="button" tabindex="0" onclick={() => { ui.lieuEdit = S.lieuActif; ui.sub = 'lieux'; }} onkeydown={e => e.key === 'Enter' && (ui.sub = 'lieux')}><span>Lieux et équipement</span><span class="sub">{S.lieuActif}</span><span class="go">›</span></div>
    <div class="sep">✦ Exercices ✦</div>
    <div class="card row" role="button" tabindex="0" onclick={() => { ui.sub = 'lib'; }} onkeydown={e => e.key === 'Enter' && (ui.sub = 'lib')}><span>Bibliothèque</span><span class="sub">{bibliotheque('f').length + bibliotheque('e').length + bibliotheque('m').length} exercices</span><span class="go">›</span></div>
    <div class="sep">✦ Calcul des durées ✦</div>
    {#each Object.entries(CFG) as [k, c]}
      <div class="row" style="padding:6px 0"><span>{c[0]}</span><div class="row"><button onclick={() => reglerDuree(k, -1, c)} aria-label="Moins : {c[0]}">−</button><b style="min-width:34px;text-align:center;font:700 14px var(--ci);color:var(--gold)">{S.reglages[k]}</b><button onclick={() => reglerDuree(k, 1, c)} aria-label="Plus : {c[0]}">+</button></div></div>
    {/each}
    <div class="row"><span class="sub">Exemple : 3 × 10, repos par défaut</span><b class="big" style="font-size:20px">{fs(exemple)}</b></div>
    <div class="sep">✦ Fiche personnelle ✦</div>
    <div class="card row"><span>{S.fiche.nom || 'Ma fiche'}{S.fiche.naissance ? ' · né(e) le ' + S.fiche.naissance.split('-').reverse().join('/') : ''}</span><button onclick={() => openSheet('fiche')}>Modifier</button></div>
    <div class="sub" style="margin:12px 0 2px">États possibles sur l’accueil</div>
    {#each Object.entries(ETATS) as [k, l2]}
      <div class="sts"><small>{k}</small><div>{#each l2 as s}<em class="st{s[0]}">{s[1]}</em>{/each}</div><div class="sub">{REGLES[k]}</div></div>
    {/each}
    <div class="sep">✦ Style ✦</div>
    <div class="card row"><span>Style</span><span class="pill o">Baroque</span></div>
    <div class="sep">✦ Synchronisation Céleste ✦</div>
    <div class="row"><span class="sub">État</span><span>{sy.text}</span></div>
    {#if sy.detail}<div class="erreur" style="margin:4px 0">{sy.detail}</div>{/if}
    {#if derniere}<div class="row"><span class="sub">Dernière synchro</span><span class="sub">{derniere}</span></div>{/if}
    <label class="f" for="su">Adresse de Céleste</label><input id="su" type="text" placeholder="https://….ts.net" bind:value={ui.meta.url} onchange={commitMeta} />
    <label class="f" for="sk">Clé de synchro</label><input id="sk" type="password" autocomplete="off" bind:value={ui.meta.key} onchange={commitMeta} />
    <div class="row2" style="margin-top:8px"><button class="pri" onclick={() => { commitMeta(); toast('Réglages enregistrés'); }}>Enregistrer</button><button disabled={ui.syncing} onclick={() => { commitMeta(); synchroniser({ manuel: true }); }}>{ui.syncing ? 'En cours…' : 'Synchroniser'}</button></div>
    {#each (ui.meta.conflicts || []).slice(-3) as c}<div class="sub" style="margin-top:4px">Conflit : {c.title} · version {c.kept === 'celeste' ? 'de Céleste' : 'du téléphone'} gardée</div>{/each}
    {#if (ui.meta.conflicts || []).length}<button class="ghost" onclick={() => { ui.meta.conflicts = []; commitMeta(); }}>Effacer les conflits</button>{/if}
    <div class="sep">✦ Données ✦</div>
    <div class="row2"><button onclick={exporter}>Exporter</button><button onclick={() => fichier.click()}>Importer</button></div>
    <input class="fi" type="file" accept=".json,application/json" bind:this={fichier} onchange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) openSheet('import', { f }); }} />
    <button class="ghost w dng" style="margin-top:8px" onclick={() => openSheet('effacer')}>Tout supprimer</button>
    <div class="row" style="margin-top:14px"><span class="sub">Version {APP_VERSION}</span><button onclick={maj}>Chercher une mise à jour</button></div>
    <p class="sub" style="margin-top:10px;font-size:13px">Application de suivi, pas un avis médical. Tes données restent sur ce téléphone. Polices : Cinzel et EB Garamond (licence SIL OFL).</p>
  {/if}
</section>
