# The Ninth Lantern

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/nuannan13579/makefun-roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/nuannan13579/makefun-roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Built for the [best-roguelike-deckbuilder-game-20261212-1600 bounty on make.fun](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

A complete, original roguelike deckbuilder that plays offline in a desktop
browser from static files. No build step, no network requests, no libraries:
plain HTML, CSS and ES modules under `game/`, every creature drawn as
procedural SVG, every sound synthesized live with WebAudio.

## The game

Eight lanterns have gone out. Yours is the ninth. Climb a drowned tower of
15 floors of branching rooms — battles, elites, shops, rest sites and
mysteries — drafting a deck from the ash as you go, and face the Keeper of
the Ninth Lantern at the top. Every run is dealt from a seed, so the tower,
the drafts and the dangers differ each time.

- **Battle** — 3 Energy, draw 5 cards a turn. Click a card, then click an
  enemy to aim it (or press 1–9); **E** ends the turn. The badge above each
  enemy is its intent: exactly what it will do next, Strength and Weak
  already counted in, so every turn is a planning problem.
- **Statuses that combine** — Ember burns at the start of the enemy turn
  (stack it, then cash in with Executioner), Weak cuts damage by 25%,
  Exposed adds 50%, Block absorbs, Thorns reflects, Regen mends. Powers like
  Cinder Form and Lantern Heart bend the whole fight around them.
- **Build a deck** — 34 cards across common / uncommon / rare, every one with
  an upgraded form. Draft 1 of 3 after each fight (or skip to stay lean),
  buy and remove cards in the Ash Merchant's shop, smith upgrades at rest
  sites, and gamble at six story events.
- **Relics and potions** — 12 relics from elites and events (Ember Charm,
  Phoenix Feather, Merchant Seal…) and 4 potion types in three belt slots.
- **Enemies with plans** — 10 species, 3 elites and a two-phase boss, each
  with weighted move patterns: buffers to kill first, multi-hitters that
  punish thin Block, debuffers that mark you for the big swing.

**D** views your deck, **M** mutes. Floating damage numbers, screen shake,
drifting embers and a slow tower drone sell every hit.

## Run it

```sh
node serve.ts            # then open http://localhost:8080
node test/engine.test.mjs  # headless engine self-test (full simulated runs)
```

The engine (`game/src/engine.js`) is pure logic with no DOM, so whole runs —
map, combat, rewards, shop, events, boss — are simulated headlessly in the
test. Screenshots are deterministic real states via `?shot=battle|map|reward|boss`.
