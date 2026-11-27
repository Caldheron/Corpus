<script>
  import { onMount } from 'svelte';
  import { S, ui, boot, go, undo } from './app.svelte.js';
  import { status } from './lib/sync.js';
  import { initPWA, appliquer } from './pwa.js';
  import brand from './lib/brand.js';
  import Icon from './ui/Icon.svelte';
  import Chrono from './ui/Chrono.svelte';
  import Sheets from './sheets/Sheets.svelte';
  import Home from './pages/Home.svelte';
  import Repos from './pages/Repos.svelte';
  import Repas from './pages/Repas.svelte';
  import Reps from './pages/Reps.svelte';
  import Reglages from './pages/Reglages.svelte';
  const sy = $derived(status(S, ui.meta));
  const onglet = p => go(ui.page === p ? 'home' : p);
  onMount(() => { initPWA(); boot(); });
</script>

<div id="app">
  <svg style="position:absolute;width:0;height:0" aria-hidden="true"><symbol id="c" viewBox="0 0 26 26"><path d="M2 24V8Q2 2 8 2H24" fill="none" stroke="#C9A227" stroke-width="1.5" /><path d="M6 24V10Q6 6 10 6H24" fill="none" stroke="#C9A227" stroke-width=".7" opacity=".6" /><circle cx="4" cy="4" r="1.6" fill="#C9A227" /></symbol></svg>
  <svg class="cn" style="top:6px;left:6px" aria-hidden="true"><use href="#c" /></svg><svg class="cn" style="top:6px;right:6px;transform:scaleX(-1)" aria-hidden="true"><use href="#c" /></svg>
  <svg class="cn" style="bottom:6px;left:6px;transform:scaleY(-1)" aria-hidden="true"><use href="#c" /></svg><svg class="cn" style="bottom:6px;right:6px;transform:scale(-1)" aria-hidden="true"><use href="#c" /></svg>

  {#if ui.needUpdate}<div class="upd"><span>Nouvelle version disponible.</span><button onclick={appliquer}>Actualiser</button></div>{/if}

  <header id="hd">
    <span id="medal" role="button" tabindex="0" onclick={() => go('home')} onkeydown={e => e.key === 'Enter' && go('home')}>{@html brand}</span>
    <div class="t" role="button" tabindex="0" onclick={() => go('home')} onkeydown={e => e.key === 'Enter' && go('home')}><h1>Corpus</h1><div class="sub">Le suivi de Céleste, en poche</div></div>
    {#if ui.page !== 'home'}<button class="ib" onclick={() => go('home')} aria-label="Retour à l’accueil"><Icon n="back" /></button>{/if}
    <button class="ib" onclick={() => go('set')} aria-label="Réglages"><Icon n="gear" /></button>
  </header>
  <div class="rd"><span class="l"></span><span class="m">✦</span><span class="l"></span></div>
  <button class="syncl {sy.state}" onclick={() => go('set')}><i></i>{sy.text}</button>
  {#if ui.error}<div class="erreur" style="margin:6px 20px 0">{ui.error}</div>{/if}

  <main id="main">
    {#if ui.ready}
      {#if ui.page === 'home'}<Home />{:else if ui.page === 'repos'}<Repos />{:else if ui.page === 'repas'}<Repas />{:else if ui.page === 'reps'}<Reps />{:else}<Reglages />{/if}
    {/if}
  </main>

  <Chrono />
  <nav id="tabs">{#each [['repos', 'Repos'], ['repas', 'Repas'], ['reps', 'Reps']] as [p, nom]}<button class:on={ui.page === p} onclick={() => onglet(p)}>{nom}</button>{/each}</nav>
  <Sheets />
  <div id="snack" class:on={!!ui.snack}><span>{ui.snack}</span><button onclick={undo}>Annuler</button></div>
  <div id="toast" class:on={!!ui.toast}>{ui.toast}</div>
</div>
