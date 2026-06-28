import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "../db";
import { teams, categories, users, slaPolicies } from "../db/schema";

export function getTeams(orgId: number) {
  return db
    .select()
    .from(teams)
    .where(eq(teams.orgId, orgId))
    .orderBy(asc(teams.name))
    .all();
}

export function getCategories(orgId: number) {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      defaultTeamId: categories.defaultTeamId,
      defaultPriority: categories.defaultPriority,
      defaultTeamName: teams.name,
    })
    .from(categories)
    .leftJoin(teams, eq(categories.defaultTeamId, teams.id))
    .where(eq(categories.orgId, orgId))
    .orderBy(asc(categories.name))
    .all();
}

export function getAgents(orgId: number) {
  return db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      teamId: users.teamId,
    })
    .from(users)
    .where(
      and(
        eq(users.orgId, orgId),
        inArray(users.role, ["agent", "manager", "admin"]),
      ),
    )
    .orderBy(asc(users.name))
    .all();
}

export function getUsers(orgId: number) {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      teamId: users.teamId,
      teamName: teams.name,
      createdAt: users.createdAt,
    })
    .from(users)
    .leftJoin(teams, eq(users.teamId, teams.id))
    .where(eq(users.orgId, orgId))
    .orderBy(asc(users.name))
    .all();
}

export function getSlaPolicies(orgId: number) {
  return db
    .select()
    .from(slaPolicies)
    .where(eq(slaPolicies.orgId, orgId))
    .all();
}
