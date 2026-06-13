import Link from "next/link";
import { cn } from "@/lib/utils";

export function AuthCard({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-background to-muted/30 px-4 py-12">
      <div className={cn("w-full max-w-md", className)}>
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="text-sm font-medium text-primary hover:underline"
          >
            SaaS Billing Dashboard
          </Link>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">{title}</h1>
          {description && (
            <p className="mt-2 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        <div className="rounded-lg border bg-card p-6 shadow-sm">{children}</div>
      </div>
    </div>
  );
}
