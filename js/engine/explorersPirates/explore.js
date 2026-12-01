import { DISCOVER_SEA_GOLD, DISCOVER_GOLD_FIELD } from './rules.js';
import { addLair } from './lairs.js';
import { rollForHaul } from './fish.js';
import { randInt } from '../rng.js';
import { EP_SCENARIOS, epFlag } from './scenarios.js';

// Explorers & Pirates: the unexplored areas. Their hexes start face down and are turned
// over by ships (discovery comes with the ship rules). Only used when the expansion is on.

// Sets up s.explorers and hides every face-down hex (land and sea).
export function initExplorers(s) {
  s.explorers = { scenario: s.board.explorers.scenario, buys: null, waiting: {} }; // buys: gold purchases this turn (Rivers.goldBox); waiting: harbor vertex -> pid of a settler waiting there
  for (const p of s.players) p.gold = EP_SCENARIOS[s.explorers.scenario].startGold || 0;
  if (epFlag(s, 'lairs')) {
    s.explorers.lairs = {}; // Pirate Lairs: tile id -> { crews, captured, left }
    s.explorers.missions = { lairs: {} }; // mission track: pid -> steps (missions.js)
    s.explorers.missionLead = { lairs: null };
  }
  if (epFlag(s, 'fish')) {
    // Fish for Catan: the fish mission track and the Council of Catan with its two harbors (the two
    // corners on its west side, facing the start island)
    s.explorers.missions.fish = {};
    s.explorers.missionLead.fish = null;
    const C = s.board.sea.find(t => t.council);
    const corners = s.board.vertices.map((v, i) => i).filter(i => (s.board.vertices[i].sea || []).includes(C.id));
    const harbors = corners.sort((a, b) => s.board.vertices[a].x - s.board.vertices[b].x || a - b).slice(0, 2);
    s.explorers.council = { hex: C.id, harbors };
    s.explorers.hauls = {}; // shoal sea id -> true while a fish haul lies there
    rollForHaul(s, 1 + randInt(s.rng, 6)); // the opening roll (usually no shoal is discovered yet)
  }
  if (epFlag(s, 'crews')) {
    s.explorers.basins = {}; // harbor vertex -> crews waiting there (crews.js)
    s.explorers.pirate = null; // { owner, hex } once someone places their pirate ship (pirateShip.js)
  }
  for (const t of s.board.tiles) if (t.fog) t.revealed = t.numRevealed = false;
  for (const t of s.board.sea) if (t.fog) t.revealed = false;
}

// A ship arrived on edge e: every face-down hex touching it turns over. Land shows its number
// and pays 1 card of its type (if the bank has one); sea pays 2 gold; a gold field (Pirate Lairs)
// pays 2 gold and gets a pirate lair. Returns what was found.
export function discover(s, pid, e, give) {
  const bd = s.board, E = bd.edges[e], p = s.players[pid];
  const found = [];
  for (const h of E.hexes) {
    const t = bd.tiles[h];
    if (!t.fog || t.revealed) continue;
    if (t.res === 'gold' && s.explorers.lairs) {
      // Pirate Lairs: a gold field hides a pirate lair; its number stays hidden until it's captured
      t.revealed = true;
      p.gold += DISCOVER_GOLD_FIELD;
      addLair(s, h);
      found.push({ tile: h, res: 'gold', gold: DISCOVER_GOLD_FIELD, lair: true, got: false });
      continue;
    }
    t.revealed = t.numRevealed = true;
    const got = t.res !== 'desert' && s.bank[t.res] > 0;
    if (got) give(pid, t.res, 1);
    found.push({ tile: h, res: t.res, got });
  }
  for (const id of E.sea || []) {
    const t = bd.sea[id];
    if (!t.fog || t.revealed) continue;
    t.revealed = true;
    p.gold += DISCOVER_SEA_GOLD;
    found.push({ sea: id, gold: DISCOVER_SEA_GOLD });
  }
  return found;
}
