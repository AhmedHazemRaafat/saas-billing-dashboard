import { NextRequest } from "next/server";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { syncProjectsUsageRecord } from "@/lib/usage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await requireAuth();

    const project = await prisma.project.findFirst({
      where: {
        id: params.id,
        organizationId: session.user.organizationId,
      },
    });

    if (!project) {
      throw new ApiError(404, "Project not found", "NOT_FOUND");
    }

    await prisma.project.delete({ where: { id: project.id } });
    await syncProjectsUsageRecord(session.user.organizationId);

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        organizationId: session.user.organizationId,
        action: "DELETE",
        entityType: "Project",
        entityId: project.id,
      },
    });

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
