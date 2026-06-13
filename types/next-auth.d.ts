import { type UserRole } from "@prisma/client";
import { type DefaultSession } from "next-auth";

export type OrgMemberRole = "OWNER" | "ADMIN" | "MEMBER";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      organizationId: string;
      organizationSlug: string;
      orgRole: OrgMemberRole;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: UserRole;
    organizationId?: string;
    organizationSlug?: string;
    orgRole?: OrgMemberRole;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: UserRole;
    organizationId: string;
    organizationSlug: string;
    orgRole: OrgMemberRole;
  }
}

export type SessionUser = {
  id: string;
  email: string;
  name?: string | null;
  role: UserRole;
  organizationId: string;
  organizationSlug: string;
  orgRole: OrgMemberRole;
};
