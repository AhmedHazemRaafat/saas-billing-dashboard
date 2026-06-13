import { Plan } from "@prisma/client";

export type PlanLimits = {
  maxUsers: number | null;
  maxProjects: number | null;
};

export const PLAN_LIMITS: Record<string, PlanLimits> = {
  free: { maxUsers: 1, maxProjects: 5 },
  pro: { maxUsers: 10, maxProjects: null },
  enterprise: { maxUsers: null, maxProjects: null },
};

export function getPlanLimits(plan: Pick<Plan, "name" | "maxUsers" | "maxProjects">): PlanLimits {
  return {
    maxUsers: plan.maxUsers,
    maxProjects: plan.maxProjects,
  };
}

export function isWithinLimit(
  current: number,
  limit: number | null
): boolean {
  if (limit === null) return true;
  return current < limit;
}

export function formatPlanPrice(cents: number): string {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(0)}/mo`;
}
