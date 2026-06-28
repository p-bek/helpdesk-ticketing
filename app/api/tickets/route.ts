import { type NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isStaff } from "@/lib/rbac";
import { getTickets, type TicketFilters } from "@/lib/data/tickets";
import {
  ACTIVE_STATUSES,
  PRIORITIES,
  TICKET_STATUSES,
  type Priority,
  type TicketStatus,
} from "@/lib/constants";

/**
 * GET /api/tickets — filtered, paginated ticket list (JSON).
 * Staff see the whole org; employees are scoped to their own requests.
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const statusParam = sp.get("status") ?? "active";
  let status: TicketStatus[] | undefined;
  if (statusParam === "active") status = ACTIVE_STATUSES;
  else if (statusParam === "all") status = undefined;
  else if (TICKET_STATUSES.includes(statusParam as TicketStatus))
    status = [statusParam as TicketStatus];

  const priorityParam = sp.get("priority");
  const priority =
    priorityParam && PRIORITIES.includes(priorityParam as Priority)
      ? [priorityParam as Priority]
      : undefined;

  const filters: TicketFilters = {
    orgId: user.orgId,
    status,
    priority,
    search: sp.get("q") ?? undefined,
    sort: (sp.get("sort") as TicketFilters["sort"]) ?? "priority",
    page: Number(sp.get("page") ?? 1) || 1,
    pageSize: Number(sp.get("pageSize") ?? 25) || 25,
    // Employees can only ever see their own tickets.
    requesterId: isStaff(user.role) ? undefined : user.id,
  };

  const result = getTickets(filters);
  return NextResponse.json(result);
}
