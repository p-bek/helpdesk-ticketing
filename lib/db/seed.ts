/**
 * Seed script: wipes and repopulates the SQLite DB with realistic demo data.
 * Run with:  npm run db:seed
 */
import bcrypt from "bcryptjs";
import { db } from "./index";
import {
  organizations,
  teams,
  users,
  categories,
  slaPolicies,
  tickets,
  comments,
  auditLog,
} from "./schema";
import { DEFAULT_SLA, type Priority, type TicketStatus } from "../constants";

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

async function main() {
  console.log("Seeding helpdesk database…");

  // Wipe in FK-safe order.
  db.delete(auditLog).run();
  db.delete(comments).run();
  db.delete(tickets).run();
  db.delete(categories).run();
  db.delete(slaPolicies).run();
  db.delete(users).run();
  db.delete(teams).run();
  db.delete(organizations).run();

  const now = Date.now();

  // ---- Organization ----
  const org = db
    .insert(organizations)
    .values({ name: "Northwind Inc.", createdAt: now - 120 * DAY })
    .returning()
    .get();

  // ---- Teams ----
  const [itTeam, hrTeam, facTeam] = db
    .insert(teams)
    .values([
      { orgId: org.id, name: "IT" },
      { orgId: org.id, name: "HR" },
      { orgId: org.id, name: "Facilities" },
    ])
    .returning()
    .all();

  // ---- SLA policies ----
  db.insert(slaPolicies)
    .values(
      (Object.keys(DEFAULT_SLA) as Priority[]).map((p) => ({
        orgId: org.id,
        priority: p,
        responseMinutes: DEFAULT_SLA[p].responseMinutes,
        resolveMinutes: DEFAULT_SLA[p].resolveMinutes,
      })),
    )
    .run();

  // ---- Categories ----
  const cats = db
    .insert(categories)
    .values([
      { orgId: org.id, name: "Hardware", defaultTeamId: itTeam.id, defaultPriority: "high" },
      { orgId: org.id, name: "Software & Access", defaultTeamId: itTeam.id, defaultPriority: "normal" },
      { orgId: org.id, name: "Network & VPN", defaultTeamId: itTeam.id, defaultPriority: "high" },
      { orgId: org.id, name: "Onboarding / Offboarding", defaultTeamId: hrTeam.id, defaultPriority: "normal" },
      { orgId: org.id, name: "Payroll & Benefits", defaultTeamId: hrTeam.id, defaultPriority: "normal" },
      { orgId: org.id, name: "Office & Facilities", defaultTeamId: facTeam.id, defaultPriority: "low" },
    ])
    .returning()
    .all();

  const passwordHash = await bcrypt.hash("password123", 10);

  // ---- Users ----
  const staffSpec = [
    { name: "Avery Admin", email: "admin@northwind.test", role: "admin", teamId: itTeam.id },
    { name: "Morgan Manager", email: "manager@northwind.test", role: "manager", teamId: itTeam.id },
    { name: "Riley Stone", email: "riley@northwind.test", role: "agent", teamId: itTeam.id },
    { name: "Sam Okafor", email: "sam@northwind.test", role: "agent", teamId: itTeam.id },
    { name: "Priya Nair", email: "priya@northwind.test", role: "agent", teamId: hrTeam.id },
    { name: "Diego Torres", email: "diego@northwind.test", role: "agent", teamId: facTeam.id },
  ] as const;

  const employeeNames = [
    "Jordan Lee", "Casey Kim", "Taylor Brooks", "Nadia Hassan", "Liam Murphy",
    "Sofia Rossi", "Wei Chen", "Grace Adeyemi", "Tom Becker", "Ines Dubois",
    "Omar Farouk", "Hana Sato",
  ];

  const staff = db
    .insert(users)
    .values(
      staffSpec.map((s) => ({
        orgId: org.id,
        name: s.name,
        email: s.email,
        passwordHash,
        role: s.role,
        teamId: s.teamId,
      })),
    )
    .returning()
    .all();

  const employees = db
    .insert(users)
    .values(
      employeeNames.map((name) => ({
        orgId: org.id,
        name,
        email: `${name.split(" ")[0].toLowerCase()}@northwind.test`,
        passwordHash,
        role: "employee" as const,
        teamId: null,
      })),
    )
    .returning()
    .all();

  const agents = staff.filter((u) => u.role === "agent");

  // ---- Tickets ----
  const ticketTemplates: {
    subject: string;
    description: string;
    categoryName: string;
  }[] = [
    { subject: "Laptop won't power on", description: "My ThinkPad doesn't turn on even when plugged in. No lights at all.", categoryName: "Hardware" },
    { subject: "Second monitor request", description: "Requesting a second monitor for my desk to improve productivity.", categoryName: "Hardware" },
    { subject: "Keyboard keys sticking", description: "Several keys on my keyboard are sticking after a coffee spill.", categoryName: "Hardware" },
    { subject: "Need access to Salesforce", description: "Joining the sales team next week and need a Salesforce license.", categoryName: "Software & Access" },
    { subject: "Cannot install Figma", description: "Getting a permissions error when installing Figma from self-service.", categoryName: "Software & Access" },
    { subject: "Password reset for Jira", description: "Locked out of Jira after too many attempts. Please reset.", categoryName: "Software & Access" },
    { subject: "VPN keeps disconnecting", description: "The VPN drops every 10 minutes when working from home.", categoryName: "Network & VPN" },
    { subject: "Office Wi-Fi very slow", description: "Wi-Fi on the 3rd floor has been crawling all morning.", categoryName: "Network & VPN" },
    { subject: "New hire setup — Maria", description: "Please provision laptop, email, and Slack for new hire Maria starting Monday.", categoryName: "Onboarding / Offboarding" },
    { subject: "Offboard departing contractor", description: "Revoke all access for contractor whose engagement ends Friday.", categoryName: "Onboarding / Offboarding" },
    { subject: "Question about PTO balance", description: "My PTO balance looks off in the portal. Can someone verify?", categoryName: "Payroll & Benefits" },
    { subject: "Update direct deposit info", description: "I changed banks and need to update my direct deposit details.", categoryName: "Payroll & Benefits" },
    { subject: "Broken chair in meeting room", description: "The chair in Conference Room B is broken and unsafe to sit on.", categoryName: "Office & Facilities" },
    { subject: "AC too cold on 2nd floor", description: "The air conditioning on the 2nd floor is set way too low.", categoryName: "Office & Facilities" },
    { subject: "Email not syncing on phone", description: "Outlook on my phone stopped syncing after the latest update.", categoryName: "Software & Access" },
    { subject: "Request standing desk", description: "Requesting a standing desk for ergonomic reasons per doctor's note.", categoryName: "Office & Facilities" },
    { subject: "Two-factor device lost", description: "I lost my phone with the authenticator app and can't log in.", categoryName: "Software & Access" },
    { subject: "Printer on 4th floor jammed", description: "The main printer keeps jamming and shows error E3.", categoryName: "Hardware" },
    { subject: "Shared drive access", description: "Need read/write access to the Marketing shared drive.", categoryName: "Software & Access" },
    { subject: "Conference room booking system down", description: "The room booking tablet outside Room A is frozen.", categoryName: "Network & VPN" },
  ];

  const statuses: TicketStatus[] = [
    "open", "in_progress", "waiting", "resolved", "closed",
  ];
  const priorities: Priority[] = ["urgent", "high", "normal", "low"];

  type NewTicket = typeof tickets.$inferInsert;
  const ticketRows: NewTicket[] = [];

  // Generate 52 tickets spread across the last 30 days.
  const TOTAL = 52;
  for (let i = 0; i < TOTAL; i++) {
    const tpl = pick(ticketTemplates, i);
    const cat = cats.find((c) => c.name === tpl.categoryName)!;
    const requester = pick(employees, i * 3 + 1);
    const priority = pick(priorities, i + (i % 3));
    const status = pick(statuses, i + Math.floor(i / 5));

    const createdAt = now - Math.floor((i / TOTAL) * 30 * DAY) - (i % 7) * HOUR - 3 * HOUR;
    const resolveMinutes = DEFAULT_SLA[priority].resolveMinutes;
    const slaDueAt = createdAt + resolveMinutes * MIN;

    const assigned = status !== "open";
    const assignee = assigned ? pick(agents, i) : null;
    // First response happens a bit after creation when assigned.
    const firstResponseAt = assigned ? createdAt + (i % 5) * 30 * MIN + 20 * MIN : null;

    let resolvedAt: number | null = null;
    if (status === "resolved" || status === "closed") {
      // Some resolved late (breached), some on time.
      const breached = i % 3 === 0;
      resolvedAt = breached
        ? slaDueAt + (1 + (i % 4)) * HOUR
        : createdAt + Math.floor(resolveMinutes * 0.6) * MIN;
    }

    ticketRows.push({
      orgId: org.id,
      requesterId: requester.id,
      assigneeId: assignee?.id ?? null,
      teamId: cat.defaultTeamId,
      categoryId: cat.id,
      subject: tpl.subject,
      description: tpl.description,
      status,
      priority,
      slaDueAt,
      firstResponseAt,
      resolvedAt,
      createdAt,
      updatedAt: resolvedAt ?? firstResponseAt ?? createdAt,
    });
  }

  const insertedTickets = db.insert(tickets).values(ticketRows).returning().all();

  // ---- Comments + audit log ----
  const sampleComments = [
    "Thanks for reporting — taking a look now.",
    "Could you confirm your asset tag number?",
    "I've escalated this to the hardware vendor.",
    "Workaround applied; please verify on your end.",
    "Closing as resolved. Reach out if it recurs.",
  ];
  const internalNotes = [
    "Vendor ticket #44213 opened.",
    "Waiting on manager approval for the spend.",
    "Known issue after the firmware rollout.",
  ];

  for (let i = 0; i < insertedTickets.length; i++) {
    const t = insertedTickets[i];

    // Creation audit entry for every ticket.
    db.insert(auditLog)
      .values({
        orgId: org.id,
        actorId: t.requesterId,
        ticketId: t.id,
        action: "created",
        fromValue: null,
        toValue: t.subject,
        createdAt: t.createdAt,
      })
      .run();

    if (t.assigneeId) {
      db.insert(auditLog)
        .values({
          orgId: org.id,
          actorId: t.assigneeId,
          ticketId: t.id,
          action: "claimed",
          fromValue: null,
          toValue: String(t.assigneeId),
          createdAt: (t.firstResponseAt ?? t.createdAt) - 5 * MIN,
        })
        .run();

      // Public reply from the agent.
      db.insert(comments)
        .values({
          ticketId: t.id,
          authorId: t.assigneeId,
          body: pick(sampleComments, i),
          isInternal: false,
          createdAt: t.firstResponseAt ?? t.createdAt + HOUR,
        })
        .run();

      // Occasional internal note.
      if (i % 4 === 0) {
        db.insert(comments)
          .values({
            ticketId: t.id,
            authorId: t.assigneeId,
            body: pick(internalNotes, i),
            isInternal: true,
            createdAt: (t.firstResponseAt ?? t.createdAt) + 15 * MIN,
          })
          .run();
      }
    }

    if (t.status === "resolved" || t.status === "closed") {
      db.insert(auditLog)
        .values({
          orgId: org.id,
          actorId: t.assigneeId,
          ticketId: t.id,
          action: "status_changed",
          fromValue: "in_progress",
          toValue: t.status,
          createdAt: t.resolvedAt ?? t.updatedAt,
        })
        .run();
    }
  }

  console.log(
    `Seeded: 1 org, ${staff.length + employees.length} users, ${cats.length} categories, ${insertedTickets.length} tickets.`,
  );
  console.log("Login with admin@northwind.test / password123 (all users share that password).");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
