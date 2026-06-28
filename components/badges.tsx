import {
  PRIORITY_LABELS,
  PRIORITY_STYLES,
  STATUS_LABELS,
  STATUS_STYLES,
  type Priority,
  type TicketStatus,
} from "@/lib/constants";
import { getSlaState } from "@/lib/sla";

function Pill({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <Pill className={STATUS_STYLES[status]}>{STATUS_LABELS[status]}</Pill>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <Pill className={PRIORITY_STYLES[priority]}>
      {PRIORITY_LABELS[priority]}
    </Pill>
  );
}

const SLA_STYLES: Record<string, string> = {
  none: "bg-slate-100 text-slate-500 ring-slate-500/20",
  ok: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  soon: "bg-amber-50 text-amber-700 ring-amber-600/20",
  breached: "bg-red-50 text-red-700 ring-red-600/20",
  met: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

export function SlaBadge({
  ticket,
}: {
  ticket: { status: string; slaDueAt: number | null; resolvedAt: number | null };
}) {
  const sla = getSlaState(ticket);
  if (sla.level === "none") return null;
  return <Pill className={SLA_STYLES[sla.level]}>{sla.label}</Pill>;
}
