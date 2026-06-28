"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { tickets, comments, categories } from "@/lib/db/schema";
import { requireUser, requireStaff } from "@/lib/guards";
import { canViewTicket, canReassign, canManageTicket } from "@/lib/rbac";
import { writeAudit, getResolveMinutes } from "@/lib/audit";
import {
  PRIORITIES,
  TICKET_STATUSES,
  type Priority,
  type TicketStatus,
} from "@/lib/constants";

function loadTicket(id: number, orgId: number) {
  return db
    .select()
    .from(tickets)
    .where(and(eq(tickets.id, id), eq(tickets.orgId, orgId)))
    .get();
}

function touch(id: number, at: number) {
  db.update(tickets).set({ updatedAt: at }).where(eq(tickets.id, id)).run();
}

// ---------------------------------------------------------------------------
// Create ticket
// ---------------------------------------------------------------------------

const createSchema = z.object({
  subject: z.string().min(3, "Subject is too short").max(160),
  description: z.string().min(5, "Please add a few more details").max(5000),
  categoryId: z.coerce.number().int().positive(),
  priority: z.enum(PRIORITIES),
});

export type CreateTicketState = { error?: string };

export async function createTicket(
  _prev: CreateTicketState,
  formData: FormData,
): Promise<CreateTicketState> {
  const user = await requireUser();
  const parsed = createSchema.safeParse({
    subject: formData.get("subject"),
    description: formData.get("description"),
    categoryId: formData.get("categoryId"),
    priority: formData.get("priority"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const cat = db
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.id, parsed.data.categoryId),
        eq(categories.orgId, user.orgId),
      ),
    )
    .get();
  if (!cat) return { error: "Unknown category." };

  const now = Date.now();
  const resolveMinutes = getResolveMinutes(user.orgId, parsed.data.priority);

  const created = db
    .insert(tickets)
    .values({
      orgId: user.orgId,
      requesterId: user.id,
      teamId: cat.defaultTeamId,
      categoryId: cat.id,
      subject: parsed.data.subject,
      description: parsed.data.description,
      status: "open",
      priority: parsed.data.priority,
      slaDueAt: now + resolveMinutes * 60 * 1000,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();

  writeAudit(
    {
      orgId: user.orgId,
      actorId: user.id,
      ticketId: created.id,
      action: "created",
      toValue: created.subject,
    },
    now,
  );

  revalidatePath("/");
  revalidatePath("/queue");
  redirect(`/tickets/${created.id}`);
}

// ---------------------------------------------------------------------------
// Comment
// ---------------------------------------------------------------------------

const commentSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  body: z.string().min(1, "Comment cannot be empty").max(5000),
  isInternal: z.coerce.boolean().optional().default(false),
});

export type CommentState = { error?: string; ok?: boolean };

