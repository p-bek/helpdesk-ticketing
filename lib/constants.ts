// Shared domain enums, labels, and presentation helpers.

export const ROLES = ["employee", "agent", "manager", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  employee: "Employee",
  agent: "Agent",
  manager: "Manager",
  admin: "Admin",
};

export const TICKET_STATUSES = [
  "open",
  "in_progress",
  "waiting",
  "resolved",
  "closed",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  waiting: "Waiting",
  resolved: "Resolved",
  closed: "Closed",
};

// Tailwind classes for status pills.
export const STATUS_STYLES: Record<TicketStatus, string> = {
  open: "bg-blue-50 text-blue-700 ring-blue-600/20",
  in_progress: "bg-amber-50 text-amber-700 ring-amber-600/20",
  waiting: "bg-purple-50 text-purple-700 ring-purple-600/20",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  closed: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

// Statuses considered "active" (count against the open queue / SLA).
export const ACTIVE_STATUSES: TicketStatus[] = ["open", "in_progress", "waiting"];

export const PRIORITIES = ["urgent", "high", "normal", "low"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  normal: "Normal",
  low: "Low",
};

export const PRIORITY_STYLES: Record<Priority, string> = {
  urgent: "bg-red-50 text-red-700 ring-red-600/20",
  high: "bg-orange-50 text-orange-700 ring-orange-600/20",
  normal: "bg-sky-50 text-sky-700 ring-sky-600/20",
  low: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

// Sort weight so urgent floats to the top of the queue.
export const PRIORITY_RANK: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

// Default SLA targets (minutes) per priority, used when seeding policies.
export const DEFAULT_SLA: Record<
  Priority,
  { responseMinutes: number; resolveMinutes: number }
> = {
  urgent: { responseMinutes: 30, resolveMinutes: 4 * 60 },
  high: { responseMinutes: 60, resolveMinutes: 8 * 60 },
  normal: { responseMinutes: 4 * 60, resolveMinutes: 24 * 60 },
  low: { responseMinutes: 8 * 60, resolveMinutes: 72 * 60 },
};

export const AUDIT_ACTIONS = [
  "created",
  "commented",
  "assigned",
  "claimed",
  "status_changed",
  "priority_changed",
  "reassigned",
  "closed",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
