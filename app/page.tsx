import Link from "next/link";
import { requireUser } from "@/lib/guards";
import { AppShell } from "@/components/AppShell";
import { TicketTable } from "@/components/TicketTable";
import { getTickets } from "@/lib/data/tickets";
import { isStaff } from "@/lib/rbac";
import { ACTIVE_STATUSES } from "@/lib/constants";

export default async function HomePage() {
  const user = await requireUser();

  // Tickets this person requested.
  const mine = getTickets({
    orgId: user.orgId,
    requesterId: user.id,
    sort: "newest",
    pageSize: 10,
  });

  // Staff get an extra "assigned to me" view.
  const assigned = isStaff(user.role)
    ? getTickets({
        orgId: user.orgId,
        assigneeId: user.id,
        status: ACTIVE_STATUSES,
        sort: "sla",
        pageSize: 10,
      })
    : null;

  return (
    <AppShell user={user}>
      <section className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-700 p-8 text-white">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold">
            Hi {user.name.split(" ")[0]}, need a hand?
          </h1>
          <p className="mt-2 text-slate-300">
            Submit an IT, HR, or Facilities request and the right team will pick
            it up. Track progress and replies right here.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/tickets/new"
              className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium hover:bg-blue-400"
            >
              + Submit a request
            </Link>
            {isStaff(user.role) && (
              <Link
                href="/queue"
                className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-inset ring-white/20 hover:bg-white/20"
              >
                Go to queue
              </Link>
            )}
          </div>
        </div>
      </section>

      {assigned && (
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Assigned to me</h2>
            <Link
              href={`/queue?assignee=${user.id}`}
              className="text-sm text-blue-600 hover:underline"
            >
              View in queue →
            </Link>
          </div>
          <TicketTable
            items={assigned.items}
            emptyLabel="You have no active tickets assigned. Nice work!"
          />
        </section>
      )}

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">My requests</h2>
          <span className="text-sm text-muted">{mine.total} total</span>
        </div>
        <TicketTable
          items={mine.items}
          emptyLabel="You haven't submitted any requests yet."
        />
      </section>
    </AppShell>
  );
}
