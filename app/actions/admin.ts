"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { users, categories, slaPolicies } from "@/lib/db/schema";
import { requireAdmin } from "@/lib/guards";
import { ROLES, PRIORITIES } from "@/lib/constants";

const roleSchema = z.object({
  userId: z.coerce.number().int().positive(),
  role: z.enum(ROLES),
});

export async function updateUserRole(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = roleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
  });
  if (!parsed.success) return;

  db.update(users)
    .set({ role: parsed.data.role })
    .where(and(eq(users.id, parsed.data.userId), eq(users.orgId, admin.orgId)))
    .run();

  revalidatePath("/admin/users");
}

const teamSchema = z.object({
  userId: z.coerce.number().int().positive(),
  teamId: z.coerce.number().int().nonnegative(), // 0 = no team
});

export async function updateUserTeam(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = teamSchema.safeParse({
    userId: formData.get("userId"),
    teamId: formData.get("teamId"),
  });
  if (!parsed.success) return;

  db.update(users)
    .set({ teamId: parsed.data.teamId || null })
    .where(and(eq(users.id, parsed.data.userId), eq(users.orgId, admin.orgId)))
    .run();

  revalidatePath("/admin/users");
}

const categoryUpdateSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  defaultTeamId: z.coerce.number().int().nonnegative(),
  defaultPriority: z.enum(PRIORITIES),
});

export async function updateCategory(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = categoryUpdateSchema.safeParse({
    categoryId: formData.get("categoryId"),
    defaultTeamId: formData.get("defaultTeamId"),
    defaultPriority: formData.get("defaultPriority"),
  });
  if (!parsed.success) return;

  db.update(categories)
    .set({
      defaultTeamId: parsed.data.defaultTeamId || null,
      defaultPriority: parsed.data.defaultPriority,
    })
    .where(
      and(
        eq(categories.id, parsed.data.categoryId),
        eq(categories.orgId, admin.orgId),
      ),
    )
    .run();

  revalidatePath("/admin/categories");
}

const categoryCreateSchema = z.object({
  name: z.string().min(2).max(60),
  defaultTeamId: z.coerce.number().int().nonnegative(),
  defaultPriority: z.enum(PRIORITIES),
});

export type CategoryCreateState = { error?: string };

export async function createCategory(
  _prev: CategoryCreateState,
  formData: FormData,
): Promise<CategoryCreateState> {
  const admin = await requireAdmin();
  const parsed = categoryCreateSchema.safeParse({
    name: formData.get("name"),
    defaultTeamId: formData.get("defaultTeamId"),
    defaultPriority: formData.get("defaultPriority"),
  });
  if (!parsed.success) {
    return { error: "Please provide a valid category name." };
  }

  db.insert(categories)
    .values({
      orgId: admin.orgId,
      name: parsed.data.name,
      defaultTeamId: parsed.data.defaultTeamId || null,
      defaultPriority: parsed.data.defaultPriority,
    })
    .run();

  revalidatePath("/admin/categories");
  return {};
}

const slaSchema = z.object({
  policyId: z.coerce.number().int().positive(),
  responseMinutes: z.coerce.number().int().min(1).max(100000),
  resolveMinutes: z.coerce.number().int().min(1).max(1000000),
});

export async function updateSlaPolicy(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = slaSchema.safeParse({
    policyId: formData.get("policyId"),
    responseMinutes: formData.get("responseMinutes"),
    resolveMinutes: formData.get("resolveMinutes"),
  });
  if (!parsed.success) return;

  db.update(slaPolicies)
    .set({
      responseMinutes: parsed.data.responseMinutes,
      resolveMinutes: parsed.data.resolveMinutes,
    })
    .where(
      and(
        eq(slaPolicies.id, parsed.data.policyId),
        eq(slaPolicies.orgId, admin.orgId),
      ),
    )
    .run();

  revalidatePath("/admin/sla");
}
