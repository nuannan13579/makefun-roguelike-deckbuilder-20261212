// Headless self-test: drives the pure engine through full simulated runs with
// a simple greedy bot (play every affordable card, block when intent is big),
// asserting the core loop never crashes and runs actually end.
import assert from 'node:assert';
import { CARD_DEFS, CARD_BY_ID, cardText } from '../game/src/data-cards.js';
import { ENEMY_DEFS, ELITE_DEFS, RELIC_DEFS } from '../game/src/data-enemies.js';
import {
  createRun, availableNodes, enterNode, startCombat, playCard, endTurn,
  canPlay, livingEnemies, rollReward, claimReward, generateShop, buyShopItem,
  rollEvent, applyEventChoice, restHeal, intentDamage, runScore, MAP_ROWS,
} from '../game/src/engine.js';

assert.ok(CARD_DEFS.length >= 25, `expected 25+ cards, got ${CARD_DEFS.length}`);
assert.ok(ENEMY_DEFS.length + ELITE_DEFS.length + 1 >= 8, 'expected 8+ enemy kinds');
assert.ok(RELIC_DEFS.length >= 10, 'expected 10+ relics');
for (const def of CARD_DEFS) {
  const text = cardText({ id: def.id, upgraded: false });
  assert.ok(!text.includes('{'), `${def.id} text has unfilled placeholder: ${text}`);
  const upText = cardText({ id: def.id, upgraded: true });
  assert.ok(!upText.includes('{'), `${def.id}+ text has unfilled placeholder: ${upText}`);
}
console.log(`catalogue ok: ${CARD_DEFS.length} cards, ${ENEMY_DEFS.length + ELITE_DEFS.length + 1} enemies, ${RELIC_DEFS.length} relics`);

function botTurn(run) {
  const c = run.combat;
  let guard = 0;
  while (!c.over && guard++ < 30) {
    const incoming = livingEnemies(run).reduce((s, e) => {
      const hit = intentDamage(e);
      return s + (hit ? hit.dmg * hit.hits : 0);
    }, 0);
    let best = -1, bestScore = -1;
    c.hand.forEach((card, i) => {
      if (!canPlay(run, card)) return;
      const def = CARD_BY_ID[card.id];
      let score = def.cost; // prefer spending energy
      if (def.type === 'attack') score += 3;
      if (def.type === 'power') score += 2.5;
      if (incoming > c.block + 6 && def.fx.some((fx) => fx[0] === 'block')) score += 4;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best < 0) break;
    const target = livingEnemies(run).sort((a, b) => a.hp - b.hp)[0];
    if (!playCard(run, best, target && target.uid)) break;
  }
  if (!c.over) endTurn(run);
}

function simulateRun(seed) {
  const run = createRun(seed);
  assert.equal(run.map.length, MAP_ROWS);
  let steps = 0;
  while (!run.over && !run.won && steps++ < 40) {
    const options = availableNodes(run);
    assert.ok(options.length > 0, `seed ${seed}: no path at row ${run.row}`);
    // prefer rest when hurt, else the leftmost option
    const node = run.hp < 30
      ? options.find((n) => n.type === 'rest') || options[0]
      : options[seed % options.length];
    const type = enterNode(run, node);
    if (type === 'battle' || type === 'elite' || type === 'boss') {
      startCombat(run, type);
      let turns = 0;
      while (!run.combat.over && turns++ < 60) botTurn(run);
      assert.ok(run.combat.over, `seed ${seed}: combat did not end`);
      if (run.over) break;
      if (type === 'boss') { run.won = true; break; }
      const reward = rollReward(run, type);
      claimReward(run, reward.cards[0]);
    } else if (type === 'shop') {
      const shop = generateShop(run);
      if (shop.cards[0] && run.gold >= shop.cards[0].price) buyShopItem(run, 'card', 0);
    } else if (type === 'rest') {
      if (run.hp < run.maxHp * 0.7) restHeal(run);
      else { const c = run.deck.find((d) => !d.upgraded); if (c) c.upgraded = true; }
    } else if (type === 'event') {
      const ev = rollEvent(run);
      const outcome = applyEventChoice(run, ev.choices[0]);
      assert.ok(typeof outcome === 'string' && outcome.length > 0);
    }
    assert.ok(run.hp >= 0 && run.gold >= 0, `seed ${seed}: negative hp/gold`);
  }
  return run;
}

let wins = 0, deaths = 0, floors = 0;
for (let seed = 1; seed <= 60; seed++) {
  const run = simulateRun(seed * 7919);
  if (run.won) wins++;
  else if (run.over) deaths++;
  floors += run.floor;
  assert.ok(runScore(run) >= 0);
}
console.log(`simulated 60 full runs: ${wins} boss kills, ${deaths} deaths, avg floor ${(floors / 60).toFixed(1)}`);
assert.ok(wins + deaths >= 55, 'almost every run should resolve');
console.log('ALL ENGINE TESTS PASSED');
