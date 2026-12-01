// Explorers & Pirates: action bar buttons, board picks and player stats (called from gameView.js).
import * as G from '../engine/game.js';
import { HARBOR_COST, SHIP_COST, BOOST_COST, BOOST_MP, SETTLER_COST, CREW_COST } from '../engine/explorersPirates/rules.js';
import * as Crews from '../engine/explorersPirates/crews.js';
import * as Pirate from '../engine/explorersPirates/pirateShip.js';
import * as Lairs from '../engine/explorersPirates/lairs.js';
import { cargoRoom } from '../engine/explorersPirates/rules.js';
import * as Fish from '../engine/explorersPirates/fish.js';
import { epFlag } from '../engine/explorersPirates/scenarios.js';
import * as Ships from '../engine/explorersPirates/ships.js';
import * as Settlers from '../engine/explorersPirates/settlers.js';
import { t } from '../i18n.js';

export const hasEP = st => !!st.explorers;
// a crew can board this ship or leave it at one of your harbors
const crewPickup = (st, x) => Crews.crewLoadable(st, x) !== null || (cargoRoom(x) > 0 && Lairs.lairPickup(st, x) !== null);
// Fish for Catan: this ship can take a haul or deliver its fish
const fishAction = (st, x) => !!st.explorers.hauls && (Fish.catchSpot(st, x) !== null || Fish.canDeliver(st, x));
const crewTransfer = (st, x) => epFlag(st, 'crews') && (crewPickup(st, x) || Crews.crewUnloadable(st, x) !== null || Lairs.lairSpots(st, x).length > 0);

// harbor settlement + gold buttons (empty outside Explorers & Pirates)
export function epButtons(st, v, ui, { h, rerender, costIcons, canAfford, openGold, dispatch }) {
  if (!hasEP(st)) return [];
  const p = st.players[v];
  const ok = p.harborsLeft > 0 && canAfford(p.res, HARBOR_COST) && G.legalHarbors(st, v).length > 0;
  return [
    h('button', {
      class: 'btn' + (ui.pick === 'harbor' ? ' active' : ''), disabled: !ok, 'data-testid': 'ep-harbor',
      title: t('{label} — cuesta {cost} (quedan {left})', { label: t('Poblado portuario'), cost: costIcons(HARBOR_COST), left: p.harborsLeft }),
      onclick: e => { e.stopPropagation(); ui.pick = ui.pick === 'harbor' ? null : 'harbor'; rerender(); },
    }, h('span', { class: 'bicon' }, '⚓'), h('span', null, t('Poblado portuario'), h('span', { class: 'cost' }, costIcons(HARBOR_COST)))),
    h('button', {
      class: 'btn' + (ui.pick === 'epShip' ? ' active' : ''), 'data-testid': 'ep-ship',
      disabled: !(p.shipsLeft > 0 && canAfford(p.res, SHIP_COST) && Ships.shipBuildEdges(st, v).length > 0),
      title: t('{label} — cuesta {cost} (quedan {left})', { label: t('Barco'), cost: costIcons(SHIP_COST), left: p.shipsLeft }),
      onclick: e => { e.stopPropagation(); ui.pick = ui.pick === 'epShip' ? null : 'epShip'; rerender(); },
    }, h('span', { class: 'bicon' }, '⛵'), h('span', null, t('Barco'), h('span', { class: 'cost' }, costIcons(SHIP_COST)))),
    h('button', {
      class: 'btn', 'data-testid': 'ep-settler',
      disabled: !(p.settlersLeft > 0 && p.settlementsLeft > 0 && canAfford(p.res, SETTLER_COST) && Settlers.settlerHome(st, v)),
      title: t('{label} — cuesta {cost} (quedan {left})', { label: t('Colono'), cost: costIcons(SETTLER_COST), left: p.settlersLeft }) + ' · ' + t('Sube a tu barco junto al poblado portuario, o espera en el puerto.'),
      onclick: () => dispatch({ type: 'build', pid: v, what: 'epSettler' }),
    }, h('span', { class: 'bicon' }, '👤'), h('span', null, t('Colono'), h('span', { class: 'cost' }, costIcons(SETTLER_COST)))),
    epFlag(st, 'crews') ? h('button', {
      class: 'btn', 'data-testid': 'ep-crew',
      disabled: !(p.crewsLeft > 0 && canAfford(p.res, CREW_COST) && Crews.crewHome(st, v)),
      title: t('{label} — cuesta {cost} (quedan {left})', { label: t('Tripulación'), cost: costIcons(CREW_COST), left: p.crewsLeft }) + ' · ' + t('Sube a tu barco junto al poblado portuario, o espera en el puerto.'),
      onclick: () => dispatch({ type: 'build', pid: v, what: 'epCrew' }),
    }, h('span', { class: 'bicon' }, '🪖'), h('span', null, t('Tripulación'), h('span', { class: 'cost' }, costIcons(CREW_COST)))) : '',
    h('button', {
      class: 'btn', 'data-testid': 'ep-sail', disabled: !st.epShips.some(x => x.owner === v),
      title: t('Pasa a mover tus barcos (después ya no puedes construir ni comerciar)'),
      onclick: () => { ui.pick = null; ui.epShip = null; dispatch({ type: 'epSail', pid: v }); },
    }, h('span', { class: 'bicon' }, '🧭'), h('span', null, t('Mover barcos'))),
    h('button', { class: 'btn', 'data-testid': 'gold-open', title: t('Compra recursos con oro o cambia recursos por oro'), onclick: openGold },
      h('span', { class: 'bicon' }, '🪙'), h('span', null, t('Oro'), h('span', { class: 'cost' }, String(p.gold)))),
  ];
}

