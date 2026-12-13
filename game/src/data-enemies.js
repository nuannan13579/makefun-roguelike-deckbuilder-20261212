// The Ninth Lantern — enemies, relics, potions and events.
// Enemy moves are picked by weight (or a fixed cycle for the boss) and shown to
// the player as intents before they land, so every turn is a planning problem:
// block the big hit, kill the buffer first, or race the Ember clock.

export const ENEMY_DEFS = [
  { id: 'ash-imp', name: 'Ash Imp', art: 'imp', hp: [18, 24], hue: 18,
    moves: [
      { kind: 'attack', dmg: 6, weight: 3, label: 'Scratch' },
      { kind: 'attack', dmg: 4, hits: 2, weight: 2, label: 'Double Scratch' },
      { kind: 'debuff', weak: 1, weight: 1, label: 'Ash in the Eyes' },
    ] },
  { id: 'cinder-hound', name: 'Cinder Hound', art: 'hound', hp: [24, 30], hue: 8,
    moves: [
      { kind: 'attack', dmg: 8, weight: 3, label: 'Bite' },
      { kind: 'buff', str: 2, weight: 1, label: 'Stoke the Coals' },
      { kind: 'attack', dmg: 5, hits: 2, weight: 2, label: 'Maul' },
    ] },
  { id: 'drowned-acolyte', name: 'Drowned Acolyte', art: 'acolyte', hp: [26, 34], hue: 200,
    moves: [
      { kind: 'attack', dmg: 7, weight: 2, label: 'Cold Grasp' },
      { kind: 'block', amt: 9, weight: 2, label: 'Tide Ward' },
      { kind: 'debuff', exposed: 1, weight: 1, label: 'Mark of the Deep' },
    ] },
  { id: 'glass-wasp', name: 'Glass Wasp', art: 'wasp', hp: [16, 21], hue: 55,
    moves: [
      { kind: 'attack', dmg: 3, hits: 3, weight: 3, label: 'Shard Stings' },
      { kind: 'attack', dmg: 9, weight: 2, label: 'Piercing Sting' },
    ] },
  { id: 'hollow-knight', name: 'Hollow Knight', art: 'knight', hp: [38, 46], hue: 230,
    moves: [
      { kind: 'attack', dmg: 11, weight: 3, label: 'Rusted Cleave' },
      { kind: 'block', amt: 12, weight: 2, label: 'Raise Shield' },
      { kind: 'attack', dmg: 7, weight: 1, label: 'Shield Slam', blockSelf: 6 },
    ] },
  { id: 'mire-leech', name: 'Mire Leech', art: 'leech', hp: [28, 36], hue: 130,
    moves: [
      { kind: 'attack', dmg: 7, weight: 3, label: 'Latch On', healSelf: 4 },
      { kind: 'debuff', weak: 1, weight: 1, label: 'Numbing Slime' },
      { kind: 'buff', str: 2, weight: 1, label: 'Swell' },
    ] },
  { id: 'bell-ringer', name: 'Bell Ringer', art: 'ringer', hp: [30, 38], hue: 265,
    moves: [
      { kind: 'attack', dmg: 9, weight: 2, label: 'Toll' },
      { kind: 'buff', str: 2, weight: 2, label: 'Ring Louder' },
      { kind: 'debuff', exposed: 1, weight: 1, label: 'Deafening Peal' },
    ] },
  { id: 'thorn-revenant', name: 'Thorn Revenant', art: 'revenant', hp: [34, 42], hue: 150,
    moves: [
      { kind: 'attack', dmg: 10, weight: 3, label: 'Thorn Lash' },
      { kind: 'block', amt: 10, weight: 1, label: 'Briar Shell', thorns: 3 },
      { kind: 'attack', dmg: 6, hits: 2, weight: 2, label: 'Vine Flurry' },
    ] },
  { id: 'coal-golem', name: 'Coal Golem', art: 'golem', hp: [48, 58], hue: 24,
    moves: [
      { kind: 'attack', dmg: 14, weight: 2, label: 'Slam' },
      { kind: 'block', amt: 14, weight: 2, label: 'Harden' },
      { kind: 'buff', str: 3, weight: 1, label: 'Furnace Heart' },
    ] },
  { id: 'veil-assassin', name: 'Veil Assassin', art: 'assassin', hp: [32, 40], hue: 290,
    moves: [
      { kind: 'attack', dmg: 6, hits: 2, weight: 3, label: 'Twin Knives' },
      { kind: 'attack', dmg: 15, weight: 2, label: 'From the Veil' },
      { kind: 'debuff', weak: 1, weight: 1, label: 'Blinding Powder' },
    ] },
];

