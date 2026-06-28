import Link from "next/link";
import { requireUser } from "@/lib/guards";
import { AppShell } from "@/components/AppShell";
import { getCategories } from "@/lib/data/lookups";
import { NewTicketForm } from "./NewTicketForm";

export default async function NewTicketPage() {
  const user = await requireUser();
  const categories = getCategories(user.orgId);

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm text-muted hover:underline">
          ← Back
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Submit a request</h1>
        <p className="mt-1 text-muted">
          Describe your issue. We&apos;ll route it to the right team and start
          the SLA clock automatically.
        </p>

        <div className="mt-6 rounded-2xl border border-border bg-card p-6">
          <NewTicketForm
            categories={categories.map((c) => ({
              id: c.id,
              name: c.name,
              defaultPriority: c.defaultPriority,
              defaultTeamName: c.defaultTeamName,
            }))}
          />
        </div>
      </div>
    </AppShell>
  );
}