// out-of-turn preview entry: [what, icon, label, room, cost]
export function epAfford(st, v) {
  if (!hasEP(st)) return [];
  const p = st.players[v];
  return [['harbor', '⚓', t('Poblado portuario'), p.harborsLeft > 0 && G.legalHarbors(st, v).length > 0, HARBOR_COST]];
}

// tapping one of your coastal settlements upgrades it (undefined = not ours to handle)
export function epInteraction(st, v, ui, { mk, dispatch, rerender, chooseVictim }) {
  if (!hasEP(st) || st.current !== v) return undefined;
  if (st.phase === 'epPirate') {
    // place your pirate ship on a highlighted sea hex, then (if several) pick who to rob
    return mk('pirate', Pirate.pirateHexes(st, v), hex => {
      const victims = Pirate.pirateVictims(G.viewFor(st, v), v, hex);
      if (victims.length > 1 && chooseVictim) chooseVictim(victims, victim => dispatch({ type: 'epPlacePirate', pid: v, hex, victim }));
      else dispatch({ type: 'epPlacePirate', pid: v, hex, victim: victims[0] });
    });
  }
  if (st.phase === 'epMove') {
    // tap one of your ships, then a highlighted edge (or, founding, a highlighted corner)
    const mine = st.epShips.filter(x => x.owner === v && (Ships.shipMp(st, x) > 0 || Settlers.foundSpots(st, x).length || Settlers.loadable(st, x) !== null || crewTransfer(st, x) || fishAction(st, x)));
    const sel = mine.find(x => x.id === ui.epShip);
    if (sel && ui.epFound && Settlers.foundSpots(st, sel).length) return mk('settlement', Settlers.foundSpots(st, sel), at => {
      ui.epFound = false;
      dispatch({ type: 'epFound', pid: v, ship: sel.id, at });
    });
    if (!sel) return mk('road', mine.map(x => x.edge), e => { ui.epShip = (mine.find(x => x.edge === e) || {}).id; rerender(); });
    const R = Ships.reachable(st, sel);
    const others = mine.filter(x => x !== sel).map(x => x.edge);
    return mk('road', [...R.keys(), ...others], e => {
      if (R.has(e)) { dispatch({ type: 'epMove', pid: v, ship: sel.id, to: e }); return; }
      ui.epShip = (mine.find(x => x.edge === e) || {}).id;
      rerender();
    });
  }
  if (st.phase !== 'main') return undefined;
  if (ui.pick === 'epShip') return mk('road', Ships.shipBuildEdges(st, v), at => {
    if (dispatch({ type: 'build', pid: v, what: 'epShip', at })) { ui.pick = null; rerender(); }
  });
  if (ui.pick !== 'harbor') return undefined;
  return mk('city', G.legalHarbors(st, v), at => {
    if (dispatch({ type: 'build', pid: v, what: 'harbor', at })) {
      ui.pick = null;
      rerender();
    }
  });
}

