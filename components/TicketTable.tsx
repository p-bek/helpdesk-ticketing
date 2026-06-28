import Link from "next/link";
import type { TicketListItem } from "@/lib/data/tickets";
import { PriorityBadge, SlaBadge, StatusBadge } from "./badges";
import { timeAgo } from "@/lib/format";

export function TicketTable({
  items,
  emptyLabel = "No tickets match your filters.",
}: {
  items: TicketListItem[];
  emptyLabel?: string;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Ticket</th>
            <th className="px-4 py-3 font-medium hidden md:table-cell">
              Requester
            </th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Priority</th>
            <th className="px-4 py-3 font-medium hidden lg:table-cell">
              Assignee
            </th>
            <th className="px-4 py-3 font-medium">SLA</th>
            <th className="px-4 py-3 font-medium hidden sm:table-cell">
              Updated
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((t) => (
            <tr key={t.id} className="group hover:bg-slate-50/70">
              <td className="px-4 py-3">
                <Link
                  href={`/tickets/${t.id}`}
                  className="font-medium text-slate-900 group-hover:text-blue-700"
                >
                  {t.subject}
                </Link>
                <div className="text-xs text-muted">
                  #{t.id}
                  {t.categoryName ? ` · ${t.categoryName}` : ""}
                  {t.commentCount > 0 ? ` · ${t.commentCount} 💬` : ""}
                </div>
              </td>
              <td className="px-4 py-3 hidden md:table-cell text-slate-600">
                {t.requesterName}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={t.status} />
              </td>
              <td className="px-4 py-3">
                <PriorityBadge priority={t.priority} />
              </td>
              <td className="px-4 py-3 hidden lg:table-cell text-slate-600">
                {t.assigneeName ?? (
                  <span className="text-muted italic">Unassigned</span>
                )}
              </td>
              <td className="px-4 py-3">
                <SlaBadge ticket={t} />
              </td>
              <td className="px-4 py-3 hidden sm:table-cell text-muted whitespace-nowrap">
                {timeAgo(t.updatedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
