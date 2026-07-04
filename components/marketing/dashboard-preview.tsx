import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const mockProjects = [
  { name: "Marketing Site", status: "Active", created: "Mar 12, 2026" },
  { name: "Mobile App API", status: "Active", created: "Feb 28, 2026" },
  { name: "Internal Tools", status: "Active", created: "Jan 15, 2026" },
];

export function DashboardPreview() {
  return (
    <section id="preview" className="bg-muted/30 px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            See what you&apos;re signing up for
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            A clean, data-rich dashboard that gives teams instant visibility into
            their plan, usage, and projects — no guesswork required.
          </p>
        </div>

        <div className="mt-12 overflow-hidden rounded-xl border bg-background shadow-2xl shadow-primary/5">
          <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-3">
            <div className="flex gap-1.5">
              <span className="h-3 w-3 rounded-full bg-red-400/80" />
              <span className="h-3 w-3 rounded-full bg-yellow-400/80" />
              <span className="h-3 w-3 rounded-full bg-green-400/80" />
            </div>
            <span className="ml-2 text-xs text-muted-foreground">
              app.example.com/dashboard
            </span>
          </div>

          <div className="border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold">Welcome back, Alex</p>
                <p className="text-sm text-muted-foreground">
                  Acme Corp · Pro plan
                </p>
              </div>
              <div className="hidden gap-4 text-sm text-muted-foreground sm:flex">
                <span className="font-medium text-foreground">Dashboard</span>
                <span>Billing</span>
                <span>Settings</span>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Current plan</CardDescription>
                  <CardTitle className="text-2xl">Pro</CardTitle>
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
                    4{" "}
                    <span className="text-base font-normal text-muted-foreground">
                      / 10
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Users in your org
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Projects</CardDescription>
                  <CardTitle className="text-2xl">12</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Unlimited on Pro
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>API calls</CardDescription>
                  <CardTitle className="text-2xl">8,432</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Tracked this month
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Projects</CardTitle>
                <CardDescription>
                  Manage your organization&apos;s projects
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="pb-3 pr-4 font-medium">Name</th>
                        <th className="pb-3 pr-4 font-medium">Status</th>
                        <th className="pb-3 font-medium">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mockProjects.map((project) => (
                        <tr key={project.name} className="border-b last:border-0">
                          <td className="py-3 pr-4 font-medium">{project.name}</td>
                          <td className="py-3 pr-4">
                            <Badge variant="secondary">{project.status}</Badge>
                          </td>
                          <td className="py-3 text-muted-foreground">
                            {project.created}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Preview of the authenticated dashboard ·{" "}
          <span className="font-medium text-foreground">
            Create a free account to explore the full app
          </span>
        </p>
      </div>
    </section>
  );
}
