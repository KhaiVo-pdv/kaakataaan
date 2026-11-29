// Explorers & Pirates, Pirate Lairs mission: the gold fields of the unexplored areas hide
// pirate lairs. Discovering one puts a lair on it; until crews capture it (step 4) nothing
// may be built on its corners or edges and it produces nothing.
// State: s.explorers.lairs[tileId] = { crews: [pid...], captured, left: [pid...] }. Only with epFlag(s, 'lairs').
import { LAIR_MAX_CREWS, CAPTURE_GOLD } from './rules.js';

export function addLair(s, tileId) {
  s.explorers.lairs[tileId] = { crews: [], captured: false };
}

const active = (s, h) => {
  const L = s.explorers && s.explorers.lairs && s.explorers.lairs[h];
  return !!L && !L.captured;
};

// true when a tile is, or a vertex / edge touches, a tile with an uncaptured lair
export function lairBlocks(s, kind, id) {
  if (!s.explorers || !s.explorers.lairs) return false;
  if (kind === 'tile') return active(s, id);
  const bd = s.board;
  const x = kind === 'vertex' ? bd.vertices[id] : bd.edges[id];
  return !!x && x.hexes.some(h => active(s, h));
}

// uncaptured lairs with room that this ship (carrying a crew) touches with one of its ends
export function lairSpots(s, ship) {
  if (!s.explorers.lairs || !ship.cargo.includes('crew')) return [];
  const E = s.board.edges[ship.edge];
  const out = new Set();
  for (const v of [E.a, E.b]) for (const h of s.board.vertices[v].hexes) {
    const L = s.explorers.lairs[h];
    if (L && !L.captured && L.crews.length < LAIR_MAX_CREWS) out.add(h);
  }
  return [...out].sort((a, b) => a - b);
}

// a captured lair this ship touches where one of its owner's leftover crews waits (null if none)
export function lairPickup(s, ship) {
  if (!s.explorers.lairs) return null;
  const E = s.board.edges[ship.edge];
  for (const v of [E.a, E.b]) for (const h of s.board.vertices[v].hexes) {
    const L = s.explorers.lairs[h];
    if (L && L.captured && (L.left || []).includes(ship.owner)) return h;
  }
  return null;
}

export const captureReady = s => Object.keys(s.explorers.lairs || {}).map(Number).filter(h => !s.explorers.lairs[h].captured && s.explorers.lairs[h].crews.length >= LAIR_MAX_CREWS).sort((a, b) => a - b);

// resolve a full lair: every (active) contributor gets gold and a mission step, the hero one more,
// each loses one crew to their supply, leftovers wait at the lair. die() -> 1..6
export function resolveCapture(s, h, die, advance) {
  const L = s.explorers.lairs[h];
  const n = s.players.length;
  const count = pid => L.crews.filter(x => x === pid).length;
  const order = [];
  for (let i = 0; i < n; i++) {
    const pid = (s.current + i) % n;
    if (count(pid) && !s.players[pid].retired) order.push(pid);
  }
  for (const pid of order) {
    s.players[pid].gold += CAPTURE_GOLD;
    advance(s, pid, 1);
  }
  // the hero (only with 2+ attackers): die + own crews; ties -> more crews; still tied -> roll again
  // (capped at 10 rolls, then the first of them in turn order from the current player)
  let tied = order, rolls = {};
  for (let k = 0; k < 10 && tied.length > 1; k++) {
    rolls = Object.fromEntries(tied.map(pid => [pid, die() + count(pid)]));
    const top = Math.max(...tied.map(pid => rolls[pid]));
    tied = tied.filter(pid => rolls[pid] === top);
    const most = Math.max(...tied.map(count));
    tied = tied.filter(pid => count(pid) === most);
  }
  const hero = order.length > 1 && tied.length ? tied[0] : null; // a solo attacker gets no hero step
  if (hero !== null) advance(s, hero, 1);
  const left = [...L.crews];
  for (const pid of order) {
    left.splice(left.indexOf(pid), 1);
    s.players[pid].crewsLeft++;
  }
  // retired players' crews leave the game with them
  L.left = left.filter(pid => !s.players[pid].retired);
  L.crews = [];
  L.captured = true;
  s.board.tiles[h].numRevealed = true;
  return { hero, order, rolls };
}
