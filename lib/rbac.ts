import type { Role } from "./constants";
import type { SessionUser } from "./auth";

// Capability model. Roles are hierarchical in practice but we express
// capabilities explicitly so intent is obvious and easy to audit.

export function isStaff(role: Role): boolean {
  return role === "agent" || role === "manager" || role === "admin";
}

export function canViewQueue(user: Pick<SessionUser, "role">): boolean {
  return isStaff(user.role);
}

export function canViewDashboard(user: Pick<SessionUser, "role">): boolean {
  return isStaff(user.role);
}

export function canManageTicket(user: Pick<SessionUser, "role">): boolean {
  // claim/assign/status/priority changes
  return isStaff(user.role);
}

export function canReassign(user: Pick<SessionUser, "role">): boolean {
  return user.role === "manager" || user.role === "admin";
}

export function canAdminister(user: Pick<SessionUser, "role">): boolean {
  return user.role === "admin";
}

/**
 * Whether a user is allowed to view a specific ticket.
 * Employees may only see tickets they requested; staff see everything in org.
 */
export function canViewTicket(
  user: Pick<SessionUser, "role" | "id" | "orgId">,
  ticket: { requesterId: number; orgId: number },
): boolean {
  if (ticket.orgId !== user.orgId) return false;
  if (isStaff(user.role)) return true;
  return ticket.requesterId === user.id;
}

/** Internal notes are only visible to staff. */
export function canSeeInternalNotes(user: Pick<SessionUser, "role">): boolean {
  return isStaff(user.role);
}
