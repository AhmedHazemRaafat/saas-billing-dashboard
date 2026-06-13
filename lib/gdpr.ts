import { cancelSubscription } from "@/lib/stripe-helpers";
import prisma from "@/lib/prisma";

export async function exportUserData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      memberships: {
        include: {
          organization: {
            include: {
              subscription: { include: { plan: true } },
              projects: true,
              usageRecords: true,
              invoices: true,
              members: {
                include: {
                  user: {
                    select: { id: true, email: true, name: true, role: true },
                  },
                },
              },
            },
          },
        },
      },
      auditLogs: {
        orderBy: { createdAt: "desc" },
        take: 100,
      },
    },
  });

  if (!user) return null;

  const { passwordHash: _, ...safeUser } = user;

  return {
    exportedAt: new Date().toISOString(),
    user: safeUser,
  };
}

export async function deleteUserAccount(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      memberships: {
        include: {
          organization: {
            include: {
              members: true,
              subscription: { include: { plan: true } },
            },
          },
        },
      },
    },
  });

  if (!user) return { deleted: false };

  const membership = user.memberships[0];
  const organization = membership?.organization;

  if (organization) {
    const isOwner = membership.role === "OWNER";
    const isSoleMember = organization.members.length === 1;

    if (isOwner && isSoleMember) {
      if (
        organization.subscription?.stripeSubscriptionId &&
        organization.subscription.plan.name !== "free"
      ) {
        try {
          await cancelSubscription({
            organizationId: organization.id,
            immediate: true,
          });
        } catch (error) {
          console.error("Stripe cancel during delete failed:", error);
        }
      }

      await prisma.auditLog.create({
        data: {
          organizationId: organization.id,
          userId,
          action: "DELETE_ACCOUNT",
          entityType: "Organization",
          entityId: organization.id,
        },
      });

      await prisma.organization.delete({ where: { id: organization.id } });
      await prisma.user.delete({ where: { id: userId } });
    } else {
      await prisma.auditLog.create({
        data: {
          organizationId: organization.id,
          userId,
          action: "DELETE_ACCOUNT",
          entityType: "User",
          entityId: userId,
        },
      });

      await prisma.organizationMember.delete({
        where: {
          organizationId_userId: {
            organizationId: organization.id,
            userId,
          },
        },
      });

      await prisma.user.delete({ where: { id: userId } });
    }
  } else {
    await prisma.user.delete({ where: { id: userId } });
  }

  return { deleted: true };
}
