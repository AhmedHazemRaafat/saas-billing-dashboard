import { type OrgMemberRole, type UserRole } from "@prisma/client";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { ApiError } from "@/lib/api-utils";
import prisma from "@/lib/prisma";
import { slugify } from "@/lib/utils";

export async function getSession() {
  return auth();
}

export async function requireAuth(): Promise<Session> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new ApiError(401, "Unauthorized", "UNAUTHORIZED");
  }
  return session;
}

export async function requireAdmin(): Promise<Session> {
  const session = await requireAuth();
  if (session.user.role !== "ADMIN") {
    throw new ApiError(403, "Admin access required", "FORBIDDEN");
  }
  return session;
}

export async function requireOrgAccess(organizationId: string): Promise<Session> {
  const session = await requireAuth();
  if (
    session.user.role !== "ADMIN" &&
    session.user.organizationId !== organizationId
  ) {
    throw new ApiError(403, "Access denied to this organization", "FORBIDDEN");
  }
  return session;
}

export async function requireBillingAccess() {
  const session = await requireAuth();
  const canManage =
    session.user.role === "ADMIN" ||
    session.user.orgRole === "OWNER" ||
    session.user.orgRole === "ADMIN";

  if (!canManage) {
    throw new ApiError(
      403,
      "Only organization owners and admins can manage billing",
      "FORBIDDEN"
    );
  }
  return session;
}

export async function generateUniqueOrgSlug(name: string): Promise<string> {
  const base = slugify(name) || "organization";
  let slug = base;
  let counter = 1;

  while (await prisma.organization.findUnique({ where: { slug } })) {
    slug = `${base}-${counter}`;
    counter += 1;
  }

  return slug;
}

export type AuthContext = {
  userId: string;
  email: string;
  name: string | null | undefined;
  role: UserRole;
  organizationId: string;
  organizationSlug: string;
  orgRole: OrgMemberRole;
};

export function getAuthContext(session: Session): AuthContext {
  return {
    userId: session.user.id,
    email: session.user.email!,
    name: session.user.name,
    role: session.user.role,
    organizationId: session.user.organizationId,
    organizationSlug: session.user.organizationSlug,
    orgRole: session.user.orgRole,
  };
}
