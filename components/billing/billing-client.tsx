"use client";

import { format } from "date-fns";
import { ExternalLink, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPlanPrice } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";

type Plan = {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  priceMonthly: number;
  maxUsers: number | null;
  maxProjects: number | null;
  stripePriceId: string | null;
  sortOrder: number;
};

const PLAN_ORDER: Record<string, number> = {
  free: 0,
  pro: 1,
  enterprise: 2,
};

type Subscription = {
  id: string;
  status: string;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
  plan: Plan;
};

type Invoice = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  invoiceUrl: string | null;
  pdfUrl: string | null;
};

function statusBadgeVariant(status: string) {
  switch (status) {
    case "ACTIVE":
    case "PAID":
      return "success" as const;
    case "PAST_DUE":
    case "OPEN":
      return "warning" as const;
    case "CANCELED":
    case "VOID":
      return "destructive" as const;
    default:
      return "secondary" as const;
  }
}

function formatLimit(value: number | null) {
  return value === null ? "Unlimited" : String(value);
}

export function BillingClient({
  subscription,
  plans,
  invoices,
  canManage,
  flash,
}: {
  subscription: Subscription | null;
  plans: Plan[];
  invoices: Invoice[];
  canManage: boolean;
  flash?: { type: "success" | "canceled" | "updated"; message: string } | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentPlanName = subscription?.plan.name ?? "free";

  async function handleCheckout(planId: string) {
    setLoading(`checkout-${planId}`);
    setError(null);

    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Checkout failed");
        setLoading(null);
        return;
      }

      if (data.updated) {
        router.push("/billing?updated=true");
        router.refresh();
        return;
      }

      window.location.href = data.url;
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(null);
    }
  }

  async function handlePortal() {
    setLoading("portal");
    setError(null);

    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Failed to open billing portal");
        setLoading(null);
        return;
      }

      window.location.href = data.url;
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(null);
    }
  }

  async function handleCancel(immediate = false) {
    if (
      !confirm(
        immediate
          ? "Cancel immediately and downgrade to Free?"
          : "Cancel at end of billing period?"
      )
    ) {
      return;
    }

    setLoading(immediate ? "cancel-now" : "cancel");
    setError(null);

    try {
      const res = await fetch("/api/billing/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ immediate }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Cancellation failed");
        setLoading(null);
        return;
      }

      router.refresh();
      setLoading(null);
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(null);
    }
  }

  async function handleResume() {
    setLoading("resume");
    setError(null);

    try {
      const res = await fetch("/api/billing/resume", { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Failed to resume subscription");
        setLoading(null);
        return;
      }

      router.refresh();
      setLoading(null);
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(null);
    }
  }

  return (
    <div className="space-y-8">
      {flash && (
        <FormMessage
          message={flash.message}
          variant={flash.type === "canceled" ? "error" : "success"}
        />
      )}
      <FormMessage message={error} />

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Current subscription</CardTitle>
              <CardDescription>
                {subscription?.plan.displayName ?? "Free"} plan
              </CardDescription>
            </div>
            <Badge variant={statusBadgeVariant(subscription?.status ?? "ACTIVE")}>
              {subscription?.status ?? "ACTIVE"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          {subscription?.currentPeriodEnd && (
            <p>
              Current period ends:{" "}
              {format(new Date(subscription.currentPeriodEnd), "MMM d, yyyy")}
            </p>
          )}
          {subscription?.cancelAtPeriodEnd && (
            <p className="text-yellow-600 dark:text-yellow-400">
              Cancels at end of billing period
            </p>
          )}
        </CardContent>
        {canManage && subscription?.plan.name !== "free" && (
          <CardFooter className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={handlePortal}
              disabled={!!loading}
            >
              {loading === "portal" && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Manage in Stripe
            </Button>
            {subscription?.cancelAtPeriodEnd ? (
              <Button
                variant="outline"
                onClick={handleResume}
                disabled={!!loading}
              >
                {loading === "resume" && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Resume subscription
              </Button>
            ) : (
              <Button
                variant="destructive"
                onClick={() => handleCancel(false)}
                disabled={!!loading}
              >
                {loading === "cancel" && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Cancel subscription
              </Button>
            )}
          </CardFooter>
        )}
      </Card>

      <div>
        <h2 className="mb-4 text-lg font-semibold">Plans</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = plan.name === currentPlanName;
            const canUpgrade =
              canManage &&
              !isCurrent &&
              plan.name !== "free" &&
              plan.stripePriceId;

            return (
              <Card
                key={plan.id}
                className={isCurrent ? "border-primary" : undefined}
              >
                <CardHeader>
                  <CardTitle>{plan.displayName}</CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                  <p className="text-2xl font-bold">
                    {formatPlanPrice(plan.priceMonthly)}
                  </p>
                </CardHeader>
                <CardContent className="space-y-1 text-sm text-muted-foreground">
                  <p>{formatLimit(plan.maxUsers)} users</p>
                  <p>{formatLimit(plan.maxProjects)} projects</p>
                </CardContent>
                <CardFooter>
                  {isCurrent ? (
                    <Badge variant="secondary">Current plan</Badge>
                  ) : canUpgrade ? (
                    <Button
                      className="w-full"
                      onClick={() => handleCheckout(plan.id)}
                      disabled={!!loading}
                    >
                      {loading === `checkout-${plan.id}` && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      {PLAN_ORDER[plan.name] > PLAN_ORDER[currentPlanName]
                        ? "Upgrade"
                        : "Switch plan"}
                    </Button>
                  ) : plan.name === "free" ? (
                    <p className="text-sm text-muted-foreground">
                      Default plan
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Stripe price not configured
                    </p>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold">Invoice history</h2>
        {invoices.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No invoices yet
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Invoice</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell>
                        {format(new Date(invoice.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        {formatCurrency(invoice.amount, invoice.currency)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusBadgeVariant(invoice.status)}>
                          {invoice.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {invoice.invoiceUrl && (
                          <a
                            href={invoice.invoiceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-sm text-primary hover:underline"
                          >
                            View
                            <ExternalLink className="ml-1 h-3 w-3" />
                          </a>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
