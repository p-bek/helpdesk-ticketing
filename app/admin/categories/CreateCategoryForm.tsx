"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  createCategory,
  type CategoryCreateState,
} from "@/app/actions/admin";
import { PRIORITIES, PRIORITY_LABELS } from "@/lib/constants";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
    >
      {pending ? "Adding…" : "Add category"}
    </button>
  );
}

export function CreateCategoryForm({
  teams,
}: {
  teams: { id: number; name: string }[];
}) {
  const [state, formAction] = useActionState<CategoryCreateState, FormData>(
    createCategory,
    {},
  );
  const cls =
    "rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <form
      action={formAction}
      className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4"
    >
      <div className="flex-1 min-w-48">
        <label className="mb-1 block text-sm font-medium">New category</label>
        <input
          name="name"
          placeholder="e.g. Security & Compliance"
          className={`${cls} w-full`}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Default team</label>
        <select name="defaultTeamId" className={cls} defaultValue="0">
          <option value="0">— None —</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">
          Default priority
        </label>
        <select name="defaultPriority" className={cls} defaultValue="normal">
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>
      </div>
      <Submit />
      {state.error && (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      )}
    </form>
  );
}
