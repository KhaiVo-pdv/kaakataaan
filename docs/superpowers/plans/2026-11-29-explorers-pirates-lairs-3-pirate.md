# Explorers & Pirates — Pirate Lairs step 3 (pirate ship) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Checkbox steps.

**Goal:** In scenarios with crews (Pirate Lairs):
- A 7 lets the roller place their pirate ship on a legal sea hex and rob an opponent who has a ship next to it.
- Ships pay 1 gold of tribute when their move must touch the pirate hex's routes.
- Players can try to drive the pirate off with dice.
- Bots handle all of it.
- Minimal 2D and HUD, so the rules can be tried in the browser.

**Architecture:** `explorersPirates/pirateShip.js` holds the pure rules: legal hexes, routes, victims, the toll, and battle-ready ships. `game.js` adds phase `epPirate` and handlers `epPlacePirate`, `epFight`, plus the toll inside `H.epMove`. `ships.reachable` gains an `avoid` set. State: `s.explorers.pirate = { owner, hex } | null`, `s.explorers.pirateBack = 'main' | 'epMove'` while placing, `s.explorers.fought = turn`. On ships: `ship.movedTurn` and `ship.tollTurn`.

**Spec:** `docs/superpowers/specs/2026-11-28-pirate-lairs-design.md` §5 "Tàu cướp biển", §8. Step 3 proposal approved 2026-11-29. Its rulings: a fight rolls for all eligible ships at once, once per turn; a ship that has moved can't fight; the steal is a random card; the toll is charged only when no free route exists; no gold means the move is illegal.

## Global Constraints
- Base, Seafarers and Land Ho! stay byte-identical (fingerprint diff empty; re-create `before.txt` at HEAD). Nothing runs unless `epFlag(s,'crews')`. No extra RNG draws in other games.
- Toll `PIRATE_TOLL = 1` gold per ship per turn, paid to the supply. The pirate owner never pays. Building a ship next to the pirate is free.
- Fight: one d6 per battle-ready ship; any 6 wins.
- On a win, the old pirate goes back to its owner, the winner places their own pirate (phase `epPirate`, then back to `epMove`) and robs like on a 7.
- Rob: a random resource card from the victim; if the victim has no cards, 1 gold (if they have any). Several victims → `a.victim` is required, except in fog, where a random one is picked (same as the robber).
- Legal hexes: sea hexes that are discovered (`!fog || revealed`), share no edge with a `start`-area land tile, have no `frame` edge, and are not your own pirate's current hex.
- New strings: Spanish source plus vi/en.

## Review Focus
1. **A 7 with discards pending:** the pirate phase comes after the discards (`afterSeven`). → test in Task 2.
2. **The toll when the start or target edge is a pirate route**, vs. a free detour of equal or greater cost within the ship's MP. → tests in Task 3.
3. **A ship paid this turn makes a second move** with no new charge. A different ship pays again. → test in Task 3.
4. **No legal hex** (e.g. no sea discovered yet beyond the frame/start ring): a 7 skips the pirate phase and goes to main. → test in Task 2.
5. **Bots:** never make an illegal move because of the toll, and games still end. → sim and test in Task 4.

---

### Task 1: Baseline fingerprint (not committed)

### Task 2: Pirate placement on a 7

**Files:** create `pirateShip.js`; modify `rules.js` (`PIRATE_TOLL`), `explore.js` (`pirate: null` when the scenario has crews), `game.js` (`afterSeven`, `pendingActors`, `H.epPlacePirate`), i18n; tests in `tests/rules.mjs`.

**Produces (pirateShip.js):**
- `pirateHexes(s, pid) -> number[]` (sorted sea ids)
- `pirateRoutes(s, hex) -> Set<edge>` (sailable edges with `E.sea.includes(hex)`)
- `pirateVictims(s, pid, hex) -> pid[]` (opponents, not retired, with a ship on those routes; sorted)
- `robPirate(s, from, to, stealRandom) -> 'card'|'gold'|null`

**Action:** `{type:'epPlacePirate', pid, hex, victim?}`. Allowed in phase `epPirate`, for `s.current` only. On success it sets `pirate = {owner: pid, hex}`, robs, logs `msg('🏴‍☠️ @{p} pone su barco pirata.', …)` plus the robbery line, pushes fx `{kind:'pirate'}`, and sets `phase = pirateBack`. `afterSeven` returns `'epPirate'` (with `pirateBack = 'main'`) when the scenario has crews and `pirateHexes` isn't empty, and `'main'` otherwise.

