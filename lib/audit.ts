import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { auditLog, slaPolicies } from "./db/schema";
import { DEFAULT_SLA, type Priority } from "./constants";

type AuditInput = {
  orgId: number;
  actorId: number | null;
  ticketId: number;
  action: string;
  fromValue?: string | null;
  toValue?: string | null;
};

/** Write an immutable audit-log entry. */
export function writeAudit(input: AuditInput, at: number = Date.now()) {
  db.insert(auditLog)
    .values({
      orgId: input.orgId,
      actorId: input.actorId,
      ticketId: input.ticketId,
      action: input.action,
      fromValue: input.fromValue ?? null,
      toValue: input.toValue ?? null,
      createdAt: at,
    })
    .run();
}

/** Resolve target (minutes) for a priority, from org policy or sane default. */
export function getResolveMinutes(orgId: number, priority: Priority): number {
  const policy = db
    .select()
    .from(slaPolicies)
    .where(
      and(eq(slaPolicies.orgId, orgId), eq(slaPolicies.priority, priority)),
    )
    .get();
  return policy?.resolveMinutes ?? DEFAULT_SLA[priority].resolveMinutes;
}
