import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@prisma/client";
import type { OrgMemberRole } from "@/types/next-auth.d";

export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  providers: [],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
        token.organizationId = user.organizationId!;
        token.organizationSlug = user.organizationSlug!;
        token.orgRole = user.orgRole!;
      }

      if (trigger === "update" && session?.user) {
        const updated = session.user as {
          organizationId?: string;
          organizationSlug?: string;
          orgRole?: OrgMemberRole;
        };
        if (updated.organizationId) token.organizationId = updated.organizationId;
        if (updated.organizationSlug)
          token.organizationSlug = updated.organizationSlug;
        if (updated.orgRole) token.orgRole = updated.orgRole;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
        session.user.organizationId = token.organizationId as string;
        session.user.organizationSlug = token.organizationSlug as string;
        session.user.orgRole = token.orgRole as OrgMemberRole;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
