import { redirect } from "next/navigation";
import { BillingClient } from "@/components/billing/billing-client";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export const metadata = {
  title: "Billing",
};

type SearchParams = {
  success?: string;
  canceled?: string;
  updated?: string;
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const [subscription, plans, invoices] = await Promise.all([
    prisma.subscription.findUnique({
      where: { organizationId: session.user.organizationId },
      include: { plan: true },
    }),
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.invoice.findMany({
      where: { organizationId: session.user.organizationId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const canManage =
    session.user.role === "ADMIN" ||
    session.user.orgRole === "OWNER" ||
    session.user.orgRole === "ADMIN";

  let flash: {
    type: "success" | "canceled" | "updated";
    message: string;
  } | null = null;

  if (searchParams.success) {
    flash = {
      type: "success",
      message: "Subscription activated successfully!",
    };
  } else if (searchParams.canceled) {
    flash = {
      type: "canceled",
      message: "Checkout was canceled. No changes were made.",
    };
  } else if (searchParams.updated) {
    flash = {
      type: "updated",
      message: "Your plan has been updated successfully.",
    };
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Billing</h1>
        <p className="text-muted-foreground">
          Manage your subscription, plans, and invoices
        </p>
      </div>

      <BillingClient
        subscription={
          subscription
            ? {
                ...subscription,
                currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
                plan: subscription.plan,
              }
            : null
        }
        plans={plans}
        invoices={invoices.map((inv) => ({
          ...inv,
          createdAt: inv.createdAt.toISOString(),
        }))}
        canManage={canManage}
        flash={flash}
      />
    </div>
  );
}