export function epStats(st, p, { h }) {
  if (!hasEP(st)) return [];
  const out = [h('span', { title: t('Oro') }, `🪙 ${p.gold}`), h('span', { title: t('Poblados portuarios que quedan') }, `⚓ ${p.harborsLeft}`)];
  if (p.crewsLeft !== undefined) out.push(h('span', { title: t('Tripulaciones en reserva') }, `🪖 ${p.crewsLeft}`));
  if (st.explorers.missions) out.push(h('span', { title: t('Casillas en el marcador de misión (puntos)') }, `🏴‍☠️ ${st.explorers.missions.lairs[p.id] || 0}${st.explorers.missionLead.lairs === p.id ? ' 👑' : ''}`));
  return out;
}

export function epDescribe(a) {
  if (!a) return null;
  if (a.type === 'build' && a.what === 'harbor') return t('⚓ Mejora un poblado de la costa a poblado portuario.');
  if (a.type === 'build' && a.what === 'epShip') return t('⛵ Construye un barco junto a tu poblado portuario.');
  if (a.type === 'epSail') return t('🧭 Pasa a mover tus barcos.');
  if (a.type === 'epMove') return t('⛵ Navega hacia las casillas boca abajo.');
  if (a.type === 'build' && a.what === 'epSettler') return t('👤 Prepara un colono.');
  if (a.type === 'build' && a.what === 'epCrew') return t('🪖 Forma una tripulación.');
  if (a.type === 'epLoad' && a.what === 'crew') return t('🪖 Sube una tripulación al barco.');
  if (a.type === 'epUnload') return t('🪖 Deja una tripulación en el puerto.');
  if (a.type === 'epPlacePirate') return t('🏴‍☠️ Pon tu barco pirata donde robe al líder.');
  if (a.type === 'epFight') return t('⚔️ Intenta echar al pirata.');
  if (a.type === 'epLair') return t('🏴‍☠️ Desembarca una tripulación en la guarida.');
  if (a.type === 'epFishRoll') return t('🎲 Tira por pescado.');
  if (a.type === 'epCatch') return t('🐟 Carga un banco de peces.');
  if (a.type === 'epDeliver') return t('🐟 Entrega pescado al Consejo.');
  if (a.type === 'epLoad') return t('👤 Recoge el colono que espera en tu puerto.');
  if (a.type === 'epFound') return t('🏠 Funda un poblado con el colono.');
  if (a.type === 'epBoost') return t('🐑 Paga 1 lana: el barco navega 2 aristas más.');
  return null;
}

