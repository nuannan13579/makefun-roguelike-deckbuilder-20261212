// The Ninth Lantern — UI. Renders every screen (title, tower map, battle,
// reward, shop, rest, event, victory, defeat) from engine state and turns
// clicks and keys into engine calls. Damage floaters, shakes and sounds are
// driven by the event queue the engine fills while resolving cards.

import { CARD_BY_ID, cardName, cardText, makeCard } from './data-cards.js';
import { RELIC_BY_ID, POTION_BY_ID } from './data-enemies.js';
import {
  createRun, availableNodes, enterNode, startCombat, playCard, endTurn, usePotion,
  canPlay, intentDamage, livingEnemies, rollReward, claimReward, generateShop,
  buyShopItem, rollEvent, applyEventChoice, restHeal, runScore, MAP_ROWS,
} from './engine.js';
import { enemyArt, playerArt, NODE_ICONS, NODE_NAMES } from './art.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';

export const app = {
  screen: 'title', run: null, sel: null, selPotion: null,
  msg: '', eventOutcome: null, restMode: null, shopRemove: false,
  deckOpen: false, showHelp: false, lastEvents: [],
};

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------- components ---
export function cardHtml(card, opts = {}) {
  const def = CARD_BY_ID[card.id];
  const playable = opts.playable !== false;
  const classes = ['card', `rarity-${def.rarity}`, `type-${def.type}`];
  if (opts.selected) classes.push('selected');
  if (!playable) classes.push('unplayable');
  if (opts.small) classes.push('small');
  return `<div class="${classes.join(' ')}" ${opts.attrs || ''} title="${esc(cardName(card))}">
    <div class="card-cost">${def.cost}</div>
    <div class="card-name">${esc(cardName(card))}</div>
    <div class="card-art" style="--hue:${def.hue}"><span class="card-glyph">${def.glyph}</span></div>
    <div class="card-type">${def.type} · ${def.rarity}</div>
    <div class="card-text">${esc(cardText(card))}</div>
  </div>`;
}

function statusChips(unit, isPlayer = false) {
  const chips = [];
  const add = (icon, label, value, cls) => { if (value > 0) chips.push(`<span class="chip ${cls}" title="${label}">${icon} ${value}</span>`); };
  if (unit.block > 0) chips.push(`<span class="chip block" title="Block">⛨ ${unit.block}</span>`);
  add('♨', 'Ember: burns at the start of its turn', unit.ember, 'ember');
  add('↑', 'Strength', unit.str, 'buff');
  add('≋', 'Dexterity', unit.dex, 'buff');
  add('♟', 'Thorns', unit.thorns, 'buff');
  add('❀', 'Regen', unit.regen, 'buff');
  add('↓', 'Weak: deals 25% less damage', unit.weak, 'debuff');
  add('◎', 'Exposed: takes 50% more damage', unit.exposed, 'debuff');
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${hp} / ${maxHp}</span></div>`;
}

function intentHtml(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  let icon = '?', text = m.label;
  if (m.kind === 'attack') {
    const hit = intentDamage(enemy);
    icon = '⚔';
    text = hit.hits > 1 ? `${hit.dmg} × ${hit.hits}` : `${hit.dmg}`;
  } else if (m.kind === 'block') { icon = '⛨'; text = `Block ${m.amt}`; }
  else if (m.kind === 'buff') { icon = '↑'; text = `+${m.str} Strength`; }
  else if (m.kind === 'debuff') { icon = '↓'; text = m.weak ? `Weak ${m.weak}` : `Exposed ${m.exposed}`; }
  return `<div class="intent intent-${m.kind}" title="Next move: ${esc(m.label)}"><span class="intent-icon">${icon}</span> ${text}</div>`;
}

function topBar(run) {
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.desc)}">${r.glyph}</span>`;
  }).join('');
  return `<header id="topbar">
    <div class="tb-left"><span class="tb-title">☀ The Ninth Lantern</span>
      <span class="tb-stat" title="Health">♥ ${run.hp}/${run.maxHp}</span>
      <span class="tb-stat gold" title="Gold">◉ ${run.gold}</span>
      <span class="tb-stat" title="Floor">Floor ${Math.max(1, run.floor)} / ${MAP_ROWS}</span>
    </div>
    <div class="tb-right"><div class="relics">${relics}</div>
      <button class="tb-btn" data-action="deck">Deck (${run.deck.length})</button>
      <button class="tb-btn" data-action="mute" title="Mute (M)">${isMuted() ? '🔇' : '🔊'}</button>
    </div>
  </header>`;
}

