"use client";

import { useRef } from "react";

/**
 * A <select> embedded in a form that submits the form on change.
 * Used for inline status/priority/assignee controls backed by server actions.
 */
export function AutoSubmitSelect({
  name,
  defaultValue,
  options,
  label,
  className,
}: {
  name: string;
  defaultValue: string;
  options: { value: string; label: string }[];
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSelectElement>(null);
  return (
    <select
      ref={ref}
      name={name}
      defaultValue={defaultValue}
      aria-label={label}
      onChange={() => ref.current?.form?.requestSubmit()}
      className={
        className ??
        "w-full rounded-lg border border-border bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
      }
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
