import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { loginSchema } from "@/lib/validations";
import prisma from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({
          where: { email: email.toLowerCase() },
          include: {
            memberships: {
              include: { organization: true },
              orderBy: { createdAt: "asc" },
              take: 1,
            },
          },
        });

        if (!user?.passwordHash) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        const membership = user.memberships[0];
        if (!membership) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
          organizationId: membership.organizationId,
          organizationSlug: membership.organization.slug,
          orgRole: membership.role,
        };
      },
    }),
  ],
  events: {
    async signIn({ user }) {
      const membership = await prisma.organizationMember.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          organizationId: membership?.organizationId,
          action: "LOGIN",
          entityType: "User",
          entityId: user.id,
        },
      });
    },
    async signOut(message) {
      const token = "token" in message ? message.token : null;
      if (token?.sub) {
        const membership = await prisma.organizationMember.findFirst({
          where: { userId: token.sub },
          orderBy: { createdAt: "asc" },
        });

        await prisma.auditLog.create({
          data: {
            userId: token.sub,
            organizationId: membership?.organizationId,
            action: "LOGOUT",
            entityType: "User",
            entityId: token.sub,
          },
        });
      }
    },
  },
});
