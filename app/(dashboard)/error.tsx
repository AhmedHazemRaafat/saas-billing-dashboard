"use client";

import { ErrorBoundary } from "@/components/error-boundary";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorBoundary>
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-8">
        <h2 className="text-xl font-semibold">Dashboard error</h2>
        <p className="text-muted-foreground">{error.message}</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </ErrorBoundary>
  );
}
