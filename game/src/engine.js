// The Ninth Lantern — pure game engine. No DOM, no timers: every rule of the
// run (map generation, combat, rewards, shop, events) lives here so the whole
// loop can be driven headlessly from test/engine.test.mjs. The UI in render.js
// only reads state and calls these functions; floating damage numbers and log
// lines come back through combat.events / combat.log.

import { CARD_DEFS, CARD_BY_ID, makeCard, starterDeck, fxAmount, cardName } from './data-cards.js';
import { ENEMY_DEFS, ELITE_DEFS, BOSS_DEF, ENEMY_BY_ID, RELIC_DEFS, POTION_DEFS, EVENT_DEFS } from './data-enemies.js';

// Deterministic RNG (mulberry32) so a seed always deals the same tower.
export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MAP_ROWS = 15; // rows 0..13 climb, row 14 is the Keeper

export function createRun(seed = (Math.random() * 1e9) | 0) {
  const rng = makeRng(seed);
  const run = {
    seed, rng,
    hp: 75, maxHp: 75, gold: 99,
    deck: starterDeck(),
    relics: [], potions: [null, null, null],
    map: generateMap(rng),
    row: -1, nodeId: null, floor: 0,
    combat: null, reward: null, shop: null, event: null,
    removePrice: 75, pendingWeak: 0, phoenixUsed: false,
    over: false, won: false,
    stats: { kills: 0, combats: 0, cardsPlayed: 0, goldEarned: 0, elites: 0, turns: 0 },
  };
  return run;
}

