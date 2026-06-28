import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/guards";
import { AppShell } from "@/components/AppShell";
import { PriorityBadge, SlaBadge, StatusBadge } from "@/components/badges";
import { SlaTimer } from "@/components/SlaTimer";
import { AutoSubmitSelect } from "@/components/AutoSubmitSelect";
import { CommentForm } from "./CommentForm";
import {
  getTicketById,
  getThread,
  getAuditTrail,
} from "@/lib/data/tickets";
import { getAgents } from "@/lib/data/lookups";
import {
  canManageTicket,
  canSeeInternalNotes,
  canViewTicket,
} from "@/lib/rbac";
import {
  assignTicket,
  changePriority,
  changeStatus,
  claimTicket,
} from "@/app/actions/tickets";
import {
  PRIORITIES,
  PRIORITY_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
  TICKET_STATUSES,
  type Priority,
  type Role,
  type TicketStatus,
} from "@/lib/constants";
import { formatDateTime, timeAgo } from "@/lib/format";

function describeAudit(
  action: string,
  from: string | null,
  to: string | null,
  names: Map<string, string>,
): string {
  const name = (v: string | null) =>
    v == null ? "—" : (names.get(v) ?? v);
  switch (action) {
    case "created":
      return "created the ticket";
    case "commented":
      return `added ${to ?? "a comment"}`;
    case "claimed":
      return "claimed the ticket";
    case "assigned":
      return `assigned to ${name(to)}`;
    case "reassigned":
      return `reassigned to ${to === "unassigned" ? "nobody" : name(to)}`;
    case "status_changed":
      return `changed status ${STATUS_LABELS[from as TicketStatus] ?? from} → ${STATUS_LABELS[to as TicketStatus] ?? to}`;
    case "priority_changed":
      return `changed priority ${PRIORITY_LABELS[from as Priority] ?? from} → ${PRIORITY_LABELS[to as Priority] ?? to}`;
    case "closed":
      return "closed the ticket";
    default:
      return action;
  }
}

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ticketId = Number(id);
  if (!Number.isInteger(ticketId)) notFound();

  const user = await requireUser();
  const ticket = getTicketById(ticketId, user.orgId);
  if (!ticket || !canViewTicket(user, ticket)) notFound();

  const isStaff = canManageTicket(user);
  const thread = getThread(ticketId).filter(
    (c) => !c.isInternal || canSeeInternalNotes(user),
  );
  const audit = isStaff ? getAuditTrail(ticketId) : [];
  const agents = isStaff ? getAgents(user.orgId) : [];

  // Map of user id -> name for humanizing audit entries.
  const nameMap = new Map<string, string>();
  for (const a of agents) nameMap.set(String(a.id), a.name);
  nameMap.set(String(ticket.requesterId), ticket.requesterName);
  if (ticket.assigneeId && ticket.assigneeName)
    nameMap.set(String(ticket.assigneeId), ticket.assigneeName);

  const terminal = ticket.status === "resolved" || ticket.status === "closed";

  return (
    <AppShell user={user}>
      <Link
        href={isStaff ? "/queue" : "/"}
        className="text-sm text-muted hover:underline"
      >
        ← Back
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{ticket.subject}</h1>
          <p className="mt-1 text-sm text-muted">
            #{ticket.id} · opened by {ticket.requesterName} ·{" "}
            {timeAgo(ticket.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
          <SlaBadge ticket={ticket} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-xs uppercase tracking-wide text-muted">
              Description
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-slate-700">
              {ticket.description}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 font-semibold">
              Conversation{" "}
              <span className="text-sm font-normal text-muted">
                ({thread.length})
              </span>
            </h2>

            <ul className="space-y-4">
              {thread.length === 0 && (
                <li className="text-sm text-muted">No replies yet.</li>
              )}
              {thread.map((c) => (
                <li
                  key={c.id}
                  className={`rounded-xl border p-4 ${
                    c.isInternal
                      ? "border-amber-200 bg-amber-50"
                      : "border-border bg-white"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium">{c.authorName}</span>
                      <span className="text-xs text-muted">
                        {ROLE_LABELS[c.authorRole as Role] ?? c.authorRole}
                      </span>
                      {c.isInternal && (
                        <span className="rounded bg-amber-200 px-1.5 py-0.5 text-xs font-medium text-amber-900">
                          Internal
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted">
                      {timeAgo(c.createdAt)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-slate-700">
                    {c.body}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-border pt-4">
              <CommentForm ticketId={ticket.id} internalAllowed={isStaff} />
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-3 text-xs uppercase tracking-wide text-muted">
              Details
            </h2>
            <dl className="space-y-3 text-sm">
              <Row label="Requester" value={ticket.requesterName} />
              <Row
                label="Assignee"
                value={ticket.assigneeName ?? "Unassigned"}
              />
              <Row label="Team" value={ticket.teamName ?? "—"} />
              <Row label="Category" value={ticket.categoryName ?? "—"} />
              <div className="flex justify-between gap-2">
                <dt className="text-muted">SLA</dt>
                <dd className="text-right">
                  <SlaTimer dueAt={ticket.slaDueAt} terminal={terminal} />
                </dd>
              </div>
              <Row label="Created" value={formatDateTime(ticket.createdAt)} />
              <Row
                label="First response"
                value={
                  ticket.firstResponseAt
                    ? formatDateTime(ticket.firstResponseAt)
                    : "—"
                }
              />
              {ticket.resolvedAt && (
                <Row
                  label="Resolved"
                  value={formatDateTime(ticket.resolvedAt)}
                />
              )}
            </dl>
          </div>

          {isStaff && (
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <h2 className="text-xs uppercase tracking-wide text-muted">
                Agent controls
              </h2>

              {ticket.assigneeId !== user.id && (
                <form action={claimTicket.bind(null, ticket.id)}>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Claim this ticket
                  </button>
                </form>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium">Status</label>
                <form action={changeStatus}>
                  <input type="hidden" name="ticketId" value={ticket.id} />
                  <AutoSubmitSelect
                    name="status"
                    label="Status"
                    defaultValue={ticket.status}
                    options={TICKET_STATUSES.map((s) => ({
                      value: s,
                      label: STATUS_LABELS[s],
                    }))}
                  />
                </form>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Priority
                </label>
                <form action={changePriority}>
                  <input type="hidden" name="ticketId" value={ticket.id} />
                  <AutoSubmitSelect
                    name="priority"
                    label="Priority"
                    defaultValue={ticket.priority}
                    options={PRIORITIES.map((p) => ({
                      value: p,
                      label: PRIORITY_LABELS[p],
                    }))}
                  />
                </form>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Assignee
                </label>
                <form action={assignTicket}>
                  <input type="hidden" name="ticketId" value={ticket.id} />
                  <AutoSubmitSelect
                    name="assigneeId"
                    label="Assignee"
                    defaultValue={String(ticket.assigneeId ?? 0)}
                    options={[
                      { value: "0", label: "Unassigned" },
                      ...agents.map((a) => ({
                        value: String(a.id),
                        label: a.name,
                      })),
                    ]}
                  />
                </form>
              </div>
            </div>
          )}

          {isStaff && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-3 text-xs uppercase tracking-wide text-muted">
                Audit trail
              </h2>
              <ol className="space-y-3">
                {audit.map((a) => (
                  <li key={a.id} className="flex gap-3 text-sm">
                    <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-slate-300" />
                    <div>
                      <span className="font-medium">
                        {a.actorName ?? "System"}
                      </span>{" "}
                      <span className="text-slate-600">
                        {describeAudit(
                          a.action,
                          a.fromValue,
                          a.toValue,
                          nameMap,
                        )}
                      </span>
                      <div className="text-xs text-muted">
                        {formatDateTime(a.createdAt)}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-slate-700">{value}</dd>
    </div>
  );
}
