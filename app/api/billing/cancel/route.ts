import { NextRequest } from "next/server";
import { handleApiError, successResponse } from "@/lib/api-utils";
import { cancelSubscription } from "@/lib/stripe-helpers";
import { requireBillingAccess } from "@/lib/session";
import { cancelSubscriptionSchema } from "@/lib/validations";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const session = await requireBillingAccess();
    const body = await request.json().catch(() => ({}));
    const { immediate } = cancelSubscriptionSchema.parse(body);

    const result = await cancelSubscription({
      organizationId: session.user.organizationId,
      immediate,
    });

    return successResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}
