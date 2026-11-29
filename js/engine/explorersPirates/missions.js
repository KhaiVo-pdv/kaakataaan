// Explorers & Pirates: mission tracks (Pirate Lairs now; fish and spices later).
// s.explorers.missions[id][pid] = steps taken; s.explorers.missionLead[id] = pid holding the leader
// card (+1 VP), taken only by passing the holder (a tie leaves it where it is).
export const VP_EVERY = 2; // 1 VP per this many steps

export function advance(s, id, pid, n = 1) {
  const M = s.explorers.missions[id];
  M[pid] = (M[pid] || 0) + n;
  const lead = s.explorers.missionLead[id];
  if (lead === null || lead === undefined || M[pid] > (M[lead] || 0)) s.explorers.missionLead[id] = pid;
}

export function missionVP(s, pid) {
  const all = s.explorers && s.explorers.missions;
  if (!all) return 0;
  let vp = 0;
  for (const id in all) {
    vp += Math.floor((all[id][pid] || 0) / VP_EVERY);
    if (s.explorers.missionLead[id] === pid) vp += 1;
  }
  return vp;
}
