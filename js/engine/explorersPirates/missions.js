// Explorers & Pirates: mission tracks (Pirate Lairs now; fish and spices later).
// s.explorers.missions[id][pid] = steps taken; s.explorers.missionLead[id] = pid holding the leader
// card (+1 VP), taken only by passing the holder (a tie leaves it where it is). A scenario may cap
// the VP of each track (EP_SCENARIOS[..].missionVPCap): steps beyond it still count for the card.
import { EP_SCENARIOS } from './scenarios.js';
// VP for a track position: 2 VP per 3 steps, rounded (steps 1,2,3,4,5,6 -> 1,1,2,3,3,4); chosen by bot
// simulation (2026-11-29) so winners get about 3-4 VP from the mission
export const trackVP = steps => Math.round((2 * steps) / 3);

export function advance(s, id, pid, n = 1) {
  const M = s.explorers.missions[id];
  M[pid] = (M[pid] || 0) + n;
  const lead = s.explorers.missionLead[id];
  if (lead === null || lead === undefined || M[pid] > (M[lead] || 0)) s.explorers.missionLead[id] = pid;
}

export function missionVP(s, pid) {
  const all = s.explorers && s.explorers.missions;
  if (!all) return 0;
  const cap = (EP_SCENARIOS[s.explorers.scenario] || {}).missionVPCap ?? Infinity;
  let vp = 0;
  for (const id in all) {
    vp += Math.min(trackVP(all[id][pid] || 0), cap);
    if (s.explorers.missionLead[id] === pid) vp += 1;
  }
  return vp;
}
