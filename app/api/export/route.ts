import { getCurrentUser } from "@/lib/auth";
import { isStaff } from "@/lib/rbac";
import { getTickets } from "@/lib/data/tickets";
import { STATUS_LABELS, PRIORITY_LABELS } from "@/lib/constants";
import { getSlaState } from "@/lib/sla";

function csvCell(value: string | number | null): string {
  const s = value == null ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { items } = getTickets({
    orgId: user.orgId,
    sort: "newest",
    pageSize: 100,
    page: 1,
  });

  const header = [
    "id",
    "subject",
    "status",
    "priority",
    "requester",
    "assignee",
    "team",
    "category",
    "sla",
    "created_at",
    "updated_at",
  ];

  const rows = items.map((t) =>
    [
      t.id,
      t.subject,
      STATUS_LABELS[t.status],
      PRIORITY_LABELS[t.priority],
      t.requesterName,
      t.assigneeName ?? "",
      t.teamName ?? "",
      t.categoryName ?? "",
      getSlaState(t).label,
      new Date(t.createdAt).toISOString(),
      new Date(t.updatedAt).toISOString(),
    ]
      .map(csvCell)
      .join(","),
  );

  const csv = [header.join(","), ...rows].join("\n");
  const filename = `tickets-${new Date().toISOString().slice(0, 10)}.csv`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
