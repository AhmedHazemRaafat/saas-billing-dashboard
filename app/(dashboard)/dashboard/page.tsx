import { redirect } from "next/navigation";
import { ProjectsPanel } from "@/components/projects/projects-panel";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { getOrgUsageSummary } from "@/lib/usage";
import prisma from "@/lib/prisma";

export const metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const [organization, usage, projects] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: session.user.organizationId },
      include: {
        subscription: { include: { plan: true } },
        _count: { select: { members: true, projects: true } },
      },
    }),
    getOrgUsageSummary(session.user.organizationId),
    prisma.project.findMany({
      where: { organizationId: session.user.organizationId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const planName = organization?.subscription?.plan.displayName ?? "Free";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Welcome back, {session.user.name?.split(" ")[0] ?? "there"}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {organization?.name} · {planName} plan
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Current plan</CardDescription>
            <CardTitle className="text-2xl">{planName}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Manage subscription in Billing
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Team members</CardDescription>
            <CardTitle className="text-2xl">
              {usage.usage.members}
              {usage.limits.maxUsers !== null && (
                <span className="text-base font-normal text-muted-foreground">
                  {" "}
                  / {usage.limits.maxUsers}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Users in your org</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Projects</CardDescription>
            <CardTitle className="text-2xl">
              {usage.usage.projects}
              {usage.limits.maxProjects !== null && (
                <span className="text-base font-normal text-muted-foreground">
                  {" "}
                  / {usage.limits.maxProjects}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Plan limit enforced</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>API calls</CardDescription>
            <CardTitle className="text-2xl">{usage.usage.apiCalls}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Tracked this month ({usage.period})
            </p>
          </CardContent>
        </Card>
      </div>

      <ProjectsPanel
        projects={projects.map((p) => ({
          ...p,
          createdAt: p.createdAt.toISOString(),
        }))}
        usage={usage}
      />
    </div>
  );
}
