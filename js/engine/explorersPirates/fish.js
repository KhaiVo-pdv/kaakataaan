// Explorers & Pirates, Fish for Catan: fish shoals (sea hexes with fish:true and a number 1-6),
// fish hauls on them (s.explorers.hauls[seaId] = true, at most FISH_HAULS on the board) and the
// Council of Catan where ships deliver them (s.explorers.council = { hex, harbors }).
import { FISH_HAULS } from './rules.js';

const discovered = t => !t.fog || t.revealed;

// shoals a haul may be put on for this die number: discovered, number matches, no haul, no pirate,
// and a haul still left in the supply
export function fishSpots(s, n) {
  const H = s.explorers.hauls || {};
  if (fishSupply(s) <= 0) return [];
  const P = s.explorers.pirate;
  return s.board.sea.filter(t => t.fish && discovered(t) && t.num === n && !H[t.id] && !(P && P.hex === t.id)).map(t => t.id);
}

// roll for a haul: puts it on the matching shoal (there's at most one per number); returns the shoal or null
export function rollForHaul(s, die) {
  const spot = fishSpots(s, die)[0];
  if (spot === undefined) return null;
  s.explorers.hauls[spot] = true;
  return spot;
}

// hauls left in the supply: all of them minus those on shoals and those carried by ships
export const fishSupply = s => FISH_HAULS - Object.keys(s.explorers.hauls || {}).length - (s.epShips || []).reduce((n, x) => n + x.cargo.filter(c => c === 'fish').length, 0); // (no ships yet at the opening roll)

const ends = (s, ship) => [s.board.edges[ship.edge].a, s.board.edges[ship.edge].b];

// the shoal with a haul an empty ship can take (one of its ends on the shoal), or null
export function catchSpot(s, ship) {
  if (ship.cargo.length) return null;
  const H = s.explorers.hauls || {};
  for (const v of ends(s, ship)) for (const id of s.board.vertices[v].sea || []) if (H[id]) return id;
  return null;
}

// a ship with fish whose end is a harbor of the Council of Catan
export const canDeliver = (s, ship) => ship.cargo.includes('fish') && !!s.explorers.council && ends(s, ship).some(v => s.explorers.council.harbors.includes(v));
