// Explorers & Pirates maps (Claude's own designs, balanced by bot games — not the boxed maps).
// Only used when config.expansions.explorersPirates is on.
//
// Layout legend (one character per hex, "odd-r" rows like the Seafarers layouts):
//   .            open sea
//   W B S H O D  starting island: wood / brick / sheep / wheat / ore / desert (fixed)
//   1 / 2        a face-down slot of the north / south unexplored area, filled from that
//                area's shuffled stack (land, gold field or sea); land also draws from the area's number stack
import { shuffle } from '../rng.js';
import { layoutToAxial } from '../seafarers/scenarios.js';

export const EP_MAPS = {
  landHo: {
    layout: [
      '.............',
      '..WS....111..',
      '.HOBW...1111.',
      '..SDWH...111.',
      '.BHOS........',
      '.........222.',
      '........2222.',
      '.........222.',
      '.............',
    ],
    // reading order over the starting island's non-desert hexes (no 6/8 neighbours)
    startNums: [9, 4, 10, 5, 8, 3, 11, 6, 9, 3, 12, 5, 10],
    areas: {
      north: {
        slot: '1',
        tiles: ['wood', 'wood', 'brick', 'sheep', 'sheep', 'wheat', 'wheat', 'ore', 'sea', 'sea'],
        nums: [3, 4, 5, 6, 8, 9, 10, 11],
      },
      south: {
        slot: '2',
        tiles: ['wood', 'brick', 'brick', 'sheep', 'wheat', 'wheat', 'ore', 'ore', 'sea', 'sea'],
        nums: [2, 4, 5, 6, 8, 9, 10, 12],
      },
    },
    // fixed start positions (vertex coordinates in hex units): a settlement with its road
    // (`road` = the far end) and a harbor settlement whose ship starts on the water next to it.
    // Seats 0-3 are for 3-4 players, seats 4-5 for 2 players. Chosen by bot simulation
    // (Nov 2026): every seat wins within about ±7 points of a fair share.
    starts: [
      { settlement: { x: -6.06, y: -0.5 }, road: { x: -5.2, y: -1 }, harbor: { x: -2.6, y: -2.5 } }, // pips 14, ship 7 edges from the nearest face-down hex
      { settlement: { x: -7.79, y: -2.5 }, road: { x: -7.79, y: -3.5 }, harbor: { x: -2.6, y: -0.5 } }, // pips 15, ship 7 edges from the nearest face-down hex
      { settlement: { x: -4.33, y: -3.5 }, road: { x: -5.2, y: -4 }, harbor: { x: -0.87, y: -0.5 } }, // pips 14, ship 5 edges from the nearest face-down hex
      { settlement: { x: -6.06, y: -2.5 }, road: { x: -6.06, y: -3.5 }, harbor: { x: -0.87, y: -2.5 } }, // pips 15, ship 5 edges from the nearest face-down hex
      { settlement: { x: -5.2, y: -2 }, road: { x: -6.06, y: -2.5 }, harbor: { x: -1.73, y: -2 } }, // pips 16, ship 6 edges from the nearest face-down hex
      { settlement: { x: -5.2, y: -4 }, road: { x: -6.06, y: -3.5 }, harbor: { x: -0.87, y: -0.5 } }, // pips 16, ship 5 edges from the nearest face-down hex
    ],
    seatsFor: { 2: [4, 5], 3: [1, 2, 3], 4: [0, 1, 2, 3] },
  },
};

// Pirate Lairs: the Land Ho! starting island and start seats (kept so the starts stay balanced),
// with bigger unexplored areas holding 3 gold fields each (the pirate lairs). 15 columns: one
// extra sea column on each side, so the areas keep a sea border and the board centre (and with
// it every start coordinate) stays where it is on the 13-column Land Ho! map.
EP_MAPS.pirateLairs = {
  layout: [
    '...............',
    '...WS....1111..',
    '..HOBW...1111..',
    '...SDWH...1111.',
    '..BHOS.........',
    '..........2222.',
    '.........2222..',
    '.........2222..',
    '...............',
  ],
  startNums: EP_MAPS.landHo.startNums,
  areas: {
    north: {
      slot: '1',
      tiles: ['wood', 'wood', 'brick', 'sheep', 'wheat', 'wheat', 'ore', 'gold', 'gold', 'gold', 'sea', 'sea'],
      nums: [3, 4, 5, 6, 8, 9, 10, 11, 5, 9],
    },
    south: {
      slot: '2',
      tiles: ['wood', 'brick', 'brick', 'sheep', 'sheep', 'wheat', 'ore', 'gold', 'gold', 'gold', 'sea', 'sea'],
      nums: [2, 4, 5, 6, 8, 9, 10, 12, 4, 10],
    },
  },
  starts: EP_MAPS.landHo.starts,
  // chosen by bot simulation on this map (2026-11-29): win rates per seat within a few points of even
  seatsFor: { 2: [5, 3], 3: [2, 0, 3], 4: [1, 2, 3, 0] },
};

