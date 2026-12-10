import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Avatar, Badge, Button, Input, ProgressBar, Skeleton, Tabs } from "@/components/common";
import { getErrorMessage } from "@/services/api";
import { projectService } from "@/services/projectService";
import { useUIStore } from "@/stores/uiStore";

export default function ProjectDetailPage() {
  const { projectId = "" } = useParams<{ projectId: string }>();
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const [activeTab, setActiveTab] = useState("overview");
  const [msTitle, setMsTitle] = useState("");
  const [msDueDate, setMsDueDate] = useState("");

  const { data: project, isLoading } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => projectService.get(projectId),
    enabled: Boolean(projectId),
  });

  const addMilestoneMutation = useMutation({
    mutationFn: () =>
      projectService.createMilestone(projectId, {
        title: msTitle,
        due_date: msDueDate || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
      setMsTitle("");
      setMsDueDate("");
      addToast({ title: "Milestone added", variant: "success" });
    },
    onError: (err) => {
      addToast({ title: "Failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  const toggleMilestoneMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      projectService.updateMilestone(projectId, id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    },
  });

  if (isLoading || !project) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-ink-muted">{project.code}</span>
              <Badge variant="lavender">{project.status.replace("_", " ")}</Badge>
              <Badge variant="success">{project.health.replace("_", " ")}</Badge>
            </div>
            <h1 className="mt-1 text-xl font-semibold text-ink">{project.name}</h1>
          </div>
          <div className="w-48">
            <ProgressBar value={project.progress} showLabel />
          </div>
        </div>
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "milestones", label: "Milestones", count: project.milestones.length },
          { id: "team", label: "Team", count: project.members.length },
          { id: "activity", label: "Activity", count: project.activities.length },
        ]}
      />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 rounded-lg border border-border bg-surface p-5 space-y-3">
            <h2 className="text-sm font-semibold text-ink">Project Charter</h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {project.description || "No project description provided."}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5 space-y-3">
            <h2 className="text-sm font-semibold text-ink">Financials &amp; Timeline</h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Budget</dt>
                <dd className="font-medium tabular-nums">${project.budget.toLocaleString()}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Spent</dt>
                <dd className="font-medium tabular-nums">
                  ${project.spent_budget.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Tasks</dt>
                <dd className="font-medium tabular-nums">
                  {project.completed_task_count} / {project.task_count}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Target End</dt>
                <dd className="font-medium">{project.end_date || "TBD"}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === "milestones" && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (msTitle.trim()) addMilestoneMutation.mutate();
            }}
            className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-surface p-4"
          >
            <div className="flex-1 min-w-[200px]">
              <Input
                label="New Milestone"
                placeholder="e.g. Security Sign-Off"
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Input
                label="Due Date"
                type="date"
                value={msDueDate}
                onChange={(e) => setMsDueDate(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              loading={addMilestoneMutation.isPending}
            >
              Add Milestone
            </Button>
          </form>

          <div className="rounded-lg border border-border bg-surface divide-y divide-border">
            {project.milestones.map((ms) => (
              <div key={ms.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{ms.title}</p>
                  <p className="text-xs text-ink-muted">Due: {ms.due_date || "Unscheduled"}</p>
                </div>
                <Button
                  size="sm"
                  variant={ms.status === "completed" ? "secondary" : "outline"}
                  leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  onClick={() =>
                    toggleMilestoneMutation.mutate({
                      id: ms.id,
                      status: ms.status === "completed" ? "in_progress" : "completed",
                    })
                  }
                >
                  {ms.status === "completed" ? "Completed" : "Mark Complete"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "team" && (
        <div className="rounded-lg border border-border bg-surface divide-y divide-border">
          {project.members.map((m) => (
            <div key={m.id} className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                <Avatar name={m.full_name} size="sm" />
                <div>
                  <p className="text-sm font-medium text-ink">{m.full_name}</p>
                  <p className="text-xs text-ink-muted">{m.job_title || m.email}</p>
                </div>
              </div>
              <Badge variant="neutral">{m.project_role}</Badge>
            </div>
          ))}
        </div>
      )}

      {activeTab === "activity" && (
        <div className="rounded-lg border border-border bg-surface divide-y divide-border">
          {project.activities.map((a) => (
            <div key={a.id} className="px-4 py-3">
              <p className="text-xs text-ink">{a.summary}</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {new Date(a.created_at).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