// the action bar while sailing: pick a ship, +2 for a wool, finish the turn
export function epMoveBar(st, v, ui, { h, dispatch, canAfford, rerender }) {
  const mine = st.epShips.filter(x => x.owner === v);
  const sel = mine.find(x => x.id === ui.epShip);
  const out = [h('div', { class: 'waiting' }, sel
    ? (ui.epFound && Settlers.foundSpots(st, sel).length ? t('👤 Toca la esquina donde fundar el poblado') : t('⛵ Barco: {n} pasos. Toca una arista resaltada.', { n: Ships.shipMp(st, sel) }))
    : t('⛵ Toca uno de tus barcos'))];
  if (sel && Settlers.loadable(st, sel) !== null) out.push(h('button', { class: 'btn', 'data-testid': 'ep-load', onclick: () => dispatch({ type: 'epLoad', pid: v, ship: sel.id }) }, t('👤 Recoger colono')));
  if (sel && st.explorers.hauls && Fish.catchSpot(st, sel) !== null) out.push(h('button', { class: 'btn', 'data-testid': 'ep-catch', title: t('El pescado llena la bodega hasta que lo entregues en el Consejo de Catán.'), onclick: () => dispatch({ type: 'epCatch', pid: v, ship: sel.id }) }, t('🐟 Pescar')));
  if (sel && st.explorers.hauls && Fish.canDeliver(st, sel)) out.push(h('button', { class: 'btn', 'data-testid': 'ep-deliver', title: t('+1 en el marcador del pescado.'), onclick: () => dispatch({ type: 'epDeliver', pid: v, ship: sel.id }) }, t('🐟 Entregar al Consejo')));
  if (sel) { // one button per lair this ship touches (normally one)
    const spots = Lairs.lairSpots(st, sel);
    for (const hex of spots) out.push(h('button', { class: 'btn', 'data-testid': 'ep-lair', 'data-hex': hex, title: t('La 3ª tripulación conquista la guarida al terminar el turno.'), onclick: () => dispatch({ type: 'epLair', pid: v, ship: sel.id, hex }) },
      t('🏴‍☠️ Desembarcar en la guarida') + (spots.length > 1 ? ` (${st.explorers.lairs[hex].crews.length}/3)` : '')));
  }
  if (sel && epFlag(st, 'crews') && crewPickup(st, sel)) out.push(h('button', { class: 'btn', 'data-testid': 'ep-load-crew', onclick: () => dispatch({ type: 'epLoad', pid: v, ship: sel.id, what: 'crew' }) }, t('🪖 Subir tripulación')));
  if (sel && epFlag(st, 'crews') && Crews.crewUnloadable(st, sel) !== null) out.push(h('button', { class: 'btn', 'data-testid': 'ep-unload-crew', onclick: () => dispatch({ type: 'epUnload', pid: v, ship: sel.id }) }, t('🪖 Dejar tripulación en el puerto')));
  if (sel && Settlers.foundSpots(st, sel).length) out.push(h('button', {
    class: 'btn' + (ui.epFound ? ' active' : ''), 'data-testid': 'ep-found',
    onclick: () => { ui.epFound = !ui.epFound; rerender(); },
  }, t('🏠 Fundar poblado')));
  if (st.explorers.hauls && st.explorers.fishRolled !== st.turn) out.push(h('button', {
    class: 'btn', 'data-testid': 'ep-fish-roll', title: t('Tira un dado: si sale el número de un banco descubierto (sin pescado ni pirata), aparece pescado allí. Detiene el barco en marcha.'),
    onclick: () => dispatch({ type: 'epFishRoll', pid: v }),
  }, t('🎲 Tirar por pescado')));
  if (st.explorers.pirate && st.explorers.pirate.owner !== v && st.explorers.fought !== st.turn && Pirate.battleReady(st, v, Ships.shipMp).length) out.push(h('button', {
    class: 'btn', 'data-testid': 'ep-fight', title: t('Tira un dado por cada barco tuyo junto al pirata que no se haya movido: con un 6 lo echas.'),
    onclick: () => dispatch({ type: 'epFight', pid: v }),
  }, t('⚔️ Echar al pirata')));
  if (sel && st.explorers.pirate && st.explorers.pirate.owner !== v && sel.tollTurn !== st.turn && [...Ships.reachable(st, sel).keys()].some(e => Pirate.moveToll(st, sel, e) > 0)) out.push(h('small', { class: 'ep-toll' }, t('🏴‍☠️ Pasar junto al pirata cuesta 1 de oro (una vez por turno).')));
  if (sel) out.push(h('button', {
    class: 'btn', 'data-testid': 'ep-boost', disabled: sel.boosted || sel.stopped || !canAfford(st.players[v].res, BOOST_COST),
    title: t('🐑 Paga 1 lana: el barco navega 2 aristas más.'),
    onclick: () => dispatch({ type: 'epBoost', pid: v, ship: sel.id }),
  }, `🐑 +${BOOST_MP}`));
  out.push(h('button', { class: 'btn green', 'data-testid': 'end-turn', onclick: () => { ui.epShip = null; ui.epFound = false; dispatch({ type: 'endTurn', pid: v }); } }, t('✅ Terminar')));
  return out;
}