// Fish for Catan: the Pirate Lairs island and seats; each area has 11 hexes (north: 3 lairs and
// 2 fish shoals, south: 2 lairs and 3 shoals, as in the rules); C = the Council of Catan, a sea
// hex in the open water east of the island
EP_MAPS.fishForCatan = {
  layout: [
    '...............',
    '...WS....1111..',
    '..HOBW...111...',
    '...SDWH...1111.',
    '..BHOS..C......',
    '..........2222.',
    '.........222...',
    '.........2222..',
    '...............',
  ],
  startNums: EP_MAPS.landHo.startNums,
  areas: {
    north: { slot: '1', tiles: ['wood', 'brick', 'sheep', 'wheat', 'ore', 'wheat', 'gold', 'gold', 'gold', 'fish', 'fish'], nums: [3, 4, 5, 6, 8, 9, 10, 11, 5] },
    south: { slot: '2', tiles: ['wood', 'brick', 'sheep', 'sheep', 'wheat', 'ore', 'gold', 'gold', 'fish', 'fish', 'fish'], nums: [2, 4, 6, 8, 9, 10, 12, 4] },
  },
  fishNums: [1, 2, 3, 4, 5, 6],
  starts: EP_MAPS.landHo.starts,
  // chosen by bot simulation on this map (2026-12-01); the first player gets a strong seat to offset
  // the turn-order edge of the later players
  seatsFor: { 2: [3, 5], 3: [3, 2, 0], 4: [2, 3, 1, 0] },
};

const FIXED = { W: 'wood', B: 'brick', S: 'sheep', H: 'wheat', O: 'ore', D: 'desert' };

// Turns a map into tiles: land { q, r, res, num, area, fog } and sea { q, r, fog, area }
// (area null for open sea). RNG draws: per area (north, then south) its contents, then its numbers.
export function buildEpMap(id, rng) {
  const map = EP_MAPS[id] || EP_MAPS.landHo;
  const toAxial = layoutToAxial(map.layout);
  const stacks = {};
  for (const [area, a] of Object.entries(map.areas))
    stacks[a.slot] = { area, tiles: shuffle(rng, [...a.tiles]), nums: shuffle(rng, [...a.nums]) };
  // Fish for Catan: the shoals' numbers (1-6, all different) are dealt from one shuffled set
  if (map.fishNums) {
    const pool = shuffle(rng, [...map.fishNums]);
    for (const st of Object.values(stacks)) st.fishNums = pool.splice(0, st.tiles.filter(k => k === 'fish').length);
  }
  const startNums = [...map.startNums];
  const land = [], sea = [];
  map.layout.forEach((line, row) => {
    [...line].forEach((ch, col) => {
      if (ch === ' ') return;
      const { q, r } = toAxial(row, col);
      if (ch === '.') return sea.push({ q, r, fog: false, area: null });
      if (FIXED[ch]) {
        const res = FIXED[ch];
        return land.push({ q, r, res, num: res === 'desert' ? null : startNums.shift(), area: 'start', fog: false });
      }
      if (ch === 'C') return sea.push({ q, r, fog: false, area: null, council: true }); // Fish for Catan: the Council of Catan
      const st = stacks[ch];
      const kind = st.tiles.shift();
      if (kind === 'sea') sea.push({ q, r, fog: true, area: st.area });
      else if (kind === 'fish') sea.push({ q, r, fog: true, area: st.area, fish: true, num: st.fishNums.shift() }); // a fish shoal (1-6)
      else land.push({ q, r, res: kind, num: st.nums.shift(), area: st.area, fog: true });
    });
  });
  return { land, sea };
}
