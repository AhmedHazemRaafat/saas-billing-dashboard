import crypto from "crypto";
import { NextRequest } from "next/server";
import { handleApiError, successResponse } from "@/lib/api-utils";
import { sendPasswordResetEmail } from "@/lib/emails";
import prisma from "@/lib/prisma";
import { forgotPasswordSchema } from "@/lib/validations";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = forgotPasswordSchema.parse(body);
    const normalizedEmail = email.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    // Always return success to prevent email enumeration
    if (!user) {
      return successResponse({
        message: "If an account exists, a reset link has been sent.",
      });
    }

    await prisma.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.passwordResetToken.create({
      data: {
        token,
        userId: user.id,
        expiresAt,
      },
    });

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name ?? "there",
        token,
      });
    } catch (emailError) {
      console.error("Password reset email failed:", emailError);
    }

    return successResponse({
      message: "If an account exists, a reset link has been sent.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
