"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardMetrics } from "@/lib/data/dashboard";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type Priority,
  type TicketStatus,
} from "@/lib/constants";

const PRIORITY_COLORS: Record<Priority, string> = {
  urgent: "#dc2626",
  high: "#ea580c",
  normal: "#0284c7",
  low: "#64748b",
};

const STATUS_COLORS: Record<TicketStatus, string> = {
  open: "#2563eb",
  in_progress: "#d97706",
  waiting: "#9333ea",
  resolved: "#059669",
  closed: "#64748b",
};

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h3 className="mb-4 text-sm font-medium text-slate-700">{title}</h3>
      {children}
    </div>
  );
}

export function DashboardCharts({ metrics }: { metrics: DashboardMetrics }) {
  const priorityData = metrics.byPriority.map((d) => ({
    name: PRIORITY_LABELS[d.priority],
    value: d.count,
    color: PRIORITY_COLORS[d.priority],
  }));

  const statusData = metrics.byStatus
    .filter((d) => d.count > 0)
    .map((d) => ({
      name: STATUS_LABELS[d.status],
      value: d.count,
      color: STATUS_COLORS[d.status],
    }));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Ticket volume (last 14 days)">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={metrics.volume}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="count"
              stroke="#2563eb"
              strokeWidth={2}
              dot={{ r: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Active tickets by priority">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={priorityData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
            <Tooltip cursor={{ fill: "#f1f5f9" }} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {priorityData.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Tickets by status">
        <ResponsiveContainer width="100%" height={240}>
          <PieChart>
            <Pie
              data={statusData}
              dataKey="value"
              nameKey="name"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={2}
            >
              {statusData.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="mt-3 flex flex-wrap gap-3 text-xs">
          {statusData.map((d) => (
            <span key={d.name} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: d.color }}
              />
              {d.name} ({d.value})
            </span>
          ))}
        </div>
      </Card>

      <Card title="Tickets by category">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={metrics.byCategory} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fontSize: 12 }}
              stroke="#94a3b8"
            />
            <YAxis
              type="category"
              dataKey="name"
              width={140}
              tick={{ fontSize: 12 }}
              stroke="#94a3b8"
            />
            <Tooltip cursor={{ fill: "#f1f5f9" }} />
            <Bar dataKey="count" fill="#2563eb" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
