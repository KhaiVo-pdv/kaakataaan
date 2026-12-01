// Explorers & Pirates: ships on the 2D board (temporary look until the graphics pass).
import { shipShape, drawPirate } from './seafarers2d.js';
import { shipPose } from './seafarersPose.js';

// what a ship carries, as a short label: 🐟 fish, 👤 settler, 🪖 / 🪖×2 crews (also used by the 3D board)
export function cargoLabel(cargo) {
  const crews = cargo.filter(c => c === 'crew').length;
  return (cargo.includes('fish') ? '🐟' : '') + (cargo.includes('settler') ? '👤' : '') + (crews ? '🪖' + (crews > 1 ? '×' + crews : '') : '');
}

// where a ship sits: the edge's spot, the second ship on the same edge a little aside
export function epShipSpot(bd, ships, ship) {
  const p = shipPose(bd, ship.edge);
  const same = ships.filter(x => x.edge === ship.edge);
  if (same.length > 1 && same[1] === ship) {
    const E = bd.edges[ship.edge], a = bd.vertices[E.a], b = bd.vertices[E.b];
    const dx = b.x - a.x, dz = b.y - a.y, len = Math.hypot(dx, dz) || 1;
    return { ...p, x: p.x + (-dz / len) * 0.28, z: p.z + (dx / len) * 0.28 };
  }
  return p;
}

export function drawEpShips(S, U, st, prevPieces) {
  const g = S('g', { class: 'ships ep-ships' });
  const keys = [];
  for (const ship of st.epShips || []) {
    const p = epShipSpot(st.board, st.epShips, ship);
    const color = st.players[ship.owner].color;
    const key = 'eps' + ship.id + ':' + ship.edge;
    keys.push(key);
    const isNew = prevPieces.size && !prevPieces.has(key);
    const sh = shipShape(S, color, '#1a1c2c');
    sh.setAttribute('class', 'piece ship ep-ship' + (isNew ? ' new' : ''));
    sh.setAttribute('transform', `translate(${p.x * U},${p.z * U}) scale(1.5)`);
    sh.setAttribute('filter', 'url(#shadow)');
    sh.setAttribute('data-ship', ship.id);
    g.append(sh);
    const label = cargoLabel(ship.cargo);
    if (label) g.append(S('text', { x: p.x * U + 10, y: p.z * U - 8, 'font-size': 11, class: 'ep-cargo nopx' }, label));
  }
  // settlers waiting on a harbor settlement
  for (const v in (st.explorers && st.explorers.waiting) || {}) {
    const V = st.board.vertices[v];
    g.append(S('text', { x: V.x * U - 18, y: V.y * U - 8, 'font-size': 12, class: 'ep-waiting nopx' }, '👤'));
  }
  // (labels carry .nopx: the pixel-emoji pass would turn their emoji into <img>, which SVG text can't show)
  // pirate lairs: a black flag on the gold field with the crews landed so far (Pirate Lairs)
  for (const h in (st.explorers && st.explorers.lairs) || {}) {
    const L = st.explorers.lairs[h], t = st.board.tiles[h];
    if (!t) continue;
    const x = t.x * U, y = t.y * U;
    if (!L.captured) {
      // a black flag above the number token, the crews landed so far on a dark pill below it
      const fl = S('g', { class: 'ep-lair', 'data-lair': h, filter: 'url(#shadow)' });
      const f = S('g', { transform: `translate(${x + 0.42 * U},${y - 0.3 * U}) scale(${U / 40})` });
      f.append(S('line', { x1: -8, y1: 10, x2: -8, y2: -16, stroke: '#3b2a1c', 'stroke-width': 2.5 }));
      f.append(S('path', { d: 'M-7,-16 L14,-11 L-7,-5 Z', fill: '#111114', stroke: '#000', 'stroke-width': 1 }));
      f.append(S('circle', { cx: -1, cy: -11, r: 2.4, fill: '#f2efe6' }));
      fl.append(f);
      fl.append(S('rect', { x: x - 0.36 * U, y: y + 0.47 * U, width: 0.72 * U, height: 0.3 * U, rx: 0.15 * U, fill: '#111114', stroke: '#f2efe6', 'stroke-width': 2 }));
      fl.append(S('text', { x, y: y + 0.69 * U, 'font-size': 0.22 * U, 'font-weight': 700, 'text-anchor': 'middle', class: 'ep-lair-count nopx', fill: '#f2efe6' }, `🏴‍☠️${L.crews.length}/3`));
      g.append(fl);
    } else if ((L.left || []).length) {
      g.append(S('text', { x, y: y + 26, 'font-size': 12, 'text-anchor': 'middle', class: 'ep-lair-left nopx' }, '🪖' + (L.left.length > 1 ? '×' + L.left.length : '')));
    }
  }
  // Fish for Catan: a fish haul on a shoal
  for (const id in (st.explorers && st.explorers.hauls) || {}) {
    const t = st.board.sea[id];
    if (t) g.append(S('text', { x: t.x * U, y: t.y * U + 6, 'font-size': 0.42 * U, 'text-anchor': 'middle', class: 'ep-haul nopx' }, '🐟'));
  }
  // the pirate ship (scenarios with crews): drawn like the Seafarers pirate
  if (st.explorers && st.explorers.pirate) {
    const pg = drawPirate(S, U, { sea: st.board.sea, pirate: st.explorers.pirate.hex });
    if (pg) {
      pg.setAttribute('data-pirate-owner', st.explorers.pirate.owner);
      g.append(pg);
    }
  }
  // crews waiting in a harbor basin (scenarios with crews)
  for (const v in (st.explorers && st.explorers.basins) || {}) {
    const V = st.board.vertices[v], n = st.explorers.basins[v].length;
    g.append(S('text', { x: V.x * U - 22, y: V.y * U - 8, 'font-size': 12, class: 'ep-basin nopx' }, '🪖' + (n > 1 ? '×' + n : '')));
  }
  return { g, keys };
}
