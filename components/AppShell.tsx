import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { isStaff, canAdminister } from "@/lib/rbac";
import type { SessionUser } from "@/lib/auth";
import { NavLinks, type NavItem } from "./NavLinks";

function navFor(user: SessionUser): NavItem[] {
  const items: NavItem[] = [{ href: "/", label: "Home" }];
  if (isStaff(user.role)) {
    items.push(
      { href: "/queue", label: "Queue" },
      { href: "/dashboard", label: "Dashboard" },
    );
  }
  if (canAdminister(user)) {
    items.push({ href: "/admin", label: "Admin" });
  }
  return items;
}

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="h-7 w-7 rounded-lg bg-blue-600 grid place-items-center text-white text-sm">
                H
              </span>
              <span className="hidden sm:inline">Helpdesk</span>
            </Link>
            <NavLinks items={navFor(user)} />
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end leading-tight">
              <span className="text-sm font-medium">{user.name}</span>
              <span className="text-xs text-muted">
                {ROLE_LABELS[user.role]}
                {user.teamName ? ` · ${user.teamName}` : ""}
              </span>
            </div>
            <div className="h-8 w-8 rounded-full bg-slate-200 grid place-items-center text-sm font-medium text-slate-700">
              {user.name.charAt(0)}
            </div>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-lg border border-border px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">
        {children}
      </main>
    </div>
  );
}
