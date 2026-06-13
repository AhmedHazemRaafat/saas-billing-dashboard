import { subMonths, startOfMonth, format } from "date-fns";
import prisma from "@/lib/prisma";

export async function getAdminStats() {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    activeSubscriptions,
    canceledRecently,
    totalUsers,
    recentSignups,
    activeSubsWithPlans,
    paidInvoices,
  ] = await Promise.all([
    prisma.subscription.count({
      where: { status: { in: ["ACTIVE", "TRIALING"] } },
    }),
    prisma.subscription.count({
      where: {
        status: "CANCELED",
        canceledAt: { gte: thirtyDaysAgo },
      },
    }),
    prisma.user.count(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        memberships: {
          take: 1,
          include: { organization: { select: { name: true } } },
        },
      },
    }),
    prisma.subscription.findMany({
      where: { status: { in: ["ACTIVE", "TRIALING"] } },
      include: { plan: true },
    }),
    prisma.invoice.findMany({
      where: { status: "PAID" },
      orderBy: { paidAt: "asc" },
      select: {
        amount: true,
        paidAt: true,
        createdAt: true,
      },
    }),
  ]);

  const mrr = activeSubsWithPlans.reduce(
    (sum, sub) => sum + sub.plan.priceMonthly,
    0
  );

  const churnBase = activeSubscriptions + canceledRecently;
  const churnRate =
    churnBase > 0
      ? Math.round((canceledRecently / churnBase) * 1000) / 10
      : 0;

  const mrrHistory = buildMrrHistory(activeSubsWithPlans, paidInvoices);

  return {
    mrr,
    activeSubscriptions,
    churnRate,
    totalUsers,
    recentSignups: recentSignups.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
      organization:
        user.memberships[0]?.organization.name ?? "—",
    })),
    mrrHistory,
  };
}

function buildMrrHistory(
  activeSubs: { plan: { priceMonthly: number } }[],
  paidInvoices: { amount: number; paidAt: Date | null; createdAt: Date }[]
) {
  const months: { month: string; mrr: number; revenue: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const date = startOfMonth(subMonths(new Date(), i));
    const monthKey = format(date, "yyyy-MM");
    const monthLabel = format(date, "MMM yyyy");

    const revenue = paidInvoices
      .filter((inv) => {
        const paidDate = inv.paidAt ?? inv.createdAt;
        return format(paidDate, "yyyy-MM") === monthKey;
      })
      .reduce((sum, inv) => sum + inv.amount, 0);

    // Use current active MRR for the latest month; historical months use paid revenue as proxy
    const mrr =
      i === 0
        ? activeSubs.reduce((sum, sub) => sum + sub.plan.priceMonthly, 0)
        : revenue;

    months.push({
      month: monthLabel,
      mrr: mrr / 100,
      revenue: revenue / 100,
    });
  }

  return months;
}
