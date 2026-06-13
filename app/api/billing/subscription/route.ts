import { handleApiError, successResponse } from "@/lib/api-utils";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireAuth();

    const subscription = await prisma.subscription.findUnique({
      where: { organizationId: session.user.organizationId },
      include: { plan: true },
    });

    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    return successResponse({ subscription, plans });
  } catch (error) {
    return handleApiError(error);
  }
}
