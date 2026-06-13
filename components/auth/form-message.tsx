import { cn } from "@/lib/utils";

export function FormMessage({
  message,
  variant = "error",
  className,
}: {
  message?: string | null;
  variant?: "error" | "success";
  className?: string;
}) {
  if (!message) return null;

  return (
    <div
      className={cn(
        "rounded-md px-3 py-2 text-sm",
        variant === "error"
          ? "bg-destructive/10 text-destructive"
          : "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
        className
      )}
      role="alert"
    >
      {message}
    </div>
  );
}
