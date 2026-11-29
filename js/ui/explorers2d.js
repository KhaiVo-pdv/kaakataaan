// Explorers & Pirates: ships on the 2D board (temporary look until the graphics pass).
import { shipShape, drawPirate } from './seafarers2d.js';
import { shipPose } from './seafarersPose.js';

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
    const nCrew = ship.cargo.filter(c => c === 'crew').length;
    const label = (ship.cargo.includes('settler') ? '👤' : '') + (nCrew ? '🪖' + (nCrew > 1 ? '×' + nCrew : '') : '');
    if (label) g.append(S('text', { x: p.x * U + 10, y: p.z * U - 8, 'font-size': 11, class: 'ep-cargo' }, label));
  }
  // settlers waiting on a harbor settlement
  for (const v in (st.explorers && st.explorers.waiting) || {}) {
    const V = st.board.vertices[v];
    g.append(S('text', { x: V.x * U - 18, y: V.y * U - 8, 'font-size': 12, class: 'ep-waiting' }, '👤'));
  }
  // the pirate ship (scenarios with crews): drawn like the Seafarers pirate
  if (st.explorers && st.explorers.pirate) {
    const pg = drawPirate(S, U, { sea: st.board.sea, pirate: st.explorers.pirate.hex });
    pg.setAttribute('data-pirate-owner', st.explorers.pirate.owner);
    g.append(pg);
  }
  // crews waiting in a harbor basin (scenarios with crews)
  for (const v in (st.explorers && st.explorers.basins) || {}) {
    const V = st.board.vertices[v], n = st.explorers.basins[v].length;
    g.append(S('text', { x: V.x * U - 22, y: V.y * U - 8, 'font-size': 12, class: 'ep-basin' }, '🪖' + (n > 1 ? '×' + n : '')));
  }
  return { g, keys };
}
