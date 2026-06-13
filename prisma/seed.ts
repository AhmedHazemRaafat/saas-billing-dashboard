import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const plans = [
    {
      name: "free",
      displayName: "Free",
      description: "For individuals getting started",
      priceMonthly: 0,
      maxUsers: 1,
      maxProjects: 5,
      sortOrder: 0,
      stripePriceId: null,
    },
    {
      name: "pro",
      displayName: "Pro",
      description: "For growing teams",
      priceMonthly: 2900,
      maxUsers: 10,
      maxProjects: null,
      sortOrder: 1,
      stripePriceId: process.env.STRIPE_PRICE_PRO ?? null,
    },
    {
      name: "enterprise",
      displayName: "Enterprise",
      description: "For large organizations",
      priceMonthly: 9900,
      maxUsers: null,
      maxProjects: null,
      sortOrder: 2,
      stripePriceId: process.env.STRIPE_PRICE_ENTERPRISE ?? null,
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { name: plan.name },
      update: plan,
      create: plan,
    });
  }

  console.log("Seeded plans:", plans.map((p) => p.displayName).join(", "));

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    const freePlan = await prisma.plan.findUnique({ where: { name: "free" } });
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    const email = adminEmail.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });

    if (!existing) {
      const user = await prisma.user.create({
        data: {
          email,
          name: "Platform Admin",
          passwordHash,
          role: "ADMIN",
          emailVerified: new Date(),
        },
      });

      const org = await prisma.organization.create({
        data: { name: "Admin Organization", slug: "admin-org" },
      });

      await prisma.organizationMember.create({
        data: {
          userId: user.id,
          organizationId: org.id,
          role: "OWNER",
        },
      });

      if (freePlan) {
        await prisma.subscription.create({
          data: {
            organizationId: org.id,
            planId: freePlan.id,
            status: "ACTIVE",
          },
        });
      }

      console.log("Seeded admin user:", email);
    } else {
      await prisma.user.update({
        where: { email },
        data: { role: "ADMIN" },
      });
      console.log("Updated existing user to ADMIN:", email);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
