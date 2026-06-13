"use client";

import { Loader2, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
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

type Project = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
};

type UsageSummary = {
  limits: { maxUsers: number | null; maxProjects: number | null };
  usage: { members: number; projects: number; apiCalls: number };
};

export function ProjectsPanel({
  projects: initialProjects,
  usage,
}: {
  projects: Project[];
  usage: UsageSummary;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const atLimit =
    usage.limits.maxProjects !== null &&
    usage.usage.projects >= usage.limits.maxProjects;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Failed to create project");
        setLoading(false);
        return;
      }

      setProjects((prev) => [data.project, ...prev]);
      setName("");
      router.refresh();
      setLoading(false);
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this project?")) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to delete");
        setLoading(false);
        return;
      }

      setProjects((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
      setLoading(false);
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Projects</CardTitle>
        <CardDescription>
          {usage.usage.projects}
          {usage.limits.maxProjects !== null
            ? ` / ${usage.limits.maxProjects}`
            : ""}{" "}
          projects used this period
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <FormMessage message={error} />

        <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1 space-y-2">
            <Label htmlFor="project-name" className="sr-only">
              Project name
            </Label>
            <Input
              id="project-name"
              placeholder="New project name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={atLimit || loading}
            />
          </div>
          <Button type="submit" disabled={atLimit || loading || !name.trim()}>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Create
              </>
            )}
          </Button>
        </form>

        {atLimit && (
          <p className="text-sm text-yellow-600 dark:text-yellow-400">
            Project limit reached. Upgrade your plan to create more.
          </p>
        )}

        {projects.length === 0 ? (
          <p className="text-sm text-muted-foreground">No projects yet</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {projects.map((project) => (
              <li
                key={project.id}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <div>
                  <p className="font-medium">{project.name}</p>
                  {project.description && (
                    <p className="text-sm text-muted-foreground">
                      {project.description}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(project.id)}
                  disabled={loading}
                  aria-label={`Delete ${project.name}`}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
