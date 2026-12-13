// The Ninth Lantern — card catalogue.
// Every card is data: cost, type, rarity, target, an effect list and rules text
// with {0} {1} placeholders filled from the effect amounts. The second amount in
// each effect pair is the upgraded value, so an upgraded card is the same def
// read with `upgraded: true`. Effect kinds are interpreted by engine.js:
//   dmg / dmgAll / hits / hitsAll  damage (hits = [times, per-hit])
//   block, draw, energy, heal, gold, loseHp
//   str, dex, thorns, regen        lasting combat stats
//   ember, emberAll                Ember stacks: burn for that much each turn
//   weak, weakAll, exposed         Weak = -25% damage dealt, Exposed = +50% taken
//   power                          a named lasting power (see engine hooks)
//   discardDraw                    discard hand, draw that many
//   dmgPerEmber                    bonus damage per Ember on the target

export const CARD_DEFS = [
  // ---- starter deck -------------------------------------------------------
  { id: 'strike', name: 'Lantern Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', glyph: '✦', hue: 28,
    text: 'Deal {0} damage.', fx: [['dmg', 6, 9]] },
  { id: 'guard', name: 'Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', glyph: '⛨', hue: 210,
    text: 'Gain {0} Block.', fx: [['block', 5, 8]] },
  { id: 'flare', name: 'Lantern Flare', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', glyph: '☀', hue: 42,
    text: 'Deal {0} damage. Apply {1} Ember.', fx: [['dmg', 4, 6], ['ember', 2, 3]] },

  // ---- common attacks -----------------------------------------------------
  { id: 'twin-fangs', name: 'Twin Fangs', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: '⚔', hue: 350,
    text: 'Deal {0} damage twice.', fx: [['hits', 2, 2, 4, 6]] },
  { id: 'heavy-maul', name: 'Heavy Maul', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', glyph: '♜', hue: 20,
    text: 'Deal {0} damage.', fx: [['dmg', 14, 19]] },
  { id: 'ember-dart', name: 'Ember Dart', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', glyph: '➶', hue: 16,
    text: 'Deal {0} damage. Apply {1} Ember.', fx: [['dmg', 3, 5], ['ember', 2, 3]] },
  { id: 'sweeping-arc', name: 'Sweeping Arc', cost: 1, type: 'attack', rarity: 'common', target: 'all', glyph: '☾', hue: 190,
    text: 'Deal {0} damage to ALL enemies.', fx: [['dmgAll', 5, 8]] },
  { id: 'shield-bash', name: 'Shield Bash', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: '⬣', hue: 200,
    text: 'Deal {0} damage. Gain {1} Block.', fx: [['dmg', 5, 8], ['block', 4, 6]] },
  { id: 'quick-jab', name: 'Quick Jab', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', glyph: '➤', hue: 90,
    text: 'Deal {0} damage. Draw {1} card.', fx: [['dmg', 3, 5], ['draw', 1, 1]] },
  { id: 'reckless-swing', name: 'Reckless Swing', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: '✚', hue: 0,
    text: 'Deal {0} damage. Gain {1} Energy.', fx: [['dmg', 8, 11], ['energy', 1, 1]] },
  { id: 'siphon-flame', name: 'Siphon Flame', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: '♨', hue: 300,
    text: 'Deal {0} damage. Heal {1} HP.', fx: [['dmg', 6, 9], ['heal', 3, 5]] },
  { id: 'parry', name: 'Parry & Riposte', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: '♞', hue: 160,
    text: 'Gain {1} Block. Deal {0} damage.', fx: [['dmg', 5, 7], ['block', 6, 9]] },

  // ---- common skills ------------------------------------------------------
  { id: 'brace', name: 'Brace', cost: 1, type: 'skill', rarity: 'common', target: 'self', glyph: '⛉', hue: 215,
    text: 'Gain {0} Block.', fx: [['block', 8, 11]] },
  { id: 'ash-cloud', name: 'Ash Cloud', cost: 1, type: 'skill', rarity: 'common', target: 'all', glyph: '☁', hue: 260,
    text: 'Apply {0} Weak to ALL enemies.', fx: [['weakAll', 1, 2]] },
  { id: 'expose', name: 'Expose', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', glyph: '◎', hue: 45,
    text: 'Apply {0} Exposed. Draw {1} card.', fx: [['exposed', 2, 3], ['draw', 1, 1]] },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'skill', rarity: 'common', target: 'self', glyph: '♧', hue: 35, exhaust: true,
    text: 'Gain {0} Energy. Draw {1} cards. Exhaust.', fx: [['energy', 1, 2], ['draw', 1, 2]] },
  { id: 'second-wind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', target: 'self', glyph: '≋', hue: 140,
    text: 'Discard your hand. Draw {0} cards.', fx: [['discardDraw', 5, 7]] },
  { id: 'iron-stance', name: 'Iron Stance', cost: 1, type: 'skill', rarity: 'common', target: 'self', glyph: '♟', hue: 220,
    text: 'Gain {0} Block and {1} Thorns.', fx: [['block', 6, 9], ['thorns', 2, 3]] },
  { id: 'mend', name: 'Mend', cost: 1, type: 'skill', rarity: 'common', target: 'self', glyph: '✿', hue: 120, exhaust: true,
    text: 'Heal {0} HP. Exhaust.', fx: [['heal', 7, 11]] },
  { id: 'oil-flask', name: 'Oil Flask', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', glyph: '⚗', hue: 25,
    text: 'Apply {0} Ember and {1} Exposed.', fx: [['ember', 4, 6], ['exposed', 1, 2]] },

  // ---- uncommon -----------------------------------------------------------
  { id: 'barrage', name: 'Spark Barrage', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', glyph: '✺', hue: 38,
    text: 'Deal {0} damage to ALL enemies {1} times.', fx: [['hitsAll', 3, 3, 3, 4]] },
  { id: 'executioner', name: 'Executioner', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', glyph: '♠', hue: 280,
    text: 'Deal {0} damage, plus {1} for each Ember on the target.', fx: [['dmg', 8, 11], ['dmgPerEmber', 2, 3]] },
  { id: 'finishing-blow', name: 'Finishing Blow', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', glyph: '†', hue: 340,
    text: 'Deal {0} damage. If this kills, gain {1} gold.', fx: [['dmg', 16, 22], ['goldOnKill', 15, 25]] },
  { id: 'wall-of-ash', name: 'Wall of Ash', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', glyph: '▦', hue: 30,
    text: 'Gain {0} Block. Your Block no longer expires this combat.', fx: [['block', 10, 14], ['power', 'ashwall']] },
  { id: 'focus', name: 'Focus', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', glyph: '♜', hue: 10,
    text: 'Gain {0} Strength.', fx: [['str', 2, 3]] },
  { id: 'footwork', name: 'Footwork', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', glyph: '♘', hue: 175,
    text: 'Gain {0} Dexterity.', fx: [['dex', 2, 3]] },
  { id: 'regen', name: 'Slow Mending', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', glyph: '❀', hue: 130,
    text: 'Gain {0} Regen: heal that much each turn.', fx: [['regen', 3, 4]] },
  { id: 'cinder-form', name: 'Cinder Form', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', glyph: '♨', hue: 14,
    text: 'At the start of your turn, apply {0} Ember to ALL enemies.', fx: [['power', 'cinderform', 2, 3]] },
  { id: 'blood-pact', name: 'Blood Pact', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', glyph: '♥', hue: 355, exhaust: true,
    text: 'Lose {0} HP. Gain {1} Energy. Draw {2} cards. Exhaust.', fx: [['loseHp', 4, 3], ['energy', 2, 2], ['draw', 2, 3]] },
  { id: 'mirror-guard', name: 'Mirror Guard', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', glyph: '◇', hue: 195,
    text: 'Gain {0} Block and {1} Thorns.', fx: [['block', 11, 15], ['thorns', 4, 6]] },
  { id: 'storm-of-sparks', name: 'Storm of Sparks', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', glyph: '⚡', hue: 50,
    text: 'Deal {0} damage {1} times.', fx: [['hits', 4, 4, 3, 4]] },

  // ---- rare ---------------------------------------------------------------
  { id: 'meteor', name: 'Falling Star', cost: 3, type: 'attack', rarity: 'rare', target: 'all', glyph: '★', hue: 45, exhaust: true,
    text: 'Deal {0} damage to ALL enemies. Apply {1} Ember to ALL. Exhaust.', fx: [['dmgAll', 18, 24], ['emberAll', 3, 4]] },
  { id: 'lantern-heart', name: 'Lantern Heart', cost: 2, type: 'power', rarity: 'rare', target: 'self', glyph: '☀', hue: 40,
    text: 'Gain {0} extra Energy at the start of each turn.', fx: [['power', 'lanternheart', 1, 1]] },
  { id: 'phoenix-oath', name: 'Phoenix Oath', cost: 2, type: 'power', rarity: 'rare', target: 'self', glyph: '♛', hue: 18,
    text: 'Gain {0} Strength and {1} Regen.', fx: [['str', 2, 3], ['regen', 2, 3]] },
  { id: 'adrenaline', name: 'Adrenaline', cost: 0, type: 'skill', rarity: 'rare', target: 'self', glyph: '➳', hue: 80, exhaust: true,
    text: 'Gain {0} Energy. Draw {1} cards. Exhaust.', fx: [['energy', 2, 2], ['draw', 2, 3]] },
  { id: 'glass-dagger', name: 'Glass Dagger', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', glyph: '†', hue: 185,
    text: 'Deal {0} damage. If the target has Ember, draw {1} card.', fx: [['dmg', 7, 10], ['drawIfEmber', 1, 2]] },
  { id: 'lantern-oil', name: 'Lantern Oil', cost: 1, type: 'skill', rarity: 'common', target: 'self', glyph: '⚗', hue: 32,
    text: 'Gain {0} Block. Apply {1} Ember to ALL enemies.', fx: [['block', 4, 6], ['emberAll', 2, 3]] },
  { id: 'doomsday-bell', name: 'Doomsday Bell', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', glyph: '♬', hue: 265,
    text: 'Deal {0} damage. Apply {1} Weak and {2} Exposed.', fx: [['dmg', 20, 27], ['weak', 2, 3], ['exposed', 2, 3]] },
];

