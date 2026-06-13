import { type SubscriptionStatus, type InvoiceStatus } from "@prisma/client";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { ApiError } from "@/lib/api-utils";
import prisma from "@/lib/prisma";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export function ensureStripe(): Stripe {
  if (!stripe) {
    throw new ApiError(
      503,
      "Stripe is not configured. Set STRIPE_SECRET_KEY.",
      "STRIPE_NOT_CONFIGURED"
    );
  }
  return stripe;
}

export function mapStripeSubscriptionStatus(
  status: Stripe.Subscription.Status
): SubscriptionStatus {
  const statusMap: Record<string, SubscriptionStatus> = {
    active: "ACTIVE",
    trialing: "TRIALING",
    past_due: "PAST_DUE",
    canceled: "CANCELED",
    unpaid: "UNPAID",
    incomplete: "INCOMPLETE",
    incomplete_expired: "INCOMPLETE_EXPIRED",
    paused: "PAUSED",
  };
  return statusMap[status] ?? "ACTIVE";
}

export function mapStripeInvoiceStatus(
  status: Stripe.Invoice.Status | null
): InvoiceStatus {
  const statusMap: Record<string, InvoiceStatus> = {
    draft: "DRAFT",
    open: "OPEN",
    paid: "PAID",
    void: "VOID",
    uncollectible: "UNCOLLECTIBLE",
  };
  return status ? statusMap[status] ?? "OPEN" : "OPEN";
}

export async function getOrCreateStripeCustomer({
  organizationId,
  email,
  name,
}: {
  organizationId: string;
  email: string;
  name: string;
}): Promise<string> {
  const stripeClient = ensureStripe();

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
  });

  if (!organization) {
    throw new ApiError(404, "Organization not found", "ORG_NOT_FOUND");
  }

  if (organization.stripeCustomerId) {
    return organization.stripeCustomerId;
  }

  const customer = await stripeClient.customers.create({
    email,
    name,
    metadata: { organizationId },
  });

  await prisma.organization.update({
    where: { id: organizationId },
    data: { stripeCustomerId: customer.id },
  });

  return customer.id;
}

export async function syncSubscriptionFromStripe(
  stripeSubscription: Stripe.Subscription
) {
  const organizationId =
    stripeSubscription.metadata.organizationId ??
    (await prisma.organization.findFirst({
      where: { stripeCustomerId: stripeSubscription.customer as string },
      select: { id: true },
    }))?.id;

  if (!organizationId) {
    console.error(
      "Could not resolve organization for subscription:",
      stripeSubscription.id
    );
    return null;
  }

  const priceId = stripeSubscription.items.data[0]?.price.id;
  if (!priceId) return null;

  const plan = await prisma.plan.findUnique({
    where: { stripePriceId: priceId },
  });

  if (!plan) {
    console.error("No plan found for Stripe price:", priceId);
    return null;
  }

  const subscription = await prisma.subscription.upsert({
    where: { organizationId },
    create: {
      organizationId,
      planId: plan.id,
      stripeSubscriptionId: stripeSubscription.id,
      status: mapStripeSubscriptionStatus(stripeSubscription.status),
      currentPeriodStart: new Date(
        stripeSubscription.current_period_start * 1000
      ),
      currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
      cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
      canceledAt: stripeSubscription.canceled_at
        ? new Date(stripeSubscription.canceled_at * 1000)
        : null,
    },
    update: {
      planId: plan.id,
      stripeSubscriptionId: stripeSubscription.id,
      status: mapStripeSubscriptionStatus(stripeSubscription.status),
      currentPeriodStart: new Date(
        stripeSubscription.current_period_start * 1000
      ),
      currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
      cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
      canceledAt: stripeSubscription.canceled_at
        ? new Date(stripeSubscription.canceled_at * 1000)
        : null,
    },
    include: { plan: true, organization: true },
  });

  return subscription;
}

export async function downgradeToFreePlan(organizationId: string) {
  const freePlan = await prisma.plan.findUnique({ where: { name: "free" } });
  if (!freePlan) {
    throw new ApiError(500, "Free plan not found", "PLAN_MISSING");
  }

  return prisma.subscription.update({
    where: { organizationId },
    data: {
      planId: freePlan.id,
      stripeSubscriptionId: null,
      status: "ACTIVE",
      cancelAtPeriodEnd: false,
      canceledAt: new Date(),
      currentPeriodStart: null,
      currentPeriodEnd: null,
    },
    include: { plan: true },
  });
}

export async function syncInvoiceFromStripe(stripeInvoice: Stripe.Invoice) {
  const organizationId =
    stripeInvoice.metadata?.organizationId ??
    (await prisma.organization.findFirst({
      where: { stripeCustomerId: stripeInvoice.customer as string },
      select: { id: true },
    }))?.id;

  if (!organizationId) {
    console.error("Could not resolve organization for invoice:", stripeInvoice.id);
    return null;
  }

  const subscription = stripeInvoice.subscription
    ? await prisma.subscription.findFirst({
        where: { stripeSubscriptionId: stripeInvoice.subscription as string },
      })
    : await prisma.subscription.findUnique({ where: { organizationId } });

  return prisma.invoice.upsert({
    where: { stripeInvoiceId: stripeInvoice.id },
    create: {
      organizationId,
      subscriptionId: subscription?.id,
      stripeInvoiceId: stripeInvoice.id,
      amount: stripeInvoice.amount_due,
      currency: stripeInvoice.currency,
      status: mapStripeInvoiceStatus(stripeInvoice.status),
      invoiceUrl: stripeInvoice.hosted_invoice_url,
      pdfUrl: stripeInvoice.invoice_pdf,
      periodStart: stripeInvoice.period_start
        ? new Date(stripeInvoice.period_start * 1000)
        : null,
      periodEnd: stripeInvoice.period_end
        ? new Date(stripeInvoice.period_end * 1000)
        : null,
      paidAt: stripeInvoice.status_transitions?.paid_at
        ? new Date(stripeInvoice.status_transitions.paid_at * 1000)
        : null,
    },
    update: {
      amount: stripeInvoice.amount_due,
      status: mapStripeInvoiceStatus(stripeInvoice.status),
      invoiceUrl: stripeInvoice.hosted_invoice_url,
      pdfUrl: stripeInvoice.invoice_pdf,
      paidAt: stripeInvoice.status_transitions?.paid_at
        ? new Date(stripeInvoice.status_transitions.paid_at * 1000)
        : null,
    },
  });
}

