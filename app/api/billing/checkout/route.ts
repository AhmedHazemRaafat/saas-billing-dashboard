import { NextRequest } from "next/server";
import { handleApiError, successResponse } from "@/lib/api-utils";
import {
  createCheckoutSession,
} from "@/lib/stripe-helpers";
import { requireBillingAccess } from "@/lib/session";
import { checkoutSchema } from "@/lib/validations";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const session = await requireBillingAccess();
    const body = await request.json();
    const { planId } = checkoutSchema.parse(body);

    const result = await createCheckoutSession({
      organizationId: session.user.organizationId,
      planId,
      customerEmail: session.user.email!,
      customerName: session.user.name ?? session.user.email!,
    });

    return successResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}