export const CARD_BY_ID = Object.fromEntries(CARD_DEFS.map((c) => [c.id, c]));

// One physical card in a deck: a def id plus its upgrade flag and a stable uid.
let nextUid = 1;
export function makeCard(id, upgraded = false) {
  return { uid: nextUid++, id, upgraded };
}

export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(makeCard('strike'));
  for (let i = 0; i < 4; i++) deck.push(makeCard('guard'));
  deck.push(makeCard('flare'));
  return deck;
}

// Resolve an effect amount for the card's upgrade state. hits/hitsAll carry
// [kind, times, timesUp, perHit, perHitUp]; power carries [kind, name, amt, amtUp].
export function fxAmount(fx, upgraded) {
  if (fx[0] === 'hits' || fx[0] === 'hitsAll') return upgraded ? fx[4] : fx[3];
  if (fx[0] === 'power') return fx[3] !== undefined ? (upgraded ? fx[3] : fx[2]) : 0;
  return upgraded ? fx[2] : fx[1];
}

export function cardText(card) {
  const def = CARD_BY_ID[card.id];
  let text = def.text;
  def.fx.forEach((fx, i) => {
    let value = fxAmount(fx, card.upgraded);
    if ((fx[0] === 'hits' || fx[0] === 'hitsAll') && text.includes(`{${i + 1}}`)) {
      // barrage text uses {0}=per-hit, {1}=times via a second placeholder slot
    }
    text = text.replaceAll(`{${i}}`, String(value));
  });
  // hits cards phrase it as "Deal {0} damage twice" / "{0} damage {1} times":
  // fill a trailing {n} (one past the fx list) with the hit count.
  const hitsFx = def.fx.find((fx) => fx[0] === 'hits' || fx[0] === 'hitsAll');
  if (hitsFx) {
    const times = card.upgraded ? hitsFx[2] : hitsFx[1];
    text = text.replaceAll(`{${def.fx.length}}`, String(times));
    if (def.id === 'barrage' || def.id === 'storm-of-sparks') {
      text = text.replace('{1}', String(times));
    }
  }
  return text;
}

export function cardName(card) {
  const def = CARD_BY_ID[card.id];
  return def.name + (card.upgraded ? '+' : '');
}
