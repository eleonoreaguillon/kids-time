// ─────────────────────────────────────────────────────────────────────────────
// Saisies simultanées : on n'envoie que ce qui a changé sur une journée, et la
// base fusionne (fonction apply_day_changes).
// ─────────────────────────────────────────────────────────────────────────────

import type { Session, ShootingDay } from "./types";

export interface DayChanges {
  p_id: string;
  p_project_id: string;
  p_date: string;
  p_sessions: Record<string, Session>;
  p_removed_sessions: string[];
  p_add_ids: string[];
  p_remove_ids: string[];
  /** Absent = observations inchangees. */
  p_observations?: string;
}

export function diffDay(prev: ShootingDay | undefined, next: ShootingDay): DayChanges {
  const before = prev?.sessions || {}, after = next.sessions || {};
  const oldIds = prev?.child_ids || [], newIds = next.child_ids || [];
  return {
    p_id: next.id,
    p_project_id: next.project_id,
    p_date: next.date,
    p_sessions: Object.fromEntries(Object.entries(after).filter(([id, s]) => JSON.stringify(before[id]) !== JSON.stringify(s))),
    p_removed_sessions: Object.keys(before).filter(id => !(id in after)),
    p_add_ids: newIds.filter(id => !oldIds.includes(id)),
    p_remove_ids: oldIds.filter(id => !newIds.includes(id)),
    ...((next.observations || "") !== (prev?.observations || "") ? { p_observations: next.observations || "" } : {}),
  };
}

// Rejoue des changements sur une version de la journée (même règle que la base).
export function applyDayChanges(day: ShootingDay, c: DayChanges): ShootingDay {
  const sessions = { ...(day.sessions || {}), ...c.p_sessions };
  for (const id of c.p_removed_sessions) delete sessions[id];
  const child_ids = [...new Set([...(day.child_ids || []), ...c.p_add_ids])].filter(id => !c.p_remove_ids.includes(id));
  return { ...day, sessions, child_ids, ...(c.p_observations != null ? { observations: c.p_observations } : {}) };
}
