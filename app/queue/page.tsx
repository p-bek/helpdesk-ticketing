import Link from "next/link";
import { requireStaff } from "@/lib/guards";
import { AppShell } from "@/components/AppShell";
import { TicketTable } from "@/components/TicketTable";
import { QueueFilters } from "./QueueFilters";
import { getTickets, type TicketFilters } from "@/lib/data/tickets";
import { getAgents, getTeams } from "@/lib/data/lookups";
import {
  ACTIVE_STATUSES,
  PRIORITIES,
  TICKET_STATUSES,
  type Priority,
  type TicketStatus,
} from "@/lib/constants";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function QueuePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireStaff();
  const sp = await searchParams;

  const teams = getTeams(user.orgId);
  const agents = getAgents(user.orgId);

  // Parse filters from the query string.
  const statusParam = one(sp.status) ?? "active";
  let status: TicketStatus[] | undefined;
  if (statusParam === "active") status = ACTIVE_STATUSES;
  else if (statusParam === "all") status = undefined;
  else if (TICKET_STATUSES.includes(statusParam as TicketStatus))
    status = [statusParam as TicketStatus];

  const priorityParam = one(sp.priority);
  const priority =
    priorityParam && PRIORITIES.includes(priorityParam as Priority)
      ? [priorityParam as Priority]
      : undefined;

  const teamParam = one(sp.team);
  const assigneeParam = one(sp.assignee);
  const sortParam = one(sp.sort) as TicketFilters["sort"];
  const page = Math.max(1, Number(one(sp.page) ?? 1) || 1);

  const filters: TicketFilters = {
    orgId: user.orgId,
    status,
    priority,
    teamId: teamParam && teamParam !== "all" ? Number(teamParam) : undefined,
    assigneeId:
      assigneeParam === "unassigned"
        ? "unassigned"
        : assigneeParam && assigneeParam !== "all"
          ? Number(assigneeParam)
          : undefined,
    search: one(sp.q),
    sort: sortParam ?? "priority",
    page,
    pageSize: 25,
  };

  const { items, total, pageSize } = getTickets(filters);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // Build a query string for pagination links that preserves filters.
  const baseParams = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const val = one(v);
    if (val && k !== "page") baseParams.set(k, val);
  }
  const pageHref = (p: number) => {
    const q = new URLSearchParams(baseParams.toString());
    q.set("page", String(p));
    return `/queue?${q.toString()}`;
  };

  return (
    <AppShell user={user}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Triage queue</h1>
          <p className="text-sm text-muted">
            {total} ticket{total === 1 ? "" : "s"} match your filters
          </p>
        </div>
        <Link
          href="/tickets/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          + New ticket
        </Link>
      </div>

      <div className="mt-5">
        <QueueFilters
          teams={teams.map((t) => ({ value: String(t.id), label: t.name }))}
          agents={agents.map((a) => ({ value: String(a.id), label: a.name }))}
        />
      </div>

      <div className="mt-5">
        <TicketTable items={items} />
      </div>

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2 text-sm">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className="rounded-lg border border-border bg-white px-3 py-1.5 hover:bg-slate-50"
            >
              ← Prev
            </Link>
          ) : (
            <span className="rounded-lg border border-border px-3 py-1.5 text-muted">
              ← Prev
            </span>
          )}
          <span className="px-2 text-muted">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={pageHref(page + 1)}
              className="rounded-lg border border-border bg-white px-3 py-1.5 hover:bg-slate-50"
            >
              Next →
            </Link>
          ) : (
            <span className="rounded-lg border border-border px-3 py-1.5 text-muted">
              Next →
            </span>
          )}
        </div>
      )}
    </AppShell>
  );
}
