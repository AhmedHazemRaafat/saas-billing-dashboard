import { NextRequest } from "next/server";
import { handleApiError, successResponse } from "@/lib/api-utils";
import { deleteUserAccount } from "@/lib/gdpr";
import { requireAuth } from "@/lib/session";
import { deleteAccountSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(request: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    deleteAccountSchema.parse(body);

    await deleteUserAccount(session.user.id);

    return successResponse({
      message: "Account and associated data have been permanently deleted.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
