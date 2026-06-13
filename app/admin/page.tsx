import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { auth } from "@/lib/auth";
import { getAdminStats } from "@/lib/admin";

export const metadata = {
  title: "Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  const stats = await getAdminStats();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Platform analytics
        </h1>
        <p className="text-muted-foreground">
          MRR, subscriptions, churn, and recent signups
        </p>
      </div>
      <AdminDashboard stats={stats} />
    </div>
  );
}