export async function addComment(
  _prev: CommentState,
  formData: FormData,
): Promise<CommentState> {
  const user = await requireUser();
  const parsed = commentSchema.safeParse({
    ticketId: formData.get("ticketId"),
    body: formData.get("body"),
    isInternal: formData.get("isInternal") === "on",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid comment." };
  }

  const ticket = loadTicket(parsed.data.ticketId, user.orgId);
  if (!ticket || !canViewTicket(user, ticket)) {
    return { error: "Ticket not found." };
  }

  // Only staff can post internal notes.
  const isInternal = parsed.data.isInternal && canManageTicket(user);
  const now = Date.now();

  db.insert(comments)
    .values({
      ticketId: ticket.id,
      authorId: user.id,
      body: parsed.data.body,
      isInternal,
      createdAt: now,
    })
    .run();

  // Record first response when a staff member replies publicly.
  const isStaffPublicReply =
    canManageTicket(user) && !isInternal && ticket.firstResponseAt == null;
  if (isStaffPublicReply) {
    db.update(tickets)
      .set({ firstResponseAt: now, updatedAt: now })
      .where(eq(tickets.id, ticket.id))
      .run();
  } else {
    touch(ticket.id, now);
  }

  writeAudit(
    {
      orgId: user.orgId,
      actorId: user.id,
      ticketId: ticket.id,
      action: "commented",
      toValue: isInternal ? "internal note" : "reply",
    },
    now,
  );

  revalidatePath(`/tickets/${ticket.id}`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Claim / assign / reassign
// ---------------------------------------------------------------------------

export async function claimTicket(ticketId: number): Promise<void> {
  const user = await requireStaff();
  const ticket = loadTicket(ticketId, user.orgId);
  if (!ticket) return;

  const now = Date.now();
  db.update(tickets)
    .set({
      assigneeId: user.id,
      status: ticket.status === "open" ? "in_progress" : ticket.status,
      updatedAt: now,
    })
    .where(eq(tickets.id, ticketId))
    .run();

  writeAudit(
    {
      orgId: user.orgId,
      actorId: user.id,
      ticketId,
      action: "claimed",
      fromValue: ticket.assigneeId ? String(ticket.assigneeId) : null,
      toValue: String(user.id),
    },
    now,
  );

  revalidatePath(`/tickets/${ticketId}`);
  revalidatePath("/queue");
}

const assignSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  assigneeId: z.coerce.number().int().nonnegative(), // 0 = unassign
});

export async function assignTicket(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const parsed = assignSchema.safeParse({
    ticketId: formData.get("ticketId"),
    assigneeId: formData.get("assigneeId"),
  });
  if (!parsed.success) return;

  const ticket = loadTicket(parsed.data.ticketId, user.orgId);
  if (!ticket) return;

  // Reassigning a ticket already owned by someone else requires manager+.
  if (
    ticket.assigneeId &&
    ticket.assigneeId !== user.id &&
    !canReassign(user)
  ) {
    return;
  }

  const newAssignee = parsed.data.assigneeId || null;
  const now = Date.now();
  db.update(tickets)
    .set({
      assigneeId: newAssignee,
      status:
        newAssignee && ticket.status === "open" ? "in_progress" : ticket.status,
      updatedAt: now,
    })
    .where(eq(tickets.id, ticket.id))
    .run();

  writeAudit(
    {
      orgId: user.orgId,
      actorId: user.id,
      ticketId: ticket.id,
      action: ticket.assigneeId ? "reassigned" : "assigned",
      fromValue: ticket.assigneeId ? String(ticket.assigneeId) : null,
      toValue: newAssignee ? String(newAssignee) : "unassigned",
    },
    now,
  );

  revalidatePath(`/tickets/${ticket.id}`);
  revalidatePath("/queue");
}

// ---------------------------------------------------------------------------
// Status / priority
// ---------------------------------------------------------------------------

const statusSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  status: z.enum(TICKET_STATUSES),
});

export async function changeStatus(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const parsed = statusSchema.safeParse({
    ticketId: formData.get("ticketId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const ticket = loadTicket(parsed.data.ticketId, user.orgId);
  if (!ticket) return;

  const next = parsed.data.status as TicketStatus;
  if (next === ticket.status) return;

  const now = Date.now();
  const becomesResolved = next === "resolved" || next === "closed";
  const wasResolved = ticket.status === "resolved" || ticket.status === "closed";

  db.update(tickets)
    .set({
      status: next,
      resolvedAt: becomesResolved
        ? (ticket.resolvedAt ?? now)
        : wasResolved
          ? null
          : ticket.resolvedAt,
      updatedAt: now,
    })
    .where(eq(tickets.id, ticket.id))
    .run();

  writeAudit(
    {
      orgId: user.orgId,
      actorId: user.id,
      ticketId: ticket.id,
      action: next === "closed" ? "closed" : "status_changed",
      fromValue: ticket.status,
      toValue: next,
    },
    now,
  );

  revalidatePath(`/tickets/${ticket.id}`);
  revalidatePath("/queue");
}

const prioritySchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  priority: z.enum(PRIORITIES),
});

export async function changePriority(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const parsed = prioritySchema.safeParse({
    ticketId: formData.get("ticketId"),
    priority: formData.get("priority"),
  });
  if (!parsed.success) return;

  const ticket = loadTicket(parsed.data.ticketId, user.orgId);
  if (!ticket) return;

  const next = parsed.data.priority as Priority;
  if (next === ticket.priority) return;

  const now = Date.now();
  // Recompute SLA due date from the original creation time + new target.
  const resolveMinutes = getResolveMinutes(user.orgId, next);
  db.update(tickets)
    .set({
      priority: next,
      slaDueAt: ticket.createdAt + resolveMinutes * 60 * 1000,
      updatedAt: now,
    })
    .where(eq(tickets.id, ticket.id))
    .run();

  writeAudit(
    {
      orgId: user.orgId,
      actorId: user.id,
      ticketId: ticket.id,
      action: "priority_changed",
      fromValue: ticket.priority,
      toValue: next,
    },
    now,
  );

  revalidatePath(`/tickets/${ticket.id}`);
  revalidatePath("/queue");
}
