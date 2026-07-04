import type { Metadata } from "next";
import { CtaSection } from "@/components/marketing/cta-section";
import { DashboardPreview } from "@/components/marketing/dashboard-preview";
import { Features } from "@/components/marketing/features";
import { Hero } from "@/components/marketing/hero";
import { Pricing } from "@/components/marketing/pricing";

export const metadata: Metadata = {
  title: "SaaS Billing Dashboard — Subscription management for modern teams",
  description:
    "Multi-tenant subscription billing with Stripe integration, usage tracking, plan limits, admin analytics, and GDPR tools. Explore before you sign up.",
};

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Features />
      <DashboardPreview />
      <Pricing />
      <CtaSection />
    </>
  );
}
