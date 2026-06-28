"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { addComment, type CommentState } from "@/app/actions/tickets";

function Submit({ internalAllowed }: { internalAllowed: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex items-center justify-between">
      {internalAllowed ? (
        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            name="isInternal"
            className="rounded border-border"
          />
          Internal note (staff only)
        </label>
      ) : (
        <span />
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? "Posting…" : "Post reply"}
      </button>
    </div>
  );
}

export function CommentForm({
  ticketId,
  internalAllowed,
}: {
  ticketId: number;
  internalAllowed: boolean;
}) {
  const [state, formAction] = useActionState<CommentState, FormData>(
    addComment,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <input type="hidden" name="ticketId" value={ticketId} />
      <textarea
        name="body"
        rows={3}
        placeholder="Write a reply…"
        className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
      />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <Submit internalAllowed={internalAllowed} />
    </form>
  );
}