- [ ] RED tests:
  - `'E&P pirata: el 7 lo pone'`: roll 7 with no discards → phase `epPirate`. Place it on a legal hex → `pirate` is set, phase is `main`.
  - `'E&P pirata: casillas válidas'`: none share an edge with a start tile, none have a frame edge, all are revealed; your own current hex is excluded, an opponent's is allowed.
  - `'E&P pirata: robo'`: an opponent's ship on a route, with 1 wood → the roller takes the wood. Opponent with 0 cards and 2 gold → takes 1 gold. Two victims and no `victim` given → fails "Elige a quién robar."
  - `'E&P pirata: tras descartes'`: 7 with a hand of 10 → discard, then `epPirate`.
  - `'E&P pirata: sin casillas'`: mark every sea hex fog-unrevealed → a 7 goes to `main`.
  - `'E&P Tierra a la vista: el 7 sigue igual'`: a landHo 7 → `main`, and there's no `pirate` key.
- [ ] Implement, run the suite, check the fingerprint is SAME, commit.

### Task 3: Tribute and driving off

**Files:** `ships.js` (`reachable(s, ship, mp, avoid)`), `pirateShip.js` (`moveToll(s, ship, to) -> 0|1|null`, where null means unreachable; `battleReady(s, pid) -> ship[]`), `game.js` (`H.epMove` charges the toll, sets `movedTurn` / `tollTurn`; `H.epFight`), i18n, tests.

**The toll rule:** 0 when there's no pirate, the ship's owner is the pirate owner, or `ship.tollTurn === s.turn`. Also 0 when neither the start edge nor the target is a pirate route and `reachable(..., avoid=routes)` contains the target. Otherwise 1. `H.epMove` fails with `'No tienes oro para pagar al pirata.'` when the toll is 1 and gold is 0. Otherwise it pays, logs `msg('🏴‍☠️ @{p} paga 1 de oro al pirata.', …)`, sets `tollTurn`, and uses the cost from the free path when there is one.

**`epFight {pid}`:** allowed in phase `epMove`, current player, with a pirate on the board whose owner is not the player, and `fought !== s.turn`. Rolls `1 + randInt(s.rng, 6)` per `battleReady` ship (ships with `movedTurn !== s.turn`, not stopped, and an end vertex whose `sea` includes the pirate hex). It fails when there's no battle-ready ship. Pushes fx `{kind:'epFight', pid, dice}`. Win → `pirateBack = 'epMove'`, `phase = 'epPirate'`, and the old pirate is removed (`pirate = null`). Logs the result either way.

- [ ] RED tests:
  - `'E&P pirata: peaje'`: a pirate hex between the ship and its target with no detour → move charges 1 gold and sets `tollTurn`. A second move by the same ship this turn is free.
  - `'E&P pirata: rodeo gratis'`: a detour exists → no charge.
  - `'E&P pirata: sin oro no pasa'`: gold 0 → fails, the ship stays.
  - `'E&P pirata: el dueño no paga'`.
  - `'E&P pirata: echar al pirata'`: a battle-ready ship, with the RNG forced to roll a 6 (seed search) → phase `epPirate`, `pirateBack` is `epMove`; placing → back to `epMove`. Second `epFight` in the same turn fails. A ship that moved can't fight.
- [ ] Implement, run the suite, check the fingerprint is SAME, commit.

### Task 4: Bots, minimal UI, sim

- **Bot:**
  - In phase `epPirate`, choose the hex that maximises Σ over victims of (VP + cards), minus own ships on its routes; pick the victim with the most VP.
  - In `epMoveAction`: filter targets and steps by `moveToll !== null && (toll === 0 || gold ≥ 1)`. Prefer toll-free steps.
  - Before moving, if `battleReady` isn't empty and the pirate isn't its own, `epFight` (once per turn).
- **UI:**
  - `epInteraction` in phase `epPirate` → `mk('pirate', pirateHexes, hex => victims>1 ? chooseVictim : dispatch)`. Pass `chooseVictim` from gameView.
  - `epMoveBar`: an `ep-fight` button when `battleReady` is non-empty, the pirate isn't yours and you haven't fought this turn. The text shows "🏴‍☠️ peaje 1 de oro" when the selected ship would pay.
  - 2D: draw the pirate with `drawPirate(S, U, {sea, pirate: hex})`.
  - `pendingActors` covers `epPirate`; `fallbackAction` places on the first legal hex.
  - `epBanner` text in `epPirate`.
- **Sim invariants:** at most one pirate, on a legal-type sea hex; gold ≥ 0. Run `node tests/sim.mjs 300`: Pirate Lairs games all end.
- [ ] Rules test `'E&P pirata: bots 60 rondas'` (2–4 bots × seeds 1–5: no illegal action; at least one game places a pirate).
- [ ] Headless: a forced 7 → click a sea hotspot → the pirate is drawn; no page errors.
- [ ] Full suite, fingerprint SAME, commit, update the spec status.
