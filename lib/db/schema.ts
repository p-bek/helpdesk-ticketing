import { sql } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  index,
} from "drizzle-orm/sqlite-core";

// Timestamps are stored as unix epoch milliseconds (integer) for easy math.
const now = sql`(unixepoch() * 1000)`;

export const organizations = sqliteTable("organizations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  createdAt: integer("created_at").notNull().default(now),
});

export const teams = sqliteTable("teams", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orgId: integer("org_id")
    .notNull()
    .references(() => organizations.id),
  name: text("name").notNull(),
});

export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orgId: integer("org_id")
      .notNull()
      .references(() => organizations.id),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    // employee | agent | manager | admin
    role: text("role").notNull().default("employee"),
    teamId: integer("team_id").references(() => teams.id),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("users_org_idx").on(t.orgId)],
);

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orgId: integer("org_id")
    .notNull()
    .references(() => organizations.id),
  name: text("name").notNull(),
  defaultTeamId: integer("default_team_id").references(() => teams.id),
  // urgent | high | normal | low
  defaultPriority: text("default_priority").notNull().default("normal"),
});

export const slaPolicies = sqliteTable("sla_policies", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orgId: integer("org_id")
    .notNull()
    .references(() => organizations.id),
  // urgent | high | normal | low
  priority: text("priority").notNull(),
  responseMinutes: integer("response_minutes").notNull(),
  resolveMinutes: integer("resolve_minutes").notNull(),
});

export const tickets = sqliteTable(
  "tickets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orgId: integer("org_id")
      .notNull()
      .references(() => organizations.id),
    requesterId: integer("requester_id")
      .notNull()
      .references(() => users.id),
    assigneeId: integer("assignee_id").references(() => users.id),
    teamId: integer("team_id").references(() => teams.id),
    categoryId: integer("category_id").references(() => categories.id),
    subject: text("subject").notNull(),
    description: text("description").notNull(),
    // open | in_progress | waiting | resolved | closed
    status: text("status").notNull().default("open"),
    // urgent | high | normal | low
    priority: text("priority").notNull().default("normal"),
    slaDueAt: integer("sla_due_at"),
    firstResponseAt: integer("first_response_at"),
    resolvedAt: integer("resolved_at"),
    createdAt: integer("created_at").notNull().default(now),
    updatedAt: integer("updated_at").notNull().default(now),
  },
  (t) => [
    index("tickets_org_idx").on(t.orgId),
    index("tickets_status_idx").on(t.status),
    index("tickets_assignee_idx").on(t.assigneeId),
  ],
);

export const comments = sqliteTable(
  "comments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    ticketId: integer("ticket_id")
      .notNull()
      .references(() => tickets.id),
    authorId: integer("author_id")
      .notNull()
      .references(() => users.id),
    body: text("body").notNull(),
    isInternal: integer("is_internal", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("comments_ticket_idx").on(t.ticketId)],
);

export const attachments = sqliteTable("attachments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ticketId: integer("ticket_id")
    .notNull()
    .references(() => tickets.id),
  filename: text("filename").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  mimeType: text("mime_type").notNull(),
});

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orgId: integer("org_id")
      .notNull()
      .references(() => organizations.id),
    actorId: integer("actor_id").references(() => users.id),
    ticketId: integer("ticket_id").references(() => tickets.id),
    action: text("action").notNull(),
    fromValue: text("from_value"),
    toValue: text("to_value"),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("audit_ticket_idx").on(t.ticketId)],
);

// Inferred types for use across the data layer.
export type Organization = typeof organizations.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type User = typeof users.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type SlaPolicy = typeof slaPolicies.$inferSelect;
export type Ticket = typeof tickets.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Attachment = typeof attachments.$inferSelect;
export type AuditEntry = typeof auditLog.$inferSelect;
