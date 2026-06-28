import { requireAdmin } from "@/lib/guards";
import { AutoSubmitSelect } from "@/components/AutoSubmitSelect";
import { getCategories, getTeams } from "@/lib/data/lookups";
import { updateCategory } from "@/app/actions/admin";
import { PRIORITIES, PRIORITY_LABELS } from "@/lib/constants";
import { CreateCategoryForm } from "./CreateCategoryForm";

export default async function AdminCategoriesPage() {
  const admin = await requireAdmin();
  const categories = getCategories(admin.orgId);
  const teams = getTeams(admin.orgId);

  return (
    <div className="space-y-5">
      <CreateCategoryForm teams={teams.map((t) => ({ id: t.id, name: t.name }))} />

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Routes to team</th>
              <th className="px-4 py-3 font-medium">Default priority</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {c.name}
                </td>
                <td className="px-4 py-3">
                  <form action={updateCategory}>
                    <input type="hidden" name="categoryId" value={c.id} />
                    <input
                      type="hidden"
                      name="defaultPriority"
                      value={c.defaultPriority}
                    />
                    <AutoSubmitSelect
                      name="defaultTeamId"
                      defaultValue={String(c.defaultTeamId ?? 0)}
                      label={`Team for ${c.name}`}
                      options={[
                        { value: "0", label: "— None —" },
                        ...teams.map((t) => ({
                          value: String(t.id),
                          label: t.name,
                        })),
                      ]}
                      className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </form>
                </td>
                <td className="px-4 py-3">
                  <form action={updateCategory}>
                    <input type="hidden" name="categoryId" value={c.id} />
                    <input
                      type="hidden"
                      name="defaultTeamId"
                      value={String(c.defaultTeamId ?? 0)}
                    />
                    <AutoSubmitSelect
                      name="defaultPriority"
                      defaultValue={c.defaultPriority}
                      label={`Priority for ${c.name}`}
                      options={PRIORITIES.map((p) => ({
                        value: p,
                        label: PRIORITY_LABELS[p],
                      }))}
                      className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
