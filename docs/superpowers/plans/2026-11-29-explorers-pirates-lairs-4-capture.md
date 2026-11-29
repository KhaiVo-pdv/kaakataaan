# Explorers & Pirates — Pirate Lairs step 4 (lairs, mission track, VP, balance) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** Crews carried to pirate lairs capture them:
- 3 crews = captured.
- Each contributor gets 2 gold and +1 mission step; the hero gets +1 more.
- Each contributor loses 1 crew to their supply. Leftover crews wait at the lair for pickup.
- The captured lair produces 2 gold per adjacent building.
- Mission steps give VP: ⌊pos/2⌋, plus a +1 leader card.
- Bots play it. The map and VP are balanced by simulation.

**Spec:** `docs/superpowers/specs/2026-11-28-pirate-lairs-design.md` §5 "Hang cướp biển", "Thanh nhiệm vụ", §8. Step 4 proposal approved 2026-11-29. Its rulings: a lost crew goes back to the supply; capture resolves when the current player's turn ends; the VP rule may change after balancing.

## Global Constraints
- Base, Seafarers and Land Ho! stay byte-identical (fingerprint). Everything is gated by `s.explorers.lairs` / `missions`.
- `epLair {ship, hex?}`: allowed in phase `epMove`. Moves 1 crew from the ship onto an uncaptured lair touching one of the ship's end vertices. At most 3 crews per lair. Free.
- Capture at `endTurn` for every lair with 3 crews:
  - Contributors are listed from the current player, clockwise.
  - Hero roll: d6 + own crews there. Ties go to more crews, then a reroll among the tied.
  - Lost crews: `crewsLeft++`.
  - Leftover crews go to `L.left` (list of pids).
  - The lair's number is revealed.
  - Then `checkWin`.
- `epLoad {what:'crew'}` takes from a harbor basin first, else from own leftover crews at a captured lair the ship touches.
- A captured gold field: each adjacent settlement or harbor owner gets +2 `p.gold` when its number is rolled. That counts as a harvest for the no-harvest gold.
- `missions.js`: `s.explorers.missions = { lairs: { [pid]: pos } }`, `missionLead = { lairs: pid|null }`. `missionVP` = `⌊pos/2⌋ + (lead ? 1 : 0)`. The leader changes only when someone passes them strictly.

## Review Focus
1. Two lairs reaching 3 crews in the same turn: both resolve.
2. A hero tie whose reroll ties again: no infinite loop (cap, then lowest seat order).
3. A contributor reaching 12 VP on someone else's turn: the win waits for their own turn (existing `checkWin` rule).
4. Fog: `viewFor` keeps lair crews and the mission track. The number stays hidden until capture.
5. A retired player's crews on a lair: they don't block capture and get no rewards.

## Tasks
1. Baseline fingerprint.
2. Engine:
   - `lairs.js`: `lairSpots`, `captureReady`, `resolveCapture`, `lairPickup`.
   - `missions.js`.
   - `game.js`: `H.epLair`, endTurn capture, `epLoad` from a lair, production gold, VP.
   - Tests: placing, capture with one / several players, hero tie, crew accounting, gold production, VP and leader, two lairs at once, retired player.
3. Bots: build crews when an active lair is known and room exists, carry them to lairs, `epLair`, pick up leftovers. 60-round bot test, sim invariant (crew total now also counts crews on lairs).
4. Minimal UI (`ep-lair` / pickup buttons, 🏴‍☠️ mission stat, capture toast). Balance: a script runs N bot games per player count and reports rounds, winner VP, mission VP and seat win rates. Tune the map/VP to hit 12–16 rounds, 3–5 mission VP for winners and even seats. Then the full suite and fingerprint.
