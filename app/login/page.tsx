import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 text-white p-12">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <div className="h-8 w-8 rounded-lg bg-blue-500 grid place-items-center">
            H
          </div>
          Helpdesk
        </div>
        <div className="space-y-6 max-w-md">
          <h1 className="text-3xl font-semibold leading-tight">
            Internal support, handled with care.
          </h1>
          <p className="text-slate-300">
            Submit IT, HR, and Facilities requests. Agents triage, assign, and
            resolve against SLAs — with full audit history and dashboards.
          </p>
          <ul className="text-sm text-slate-400 space-y-2">
            <li>• Role-based access for employees, agents, and managers</li>
            <li>• SLA timers with breach highlighting</li>
            <li>• Immutable audit log on every change</li>
          </ul>
        </div>
        <p className="text-xs text-slate-500">
          Portfolio demo • Next.js · Drizzle · SQLite
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <LoginForm />
      </div>
    </div>
  );
}
