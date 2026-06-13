import { NextRequest } from "next/server";
import { handleApiError, successResponse } from "@/lib/api-utils";
import { requireAuth } from "@/lib/session";
import { getOrgUsageSummary, trackApiUsage } from "@/lib/usage";
import { trackUsageSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireAuth();
    const summary = await getOrgUsageSummary(session.user.organizationId);
    return successResponse(summary);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const { metric, value } = trackUsageSchema.parse(body);

    if (metric !== "API_CALLS") {
      return successResponse({ message: "Metric tracked via resource endpoints" });
    }

    const result = await trackApiUsage(
      session.user.organizationId,
      value ?? 1
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}
