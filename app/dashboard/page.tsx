import { requireStaff } from "@/lib/guards";
import { AppShell } from "@/components/AppShell";
import { DashboardCharts } from "./DashboardCharts";
import { getDashboardMetrics } from "@/lib/data/dashboard";
import { formatDurationLong } from "@/lib/format";

function Kpi({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "danger";
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="text-sm text-muted">{label}</div>
      <div
        className={`mt-1 text-3xl font-semibold ${
          tone === "danger" ? "text-red-600" : "text-slate-900"
        }`}
      >
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireStaff();
  const m = getDashboardMetrics(user.orgId);

  return (
    <AppShell user={user}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted">
            Operational overview for {user.teamName ?? "your organization"}.
          </p>
        </div>
        <a
          href="/api/export"
          className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          ↓ Export CSV
        </a>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Active tickets" value={String(m.active)} hint={`${m.total} total`} />
        <Kpi
          label="SLA breaches"
          value={String(m.breaches)}
          tone={m.breaches > 0 ? "danger" : "default"}
          hint="overdue or resolved late"
        />
        <Kpi
          label="Avg first response"
          value={formatDurationLong(m.avgFirstResponseMs)}
        />
        <Kpi
          label="Avg resolution"
          value={formatDurationLong(m.avgResolutionMs)}
        />
      </div>

      <div className="mt-6">
        <DashboardCharts metrics={m} />
      </div>
    </AppShell>
  );
}
