import { handleApiError, successResponse } from "@/lib/api-utils";
import { resumeSubscription } from "@/lib/stripe-helpers";
import { requireBillingAccess } from "@/lib/session";

export const runtime = "nodejs";

export async function POST() {
  try {
    const session = await requireBillingAccess();

    const result = await resumeSubscription(session.user.organizationId);

    return successResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}