function pick(rng, arr) { return arr[(rng() * arr.length) | 0]; }
function randInt(rng, lo, hi) { return lo + ((rng() * (hi - lo + 1)) | 0); }
export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (rng() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// A branching tower: each row holds 3-4 rooms, edges link to the nearest rooms
// above, row 13 is a rest landing and row 14 the boss. Room kinds are weighted
// so elites only appear once the deck has had a chance to grow.
export function generateMap(rng) {
  const rows = [];
  let id = 0;
  for (let row = 0; row < MAP_ROWS; row++) {
    let count;
    if (row === MAP_ROWS - 1) count = 1;
    else if (row === MAP_ROWS - 2) count = 2;
    else count = randInt(rng, 3, 4);
    const cols = shuffle(rng, [0, 1, 2, 3, 4, 5, 6]).slice(0, count).sort((a, b) => a - b);
    const nodes = cols.map((col) => ({
      id: id++, row, col, type: roomType(rng, row), next: [], visited: false,
    }));
    rows.push(nodes);
  }
  for (let row = 0; row < MAP_ROWS - 1; row++) {
    for (const node of rows[row]) {
      const above = [...rows[row + 1]].sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(above[0].id);
      if (above[1] && rng() < 0.55 && Math.abs(above[1].col - node.col) <= 2) node.next.push(above[1].id);
    }
    // every room above must be reachable from somewhere below
    for (const up of rows[row + 1]) {
      if (!rows[row].some((n) => n.next.includes(up.id))) {
        const nearest = [...rows[row]].sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return rows;
}

function roomType(rng, row) {
  if (row === MAP_ROWS - 1) return 'boss';
  if (row === MAP_ROWS - 2) return 'rest';
  if (row === 0) return 'battle';
  const roll = rng();
  if (row >= 4 && roll < 0.15) return 'elite';
  if (roll < 0.25) return 'event';
  if (roll < 0.35) return 'shop';
  if (roll < 0.46) return 'rest';
  return 'battle';
}

export function availableNodes(run) {
  if (run.row < 0) return run.map[0];
  const current = run.map[run.row].find((n) => n.id === run.nodeId);
  if (!current) return [];
  return run.map[run.row + 1].filter((n) => current.next.includes(n.id));
}

export function enterNode(run, node) {
  node.visited = true;
  run.row = node.row;
  run.nodeId = node.id;
  run.floor = node.row + 1;
  return node.type;
}

// ---------------------------------------------------------------- combat ----
let enemyUid = 1;
function spawnEnemy(run, def) {
  const scale = def.boss ? 1 : 1 + run.floor * 0.025;
  const hp = Math.round(randInt(run.rng, def.hp[0], def.hp[1]) * scale);
  const enemy = {
    uid: enemyUid++, defId: def.id, name: def.name, art: def.art, hue: def.hue,
    hp, maxHp: hp, block: 0, str: 0, weak: 0, exposed: 0, ember: 0, thorns: 0,
    elite: !!def.elite, boss: !!def.boss, moveIdx: 0, intent: null, lastMove: null, sameMove: 0,
    phase2: false,
  };
  enemy.intent = chooseIntent(run, enemy);
  return enemy;
}

function chooseIntent(run, enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  if (def.boss) {
    const move = def.moves[enemy.moveIdx % def.moves.length];
    enemy.moveIdx++;
    return { ...move };
  }
  let move = null;
  for (let tries = 0; tries < 6; tries++) {
    const total = def.moves.reduce((s, m) => s + (m.weight || 1), 0);
    let roll = run.rng() * total;
    for (const m of def.moves) { roll -= m.weight || 1; if (roll <= 0) { move = m; break; } }
    move = move || def.moves[0];
    if (!(move.label === enemy.lastMove && enemy.sameMove >= 2)) break;
  }
  if (move.label === enemy.lastMove) enemy.sameMove++; else { enemy.lastMove = move.label; enemy.sameMove = 1; }
  return { ...move };
}

// The numbers the player sees above an enemy: already includes Strength and
// Weak, so the intent is the truth, not a hint.
export function intentDamage(enemy) {
  const m = enemy.intent;
  if (!m || m.kind !== 'attack') return null;
  let dmg = m.dmg + enemy.str + 0;
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  return { dmg: Math.max(0, dmg), hits: m.hits || 1 };
}

export function startCombat(run, kind) {
  const rng = run.rng;
  let defs = [];
  if (kind === 'boss') defs = [BOSS_DEF];
  else if (kind === 'elite') {
    defs = [pick(rng, ELITE_DEFS)];
    if (run.floor >= 8 && rng() < 0.5) defs.push(pick(rng, ENEMY_DEFS.slice(0, 5)));
  } else {
    const pool = ENEMY_DEFS.filter((_, i) => run.floor >= 3 || i < 6);
    // mostly pairs; a trio is a spike to play around, not the default tax
    const roll = rng();
    const count = run.floor <= 1 ? randInt(rng, 1, 2) : roll < 0.22 ? 1 : roll < 0.78 ? 2 : 3;
    for (let i = 0; i < count; i++) defs.push(pick(rng, pool));
  }
  const combat = {
    kind, enemies: defs.map((d) => spawnEnemy(run, d)),
    drawPile: shuffle(rng, [...run.deck]), hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 1,
    block: 0, str: 0, dex: 0, thorns: 0, regen: 0, weak: run.pendingWeak, exposed: 0,
    powers: {}, log: [], events: [], over: false, won: false, goldOnKill: 0,
  };
  run.pendingWeak = 0;
  run.combat = combat;
  run.stats.combats++;
  // relic hooks: combat start
  if (hasRelic(run, 'iron-lantern')) combat.block += 8;
  if (hasRelic(run, 'thorn-crown')) combat.thorns += 3;
  if (hasRelic(run, 'war-drum')) combat.str += 1;
  if (hasRelic(run, 'feather-cloak')) combat.dex += 1;
  if (hasRelic(run, 'ember-charm')) for (const e of combat.enemies) e.ember += 3;
  if (hasRelic(run, 'mothwing-cloak')) for (const e of combat.enemies) e.weak += 1;
  drawCards(run, 5 + (hasRelic(run, 'swift-boots') ? 1 : 0));
  log(combat, kind === 'boss' ? 'The Keeper turns. The Ninth Lantern flares.' : 'Enemies approach through the ash.');
  return combat;
}

export function hasRelic(run, id) { return run.relics.includes(id); }

function log(combat, text) { combat.log.push(text); if (combat.log.length > 40) combat.log.shift(); }
function floatEvent(combat, target, text, kind) { combat.events.push({ target, text, kind }); }

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = shuffle(run.rng, c.discard);
      c.discard = [];
      log(c, 'Discard pile shuffled into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

function damageEnemy(run, enemy, raw, source) {
  const c = run.combat;
  if (enemy.hp <= 0) return 0;
  let dmg = Math.max(0, raw);
  if (source === 'player' && c.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.exposed > 0 && source !== 'ember') dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  floatEvent(c, `enemy-${enemy.uid}`, blocked && !dealt ? `Blocked ${blocked}` : `-${dealt}`, 'dmg');
  if (enemy.boss && !enemy.phase2 && enemy.hp <= enemy.maxHp / 2 && enemy.hp > 0) {
    enemy.phase2 = true;
    enemy.str += 3;
    enemy.block += 15;
    log(c, 'The Keeper cracks the glass: +3 Strength, +15 Block!');
    floatEvent(c, `enemy-${enemy.uid}`, 'ENRAGED', 'buff');
  }
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    run.stats.kills++;
    log(c, `${enemy.name} crumbles to ash.`);
    floatEvent(c, `enemy-${enemy.uid}`, 'SLAIN', 'kill');
    if (c.goldOnKill > 0) { gainGold(run, c.goldOnKill); c.goldOnKill = 0; }
  }
  return dealt;
}

export function damagePlayer(run, raw, sourceEnemy) {
  const c = run.combat;
  let dmg = Math.max(0, raw);
  if (c && c.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = c ? Math.min(c.block, dmg) : 0;
  if (c) c.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  if (c) floatEvent(c, 'player', blocked && !dealt ? `Blocked ${blocked}` : `-${dealt}`, 'hurt');
  if (sourceEnemy && c && c.thorns > 0 && sourceEnemy.hp > 0) {
    damageEnemy(run, sourceEnemy, c.thorns, 'thorns');
  }
  if (run.hp <= 0) {
    if (hasRelic(run, 'phoenix-feather') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = 20;
      if (c) { log(c, 'The Phoenix Feather burns: you refuse to go out!'); floatEvent(c, 'player', 'REBORN', 'heal'); }
    } else {
      run.hp = 0;
      run.over = true;
      if (c) { c.over = true; c.won = false; }
    }
  }
  return dealt;
}

function gainGold(run, n) {
  run.gold += n;
  run.stats.goldEarned += n;
}

function heal(run, n) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + n);
  if (run.combat && run.hp > before) floatEvent(run.combat, 'player', `+${run.hp - before}`, 'heal');
}

export function livingEnemies(run) { return run.combat.enemies.filter((e) => e.hp > 0); }

export function canPlay(run, card) {
  const c = run.combat;
  return c && !c.over && CARD_BY_ID[card.id].cost <= c.energy;
}

// Play hand[handIndex] at targetUid (required for single-target cards).
// Returns true if the card was played.
export function playCard(run, handIndex, targetUid) {
  const c = run.combat;
  const card = c.hand[handIndex];
  if (!card || !canPlay(run, card)) return false;
  const def = CARD_BY_ID[card.id];
  const target = c.enemies.find((e) => e.uid === targetUid && e.hp > 0) || livingEnemies(run)[0];
  if (def.target === 'enemy' && !target) return false;
  c.energy -= def.cost;
  c.hand.splice(handIndex, 1);
  run.stats.cardsPlayed++;
  log(c, `You play ${cardName(card)}.`);
  for (const fx of def.fx) applyFx(run, fx, card.upgraded, target);
  if (def.type === 'power' || def.exhaust) c.exhaust.push(card);
  else c.discard.push(card);
  checkCombatEnd(run);
  return true;
}

function applyFx(run, fx, upgraded, target) {
  const c = run.combat;
  const amt = fxAmount(fx, upgraded);
  switch (fx[0]) {
    case 'dmg': damageEnemy(run, target, amt + c.str, 'player'); break;
    case 'dmgAll': for (const e of livingEnemies(run)) damageEnemy(run, e, amt + c.str, 'player'); break;
    case 'hits': { const times = upgraded ? fx[2] : fx[1]; for (let i = 0; i < times && target.hp > 0; i++) damageEnemy(run, target, amt + c.str, 'player'); break; }
    case 'hitsAll': { const times = upgraded ? fx[2] : fx[1]; for (let i = 0; i < times; i++) for (const e of livingEnemies(run)) damageEnemy(run, e, amt + c.str, 'player'); break; }
    case 'dmgPerEmber': if (target.hp > 0) damageEnemy(run, target, amt * target.ember, 'player'); break;
    case 'block': c.block += amt + c.dex; floatEvent(c, 'player', `+${amt + c.dex} Block`, 'block'); break;
    case 'draw': drawCards(run, amt); break;
    case 'energy': c.energy += amt; floatEvent(c, 'player', `+${amt} Energy`, 'buff'); break;
    case 'heal': heal(run, amt); break;
    case 'loseHp': run.hp = Math.max(1, run.hp - amt); floatEvent(c, 'player', `-${amt}`, 'hurt'); break;
    case 'str': c.str += amt; floatEvent(c, 'player', `+${amt} Strength`, 'buff'); break;
    case 'dex': c.dex += amt; floatEvent(c, 'player', `+${amt} Dexterity`, 'buff'); break;
    case 'thorns': c.thorns += amt; floatEvent(c, 'player', `+${amt} Thorns`, 'buff'); break;
    case 'regen': c.regen += amt; floatEvent(c, 'player', `+${amt} Regen`, 'buff'); break;
    case 'ember': target.ember += amt; floatEvent(c, `enemy-${target.uid}`, `+${amt} Ember`, 'ember'); break;
    case 'emberAll': for (const e of livingEnemies(run)) { e.ember += amt; floatEvent(c, `enemy-${e.uid}`, `+${amt} Ember`, 'ember'); } break;
    case 'weak': target.weak += amt; floatEvent(c, `enemy-${target.uid}`, `+${amt} Weak`, 'debuff'); break;
    case 'weakAll': for (const e of livingEnemies(run)) { e.weak += amt; floatEvent(c, `enemy-${e.uid}`, `+${amt} Weak`, 'debuff'); } break;
    case 'exposed': target.exposed += amt; floatEvent(c, `enemy-${target.uid}`, `+${amt} Exposed`, 'debuff'); break;
    case 'discardDraw': { const n = c.hand.length; c.discard.push(...c.hand); c.hand = []; drawCards(run, Math.min(amt, Math.max(n, amt))); break; }
    case 'drawIfEmber': if (target && target.ember > 0) drawCards(run, amt); break;
    case 'goldOnKill': c.goldOnKill = amt; break;
    case 'power': c.powers[fx[1]] = (c.powers[fx[1]] || 0) + (amt || 1); floatEvent(c, 'player', 'Power!', 'buff'); break;
    default: break;
  }
}

export function usePotion(run, slot, targetUid) {
  const c = run.combat;
  const id = run.potions[slot];
  if (!id || !c || c.over) return false;
  const mult = hasRelic(run, 'bottomless-flask') ? 2 : 1;
  const target = c.enemies.find((e) => e.uid === targetUid && e.hp > 0) || livingEnemies(run)[0];
  if (id === 'fire-flask') { if (!target) return false; damageEnemy(run, target, 18 * mult, 'potion'); }
  else if (id === 'block-tonic') { c.block += 14 * mult; floatEvent(c, 'player', `+${14 * mult} Block`, 'block'); }
  else if (id === 'energy-draught') { c.energy += 2 * mult; drawCards(run, 2 * mult); }
  else if (id === 'healing-salve') heal(run, 14 * mult);
  run.potions[slot] = null;
  log(c, 'You use a potion.');
  checkCombatEnd(run);
  return true;
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (c.over) return;
  if (livingEnemies(run).length === 0) {
    c.over = true;
    c.won = true;
    if (c.kind === 'elite') run.stats.elites++;
    if (hasRelic(run, 'blood-ruby')) heal(run, 4);
    log(c, 'Victory. The ash settles.');
  }
}

// End the player turn: discard, let Ember burn, enemies act on their intents,
// then a fresh turn begins (block expires, energy refills, draw 5).
export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  run.stats.turns++;
  c.discard.push(...c.hand);
  c.hand = [];
  if (c.weak > 0) c.weak--;
  // enemy phase
  for (const enemy of livingEnemies(run)) {
    enemy.block = 0;
    if (enemy.ember > 0) {
      const burn = enemy.ember;
      enemy.ember--;
      log(c, `${enemy.name} burns for ${burn}.`);
      damageEnemy(run, enemy, burn, 'ember');
      if (enemy.hp <= 0) continue;
    }
    actEnemy(run, enemy);
    if (run.over) return;
    if (enemy.weak > 0) enemy.weak--;
    enemy.intent = chooseIntent(run, enemy);
  }
  if (c.exposed > 0) c.exposed--;
  checkCombatEnd(run);
  if (c.over) return;
  // new player turn
  c.turn++;
  if (!c.powers.ashwall) c.block = 0;
  c.energy = c.maxEnergy + (c.powers.lanternheart || 0);
  if (c.regen > 0) heal(run, c.regen);
  if (c.powers.cinderform) for (const e of livingEnemies(run)) e.ember += c.powers.cinderform;
  for (const e of livingEnemies(run)) if (e.exposed > 0) e.exposed--;
  drawCards(run, 5);
  log(c, `— Turn ${c.turn} —`);
}

function actEnemy(run, enemy) {
  const c = run.combat;
  const m = enemy.intent;
  if (!m) return;
  log(c, `${enemy.name}: ${m.label}.`);
  if (m.kind === 'attack') {
    const hit = intentDamage(enemy);
    for (let i = 0; i < hit.hits; i++) {
      damagePlayer(run, hit.dmg, enemy);
      if (run.over || enemy.hp <= 0) return;
    }
    if (m.healSelf) enemy.hp = Math.min(enemy.maxHp, enemy.hp + m.healSelf);
    if (m.blockSelf) enemy.block += m.blockSelf;
  } else if (m.kind === 'block') {
    enemy.block += m.amt;
    if (m.thorns) enemy.thorns += m.thorns;
    floatEvent(c, `enemy-${enemy.uid}`, `+${m.amt} Block`, 'block');
  } else if (m.kind === 'buff') {
    enemy.str += m.str || 0;
    floatEvent(c, `enemy-${enemy.uid}`, `+${m.str} Strength`, 'buff');
  } else if (m.kind === 'debuff') {
    if (m.weak) { c.weak += m.weak; floatEvent(c, 'player', `+${m.weak} Weak`, 'debuff'); }
    if (m.exposed) { c.exposed += m.exposed; floatEvent(c, 'player', `+${m.exposed} Exposed`, 'debuff'); }
  }
}

// --------------------------------------------------------------- rewards ----
export function rollCardChoices(run, count = 3) {
  const rng = run.rng;
  const choices = [];
  const seen = new Set();
  for (let guard = 0; guard < 60 && choices.length < count; guard++) {
    const roll = rng();
    const rarity = roll < 0.08 ? 'rare' : roll < 0.38 ? 'uncommon' : 'common';
    const pool = CARD_DEFS.filter((d) => d.rarity === rarity && !seen.has(d.id));
    if (!pool.length) continue;
    const def = pick(rng, pool);
    seen.add(def.id);
    choices.push(makeCard(def.id, rng() < 0.12));
  }
  return choices;
}

export function unownedRelic(run) {
  const pool = RELIC_DEFS.filter((r) => !run.relics.includes(r.id));
  return pool.length ? pick(run.rng, pool) : null;
}

export function rollReward(run, kind) {
  const rng = run.rng;
  let gold = kind === 'elite' ? randInt(rng, 45, 70) : kind === 'boss' ? 150 : randInt(rng, 18, 38);
  if (hasRelic(run, 'greedy-purse')) gold = Math.round(gold * 1.25);
  const reward = {
    gold,
    cards: rollCardChoices(run, 3),
    relic: kind === 'elite' || kind === 'boss' ? unownedRelic(run) : null,
    potion: rng() < 0.35 ? pick(rng, POTION_DEFS) : null,
  };
  run.reward = reward;
  return reward;
}

export function claimReward(run, cardChoice) {
  const r = run.reward;
  if (!r) return;
  gainGold(run, r.gold);
  if (cardChoice) run.deck.push(cardChoice);
  if (r.relic) run.relics.push(r.relic.id);
  if (r.potion) {
    const slot = run.potions.indexOf(null);
    if (slot >= 0) run.potions[slot] = r.potion.id;
  }
  run.reward = null;
}

// ------------------------------------------------------------------ shop ----
export function generateShop(run) {
  const rng = run.rng;
  const discount = hasRelic(run, 'merchant-seal') ? 0.75 : 1;
  const price = (base) => Math.max(1, Math.round(base * discount * (0.9 + rng() * 0.25)));
  const cards = rollCardChoices(run, 5).map((card) => ({
    card,
    price: price({ common: 50, uncommon: 80, rare: 150 }[CARD_BY_ID[card.id].rarity] || 60),
    sold: false,
  }));
  const relicDef = unownedRelic(run);
  run.shop = {
    cards,
    relic: relicDef ? { def: relicDef, price: price(160), sold: false } : null,
    potions: [pick(rng, POTION_DEFS), pick(rng, POTION_DEFS)].map((def) => ({ def, price: price(50), sold: false })),
  };
  return run.shop;
}

export function buyShopItem(run, kind, index) {
  const shop = run.shop;
  if (!shop) return false;
  if (kind === 'card') {
    const item = shop.cards[index];
    if (!item || item.sold || run.gold < item.price) return false;
    run.gold -= item.price; item.sold = true; run.deck.push(item.card);
  } else if (kind === 'relic') {
    if (!shop.relic || shop.relic.sold || run.gold < shop.relic.price) return false;
    run.gold -= shop.relic.price; shop.relic.sold = true; run.relics.push(shop.relic.def.id);
  } else if (kind === 'potion') {
    const item = shop.potions[index];
    const slot = run.potions.indexOf(null);
    if (!item || item.sold || run.gold < item.price || slot < 0) return false;
    run.gold -= item.price; item.sold = true; run.potions[slot] = item.def.id;
  } else if (kind === 'remove') {
    if (run.gold < run.removePrice) return false;
    run.gold -= run.removePrice;
    run.removePrice += 25;
    run.deck.splice(index, 1);
  }
  return true;
}

// ---------------------------------------------------------------- events ----
export function rollEvent(run) {
  run.event = pick(run.rng, EVENT_DEFS);
  return run.event;
}

// Returns a human-readable outcome line for the event screen.
export function applyEventChoice(run, choice) {
  const rng = run.rng;
  const kindBonus = hasRelic(run, 'cartographers-compass');
  switch (choice.fx) {
    case 'leave': return 'You walk on. The tower watches.';
    case 'well-gold':
      if (run.gold < 30) return 'Your pockets are too light. The well keeps its secrets.';
      run.gold -= 30;
      if (rng() < (kindBonus ? 0.75 : 0.55)) { const r = unownedRelic(run); if (r) { run.relics.push(r.id); return `Something rises from the water: ${r.name}!`; } }
      gainGold(run, 12);
      return 'The well returns a few coins and a cold feeling.';
    case 'well-drink':
      heal(run, 18); run.pendingWeak = 1;
      return 'Sweet and freezing. You heal 18 HP, but your arms feel heavy (Weak next combat).';
    case 'forge-upgrade': {
      const up = upgradeRandomCard(run);
      return up ? `The hammer sings. ${up} is reforged stronger.` : 'Every card already gleams. Nothing to reforge.';
    }
    case 'forge-gold': gainGold(run, 55); return 'You melt the scrap down: +55 gold.';
    case 'forge-str': {
      run.hp = Math.max(1, run.hp - 6);
      const r = unownedRelic(run);
      if (r) { run.relics.push(r.id); return `The hammer burns your palm (-6 HP), but you take ${r.name}.`; }
      gainGold(run, 60); return 'The hammer burns your palm (-6 HP). You sell it for 60 gold.';
    }
    case 'shrine-light': {
      run.maxHp = Math.max(30, run.maxHp - 8);
      run.hp = Math.min(run.hp, run.maxHp);
      const rare = pick(rng, CARD_DEFS.filter((d) => d.rarity === 'rare'));
      run.deck.push(makeCard(rare.id, true));
      return `The moths take a little of your light (-8 max HP). In return: ${rare.name}+ joins your deck.`;
    }
    case 'shrine-gold': {
      if (run.gold < 60) return 'The moths are unimpressed by empty pockets.';
      run.gold -= 60;
      const r = unownedRelic(run);
      if (r) { run.relics.push(r.id); return `The swarm parts, revealing ${r.name}.`; }
      heal(run, 20); return 'The moths bless you: heal 20 HP.';
    }
    case 'library-read': {
      const card = pick(rng, CARD_DEFS.filter((d) => d.rarity === 'uncommon'));
      run.deck.push(makeCard(card.id));
      return `The book teaches you ${card.name}. It joins your deck.`;
    }
    case 'library-map': heal(run, 12); gainGold(run, 30); return 'Old maps, older coins: heal 12 HP, +30 gold.';
    case 'ghost-bet':
      if (run.gold < 40) return '"Come back richer," the ghost sighs.';
      run.gold -= 40;
      if (rng() < 0.5) { gainGold(run, 90); return 'Sixes! The ghost pays 90 gold and vanishes laughing.'; }
      return 'Snake eyes. The ghost keeps your 40 gold.';
    case 'ghost-blood': {
      run.hp = Math.max(1, run.hp - 10);
      gainGold(run, 50);
      const slot = run.potions.indexOf(null);
      if (slot >= 0) run.potions[slot] = pick(rng, POTION_DEFS).id;
      return 'A cold handshake (-10 HP). +50 gold and a potion for your trouble.';
    }
    case 'lamp-meal': heal(run, 22); return 'Soup, bread, and stories. Heal 22 HP.';
    case 'lamp-train': {
      const up = upgradeRandomCard(run);
      gainGold(run, 25);
      return up ? `She shows you a better grip: ${up} upgraded, +25 gold.` : 'She nods at your deck and gives you 25 gold.';
    }
    case 'lamp-light': {
      if (run.gold < 25) return 'You have nothing to give. She lights one anyway.';
      run.gold -= 25;
      const r = unownedRelic(run);
      if (r) { run.relics.push(r.id); return `Your lantern joins the row. She presses ${r.name} into your hand.`; }
      heal(run, 15); return 'Your lantern joins the row. Heal 15 HP.';
    }
    default: return 'Nothing happens.';
  }
}

export function upgradeRandomCard(run) {
  const pool = run.deck.filter((c) => !c.upgraded);
  if (!pool.length) return null;
  const card = pick(run.rng, pool);
  card.upgraded = true;
  return cardName(card);
}

export function restHeal(run) {
  heal(run, Math.round(run.maxHp * 0.3));
  if (hasRelic(run, 'cartographers-compass')) gainGold(run, 40);
}

export function runScore(run) {
  return run.floor * 100 + run.stats.kills * 25 + run.stats.elites * 150
    + run.deck.length * 5 + run.relics.length * 40 + (run.won ? 1000 : 0) + run.hp * 2;
}
