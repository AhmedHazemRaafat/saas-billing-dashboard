import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import prisma from "@/lib/prisma";
import { resetPasswordSchema } from "@/lib/validations";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, password } = resetPasswordSchema.parse(body);

    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      throw new ApiError(400, "Invalid or expired reset token", "INVALID_TOKEN");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.delete({
        where: { id: resetToken.id },
      }),
    ]);

    const membership = await prisma.organizationMember.findFirst({
      where: { userId: resetToken.userId },
      orderBy: { createdAt: "asc" },
    });

    await prisma.auditLog.create({
      data: {
        userId: resetToken.userId,
        organizationId: membership?.organizationId,
        action: "UPDATE",
        entityType: "User",
        entityId: resetToken.userId,
        metadata: { action: "password_reset" },
      },
    });

    return successResponse({
      message: "Password reset successfully. You can now sign in.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
