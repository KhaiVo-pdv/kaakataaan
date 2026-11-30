// Explorers & Pirates: the pirate ship (scenarios with crews). Each player owns one; only one is on
// the board: s.explorers.pirate = { owner, hex } (a sea hex id) or null. A 7 (or driving the pirate
// off) lets a player place theirs and rob an opponent with a ship on its routes. Ships whose move
// must touch those routes pay a toll of 1 gold (once per ship and turn); the pirate's owner never pays.
import { sailable, reachable } from './ships.js';

const discovered = t => !t.fog || t.revealed;

// sea hexes a player may put their pirate ship on
export function pirateHexes(s, pid) {
  const bd = s.board, P = s.explorers.pirate;
  const bad = new Set();
  for (const E of bd.edges) {
    if (!E.sea || !E.sea.length) continue;
    if (E.kind === 'frame' || E.hexes.some(h => bd.tiles[h].area === 'start')) for (const id of E.sea) bad.add(id);
  }
  return bd.sea.filter(t => discovered(t) && !t.council && !bad.has(t.id) && !(P && P.owner === pid && P.hex === t.id)).map(t => t.id); // not on the Council of Catan
}

// the water edges around a sea hex
export function pirateRoutes(s, hex) {
  const out = new Set();
  s.board.edges.forEach((E, e) => { if ((E.sea || []).includes(hex) && sailable(s.board, e)) out.add(e); });
  return out;
}

// opponents with a ship on the hex's routes
export function pirateVictims(s, pid, hex) {
  const R = pirateRoutes(s, hex);
  const out = new Set(s.epShips.filter(x => x.owner !== pid && R.has(x.edge) && !s.players[x.owner].retired).map(x => x.owner));
  return [...out].sort((a, b) => a - b);
}

// rob a random card, or 1 gold when the victim has no cards
export function robPirate(s, from, to, stealRandom) {
  if (stealRandom(s, from, to)) return 'card';
  if (s.players[from].gold > 0) {
    s.players[from].gold--;
    s.players[to].gold++;
    return 'gold';
  }
  return null;
}

// gold this move costs: 0 free, 1 toll, null = the ship can't get there
export function moveToll(s, ship, to, mp) {
  const all = reachable(s, ship, mp);
  if (!all.has(to)) return null;
  const P = s.explorers.pirate;
  if (!P || P.owner === ship.owner || ship.tollTurn === s.turn) return 0;
  const R = pirateRoutes(s, P.hex);
  if (R.has(ship.edge) || R.has(to)) return 1;
  return reachable(s, ship, mp, R).has(to) ? 0 : 1;
}

// the cost (movement points) of the move actually taken: the free route when the toll is 0
export function moveCost(s, ship, to, mp, toll) {
  const P = s.explorers.pirate;
  if (toll === 0 && P && P.owner !== ship.owner && ship.tollTurn !== s.turn) return reachable(s, ship, mp, pirateRoutes(s, P.hex)).get(to);
  return reachable(s, ship, mp).get(to);
}

// your ships that may fight the pirate: not moved this turn, not stopped, an end on the pirate hex
export function battleReady(s, pid, shipMp) {
  const P = s.explorers.pirate;
  if (!P || P.owner === pid) return [];
  const bd = s.board;
  return s.epShips.filter(x => {
    if (x.owner !== pid || x.movedTurn === s.turn) return false;
    if (shipMp) shipMp(s, x);
    if (x.stopped && x.turn === s.turn) return false;
    const E = bd.edges[x.edge];
    return [E.a, E.b].some(v => (bd.vertices[v].sea || []).includes(P.hex));
  }).sort((a, b) => a.id - b.id);
}
