import { handleApiError, successResponse } from "@/lib/api-utils";
import { getAdminStats } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const stats = await getAdminStats();
    return successResponse(stats);
  } catch (error) {
    return handleApiError(error);
  }
}
