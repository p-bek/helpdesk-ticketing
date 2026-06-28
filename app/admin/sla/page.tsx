import { requireAdmin } from "@/lib/guards";
import { getSlaPolicies } from "@/lib/data/lookups";
import { updateSlaPolicy } from "@/app/actions/admin";
import {
  PRIORITY_LABELS,
  PRIORITY_RANK,
  type Priority,
} from "@/lib/constants";

function hrs(mins: number): string {
  const h = mins / 60;
  return Number.isInteger(h) ? `${h}h` : `${(h).toFixed(1)}h`;
}

export default async function AdminSlaPage() {
  const admin = await requireAdmin();
  const policies = getSlaPolicies(admin.orgId).sort(
    (a, b) =>
      PRIORITY_RANK[a.priority as Priority] -
      PRIORITY_RANK[b.priority as Priority],
  );

  const inputCls =
    "w-24 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Targets are measured in minutes from ticket creation. The resolve target
        drives the SLA countdown shown across the app.
      </p>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">
                Response &amp; resolve targets (minutes)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {policies.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {PRIORITY_LABELS[p.priority as Priority]}
                </td>
                <td className="px-4 py-3" colSpan={3}>
                  <form
                    action={updateSlaPolicy}
                    className="flex flex-wrap items-center gap-3"
                  >
                    <input type="hidden" name="policyId" value={p.id} />
                    <span className="flex items-center gap-2">
                      <input
                        name="responseMinutes"
                        type="number"
                        min={1}
                        defaultValue={p.responseMinutes}
                        className={inputCls}
                      />
                      <span className="text-xs text-muted">
                        ({hrs(p.responseMinutes)})
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <input
                        name="resolveMinutes"
                        type="number"
                        min={1}
                        defaultValue={p.resolveMinutes}
                        className={inputCls}
                      />
                      <span className="text-xs text-muted">
                        ({hrs(p.resolveMinutes)})
                      </span>
                    </span>
                    <button
                      type="submit"
                      className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
                    >
                      Save
                    </button>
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