export function epBanner(st, v) {
  if (hasEP(st) && st.phase === 'epPirate') return st.current === v ? t('🏴‍☠️ Elige dónde poner tu barco pirata') : t('🏴‍☠️ {name} coloca su barco pirata...', { name: st.players[st.current].name });
  if (!hasEP(st) || st.phase !== 'epMove') return null;
  return st.current === v ? t('⛵ Mueve tus barcos') : t('⛵ {name} mueve sus barcos...', { name: st.players[st.current].name });
}

// discoveries: a toast for the player who found them
export function epFx(st, f, v, { toast }) {
  if (f.kind === 'epDeliver') {
    toast(t('🐟 {name} entrega pescado al Consejo', { name: st.players[f.pid].name }), f.pid === v ? 'good' : 'info', 2200);
    return true;
  }
  if (f.kind === 'epFishRoll') {
    toast(`🎲 ${f.die} — ${f.spot === null ? t('sin pescado') : t('🐟 ¡pescado en un banco!')}`, f.spot === null ? 'info' : 'good', 2200);
    return true;
  }
  if (f.kind === 'epCapture') {
    toast(f.hero !== null ? t('🏴‍☠️ ¡Guarida conquistada! Héroe: {name}', { name: st.players[f.hero].name }) : t('🏴‍☠️ ¡Guarida conquistada!'), f.order.includes(v) ? 'good' : 'info', 3200);
    return true;
  }
  if (f.kind === 'epFight') {
    toast(`⚔️ ${f.dice.map(d => '🎲' + d).join(' ')} — ${f.win ? t('¡Pirata echado!') : t('El pirata resiste')}`, f.win ? 'good' : 'info', 2600);
    return true;
  }
  if (f.kind !== 'epDiscover') return false;
  if (f.pid === v && f.sea === undefined) toast(f.got ? t('🧭 ¡Tierra nueva! +1 recurso') : t('🧭 ¡Tierra nueva!'), 'good');
  return true;
}

// Pirate Lairs: the mission track for the side panel (null outside it)
export function missionTrack(st, { h }) {
  if (!hasEP(st) || !st.explorers.missions) return null;
  const M = st.explorers.missions.lairs, lead = st.explorers.missionLead.lairs;
  const top = Math.max(9, ...Object.values(M)) + 1;
  const cells = Array.from({ length: top + 1 }, (_, n) => h('div', { class: 'ep-cell' },
    h('small', null, n ? String(n) : '·'),
    h('div', { class: 'ep-dots' }, st.players.filter(p => !p.retired && (M[p.id] || 0) === n).map(p => h('span', { class: 'ep-dot', title: p.name + (lead === p.id ? ' 👑' : ''), style: { background: p.color } }, lead === p.id ? '👑' : '')))));
  return h('div', { class: 'ep-mission', 'data-testid': 'ep-mission', title: t('Casillas en el marcador de misión (puntos)') }, h('b', null, '🏴‍☠️'), h('div', { class: 'ep-track' }, cells));
}