export const ELITE_DEFS = [
  { id: 'furnace-warden', name: 'Furnace Warden', art: 'warden', hp: [78, 88], hue: 12, elite: true,
    moves: [
      { kind: 'attack', dmg: 13, weight: 3, label: 'Forge Hammer' },
      { kind: 'attack', dmg: 7, hits: 2, weight: 2, label: 'Spark Shower' },
      { kind: 'buff', str: 3, weight: 1, label: 'Open the Vents' },
      { kind: 'block', amt: 16, weight: 1, label: 'Iron Doors' },
    ] },
  { id: 'queen-of-moths', name: 'Queen of Moths', art: 'moth', hp: [70, 80], hue: 310, elite: true,
    moves: [
      { kind: 'attack', dmg: 5, hits: 3, weight: 3, label: 'Wingbeat' },
      { kind: 'debuff', weak: 2, weight: 1, label: 'Dust of Forgetting' },
      { kind: 'buff', str: 2, weight: 2, label: 'Gather the Swarm' },
      { kind: 'attack', dmg: 16, weight: 2, label: 'Devour the Light' },
    ] },
  { id: 'the-cartographer', name: 'The Cartographer', art: 'cartographer', hp: [74, 84], hue: 180, elite: true,
    moves: [
      { kind: 'attack', dmg: 12, weight: 3, label: 'Redrawn Border' },
      { kind: 'debuff', exposed: 2, weight: 1, label: 'You Are Here' },
      { kind: 'block', amt: 18, weight: 2, label: 'Fold the Map' },
      { kind: 'attack', dmg: 8, hits: 2, weight: 2, label: 'Compass Points' },
    ] },
];

export const BOSS_DEF = {
  id: 'ninth-lantern', name: 'Keeper of the Ninth Lantern', art: 'keeper', hp: [170, 170], hue: 42, boss: true,
  moves: [
    { kind: 'attack', dmg: 12, label: 'Lantern Swing' },
    { kind: 'debuff', weak: 1, exposed: 1, label: 'Dimming' },
    { kind: 'attack', dmg: 7, hits: 2, label: 'Twin Flames' },
    { kind: 'buff', str: 3, label: 'Feed the Flame' },
    { kind: 'attack', dmg: 18, label: 'Last Light' },
    { kind: 'block', amt: 20, label: 'Glass and Iron' },
  ],
};

export const ENEMY_BY_ID = Object.fromEntries(
  [...ENEMY_DEFS, ...ELITE_DEFS, BOSS_DEF].map((e) => [e.id, e]),
);

