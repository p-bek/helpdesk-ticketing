"use client";

import { useEffect, useState } from "react";
import { formatDuration } from "@/lib/sla";

/** Live-updating SLA countdown for active tickets. */
export function SlaTimer({
  dueAt,
  terminal,
}: {
  dueAt: number | null;
  terminal: boolean;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (terminal || dueAt == null) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [terminal, dueAt]);

  if (dueAt == null) return <span className="text-muted">No SLA</span>;

  const remaining = dueAt - now;
  if (terminal) {
    return <span className="text-muted">Clock stopped</span>;
  }
  if (remaining <= 0) {
    return (
      <span className="font-medium text-red-600">
        Overdue by {formatDuration(-remaining)}
      </span>
    );
  }
  const soon = remaining <= 2 * 60 * 60 * 1000;
  return (
    <span className={soon ? "font-medium text-amber-600" : "font-medium"}>
      {formatDuration(remaining)} remaining
    </span>
  );
}
