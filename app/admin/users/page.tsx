import { requireAdmin } from "@/lib/guards";
import { AutoSubmitSelect } from "@/components/AutoSubmitSelect";
import { getUsers, getTeams } from "@/lib/data/lookups";
import { updateUserRole, updateUserTeam } from "@/app/actions/admin";
import { ROLES, ROLE_LABELS } from "@/lib/constants";

export default async function AdminUsersPage() {
  const admin = await requireAdmin();
  const users = getUsers(admin.orgId);
  const teams = getTeams(admin.orgId);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium hidden sm:table-cell">Email</th>
            <th className="px-4 py-3 font-medium">Role</th>
            <th className="px-4 py-3 font-medium">Team</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
              <td className="px-4 py-3 hidden sm:table-cell text-muted">
                {u.email}
              </td>
              <td className="px-4 py-3">
                <form action={updateUserRole}>
                  <input type="hidden" name="userId" value={u.id} />
                  <AutoSubmitSelect
                    name="role"
                    defaultValue={u.role}
                    label={`Role for ${u.name}`}
                    options={ROLES.map((r) => ({
                      value: r,
                      label: ROLE_LABELS[r],
                    }))}
                    className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </form>
              </td>
              <td className="px-4 py-3">
                <form action={updateUserTeam}>
                  <input type="hidden" name="userId" value={u.id} />
                  <AutoSubmitSelect
                    name="teamId"
                    defaultValue={String(u.teamId ?? 0)}
                    label={`Team for ${u.name}`}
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
