import type { TicketStatus } from "./constants";
import { ACTIVE_STATUSES } from "./constants";
import type { Ticket } from "./db/schema";

export type SlaState = {
  dueAt: number | null;
  msRemaining: number | null;
  breached: boolean;
  // High-level bucket used for color coding.
  level: "none" | "ok" | "soon" | "breached" | "met";
  label: string;
};

const HOUR = 60 * 60 * 1000;

/**
 * Derive the SLA presentation state for a ticket relative to `now`.
 * - resolved/closed tickets report whether they met the deadline.
 * - active tickets report time remaining and whether they've breached.
 */
export function getSlaState(
  ticket: Pick<
    Ticket,
    "status" | "slaDueAt" | "resolvedAt"
  >,
  now: number = Date.now(),
): SlaState {
  const status = ticket.status as TicketStatus;
  const dueAt = ticket.slaDueAt ?? null;

  if (dueAt == null) {
    return { dueAt, msRemaining: null, breached: false, level: "none", label: "No SLA" };
  }

  // Terminal states: did we resolve before the deadline?
  if (status === "resolved" || status === "closed") {
    const completedAt = ticket.resolvedAt ?? now;
    const met = completedAt <= dueAt;
    return {
      dueAt,
      msRemaining: null,
      breached: !met,
      level: met ? "met" : "breached",
      label: met ? "Met SLA" : "Breached SLA",
    };
  }

  const msRemaining = dueAt - now;
  if (msRemaining <= 0) {
    return {
      dueAt,
      msRemaining,
      breached: true,
      level: "breached",
      label: `Overdue by ${formatDuration(-msRemaining)}`,
    };
  }

  const level = msRemaining <= 2 * HOUR ? "soon" : "ok";
  return {
    dueAt,
    msRemaining,
    breached: false,
    level,
    label: `Due in ${formatDuration(msRemaining)}`,
  };
}

export function isSlaBreached(
  ticket: Pick<Ticket, "status" | "slaDueAt" | "resolvedAt">,
  now: number = Date.now(),
): boolean {
  return getSlaState(ticket, now).breached;
}

export function isActive(status: string): boolean {
  return ACTIVE_STATUSES.includes(status as TicketStatus);
}

export function formatDuration(ms: number): string {
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) return remMins ? `${hours}h ${remMins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours ? `${days}d ${remHours}h` : `${days}d`;
}

/**
 * Compute the SLA due timestamp from a created time and the resolve target.
 */
export function computeSlaDueAt(
  createdAt: number,
  resolveMinutes: number,
): number {
  return createdAt + resolveMinutes * 60 * 1000;
}
