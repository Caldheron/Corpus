<script>
  // Création (ou modification) d'un exercice personnalisé : même formulaire pour Fitness, Étirements et Méditation.
  import { untrack } from 'svelte';
  import { S, ui, creerExo, modifierExo, closeSheet, toast } from '../app.svelte.js';
  import { TYPES, typeDe } from '../lib/data.js';
  import { exoById, catalogue } from '../lib/calc.js';
  let { id = null } = $props();
  const exo = untrack(() => id ? exoById(S, id) : null);   // la feuille est recréée à chaque ouverture : l'exercice est lu une seule fois
  const type = exo ? typeDe(exo) : ui.lt;
  const BLOCS = { f: [['corps', 'Corps'], ['echauffement', 'Échauffement'], ['cardio', 'Cardio']], e: [['etirements', 'Étirements']], m: [['meditation', 'Méditation']] }[type];
  const MODES = [['reps', 'Répétitions'], ['chrono', 'Chronométré'], ['fixe', 'Durée fixe']];
  let nom = $state(exo?.nom ?? ''), bloc = $state(exo?.bloc ?? BLOCS[0][0]), mode = $state(exo?.mode ?? (type === 'f' ? 'reps' : 'fixe'));
  let series = $state(exo?.series ?? 3), reps = $state(exo?.reps ?? 10), secondes = $state(exo?.secondes ?? 30), minutes = $state(exo?.minutes ?? 5);
  let repos = $state(exo?.repos ?? null), chargeAvec = $state(exo?.chargeAvec ?? ''), materiel = $state([...(exo?.materiel ?? [])]), description = $state(exo?.description ?? '');
  const pos = (v, min = 1) => Math.max(min, Number(v) || min);
  function ok() {
    if (!nom.trim()) return toast('Donne un nom à ton exercice');
    const d = { nom: nom.trim(), bloc, mode, series: Math.round(pos(series)), reps: Math.round(pos(reps)), secondes: Math.round(pos(secondes)), minutes: pos(minutes, 0.5),
      repos: repos === null || repos === '' ? null : Math.max(0, Math.round(Number(repos) || 0)), chargeAvec: mode === 'reps' && type === 'f' ? chargeAvec : '', materiel, description };
    if (exo) { modifierExo(exo.id, d); toast('Exercice modifié'); } else { creerExo(d); toast('Exercice créé'); }
    closeSheet();
  }
  const bascule = m => { materiel = materiel.includes(m) ? materiel.filter(x => x !== m) : [...materiel, m]; };
</script>
<h2>{exo ? 'Modifier' : 'Nouvel exercice'} · {TYPES[type]}</h2>
<label class="f" for="xn">Nom</label><input id="xn" type="text" placeholder="Ex. Burpees" bind:value={nom} />
{#if BLOCS.length > 1}<label class="f" for="xb">Bloc</label><select id="xb" bind:value={bloc}>{#each BLOCS as [v, l]}<option value={v}>{l}</option>{/each}</select>{/if}
<label class="f" for="xo">Mode de durée</label><select id="xo" bind:value={mode}>{#each MODES as [v, l]}<option value={v}>{l}</option>{/each}</select>
{#if mode === 'reps'}
  <label class="f" for="xs">Séries</label><input id="xs" type="number" min="1" bind:value={series} />
  <label class="f" for="xr">Répétitions</label><input id="xr" type="number" min="1" bind:value={reps} />
{:else if mode === 'chrono'}
  <label class="f" for="xs">Séries</label><input id="xs" type="number" min="1" bind:value={series} />
  <label class="f" for="xc">Secondes par série</label><input id="xc" type="number" min="5" step="5" bind:value={secondes} />
{:else}
  <label class="f" for="xm">Durée (min)</label><input id="xm" type="number" min="0.5" step="0.5" bind:value={minutes} />
{/if}
{#if mode !== 'fixe'}<label class="f" for="xp">Pause entre séries (s) · vide = réglage général ({S.reglages.repos} s)</label><input id="xp" type="number" min="0" step="5" bind:value={repos} />{/if}
{#if mode === 'reps' && type === 'f'}
  <label class="f" for="xch">Charge</label>
  <select id="xch" bind:value={chargeAvec}><option value="">Sans charge</option><option value="halteres">Haltères</option><option value="kettlebell">Kettlebell</option><option value="barre">Barre et disques</option></select>
{/if}
<div class="f">Matériel nécessaire</div>
{#each catalogue(S) as m}<label class="chk"><input type="checkbox" checked={materiel.includes(m.id)} onchange={() => bascule(m.id)} /> {m.nom}</label>{/each}
<label class="f" for="xd">Description (facultative)</label><textarea id="xd" rows="3" bind:value={description}></textarea>
<button class="pri w" style="margin-top:10px" onclick={ok}>{exo ? 'Enregistrer' : 'Ajouter à la bibliothèque'}</button>
