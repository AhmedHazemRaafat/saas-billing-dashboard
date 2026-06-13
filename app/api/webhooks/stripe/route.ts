import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  sendPaymentFailedEmail,
  sendSubscriptionCancelledEmail,
} from "@/lib/emails";
import { stripe, STRIPE_WEBHOOK_SECRET } from "@/lib/stripe";
import {
  downgradeToFreePlan,
  getOrgOwnerEmail,
  syncInvoiceFromStripe,
  syncSubscriptionFromStripe,
} from "@/lib/stripe-helpers";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!stripe || !STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "Stripe webhooks not configured" },
      { status: 503 }
    );
  }

  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription" && session.subscription) {
          const stripeSubscription = await stripe.subscriptions.retrieve(
            session.subscription as string
          );
          await syncSubscriptionFromStripe(stripeSubscription);

          if (session.metadata?.organizationId) {
            await prisma.auditLog.create({
              data: {
                organizationId: session.metadata.organizationId,
                action: "SUBSCRIBE",
                entityType: "Subscription",
                metadata: {
                  planId: session.metadata.planId,
                  stripeSubscriptionId: stripeSubscription.id,
                },
              },
            });
          }
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const stripeSubscription = event.data.object as Stripe.Subscription;
        await syncSubscriptionFromStripe(stripeSubscription);
        break;
      }

      case "customer.subscription.deleted": {
        const stripeSubscription = event.data.object as Stripe.Subscription;
        const organizationId = stripeSubscription.metadata.organizationId;

        if (organizationId) {
          const previous = await prisma.subscription.findUnique({
            where: { organizationId },
            include: { plan: true },
          });

          await downgradeToFreePlan(organizationId);

          const ownerEmail = await getOrgOwnerEmail(organizationId);
          if (ownerEmail && previous?.plan) {
            try {
              await sendSubscriptionCancelledEmail({
                to: ownerEmail,
                name: "there",
                planName: previous.plan.displayName,
              });
            } catch (emailError) {
              console.error("Cancellation email failed:", emailError);
            }
          }

          await prisma.auditLog.create({
            data: {
              organizationId,
              action: "CANCEL",
              entityType: "Subscription",
              metadata: { stripeSubscriptionId: stripeSubscription.id },
            },
          });
        }
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        await syncInvoiceFromStripe(invoice);
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        await syncInvoiceFromStripe(invoice);

        const organizationId = invoice.metadata?.organizationId;
        const customerId = invoice.customer as string;

        const org = organizationId
          ? await prisma.organization.findUnique({
              where: { id: organizationId },
              include: { subscription: { include: { plan: true } } },
            })
          : await prisma.organization.findFirst({
              where: { stripeCustomerId: customerId },
              include: { subscription: { include: { plan: true } } },
            });

        if (org) {
          if (org.subscription) {
            await prisma.subscription.update({
              where: { id: org.subscription.id },
              data: { status: "PAST_DUE" },
            });
          }

          const ownerEmail = await getOrgOwnerEmail(org.id);
          if (ownerEmail) {
            try {
              await sendPaymentFailedEmail({
                to: ownerEmail,
                name: "there",
                planName: org.subscription?.plan.displayName ?? "paid",
              });
            } catch (emailError) {
              console.error("Payment failed email error:", emailError);
            }
          }
        }
        break;
      }

      default:
        console.log(`Unhandled Stripe event: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook handler error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}
