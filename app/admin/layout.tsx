import { requireAdmin } from "@/lib/guards";
import { AppShell } from "@/components/AppShell";
import { NavLinks } from "@/components/NavLinks";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  return (
    <AppShell user={user}>
      <h1 className="text-2xl font-semibold">Administration</h1>
      <p className="text-sm text-muted">
        Manage users, routing, and service-level policies.
      </p>
      <div className="mt-4 border-b border-border pb-3">
        <NavLinks
          items={[
            { href: "/admin/users", label: "Users" },
            { href: "/admin/categories", label: "Categories" },
            { href: "/admin/sla", label: "SLA policies" },
          ]}
        />
      </div>
      <div className="mt-6">{children}</div>
    </AppShell>
  );
}
