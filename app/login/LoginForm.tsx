"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { login, type LoginState } from "@/app/actions/auth";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@northwind.test" },
  { label: "Manager", email: "manager@northwind.test" },
  { label: "Agent", email: "riley@northwind.test" },
  { label: "Employee", email: "jordan@northwind.test" },
];

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
    >
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(login, {});
  const [email, setEmail] = useState("admin@northwind.test");
  const [password, setPassword] = useState("password123");

  return (
    <div className="w-full max-w-sm">
      <div className="lg:hidden mb-8 flex items-center gap-2 text-lg font-semibold">
        <div className="h-8 w-8 rounded-lg bg-blue-600 grid place-items-center text-white">
          H
        </div>
        Helpdesk
      </div>

      <h2 className="text-2xl font-semibold">Sign in</h2>
      <p className="mt-1 text-sm text-muted">
        Use a demo account below, or enter your credentials.
      </p>

      <form action={formAction} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium mb-1">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium mb-1">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {state.error && (
          <p className="text-sm text-red-600">{state.error}</p>
        )}

        <SubmitButton />
      </form>

      <div className="mt-6">
        <p className="text-xs uppercase tracking-wide text-muted mb-2">
          Quick sign-in
        </p>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              onClick={() => {
                setEmail(a.email);
                setPassword("password123");
              }}
              className="rounded-lg border border-border bg-white px-3 py-2 text-sm hover:bg-slate-50 text-left"
            >
              <span className="font-medium">{a.label}</span>
              <span className="block text-xs text-muted truncate">
                {a.email}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          All demo accounts use password{" "}
          <code className="rounded bg-slate-100 px-1">password123</code>
        </p>
      </div>
    </div>
  );
}
