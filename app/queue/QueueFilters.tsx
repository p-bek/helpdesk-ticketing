"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  PRIORITIES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TICKET_STATUSES,
} from "@/lib/constants";

type Option = { value: string; label: string };

export function QueueFilters({
  teams,
  agents,
}: {
  teams: Option[];
  agents: Option[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");

  const update = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString());
      if (value && value !== "all") next.set(key, value);
      else next.delete(key);
      next.delete("page");
      router.replace(`/queue?${next.toString()}`);
    },
    [params, router],
  );

  // Debounce the free-text search.
  useEffect(() => {
    const handle = setTimeout(() => {
      if ((params.get("q") ?? "") !== search) update("q", search);
    }, 350);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const selectCls =
    "rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500";

  const active = (k: string, fallback = "all") => params.get(k) ?? fallback;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search subject or description…"
        className={`${selectCls} min-w-56 flex-1`}
      />

      <select
        value={active("status", "active")}
        onChange={(e) => update("status", e.target.value)}
        className={selectCls}
      >
        <option value="active">Active</option>
        <option value="all">All statuses</option>
        {TICKET_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>

      <select
        value={active("priority")}
        onChange={(e) => update("priority", e.target.value)}
        className={selectCls}
      >
        <option value="all">All priorities</option>
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>
            {PRIORITY_LABELS[p]}
          </option>
        ))}
      </select>

      <select
        value={active("team")}
        onChange={(e) => update("team", e.target.value)}
        className={selectCls}
      >
        <option value="all">All teams</option>
        {teams.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>

      <select
        value={active("assignee")}
        onChange={(e) => update("assignee", e.target.value)}
        className={selectCls}
      >
        <option value="all">Any assignee</option>
        <option value="unassigned">Unassigned</option>
        {agents.map((a) => (
          <option key={a.value} value={a.value}>
            {a.label}
          </option>
        ))}
      </select>

      <select
        value={active("sort", "priority")}
        onChange={(e) => update("sort", e.target.value)}
        className={selectCls}
      >
        <option value="priority">Sort: Priority</option>
        <option value="sla">Sort: SLA due</option>
        <option value="newest">Sort: Newest</option>
        <option value="oldest">Sort: Oldest</option>
      </select>
    </div>
  );
}
