// Explorers & Pirates: crews (scenarios with epFlag(s, 'crews'), e.g. Pirate Lairs).
// A crew travels only aboard its owner's ships. When not aboard it waits in the basin of one of
// its owner's harbor settlements: s.explorers.basins[harborVertex] = ['crew', ...].
// A harbor holds either 1 waiting settler (s.explorers.waiting) or up to BASIN_CAPACITY crews.
import { SHIP_CAPACITY, BASIN_CAPACITY } from './rules.js';

const harborsOf = (s, pid) => Object.keys(s.buildings).map(Number).filter(v => s.buildings[v].owner === pid && s.buildings[v].type === 'harbor').sort((a, b) => a - b);
const touches = (s, ship, v) => s.board.edges[ship.edge].a === v || s.board.edges[ship.edge].b === v;

export const basinOf = (s, v) => (s.explorers.basins && s.explorers.basins[v]) || [];

// free spots on a harbor's basin (a waiting settler fills it)
export const harborRoom = (s, v) => BASIN_CAPACITY - basinOf(s, v).length - (s.explorers.waiting[v] !== undefined ? BASIN_CAPACITY : 0);

export function addToBasin(s, v) {
  if (!s.explorers.basins) s.explorers.basins = {};
  (s.explorers.basins[v] = s.explorers.basins[v] || []).push('crew');
}

export function takeFromBasin(s, v) {
  const b = s.explorers.basins[v];
  b.pop();
  if (!b.length) delete s.explorers.basins[v];
}

// where a newly built crew goes: your ship next to your harbor with room, else a harbor with room
export function crewHome(s, pid) {
  const harbors = harborsOf(s, pid);
  const ship = s.epShips.filter(x => x.owner === pid && x.cargo.length < SHIP_CAPACITY).sort((a, b) => a.id - b.id).find(x => harbors.some(v => touches(s, x, v)));
  if (ship) return { ship };
  const harbor = harbors.find(v => harborRoom(s, v) > 0);
  return harbor !== undefined ? { harbor } : null;
}

// the harbor this ship can pick a crew up from (null if none)
export function crewLoadable(s, ship) {
  if (ship.cargo.length >= SHIP_CAPACITY) return null;
  const v = harborsOf(s, ship.owner).find(h => touches(s, ship, h) && basinOf(s, h).length);
  return v === undefined ? null : v;
}

// the harbor this ship can drop a crew off at (null if none)
export function crewUnloadable(s, ship) {
  if (!ship.cargo.includes('crew')) return null;
  const v = harborsOf(s, ship.owner).find(h => touches(s, ship, h) && harborRoom(s, h) > 0);
  return v === undefined ? null : v;
}
