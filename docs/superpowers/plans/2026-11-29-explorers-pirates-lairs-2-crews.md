# Explorers & Pirates — Pirate Lairs step 2 (crews) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In scenarios with crews (Pirate Lairs), players can build crews for 1 ore + 1 wool. A new crew boards a ship next to one of the player's harbors, or else goes into that harbor's basin. During ship movement, crews can be loaded onto and unloaded from a ship that touches one of the player's harbors. Minimal 2D and HUD support so this can be tried in the browser.

**Architecture:** A new `explorersPirates/crews.js` holds the harbor basin model. The settler-waiting map `s.explorers.waiting` is unchanged. Crews live in a new `s.explorers.basins[v] = ['crew', …]`, created only when `epFlag(s, 'crews')`. One room rule covers both: a harbor holds 1 settler OR up to 2 crews. Ship holds stay `ship.cargo` (2 items of any kind).

**Spec:** `docs/superpowers/specs/2026-11-28-pirate-lairs-design.md` (§5 Crew, §8 Khoang). Step 2 proposal approved by Khai 2026-11-29: crews only (not settlers) can be unloaded; bots don't build crews yet; 3D comes in step 5.

## Global Constraints

- Base, Seafarers and Land Ho! stay byte-identical: the fingerprint `/home/claude/scripts/fingerprint.mjs` diff is empty after every task. Re-create `before.txt` at the current HEAD first.
- Crew rules apply only when `epFlag(s, 'crews')`. A Land Ho! state never gains a `basins` key.
- `CREW_COST = { ore: 1, sheep: 1 }`. Capacity: ship 2 items (`SHIP_CAPACITY`); harbor basin `BASIN_CAPACITY = 2`, and a waiting settler fills it.
- Load and unload happen only in phase `epMove`, cost no movement points, and don't stop the ship. Crews never move between two ships directly.
- New strings use Spanish source text in `t()` / `msg()`, with vi/en entries. `node tools/i18n.mjs check` reports nothing missing.

## Review Focus

1. **A harbor with a waiting settler** must refuse crews, and a harbor holding crews must refuse a waiting settler (`settlerHome`). → tests in Task 2.
2. **A ship touching two of the player's harbors at once** (its two ends): load and unload pick a harbor deterministically, and a harbor that is full or empty is skipped. → test in Task 3.
3. **Loading a crew after the ship has moved, or after it has stopped**, is still allowed (no movement cost) and leaves `mpLeft` unchanged. → test in Task 3.
4. **Old Pirate Lairs saves from step 1** (no `basins`): building a crew and computing room must not throw (create `basins` lazily). → test in Task 2.
5. **Fog / online:** `viewFor` keeps `basins` and crew cargo (public pieces), and is unchanged for Land Ho!. → assertion in Task 3.

---

### Task 1: Baseline fingerprint at HEAD (not committed)
- [ ] Run `node /home/claude/scripts/fingerprint.mjs $PWD > /home/claude/scripts/before.txt`, then run it again and diff. Expected: 70 lines, empty diff.

### Task 2: Crew model + building a crew

**Files:** Create `js/engine/explorersPirates/crews.js`. Modify `rules.js` (`CREW_COST`, `BASIN_CAPACITY`), `explore.js` (`initExplorers`: `basins = {}` when `epFlag(s,'crews')`), `settlers.js` (`settlerHome` skips harbors with crews), `game.js` (`build {what:'epCrew'}`; add it to the no-longest-road list), i18n. Tests go in `tests/rules.mjs`.

**Interfaces (Produces):**
- `basinOf(s, v) -> string[]`: the crews stored on harbor `v`. Returns `[]` when missing.
- `harborRoom(s, v) -> number`: `BASIN_CAPACITY - crews - (waiting settler ? BASIN_CAPACITY : 0)`.
- `crewHome(s, pid) -> {ship} | {harbor} | null`: first an own ship touching an own harbor with `cargo.length < SHIP_CAPACITY`, else an own harbor with `harborRoom > 0`. Lowest ship id first, then lowest harbor vertex.
- `addToBasin(s, v)`: creates `s.explorers.basins` lazily.
- Action `{ type:'build', pid, what:'epCrew' }`: main phase. It fails when the scenario has no crews (`'Construcción desconocida.'`), when `crewsLeft <= 0` (`'No te quedan tripulaciones.'`), when there is no home (`'No hay sitio: hace falta un barco junto a tu poblado portuario o sitio en el puerto.'`), or when the player can't afford it. On success it pays, does `crewsLeft--`, places the crew, and logs `msg('🪖 @{p} forma una tripulación.', { p })`.

