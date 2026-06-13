import { type UsageMetric } from "@prisma/client";
import { ApiError } from "@/lib/api-utils";
import { getPlanLimits, isWithinLimit } from "@/lib/plans";
import prisma from "@/lib/prisma";
import { getCurrentPeriod } from "@/lib/utils";

export async function getOrgPlan(organizationId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });

  if (!subscription?.plan) {
    const freePlan = await prisma.plan.findUnique({ where: { name: "free" } });
    if (!freePlan) throw new ApiError(500, "Free plan not configured");
    return freePlan;
  }

  return subscription.plan;
}

export async function getOrgUsageSummary(organizationId: string) {
  const plan = await getOrgPlan(organizationId);
  const limits = getPlanLimits(plan);
  const period = getCurrentPeriod();

  const [memberCount, projectCount, apiUsage] = await Promise.all([
    prisma.organizationMember.count({ where: { organizationId } }),
    prisma.project.count({ where: { organizationId } }),
    prisma.usageRecord.findUnique({
      where: {
        organizationId_metric_period: {
          organizationId,
          metric: "API_CALLS",
          period,
        },
      },
    }),
  ]);

  return {
    plan: {
      name: plan.name,
      displayName: plan.displayName,
    },
    limits,
    usage: {
      members: memberCount,
      projects: projectCount,
      apiCalls: apiUsage?.value ?? 0,
    },
    period,
  };
}

export async function assertProjectLimit(organizationId: string) {
  const plan = await getOrgPlan(organizationId);
  const limits = getPlanLimits(plan);
  const projectCount = await prisma.project.count({ where: { organizationId } });

  if (!isWithinLimit(projectCount, limits.maxProjects)) {
    throw new ApiError(
      403,
      `Project limit reached (${limits.maxProjects} on ${plan.displayName} plan). Upgrade to create more.`,
      "PROJECT_LIMIT_REACHED"
    );
  }
}

export async function assertMemberLimit(organizationId: string) {
  const plan = await getOrgPlan(organizationId);
  const limits = getPlanLimits(plan);
  const memberCount = await prisma.organizationMember.count({
    where: { organizationId },
  });

  if (!isWithinLimit(memberCount, limits.maxUsers)) {
    throw new ApiError(
      403,
      `User limit reached (${limits.maxUsers} on ${plan.displayName} plan). Upgrade to add more members.`,
      "USER_LIMIT_REACHED"
    );
  }
}

export async function trackApiUsage(
  organizationId: string,
  increment = 1
) {
  const plan = await getOrgPlan(organizationId);
  const period = getCurrentPeriod();

  const record = await prisma.usageRecord.upsert({
    where: {
      organizationId_metric_period: {
        organizationId,
        metric: "API_CALLS",
        period,
      },
    },
    create: {
      organizationId,
      metric: "API_CALLS",
      period,
      value: increment,
    },
    update: {
      value: { increment },
    },
  });

  await syncProjectsUsageRecord(organizationId, period);

  return { value: record.value, plan: plan.displayName, period };
}

export async function syncProjectsUsageRecord(
  organizationId: string,
  period?: string
) {
  const currentPeriod = period ?? getCurrentPeriod();
  const projectCount = await prisma.project.count({ where: { organizationId } });

  return prisma.usageRecord.upsert({
    where: {
      organizationId_metric_period: {
        organizationId,
        metric: "PROJECTS",
        period: currentPeriod,
      },
    },
    create: {
      organizationId,
      metric: "PROJECTS" as UsageMetric,
      period: currentPeriod,
      value: projectCount,
    },
    update: {
      value: projectCount,
    },
  });
}