// Relics: passive hooks the engine checks by id.
export const RELIC_DEFS = [
  { id: 'ember-charm', name: 'Ember Charm', glyph: '♨', desc: 'At the start of each combat, apply 3 Ember to ALL enemies.' },
  { id: 'iron-lantern', name: 'Iron Lantern', glyph: '☀', desc: 'Start each combat with 8 Block.' },
  { id: 'swift-boots', name: 'Swift Boots', glyph: '➳', desc: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'blood-ruby', name: 'Blood Ruby', glyph: '♥', desc: 'Heal 4 HP after each combat you win.' },
  { id: 'greedy-purse', name: 'Greedy Purse', glyph: '◉', desc: 'Gain 25% more gold from combat.' },
  { id: 'thorn-crown', name: 'Thorn Crown', glyph: '♛', desc: 'Start each combat with 3 Thorns.' },
  { id: 'merchant-seal', name: 'Merchant Seal', glyph: '⬣', desc: 'Shop prices are 25% lower.' },
  { id: 'war-drum', name: 'War Drum', glyph: '♬', desc: 'Start each combat with 1 Strength.' },
  { id: 'feather-cloak', name: 'Feather Cloak', glyph: '≋', desc: 'Start each combat with 1 Dexterity.' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', glyph: '✿', desc: 'The first time you would die, survive with 20 HP instead.' },
  { id: 'bottomless-flask', name: 'Bottomless Flask', glyph: '⚗', desc: 'Potions are twice as strong.' },
  { id: 'mothwing-cloak', name: 'Mothwing Cloak', glyph: '≋', desc: 'At the start of each combat, apply 1 Weak to ALL enemies.' },
  { id: 'cartographers-compass', name: "Cartographer's Compass", glyph: '◎', desc: 'Rest sites also grant 40 gold. Events are kinder.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELIC_DEFS.map((r) => [r.id, r]));

export const POTION_DEFS = [
  { id: 'fire-flask', name: 'Fire Flask', glyph: '♨', target: 'enemy', desc: 'Deal 18 damage to an enemy.' },
  { id: 'block-tonic', name: 'Block Tonic', glyph: '⛨', target: 'self', desc: 'Gain 14 Block.' },
  { id: 'energy-draught', name: 'Energy Draught', glyph: '⚡', target: 'self', desc: 'Gain 2 Energy and draw 2 cards.' },
  { id: 'healing-salve', name: 'Healing Salve', glyph: '✿', target: 'self', desc: 'Heal 14 HP.' },
];
export const POTION_BY_ID = Object.fromEntries(POTION_DEFS.map((p) => [p.id, p]));

// Events: choices resolve in engine.applyEventChoice by `fx` kind.
export const EVENT_DEFS = [
  { id: 'wishing-well', title: 'The Wishing Well', art: 'well',
    body: 'A well of black glass water. Coins glint far below, and something glints back.',
    choices: [
      { label: 'Toss in 30 gold', fx: 'well-gold', hint: 'Maybe the well answers.' },
      { label: 'Drink deeply', fx: 'well-drink', hint: 'Heal 18 HP, but gain a curse of Weak next combat.' },
      { label: 'Walk away', fx: 'leave', hint: 'Nothing happens.' },
    ] },
  { id: 'abandoned-forge', title: 'The Abandoned Forge', art: 'forge',
    body: 'The coals are still warm. A hammer waits beside an anvil scored with old runes.',
    choices: [
      { label: 'Reforge a card', fx: 'forge-upgrade', hint: 'Upgrade a random card in your deck.' },
      { label: 'Melt down scrap', fx: 'forge-gold', hint: 'Gain 55 gold.' },
      { label: 'Take the hammer', fx: 'forge-str', hint: 'Lose 6 HP. Gain a relic.' },
    ] },
  { id: 'moth-shrine', title: 'Shrine of Moths', art: 'shrine',
    body: 'A thousand moths orbit a candle that never melts. They seem to be waiting for an offering of light.',
    choices: [
      { label: 'Offer your light', fx: 'shrine-light', hint: 'Lose 8 max HP. Gain a rare card.' },
      { label: 'Offer gold', fx: 'shrine-gold', hint: 'Pay 60 gold. Gain a relic.' },
      { label: 'Leave quietly', fx: 'leave', hint: 'Nothing happens.' },
    ] },
  { id: 'drowned-library', title: 'The Drowned Library', art: 'library',
    body: 'Shelves rise from still water. One book is dry, and its pages turn themselves.',
    choices: [
      { label: 'Read the dry book', fx: 'library-read', hint: 'Add a random uncommon card to your deck.' },
      { label: 'Study the maps', fx: 'library-map', hint: 'Heal 12 HP and gain 30 gold.' },
      { label: 'Close the book', fx: 'leave', hint: 'Nothing happens.' },
    ] },
  { id: 'gambling-ghost', title: 'The Gambling Ghost', art: 'ghost',
    body: '"One throw," the ghost rasps, rattling dice carved from knucklebones. "Double or nothing, keeper."',
    choices: [
      { label: 'Bet 40 gold', fx: 'ghost-bet', hint: '50% chance to win 90 gold.' },
      { label: 'Bet your blood', fx: 'ghost-blood', hint: 'Lose 10 HP. Gain a potion and 50 gold.' },
      { label: 'Refuse the game', fx: 'leave', hint: 'Nothing happens.' },
    ] },
  { id: 'old-lamplighter', title: 'The Old Lamplighter', art: 'lamplighter',
    body: 'An old keeper tends a row of tiny lanterns, one for every climber who never came down.',
    choices: [
      { label: 'Share a meal', fx: 'lamp-meal', hint: 'Heal 22 HP.' },
      { label: 'Ask for training', fx: 'lamp-train', hint: 'Upgrade a random card and gain 25 gold.' },
      { label: 'Light a lantern', fx: 'lamp-light', hint: 'Pay 25 gold. Gain a relic.' },
    ] },
];