export async function createCheckoutSession({
  organizationId,
  planId,
  customerEmail,
  customerName,
}: {
  organizationId: string;
  planId: string;
  customerEmail: string;
  customerName: string;
}) {
  const stripeClient = ensureStripe();

  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan || !plan.stripePriceId) {
    throw new ApiError(
      400,
      "Invalid plan or plan is not available for purchase",
      "INVALID_PLAN"
    );
  }

  if (plan.name === "free") {
    throw new ApiError(400, "Cannot checkout for free plan", "INVALID_PLAN");
  }

  const customerId = await getOrCreateStripeCustomer({
    organizationId,
    email: customerEmail,
    name: customerName,
  });

  const existingSubscription = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });

  // Existing paid subscription — update plan via Stripe API
  if (
    existingSubscription?.stripeSubscriptionId &&
    existingSubscription.plan.name !== "free"
  ) {
    const stripeSub = await stripeClient.subscriptions.retrieve(
      existingSubscription.stripeSubscriptionId
    );

    const updated = await stripeClient.subscriptions.update(
      existingSubscription.stripeSubscriptionId,
      {
        items: [
          {
            id: stripeSub.items.data[0].id,
            price: plan.stripePriceId,
          },
        ],
        proration_behavior: "create_prorations",
        metadata: { organizationId, planId: plan.id },
      }
    );

    await syncSubscriptionFromStripe(updated);

    await prisma.auditLog.create({
      data: {
        organizationId,
        action:
          plan.sortOrder > existingSubscription.plan.sortOrder
            ? "UPGRADE"
            : "DOWNGRADE",
        entityType: "Subscription",
        entityId: existingSubscription.id,
        metadata: {
          fromPlan: existingSubscription.plan.name,
          toPlan: plan.name,
        },
      },
    });

    return { url: `${APP_URL}/billing?updated=true`, updated: true };
  }

  const session = await stripeClient.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: plan.stripePriceId, quantity: 1 }],
    success_url: `${APP_URL}/billing?success=true`,
    cancel_url: `${APP_URL}/billing?canceled=true`,
    metadata: { organizationId, planId: plan.id },
    subscription_data: {
      metadata: { organizationId, planId: plan.id },
    },
  });

  if (!session.url) {
    throw new ApiError(500, "Failed to create checkout session", "CHECKOUT_FAILED");
  }

  return { url: session.url, updated: false };
}

export async function createBillingPortalSession(organizationId: string) {
  const stripeClient = ensureStripe();

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
  });

  if (!organization?.stripeCustomerId) {
    throw new ApiError(
      400,
      "No billing account found. Subscribe to a paid plan first.",
      "NO_CUSTOMER"
    );
  }

  const session = await stripeClient.billingPortal.sessions.create({
    customer: organization.stripeCustomerId,
    return_url: `${APP_URL}/billing`,
  });

  return session.url;
}

export async function cancelSubscription({
  organizationId,
  immediate = false,
}: {
  organizationId: string;
  immediate?: boolean;
}) {
  const stripeClient = ensureStripe();

  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });

  if (!subscription) {
    throw new ApiError(404, "Subscription not found", "NOT_FOUND");
  }

  if (subscription.plan.name === "free") {
    throw new ApiError(400, "Already on free plan", "ALREADY_FREE");
  }

  if (!subscription.stripeSubscriptionId) {
    await downgradeToFreePlan(organizationId);
    return { canceled: true, immediate: true };
  }

  if (immediate) {
    await stripeClient.subscriptions.cancel(subscription.stripeSubscriptionId);
    await downgradeToFreePlan(organizationId);
  } else {
    await stripeClient.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { cancelAtPeriodEnd: true },
    });
  }

  await prisma.auditLog.create({
    data: {
      organizationId,
      action: "CANCEL",
      entityType: "Subscription",
      entityId: subscription.id,
      metadata: { immediate, plan: subscription.plan.name },
    },
  });

  return { canceled: true, immediate };
}

export async function resumeSubscription(organizationId: string) {
  const stripeClient = ensureStripe();

  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
  });

  if (!subscription?.stripeSubscriptionId) {
    throw new ApiError(400, "No active Stripe subscription", "NO_SUBSCRIPTION");
  }

  await stripeClient.subscriptions.update(subscription.stripeSubscriptionId, {
    cancel_at_period_end: false,
  });

  await prisma.subscription.update({
    where: { id: subscription.id },
    data: { cancelAtPeriodEnd: false, canceledAt: null },
  });

  return { resumed: true };
}

export async function getOrgOwnerEmail(organizationId: string): Promise<string | null> {
  const owner = await prisma.organizationMember.findFirst({
    where: { organizationId, role: "OWNER" },
    include: { user: true },
  });
  return owner?.user.email ?? null;
}