function potionBar(run, inBattle) {
  return `<div class="potions">${run.potions.map((id, i) => {
    if (!id) return '<div class="potion empty" title="Empty potion slot">·</div>';
    const p = POTION_BY_ID[id];
    const sel = app.selPotion === i ? ' selected' : '';
    return `<button class="potion${sel}" data-action="potion" data-i="${i}" ${inBattle ? '' : 'disabled'}
      title="${esc(p.name)} — ${esc(p.desc)}">${p.glyph}</button>`;
  }).join('')}</div>`;
}

// ---------------------------------------------------------------- screens ---
function titleScreen() {
  return `<section class="screen title-screen">
    <div class="title-art">${playerArt()}</div>
    <h1>The Ninth Lantern</h1>
    <p class="tagline">Eight lanterns have gone out. Yours is the ninth.<br>
    Climb the drowned tower, build a deck from the ash, and face the Keeper.</p>
    <div class="title-buttons">
      <button class="btn big primary" data-action="new-run">▶ New Run</button>
      <button class="btn big" data-action="help">${app.showHelp ? 'Hide Help' : 'How to Play'}</button>
    </div>
    ${app.showHelp ? `<div class="help-panel">
      <p><b>Goal:</b> climb 15 floors of branching rooms — battles, elites, shops, rest sites and mysteries — and defeat the Keeper of the Ninth Lantern.</p>
      <p><b>Battle:</b> you have <b>3 Energy</b> and draw <b>5 cards</b> each turn. Click a card, then click an enemy to aim it (or press <b>1–9</b>). The badge above each enemy is its <b>intent</b>: exactly what it will do next. Press <b>E</b> or End Turn when done.</p>
      <p><b>Statuses:</b> <b>Ember</b> burns at the start of the enemy turn · <b>Weak</b> deals 25% less · <b>Exposed</b> takes 50% more · <b>Block</b> absorbs damage · <b>Thorns</b> reflects · <b>Regen</b> heals each turn.</p>
      <p><b>Build:</b> after each fight, draft 1 of 3 cards. Elites drop relics. Spend gold in shops, upgrade at rest sites, and drink potions when the math turns against you. <b>D</b> views your deck, <b>M</b> mutes.</p>
    </div>` : ''}
    <p class="title-foot">A complete roguelike deckbuilder · 38 cards · 14 enemies · 13 relics · one tower</p>
  </section>`;
}

