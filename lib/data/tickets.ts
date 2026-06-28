import "server-only";
import { and, asc, desc, eq, inArray, like, or, sql, count } from "drizzle-orm";
import { db } from "../db";
import {
  tickets,
  users,
  categories,
  teams,
  comments,
  attachments,
  auditLog,
} from "../db/schema";
import type { Priority, TicketStatus } from "../constants";
import { alias } from "drizzle-orm/sqlite-core";

const requester = alias(users, "requester");
const assignee = alias(users, "assignee");

export type TicketFilters = {
  orgId: number;
  status?: TicketStatus[];
  priority?: Priority[];
  teamId?: number;
  assigneeId?: number | "unassigned";
  categoryId?: number;
  requesterId?: number; // scope to a single requester (employee view)
  search?: string;
  sort?: "priority" | "newest" | "oldest" | "sla";
  page?: number;
  pageSize?: number;
};

export type TicketListItem = {
  id: number;
  subject: string;
  status: TicketStatus;
  priority: Priority;
  slaDueAt: number | null;
  firstResponseAt: number | null;
  resolvedAt: number | null;
  createdAt: number;
  updatedAt: number;
  requesterId: number;
  requesterName: string;
  assigneeId: number | null;
  assigneeName: string | null;
  categoryName: string | null;
  teamId: number | null;
  teamName: string | null;
  commentCount: number;
};

function buildConditions(f: TicketFilters) {
  const conds = [eq(tickets.orgId, f.orgId)];
  if (f.status?.length) conds.push(inArray(tickets.status, f.status));
  if (f.priority?.length) conds.push(inArray(tickets.priority, f.priority));
  if (f.teamId != null) conds.push(eq(tickets.teamId, f.teamId));
  if (f.categoryId != null) conds.push(eq(tickets.categoryId, f.categoryId));
  if (f.requesterId != null) conds.push(eq(tickets.requesterId, f.requesterId));
  if (f.assigneeId === "unassigned") {
    conds.push(sql`${tickets.assigneeId} IS NULL`);
  } else if (typeof f.assigneeId === "number") {
    conds.push(eq(tickets.assigneeId, f.assigneeId));
  }
  if (f.search?.trim()) {
    const q = `%${f.search.trim()}%`;
    conds.push(or(like(tickets.subject, q), like(tickets.description, q))!);
  }
  return and(...conds);
}

const priorityOrder = sql`CASE ${tickets.priority}
  WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END`;

export function getTickets(f: TicketFilters): {
  items: TicketListItem[];
  total: number;
  page: number;
  pageSize: number;
} {
  const where = buildConditions(f);
  const page = Math.max(1, f.page ?? 1);
  const pageSize = Math.min(100, Math.max(5, f.pageSize ?? 25));

  const orderBy = (() => {
    switch (f.sort) {
      case "newest":
        return [desc(tickets.createdAt)];
      case "oldest":
        return [asc(tickets.createdAt)];
      case "sla":
        return [asc(tickets.slaDueAt)];
      case "priority":
      default:
        return [priorityOrder, asc(tickets.slaDueAt)];
    }
  })();

  const commentCountSq = sql<number>`(
    SELECT COUNT(*) FROM ${comments} c WHERE c.ticket_id = ${tickets.id}
  )`.as("comment_count");

  const items = db
    .select({
      id: tickets.id,
      subject: tickets.subject,
      status: tickets.status,
      priority: tickets.priority,
      slaDueAt: tickets.slaDueAt,
      firstResponseAt: tickets.firstResponseAt,
      resolvedAt: tickets.resolvedAt,
      createdAt: tickets.createdAt,
      updatedAt: tickets.updatedAt,
      requesterId: tickets.requesterId,
      requesterName: requester.name,
      assigneeId: tickets.assigneeId,
      assigneeName: assignee.name,
      categoryName: categories.name,
      teamId: tickets.teamId,
      teamName: teams.name,
      commentCount: commentCountSq,
    })
    .from(tickets)
    .innerJoin(requester, eq(tickets.requesterId, requester.id))
    .leftJoin(assignee, eq(tickets.assigneeId, assignee.id))
    .leftJoin(categories, eq(tickets.categoryId, categories.id))
    .leftJoin(teams, eq(tickets.teamId, teams.id))
    .where(where)
    .orderBy(...orderBy)
    .limit(pageSize)
    .offset((page - 1) * pageSize)
    .all() as TicketListItem[];

  const totalRow = db
    .select({ value: count() })
    .from(tickets)
    .where(where)
    .get();

  return { items, total: totalRow?.value ?? 0, page, pageSize };
}

