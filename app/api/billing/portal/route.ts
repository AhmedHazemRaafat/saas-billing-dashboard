import { handleApiError, successResponse } from "@/lib/api-utils";
import { createBillingPortalSession } from "@/lib/stripe-helpers";
import { requireBillingAccess } from "@/lib/session";

export const runtime = "nodejs";

export async function POST() {
  try {
    const session = await requireBillingAccess();

    const url = await createBillingPortalSession(
      session.user.organizationId
    );

    return successResponse({ url });
  } catch (error) {
    return handleApiError(error);
  }
}
