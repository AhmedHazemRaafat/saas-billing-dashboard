"use client";

import { Download, Loader2, Trash2 } from "lucide-react";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function GdprPanel() {
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState<"export" | "delete" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setLoading("export");
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/gdpr/export");
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Export failed");
        setLoading(null);
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `data-export-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);

      setMessage("Your data has been downloaded.");
      setLoading(null);
    } catch {
      setError("Export failed. Please try again.");
      setLoading(null);
    }
  }

  async function handleDelete() {
    if (confirmation !== "DELETE MY ACCOUNT") {
      setError('Type "DELETE MY ACCOUNT" to confirm');
      return;
    }

    if (
      !confirm(
        "This permanently deletes your account and all associated data. This cannot be undone."
      )
    ) {
      return;
    }

    setLoading("delete");
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/gdpr/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DELETE MY ACCOUNT" }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Deletion failed");
        setLoading(null);
        return;
      }

      await signOut({ callbackUrl: "/" });
    } catch {
      setError("Deletion failed. Please try again.");
      setLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Export your data</CardTitle>
          <CardDescription>
            Download a JSON copy of your account, organization, projects, and
            billing data (GDPR right to access).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleExport} disabled={!!loading}>
            {loading === "export" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Download my data
          </Button>
        </CardContent>
      </Card>

      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-destructive">Delete account</CardTitle>
          <CardDescription>
            Permanently delete your account and all associated data. If you are
            the sole organization owner, your entire organization will be
            removed (GDPR right to erasure).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormMessage message={error} />
          <FormMessage message={message} variant="success" />

          <div className="space-y-2">
            <Label htmlFor="confirmation">
              Type <strong>DELETE MY ACCOUNT</strong> to confirm
            </Label>
            <Input
              id="confirmation"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="DELETE MY ACCOUNT"
              disabled={!!loading}
            />
          </div>

          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={!!loading || confirmation !== "DELETE MY ACCOUNT"}
          >
            {loading === "delete" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="mr-2 h-4 w-4" />
            )}
            Permanently delete account
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