export type TicketDetail = TicketListItem & {
  description: string;
  orgId: number;
  categoryId: number | null;
  requesterEmail: string;
  assigneeEmail: string | null;
};

export function getTicketById(
  id: number,
  orgId: number,
): TicketDetail | undefined {
  const row = db
    .select({
      id: tickets.id,
      subject: tickets.subject,
      description: tickets.description,
      orgId: tickets.orgId,
      status: tickets.status,
      priority: tickets.priority,
      slaDueAt: tickets.slaDueAt,
      firstResponseAt: tickets.firstResponseAt,
      resolvedAt: tickets.resolvedAt,
      createdAt: tickets.createdAt,
      updatedAt: tickets.updatedAt,
      requesterId: tickets.requesterId,
      requesterName: requester.name,
      requesterEmail: requester.email,
      assigneeId: tickets.assigneeId,
      assigneeName: assignee.name,
      assigneeEmail: assignee.email,
      categoryId: tickets.categoryId,
      categoryName: categories.name,
      teamId: tickets.teamId,
      teamName: teams.name,
      commentCount: sql<number>`(
        SELECT COUNT(*) FROM ${comments} c WHERE c.ticket_id = ${tickets.id}
      )`,
    })
    .from(tickets)
    .innerJoin(requester, eq(tickets.requesterId, requester.id))
    .leftJoin(assignee, eq(tickets.assigneeId, assignee.id))
    .leftJoin(categories, eq(tickets.categoryId, categories.id))
    .leftJoin(teams, eq(tickets.teamId, teams.id))
    .where(and(eq(tickets.id, id), eq(tickets.orgId, orgId)))
    .get();

  return row as TicketDetail | undefined;
}

export type ThreadComment = {
  id: number;
  body: string;
  isInternal: boolean;
  createdAt: number;
  authorId: number;
  authorName: string;
  authorRole: string;
};

export function getThread(ticketId: number): ThreadComment[] {
  return db
    .select({
      id: comments.id,
      body: comments.body,
      isInternal: comments.isInternal,
      createdAt: comments.createdAt,
      authorId: comments.authorId,
      authorName: users.name,
      authorRole: users.role,
    })
    .from(comments)
    .innerJoin(users, eq(comments.authorId, users.id))
    .where(eq(comments.ticketId, ticketId))
    .orderBy(asc(comments.createdAt))
    .all();
}

export type AuditView = {
  id: number;
  action: string;
  fromValue: string | null;
  toValue: string | null;
  createdAt: number;
  actorName: string | null;
};

export function getAuditTrail(ticketId: number): AuditView[] {
  return db
    .select({
      id: auditLog.id,
      action: auditLog.action,
      fromValue: auditLog.fromValue,
      toValue: auditLog.toValue,
      createdAt: auditLog.createdAt,
      actorName: users.name,
    })
    .from(auditLog)
    .leftJoin(users, eq(auditLog.actorId, users.id))
    .where(eq(auditLog.ticketId, ticketId))
    .orderBy(desc(auditLog.createdAt))
    .all();
}

export function getAttachments(ticketId: number) {
  return db
    .select()
    .from(attachments)
    .where(eq(attachments.ticketId, ticketId))
    .all();
}
