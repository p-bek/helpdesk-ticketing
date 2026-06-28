import "server-only";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { tickets, categories, teams } from "../db/schema";
import {
  ACTIVE_STATUSES,
  PRIORITIES,
  TICKET_STATUSES,
  type Priority,
  type TicketStatus,
} from "../constants";
import { isSlaBreached } from "../sla";

export type DashboardMetrics = {
  total: number;
  active: number;
  resolved: number;
  breaches: number;
  avgFirstResponseMs: number | null;
  avgResolutionMs: number | null;
  byStatus: { status: TicketStatus; count: number }[];
  byPriority: { priority: Priority; count: number }[];
  byCategory: { name: string; count: number }[];
  byTeam: { name: string; count: number }[];
  volume: { date: string; count: number }[];
};

export function getDashboardMetrics(orgId: number): DashboardMetrics {
  const rows = db
    .select({
      status: tickets.status,
      priority: tickets.priority,
      slaDueAt: tickets.slaDueAt,
      firstResponseAt: tickets.firstResponseAt,
      resolvedAt: tickets.resolvedAt,
      createdAt: tickets.createdAt,
      categoryName: categories.name,
      teamName: teams.name,
    })
    .from(tickets)
    .leftJoin(categories, eq(tickets.categoryId, categories.id))
    .leftJoin(teams, eq(tickets.teamId, teams.id))
    .where(eq(tickets.orgId, orgId))
    .all();

  const now = Date.now();

  const byStatus = TICKET_STATUSES.map((status) => ({
    status,
    count: rows.filter((r) => r.status === status).length,
  }));

  const byPriority = PRIORITIES.map((priority) => ({
    priority,
    count: rows.filter(
      (r) =>
        r.priority === priority &&
        ACTIVE_STATUSES.includes(r.status as TicketStatus),
    ).length,
  }));

  const catMap = new Map<string, number>();
  const teamMap = new Map<string, number>();
  for (const r of rows) {
    const c = r.categoryName ?? "Uncategorized";
    catMap.set(c, (catMap.get(c) ?? 0) + 1);
    const t = r.teamName ?? "Unassigned";
    teamMap.set(t, (teamMap.get(t) ?? 0) + 1);
  }

  // First-response and resolution averages.
  const frDurations: number[] = [];
  const resDurations: number[] = [];
  for (const r of rows) {
    if (r.firstResponseAt) frDurations.push(r.firstResponseAt - r.createdAt);
    if (
      (r.status === "resolved" || r.status === "closed") &&
      r.resolvedAt
    ) {
      resDurations.push(r.resolvedAt - r.createdAt);
    }
  }
  const avg = (arr: number[]) =>
    arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;

  // Volume over the last 14 days.
  const days = 14;
  const volume: { date: string; count: number }[] = [];
  const dayMs = 24 * 60 * 60 * 1000;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const dayStart = startOfToday.getTime() - i * dayMs;
    const dayEnd = dayStart + dayMs;
    const label = new Date(dayStart).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    volume.push({
      date: label,
      count: rows.filter(
        (r) => r.createdAt >= dayStart && r.createdAt < dayEnd,
      ).length,
    });
  }

  const breaches = rows.filter((r) => isSlaBreached(r, now)).length;
  const active = rows.filter((r) =>
    ACTIVE_STATUSES.includes(r.status as TicketStatus),
  ).length;
  const resolved = rows.filter(
    (r) => r.status === "resolved" || r.status === "closed",
  ).length;

  return {
    total: rows.length,
    active,
    resolved,
    breaches,
    avgFirstResponseMs: avg(frDurations),
    avgResolutionMs: avg(resDurations),
    byStatus,
    byPriority,
    byCategory: [...catMap.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    byTeam: [...teamMap.entries()].map(([name, count]) => ({ name, count })),
    volume,
  };
}
