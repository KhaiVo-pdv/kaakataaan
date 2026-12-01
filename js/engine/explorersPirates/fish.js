// Explorers & Pirates, Fish for Catan: fish shoals (sea hexes with fish:true and a number 1-6),
// fish hauls on them (s.explorers.hauls[seaId] = true, at most FISH_HAULS on the board) and the
// Council of Catan where ships deliver them (s.explorers.council = { hex, harbors }).
import { FISH_HAULS } from './rules.js';

const discovered = t => !t.fog || t.revealed;

// shoals a haul may be put on for this die number: discovered, number matches, no haul, no pirate,
// and a haul still left in the supply
export function fishSpots(s, n) {
  const H = s.explorers.hauls || {};
  if (Object.keys(H).length >= FISH_HAULS) return [];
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
