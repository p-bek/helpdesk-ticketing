"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  createTicket,
  type CreateTicketState,
} from "@/app/actions/tickets";
import { PRIORITIES, PRIORITY_LABELS } from "@/lib/constants";

type Cat = {
  id: number;
  name: string;
  defaultPriority: string;
  defaultTeamName: string | null;
};

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
    >
      {pending ? "Submitting…" : "Submit request"}
    </button>
  );
}

export function NewTicketForm({ categories }: { categories: Cat[] }) {
  const [state, formAction] = useActionState<CreateTicketState, FormData>(
    createTicket,
    {},
  );
  const [categoryId, setCategoryId] = useState(
    categories[0]?.id.toString() ?? "",
  );
  const selected = useMemo(
    () => categories.find((c) => c.id.toString() === categoryId),
    [categories, categoryId],
  );
  const [priority, setPriority] = useState(
    categories[0]?.defaultPriority ?? "normal",
  );

  const inputCls =
    "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="categoryId" className="block text-sm font-medium mb-1">
          Category
        </label>
        <select
          id="categoryId"
          name="categoryId"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            const c = categories.find(
              (x) => x.id.toString() === e.target.value,
            );
            if (c) setPriority(c.defaultPriority);
          }}
          className={inputCls}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {selected?.defaultTeamName && (
          <p className="mt-1 text-xs text-muted">
            Routes to the{" "}
            <span className="font-medium">{selected.defaultTeamName}</span> team.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="subject" className="block text-sm font-medium mb-1">
          Subject
        </label>
        <input
          id="subject"
          name="subject"
          type="text"
          placeholder="Short summary of your request"
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium mb-1">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={6}
          placeholder="Include any details, error messages, or steps to reproduce."
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor="priority" className="block text-sm font-medium mb-1">
          Priority
        </label>
        <select
          id="priority"
          name="priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className={`${inputCls} max-w-xs`}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-muted">
          Suggested from the category — adjust if needed.
        </p>
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <div className="flex justify-end">
        <Submit />
      </div>
    </form>
  );
}
