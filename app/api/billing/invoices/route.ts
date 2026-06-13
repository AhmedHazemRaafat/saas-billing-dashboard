import { NextRequest } from "next/server";
import { handleApiError, successResponse } from "@/lib/api-utils";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "20", 10), 100);

    const invoices = await prisma.invoice.findMany({
      where: { organizationId: session.user.organizationId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return successResponse({ invoices });
  } catch (error) {
    return handleApiError(error);
  }
}
