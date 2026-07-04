import {
  BarChart3,
  CreditCard,
  Gauge,
  Shield,
  Users,
  Zap,
} from "lucide-react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const features = [
  {
    icon: CreditCard,
    title: "Stripe billing integration",
    description:
      "Checkout, customer portal, invoices, and subscription lifecycle — upgrade, cancel, and resume with real Stripe webhooks.",
  },
  {
    icon: Users,
    title: "Multi-tenant organizations",
    description:
      "Each organization gets isolated data, team members, and subscriptions. Perfect for B2B SaaS with per-org billing.",
  },
  {
    icon: Gauge,
    title: "Usage tracking & limits",
    description:
      "Track API calls, team size, and projects against plan limits. Enforce quotas automatically as users grow.",
  },
  {
    icon: BarChart3,
    title: "Admin analytics",
    description:
      "Platform admins get MRR, churn rate, active subscriptions, and signup trends with interactive revenue charts.",
  },
  {
    icon: Shield,
    title: "GDPR-ready settings",
    description:
      "Users can export their data or request account deletion — built-in compliance tools for privacy-conscious products.",
  },
  {
    icon: Zap,
    title: "Project management",
    description:
      "Create and manage projects within your organization. Plan limits keep resource usage predictable and scalable.",
  },
];

export function Features() {
  return (
    <section id="features" className="px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need to run a SaaS
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            From the first signup to recurring revenue — this dashboard covers
            the full subscription lifecycle with real integrations, not mocks.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="border bg-card/50">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-lg">{feature.title}</CardTitle>
                <CardDescription className="text-base leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
