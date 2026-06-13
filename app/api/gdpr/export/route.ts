import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { exportUserData } from "@/lib/gdpr";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireAuth();
    const data = await exportUserData(session.user.id);

    if (!data) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        organizationId: session.user.organizationId,
        action: "EXPORT_DATA",
        entityType: "User",
        entityId: session.user.id,
      },
    });

    return new NextResponse(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="data-export-${session.user.id}.json"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