- [ ] **Tests (RED first):**
  - `'E&P tripulación: se construye en el barco del puerto'`: the start ship is next to the start harbor and carries 1 settler. One build → `cargo` deep-equals `['settler','crew']`, `crewsLeft` 8, ore and sheep −1. A second build goes to the basin → `basinOf(s, harbor)` is `['crew']`. A third → `['crew','crew']`. A fourth fails with "No hay sitio" and charges nothing.
  - `'E&P tripulación: puerto con colono esperando'`: set `s.explorers.waiting[h] = 0` and fill the ship → `crewHome` is null. Then clear `waiting` and add 1 crew → `settlerHome(s,0)` returns no `{harbor:h}`.
  - `'E&P tripulación: no en Tierra a la vista'`: build `epCrew` in a landHo game fails, and `s.explorers.basins === undefined`.
  - `'E&P tripulación: partida guardada sin basins'`: `delete s.explorers.basins` → building still works and creates it.
  - `'E&P tripulación: sin tripulaciones en reserva'`: `crewsLeft = 0` → fails.
- [ ] Implement the code, run `node tests/rules.mjs` (all pass) and the i18n check, check the fingerprint is SAME, and commit `E&P Pirate Lairs: build crews onto a harbor ship or into the harbor basin`.

### Task 3: Load / unload crews

**Files:** Modify `crews.js`, `game.js` (`H.epLoad` takes `a.what` = `'crew'`; the default stays `'settler'`; new `H.epUnload`), i18n. Tests go in `tests/rules.mjs`.

**Interfaces (Produces):**
- `crewLoadable(s, ship) -> v | null`: an own harbor touching the ship with ≥1 crew, while the ship has room. Lowest vertex first.
- `crewUnloadable(s, ship) -> v | null`: the ship carries a crew and touches an own harbor with `harborRoom > 0`. Lowest vertex first.
- `{ type:'epLoad', pid, ship, what:'crew' }` moves 1 crew harbor → ship. Fails with `'No hay ninguna tripulación que recoger aquí.'`
- `{ type:'epUnload', pid, ship }` moves 1 crew ship → harbor. Fails with `'No puedes dejar la tripulación aquí.'`. Both go through `epShipOf` (phase `epMove`) and don't touch `mpLeft`, `stopped` or `boosted`.

- [ ] **Tests (RED first):**
  - `'E&P tripulación: cargar y descargar'`: put 2 crews in the basin and enter `epMove`. Load → ship has a crew, basin has 1, `mpLeft` unchanged. Unload → back to 2. Load twice with a settler aboard → the second load fails (ship full).
  - `'E&P tripulación: cargar tras moverse o parado'`: move the ship one step and come back, then load → ok. Set `stopped = true` → load is still ok.
  - `'E&P tripulación: dos puertos en los extremos'`: a ship whose ends are both own harbors. Load takes from the lower vertex when it has crews, otherwise from the other. Unload goes to the lower vertex unless it's full.
  - `'E&P tripulación: lejos del puerto'`: a ship not touching a harbor → load and unload both fail.
  - `'E&P tripulación: niebla'`: with `modes.fog`, `viewFor(s,1).explorers.basins` deep-equals `s.explorers.basins`, and the ship cargo is visible.
- [ ] Implement the code, run the tests and the i18n check, check the fingerprint is SAME, and commit `E&P Pirate Lairs: load and unload crews at your harbors`.

### Task 4: 2D + HUD (minimal) + sim invariants

**Files:** Modify `js/ui/explorersUI.js` (button `ep-crew` next to `ep-settler`; buttons `ep-load-crew` / `ep-unload-crew` in the move bar; `🪖 crewsLeft` in `epStats` when it's defined; `epDescribe` lines), `js/ui/explorers2d.js` (a 🪖×n marker on ships and harbor basins), `js/ui/board3d.js` cache key (add `basins` so the 3D view refreshes later; no drawing yet), `tests/sim.mjs` (invariants), i18n.

- [ ] Add sim invariants for games with `s.explorers.basins`:
  - every ship has `cargo.length ≤ 2`;
  - every basin holds ≤ 2 crews, and none sits on a harbor with a waiting settler;
  - per player, `crewsLeft` + crews on ships + crews in basins = 9;
  - a basin key is always an own harbor of the crew's owner (basins hold the owner's crews: an owner field is not needed because only the harbor's owner can place there).
  Run `node tests/sim.mjs 300`. Expected: no errors (bots don't build crews; the invariants hold trivially, and a forced test covers them).
- [ ] Add a rules test `'E&P tripulación: invariantes con jugadas al azar'`: in a Pirate Lairs game, give every player plenty of ore and sheep, then for 30 rounds run the bots, but on each of their turns first try `epCrew`, and during `epMove` randomly try `epLoad crew` / `epUnload`. Then check the same invariants.
- [ ] Headless 2D check: start a Pirate Lairs game, give player 0 ore and sheep through `App`, click `ep-crew` twice, and see 🪖 on the ship and on the harbor. No console errors except the 3D CDN ones.
- [ ] Run the full suite: `node tests/rules.mjs && node tests/sim.mjs 300 && node tools/i18n.mjs check`, fingerprint SAME. Commit `E&P Pirate Lairs: crew buttons and markers`. Update the spec's status (Project + repo).