function mapScreen(run) {
  const available = new Set(availableNodes(run).map((n) => n.id));
  const pos = (n) => ({ x: 6 + (n.col / 6) * 88, y: 5.5 + ((MAP_ROWS - 1 - n.row) / (MAP_ROWS - 1)) * 89 });
  let lines = '';
  for (const row of run.map) for (const node of row) {
    for (const nextId of node.next) {
      const up = run.map[node.row + 1].find((n) => n.id === nextId);
      const a = pos(node), b = pos(up);
      const live = available.has(nextId) && node.id === run.nodeId;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-line${live ? ' live' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const row of run.map) for (const node of row) {
    const p = pos(node);
    const state = node.id === run.nodeId ? 'current' : available.has(node.id) ? 'available' : node.visited ? 'visited' : 'locked';
    nodes += `<button class="map-node node-${node.type} ${state}" style="left:${p.x}%;top:${p.y}%"
      ${state === 'available' ? `data-action="node" data-id="${node.id}"` : 'disabled'}
      title="${NODE_NAMES[node.type]} — floor ${node.row + 1}">${NODE_ICONS[node.type]}</button>`;
  }
  return `${topBar(run)}<section class="screen map-screen">
    <h2>Choose your path <span class="dim">— floor ${run.floor + 1} of ${MAP_ROWS}, the Keeper waits at the top</span></h2>
    <div class="map-wrap">
      <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
      ${nodes}
    </div>
    <div class="map-legend">
      ${Object.keys(NODE_NAMES).map((t) => `<span><i class="legend-dot node-${t}">${NODE_ICONS[t]}</i> ${NODE_NAMES[t]}</span>`).join('')}
    </div>
    <div class="map-side">${potionBar(run, false)}
      <span class="dim">Deck ${run.deck.length} cards · ${run.relics.length} relics · seed ${run.seed}</span></div>
  </section>`;
}

function battleScreen(run) {
  const c = run.combat;
  const enemies = c.enemies.map((e) => {
    const dead = e.hp <= 0;
    const targetable = (app.sel !== null || app.selPotion !== null) && !dead;
    return `<div class="enemy ${dead ? 'dead' : ''} ${e.boss ? 'boss' : e.elite ? 'elite' : ''} ${targetable ? 'targetable' : ''}"
        data-action="enemy" data-uid="${e.uid}" data-float="enemy-${e.uid}">
      ${dead ? '' : intentHtml(e)}
      <div class="enemy-art">${enemyArt(e.art, e.hue, e.boss || e.elite)}</div>
      <div class="enemy-name">${e.elite ? '♛ ' : ''}${esc(e.name)}</div>
      ${hpBar(e.hp, e.maxHp, 'enemy-hp')}
      ${statusChips(e)}
    </div>`;
  }).join('');
  const hand = c.hand.map((card, i) => {
    const def = CARD_BY_ID[card.id];
    const playable = canPlay(run, card);
    const mid = (c.hand.length - 1) / 2;
    const rot = (i - mid) * 3.2;
    const lift = Math.abs(i - mid) * 7;
    return `<div class="hand-slot" style="transform:rotate(${rot}deg) translateY(${lift}px)">
      ${cardHtml(card, { playable, selected: app.sel === i, attrs: `data-action="card" data-i="${i}"` })}
      <div class="key-hint">${i + 1}</div>
      ${def.target === 'enemy' && app.sel === i ? '<div class="aim-hint">choose a target ↑</div>' : ''}
    </div>`;
  }).join('');
  const energyOrbs = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<span class="orb ${i < c.energy ? 'full' : ''}"></span>`).join('');
  const logLines = c.log.slice(-5).map((l) => `<div>${esc(l)}</div>`).join('');
  return `${topBar(run)}<section class="screen battle-screen">
    <div class="battle-field">
      <div class="player-side" data-float="player">
        <div class="player-art">${playerArt()}</div>
        <div class="enemy-name">The Keeper's Apprentice</div>
        ${hpBar(run.hp, run.maxHp, 'player-hp')}
        ${(() => { const incoming = livingEnemies(run).reduce((sum, e) => { const hit = intentDamage(e); return sum + (hit ? hit.dmg * hit.hits : 0); }, 0);
          return incoming > 0 ? `<div class="incoming ${incoming > c.block ? 'danger' : 'safe'}" title="Total enemy attack intent this turn vs your Block">⚔ Incoming ${incoming} · Block ${c.block}</div>` : ''; })()}
        ${statusChips({ block: c.block, str: c.str, dex: c.dex, thorns: c.thorns, regen: c.regen, weak: c.weak, exposed: c.exposed }, true)}
        ${potionBar(run, true)}
      </div>
      <div class="enemies">${enemies}</div>
      <div class="battle-log">${logLines}</div>
    </div>
    <div class="battle-bottom">
      <div class="pile" title="Draw pile">🂠<span>${c.drawPile.length}</span><label>Draw</label></div>
      <div class="energy" title="Energy"><div class="orbs">${energyOrbs}</div><label>${c.energy} / ${c.maxEnergy} Energy</label></div>
      <div class="hand">${hand || '<div class="empty-hand">No cards in hand</div>'}</div>
      <button class="btn end-turn" data-action="end-turn">End Turn<br><small>(E)</small></button>
      <div class="pile" title="Discard pile">♻<span>${c.discard.length}</span><label>Discard</label></div>
    </div>
    <div class="turn-banner">Turn ${c.turn} · ${c.kind === 'boss' ? 'The Keeper of the Ninth Lantern' : c.kind === 'elite' ? 'Elite battle' : `Floor ${run.floor} battle`}</div>
  </section>`;
}

function rewardScreen(run) {
  const r = run.reward;
  const cards = r.cards.map((card, i) =>
    `<div class="reward-card">${cardHtml(card, { attrs: `data-action="reward-card" data-i="${i}"` })}</div>`).join('');
  return `${topBar(run)}<section class="screen center-screen">
    <h2>✦ Victory — spoils of the floor</h2>
    <div class="spoils">
      <span class="spoil gold">◉ +${r.gold} gold</span>
      ${r.relic ? `<span class="spoil relic-spoil" title="${esc(r.relic.desc)}">${r.relic.glyph} ${esc(r.relic.name)}<small>${esc(r.relic.desc)}</small></span>` : ''}
      ${r.potion ? `<span class="spoil" title="${esc(r.potion.desc)}">${r.potion.glyph} ${esc(r.potion.name)}</span>` : ''}
    </div>
    <p class="dim">Draft one card into your deck, or skip to keep it lean:</p>
    <div class="reward-cards">${cards}</div>
    <button class="btn" data-action="reward-skip">Skip card</button>
  </section>`;
}

function shopScreen(run) {
  const shop = run.shop;
  const cards = shop.cards.map((item, i) => `<div class="shop-item ${item.sold ? 'sold' : ''}">
      ${cardHtml(item.card, { small: true })}
      <button class="btn small" data-action="shop-card" data-i="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
        ${item.sold ? 'Sold' : `◉ ${item.price}`}</button></div>`).join('');
  const relic = shop.relic ? `<div class="shop-item wide ${shop.relic.sold ? 'sold' : ''}">
      <div class="shop-relic"><span class="big-glyph">${shop.relic.def.glyph}</span>
      <b>${esc(shop.relic.def.name)}</b><small>${esc(shop.relic.def.desc)}</small></div>
      <button class="btn small" data-action="shop-relic" ${shop.relic.sold || run.gold < shop.relic.price ? 'disabled' : ''}>
        ${shop.relic.sold ? 'Sold' : `◉ ${shop.relic.price}`}</button></div>` : '';
  const potions = shop.potions.map((item, i) => `<div class="shop-item wide ${item.sold ? 'sold' : ''}">
      <div class="shop-relic"><span class="big-glyph">${item.def.glyph}</span>
      <b>${esc(item.def.name)}</b><small>${esc(item.def.desc)}</small></div>
      <button class="btn small" data-action="shop-potion" data-i="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
        ${item.sold ? 'Sold' : `◉ ${item.price}`}</button></div>`).join('');
  const removeGrid = app.shopRemove ? `<h3>Choose a card to remove forever</h3>
    <div class="deck-grid">${run.deck.map((card, i) =>
      cardHtml(card, { small: true, attrs: `data-action="shop-remove-card" data-i="${i}"` })).join('')}</div>` : '';
  return `${topBar(run)}<section class="screen center-screen shop-screen">
    <h2>◉ The Ash Merchant <span class="dim">— "Warm hands, warm prices."</span></h2>
    <div class="shop-cards">${cards}</div>
    <div class="shop-row">${relic}${potions}
      <div class="shop-item wide"><div class="shop-relic"><span class="big-glyph">✂</span>
        <b>Card Removal</b><small>Remove one card from your deck forever.</small></div>
        <button class="btn small" data-action="shop-remove" ${run.gold < run.removePrice ? 'disabled' : ''}>◉ ${run.removePrice}</button></div>
    </div>
    ${removeGrid}
    <button class="btn primary big" data-action="leave">Leave shop →</button>
  </section>`;
}

function restScreen(run) {
  if (app.restMode === 'upgrade') {
    const upgradable = run.deck.map((card, i) => ({ card, i })).filter(({ card }) => !card.upgraded);
    return `${topBar(run)}<section class="screen center-screen">
      <h2>☾ Smithing at the rest site</h2>
      <p class="dim">Choose a card to upgrade permanently:</p>
      <div class="deck-grid">${upgradable.map(({ card, i }) =>
        cardHtml(card, { small: true, attrs: `data-action="upgrade-card" data-i="${i}"` })).join('') || '<p>Every card already gleams.</p>'}</div>
      <button class="btn" data-action="rest-back">← Back</button>
    </section>`;
  }
  return `${topBar(run)}<section class="screen center-screen">
    <div class="event-art">☾</div>
    <h2>Rest Site</h2>
    <p class="story">A brazier, a dry ledge, a moment where the tower is not trying to kill you.<br>
    You are at <b>${run.hp} / ${run.maxHp} HP</b>.</p>
    <div class="choice-row">
      <button class="btn big primary" data-action="rest-heal">♥ Rest — heal ${Math.round(run.maxHp * 0.3)} HP</button>
      <button class="btn big" data-action="rest-upgrade">♜ Smith — upgrade a card</button>
    </div>
  </section>`;
}

function eventScreen(run) {
  const ev = run.event;
  if (app.eventOutcome) {
    return `${topBar(run)}<section class="screen center-screen">
      <div class="event-art">?</div><h2>${esc(ev.title)}</h2>
      <p class="story">${esc(app.eventOutcome)}</p>
      <button class="btn primary big" data-action="leave">Climb on →</button>
    </section>`;
  }
  return `${topBar(run)}<section class="screen center-screen">
    <div class="event-art">?</div>
    <h2>${esc(ev.title)}</h2>
    <p class="story">${esc(ev.body)}</p>
    <div class="choice-col">${ev.choices.map((choice, i) =>
      `<button class="btn choice" data-action="event-choice" data-i="${i}"><b>${esc(choice.label)}</b><small>${esc(choice.hint)}</small></button>`).join('')}
    </div>
  </section>`;
}

function endScreen(run, won) {
  const s = run.stats;
  return `<section class="screen center-screen end-screen">
    <div class="title-art">${won ? playerArt() : enemyArt('keeper', 42, true)}</div>
    <h1 class="${won ? 'win' : 'lose'}">${won ? '☀ The Ninth Lantern Burns' : 'The Light Goes Out'}</h1>
    <p class="story">${won
      ? 'The Keeper bows, sets down the great lantern, and is only an old friend again. Dawn comes up through the drowned tower, floor by floor.'
      : `Your lantern gutters on floor ${run.floor}. Somewhere above, the Keeper lights another.`}</p>
    <div class="score-grid">
      <div><b>${runScore(run)}</b><span>Score</span></div>
      <div><b>${run.floor} / ${MAP_ROWS}</b><span>Floors climbed</span></div>
      <div><b>${s.kills}</b><span>Enemies slain</span></div>
      <div><b>${s.elites}</b><span>Elites felled</span></div>
      <div><b>${run.deck.length}</b><span>Cards in deck</span></div>
      <div><b>${run.relics.length}</b><span>Relics held</span></div>
      <div><b>${s.cardsPlayed}</b><span>Cards played</span></div>
      <div><b>${s.goldEarned}</b><span>Gold earned</span></div>
    </div>
    <div class="title-buttons">
      <button class="btn big primary" data-action="new-run">▶ New Run</button>
      <button class="btn big" data-action="title">Title</button>
    </div>
  </section>`;
}

function deckModal(run) {
  const sorted = [...run.deck].sort((a, b) => cardName(a).localeCompare(cardName(b)));
  return `<div class="modal-backdrop" data-action="deck-close"><div class="modal" >
    <h2>Your deck — ${run.deck.length} cards</h2>
    <div class="deck-grid">${sorted.map((card) => cardHtml(card, { small: true })).join('')}</div>
    <button class="btn primary" data-action="deck-close">Close (D)</button>
  </div></div>`;
}

export function render() {
  const run = app.run;
  let html = '';
  if (app.screen === 'title' || !run) html = titleScreen();
  else if (app.screen === 'map') html = mapScreen(run);
  else if (app.screen === 'battle') html = battleScreen(run);
  else if (app.screen === 'reward') html = rewardScreen(run);
  else if (app.screen === 'shop') html = shopScreen(run);
  else if (app.screen === 'rest') html = restScreen(run);
  else if (app.screen === 'event') html = eventScreen(run);
  else if (app.screen === 'victory') html = endScreen(run, true);
  else if (app.screen === 'defeat') html = endScreen(run, false);
  if (app.deckOpen && run) html += deckModal(run);
  if (app.msg) html += `<div class="toast">${esc(app.msg)}</div>`;
  $('#app').innerHTML = html;
  spawnFloaters();
}

// Drain engine events into floating numbers over their targets + sounds.
function spawnFloaters() {
  const events = app.lastEvents;
  app.lastEvents = [];
  if (!events.length) return;
  const layer = $('#floaters');
  let played = new Set();
  events.forEach((ev, i) => {
    const anchor = document.querySelector(`[data-float="${ev.target}"]`);
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      const el = document.createElement('div');
      el.className = `floater ${ev.kind}`;
      el.textContent = ev.text;
      el.style.left = `${rect.left + rect.width / 2 + (Math.random() * 40 - 20)}px`;
      el.style.top = `${rect.top + rect.height * 0.3 - i * 6}px`;
      el.style.animationDelay = `${i * 0.12}s`;
      layer.appendChild(el);
      setTimeout(() => el.remove(), 1600 + i * 120);
      if (ev.kind === 'dmg' || ev.kind === 'kill') {
        anchor.classList.add('shake');
        setTimeout(() => anchor.classList.remove('shake'), 450);
      }
    }
    const sound = { dmg: 'hit', kill: 'death', hurt: 'hurt', block: 'block', ember: 'ember', buff: 'buff', heal: 'buff' }[ev.kind];
    if (sound && !played.has(sound)) { played.add(sound); setTimeout(() => sfx[sound](), i * 90); }
  });
}

function collectEvents() {
  const run = app.run;
  if (run && run.combat) {
    app.lastEvents = run.combat.events.splice(0);
  }
}

function toast(msg) {
  app.msg = msg;
  setTimeout(() => { if (app.msg === msg) { app.msg = ''; render(); } }, 2600);
}

// ------------------------------------------------------------- flow logic ---
export function newRun(seed) {
  app.run = createRun(seed);
  app.screen = 'map';
  app.sel = null; app.selPotion = null; app.eventOutcome = null; app.restMode = null; app.shopRemove = false;
  render();
}

function gotoNode(node) {
  const run = app.run;
  const type = enterNode(run, node);
  app.sel = null; app.selPotion = null; app.eventOutcome = null; app.restMode = null; app.shopRemove = false;
  if (type === 'battle' || type === 'elite' || type === 'boss') {
    startCombat(run, type);
    app.screen = 'battle';
    sfx.turn();
  } else if (type === 'shop') { generateShop(run); app.screen = 'shop'; }
  else if (type === 'rest') app.screen = 'rest';
  else if (type === 'event') { rollEvent(run); app.screen = 'event'; }
  render();
}

function afterCombat() {
  const run = app.run;
  const c = run.combat;
  if (run.over) { app.screen = 'defeat'; sfx.defeat(); render(); return; }
  if (c && c.over && c.won) {
    if (c.kind === 'boss') {
      run.won = true;
      app.screen = 'victory';
      sfx.victory();
    } else {
      rollReward(run, c.kind);
      app.screen = 'reward';
      sfx.victory();
    }
    render();
  }
}

function tryPlayCard(index, targetUid) {
  const run = app.run;
  const card = run.combat.hand[index];
  if (!card) return;
  const def = CARD_BY_ID[card.id];
  if (!canPlay(run, card)) { toast('Not enough Energy.'); render(); return; }
  if (def.target === 'enemy' && !targetUid) {
    app.sel = app.sel === index ? null : index;
    app.selPotion = null;
    sfx.click();
    render();
    return;
  }
  sfx.card();
  if (playCard(run, index, targetUid)) {
    app.sel = null;
    collectEvents();
    render();
    afterCombat();
  }
}

export function handleAction(action, el) {
  const run = app.run;
  ensureAudio();
  switch (action) {
    case 'new-run': newRun(); sfx.buff(); break;
    case 'title': app.screen = 'title'; render(); break;
    case 'help': app.showHelp = !app.showHelp; render(); break;
    case 'mute': toggleMute(); render(); break;
    case 'deck': app.deckOpen = true; render(); break;
    case 'deck-close': app.deckOpen = false; render(); break;
    case 'node': {
      const node = availableNodes(run).find((n) => n.id === Number(el.dataset.id));
      if (node) { sfx.click(); gotoNode(node); }
      break;
    }
    case 'card': tryPlayCard(Number(el.dataset.i)); break;
    case 'enemy': {
      const uid = Number(el.dataset.uid);
      if (app.selPotion !== null) {
        if (usePotion(run, app.selPotion, uid)) { app.selPotion = null; sfx.potion(); collectEvents(); render(); afterCombat(); }
      } else if (app.sel !== null) tryPlayCard(app.sel, uid);
      break;
    }
    case 'potion': {
      const i = Number(el.dataset.i);
      const id = run.potions[i];
      if (!id || app.screen !== 'battle') break;
      if (POTION_BY_ID[id].target === 'enemy') {
        app.selPotion = app.selPotion === i ? null : i;
        app.sel = null;
        render();
      } else if (usePotion(run, i)) { sfx.potion(); collectEvents(); render(); afterCombat(); }
      break;
    }
    case 'end-turn': {
      app.sel = null; app.selPotion = null;
      endTurn(run);
      collectEvents();
      sfx.turn();
      render();
      afterCombat();
      break;
    }
    case 'reward-card': claimReward(run, run.reward.cards[Number(el.dataset.i)]); sfx.coin(); app.screen = 'map'; render(); break;
    case 'reward-skip': claimReward(run, null); sfx.coin(); app.screen = 'map'; render(); break;
    case 'shop-card': if (buyShopItem(run, 'card', Number(el.dataset.i))) sfx.coin(); render(); break;
    case 'shop-relic': if (buyShopItem(run, 'relic', 0)) sfx.coin(); render(); break;
    case 'shop-potion': if (buyShopItem(run, 'potion', Number(el.dataset.i))) { sfx.coin(); } else toast('Potion slots full or not enough gold.'); render(); break;
    case 'shop-remove': app.shopRemove = !app.shopRemove; render(); break;
    case 'shop-remove-card':
      if (buyShopItem(run, 'remove', Number(el.dataset.i))) { sfx.coin(); app.shopRemove = false; }
      render(); break;
    case 'leave': app.eventOutcome = null; app.shopRemove = false; app.screen = 'map'; render(); break;
    case 'rest-heal': restHeal(run); sfx.buff(); app.screen = 'map'; render(); break;
    case 'rest-upgrade': app.restMode = 'upgrade'; render(); break;
    case 'rest-back': app.restMode = null; render(); break;
    case 'upgrade-card': {
      const card = run.deck[Number(el.dataset.i)];
      if (card && !card.upgraded) { card.upgraded = true; sfx.buff(); toast(`${cardName(card)} forged!`); }
      app.restMode = null; app.screen = 'map'; render();
      break;
    }
    case 'event-choice': {
      const choice = run.event.choices[Number(el.dataset.i)];
      app.eventOutcome = applyEventChoice(run, choice);
      sfx.buff();
      render();
      break;
    }
    default: break;
  }
}

export function handleKey(key) {
  const run = app.run;
  if (key === 'm' || key === 'M') { ensureAudio(); toggleMute(); render(); return; }
  if (!run) return;
  if (key === 'd' || key === 'D') { app.deckOpen = !app.deckOpen; render(); return; }
  if (key === 'Escape') { app.sel = null; app.selPotion = null; app.deckOpen = false; render(); return; }
  if (app.screen !== 'battle' || app.deckOpen) return;
  if (key === 'e' || key === 'E' || key === 'Enter') {
    handleAction('end-turn', document.body);
    return;
  }
  const n = Number(key);
  if (n >= 1 && n <= 9 && run.combat.hand[n - 1]) tryPlayCard(n - 1);
}

// ------------------------------------------------------- screenshot presets -
// Deterministic real game states for screenshots (?shot=battle|map|reward|boss).
// Each builds a genuine run through the engine, then deals a hand worth showing.
export function applyShot(name) {
  const run = createRun(20261212);
  app.run = run;
  run.gold = 187;
  run.relics = ['ember-charm', 'iron-lantern', 'blood-ruby'];
  run.potions = ['fire-flask', 'block-tonic', null];
  for (const id of ['twin-fangs', 'sweeping-arc', 'executioner', 'focus', 'wall-of-ash', 'ember-dart']) {
    run.deck.push(makeCard(id));
  }
  run.deck[2].upgraded = true;

  if (name === 'map') {
    // walk a plausible path up five floors
    let node = run.map[0][1] || run.map[0][0];
    for (let row = 0; row < 5; row++) {
      node.visited = true;
      run.row = node.row; run.nodeId = node.id; run.floor = node.row + 1;
      const next = run.map[row + 1].find((n) => node.next.includes(n.id));
      if (!next) break;
      node = next;
    }
    node.visited = true;
    run.row = node.row; run.nodeId = node.id; run.floor = node.row + 1;
    run.hp = 58;
    app.screen = 'map';
  } else if (name === 'reward') {
    run.floor = 7; run.row = 6; run.hp = 52;
    run.relics.push('war-drum');
    rollReward(run, 'elite');
    run.reward.cards = [makeCard('meteor'), makeCard('cinder-form', true), makeCard('storm-of-sparks')];
    app.screen = 'reward';
  } else if (name === 'boss') {
    run.floor = 15; run.row = 14; run.hp = 64;
    run.relics.push('lantern-heart' in RELIC_BY_ID ? 'phoenix-feather' : 'war-drum', 'thorn-crown');
    startCombat(run, 'boss');
    const c = run.combat;
    c.hand = [makeCard('doomsday-bell'), makeCard('guard', true), makeCard('executioner'), makeCard('kindle'), makeCard('twin-fangs', true)];
    c.energy = 3; c.block = 9; c.str = 2; c.turn = 4;
    const boss = c.enemies[0];
    boss.hp = 118; boss.ember = 6; boss.exposed = 1; boss.str = 3; boss.phase2 = true;
    boss.intent = { kind: 'attack', dmg: 15, label: 'Last Light' };
    c.log = ['The Keeper cracks the glass: +3 Strength, +15 Block!', 'You play Lantern Flare.', '— Turn 4 —'];
    app.screen = 'battle';
  } else {
    // battle (cover): mid-fight, intents up, Ember ticking, a full hand
    run.floor = 6; run.row = 5; run.hp = 61;
    startCombat(run, 'battle');
    // guarantee a readable trio whatever the seed dealt
    for (let tries = 0; tries < 12 && run.combat.enemies.length < 3; tries++) startCombat(run, 'battle');
    const c = run.combat;
    c.hand = [makeCard('executioner'), makeCard('guard', true), makeCard('twin-fangs'), makeCard('ember-dart'), makeCard('sweeping-arc')];
    c.energy = 3; c.block = 5; c.turn = 3;
    c.enemies.forEach((e, i) => {
      e.hp = Math.max(6, Math.round(e.maxHp * (0.55 + i * 0.18)));
      if (i === 0) { e.ember = 4; e.exposed = 1; }
      if (i === 1) e.weak = 1;
    });
    c.log = ['Cinder Hound: Stoke the Coals.', 'You play Lantern Flare.', '— Turn 3 —'];
    app.screen = 'battle';
  }
  render();
}
