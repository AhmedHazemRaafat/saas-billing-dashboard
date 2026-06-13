import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import { sendWelcomeEmail } from "@/lib/emails";
import { generateUniqueOrgSlug } from "@/lib/session";
import prisma from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = registerSchema.parse(body);

    const email = data.email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ApiError(409, "An account with this email already exists", "EMAIL_EXISTS");
    }

    const freePlan = await prisma.plan.findUnique({ where: { name: "free" } });
    if (!freePlan) {
      throw new ApiError(
        500,
        "Free plan not configured. Run npm run db:seed first.",
        "PLAN_MISSING"
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const slug = await generateUniqueOrgSlug(data.organizationName);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          name: data.name,
          passwordHash,
          emailVerified: new Date(),
        },
      });

      const organization = await tx.organization.create({
        data: {
          name: data.organizationName,
          slug,
        },
      });

      await tx.organizationMember.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          role: "OWNER",
        },
      });

      await tx.subscription.create({
        data: {
          organizationId: organization.id,
          planId: freePlan.id,
          status: "ACTIVE",
        },
      });

      await tx.auditLog.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          action: "CREATE",
          entityType: "Organization",
          entityId: organization.id,
          metadata: { organizationName: data.organizationName },
        },
      });

      return { user, organization };
    });

    try {
      await sendWelcomeEmail({
        to: email,
        name: data.name,
        organizationName: data.organizationName,
      });
    } catch (emailError) {
      console.error("Welcome email failed:", emailError);
    }

    return successResponse(
      {
        message: "Account created successfully",
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
        },
        organization: {
          id: result.organization.id,
          name: result.organization.name,
          slug: result.organization.slug,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
