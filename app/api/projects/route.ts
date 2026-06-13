import { NextRequest } from "next/server";
import { handleApiError, successResponse } from "@/lib/api-utils";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/session";
import { assertProjectLimit, syncProjectsUsageRecord } from "@/lib/usage";
import { createProjectSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireAuth();

    const projects = await prisma.project.findMany({
      where: { organizationId: session.user.organizationId },
      orderBy: { createdAt: "desc" },
    });

    return successResponse({ projects });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const data = createProjectSchema.parse(body);

    await assertProjectLimit(session.user.organizationId);

    const project = await prisma.project.create({
      data: {
        organizationId: session.user.organizationId,
        name: data.name,
        description: data.description,
      },
    });

    await syncProjectsUsageRecord(session.user.organizationId);

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        organizationId: session.user.organizationId,
        action: "CREATE",
        entityType: "Project",
        entityId: project.id,
        metadata: { name: project.name },
      },
    });

    return successResponse({ project }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
