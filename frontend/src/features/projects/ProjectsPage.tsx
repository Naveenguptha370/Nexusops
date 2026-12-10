import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, FolderKanban, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  ProgressBar,
  Select,
  Skeleton,
} from "@/components/common";
import { getErrorMessage } from "@/services/api";
import { projectService, type ProjectItem } from "@/services/projectService";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";

const projectSchema = z.object({
  name: z.string().min(2, "Project name is required"),
  code: z.string().min(2, "Code is required (e.g. VNG-201)").max(24),
  description: z.string().optional(),
  status: z.enum(["planning", "active", "on_hold", "completed", "cancelled"]),
  health: z.enum(["on_track", "at_risk", "off_track"]),
  budget: z.coerce.number().min(0, "Budget must be non-negative"),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

type ProjectForm = z.infer<typeof projectSchema>;

const statusVariant: Record<string, "neutral" | "lavender" | "warning" | "success" | "danger"> = {
  planning: "neutral",
  active: "lavender",
  on_hold: "warning",
  completed: "success",
  cancelled: "danger",
};

const healthVariant: Record<string, "success" | "warning" | "danger"> = {
  on_track: "success",
  at_risk: "warning",
  off_track: "danger",
};

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const addToast = useUIStore((s) => s.addToast);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [healthFilter, setHealthFilter] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);

  const canManage =
    user?.role === "super_admin" ||
    user?.role === "org_admin" ||
    user?.role === "project_manager";
  const canDelete = user?.role === "super_admin" || user?.role === "org_admin";

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects", search, statusFilter, healthFilter, includeArchived],
    queryFn: () =>
      projectService.list({
        search: search || undefined,
        status: statusFilter || undefined,
        health: healthFilter || undefined,
        include_archived: includeArchived,
      }),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
    defaultValues: { status: "planning", health: "on_track", budget: 50000 },
  });

  const createMutation = useMutation({
    mutationFn: (data: ProjectForm) =>
      projectService.create({
        ...data,
        start_date: data.start_date || undefined,
        end_date: data.end_date || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["executive-dashboard"] });
      addToast({ title: "Project created", variant: "success" });
      setCreateOpen(false);
      reset();
    },
    onError: (err) => {
      addToast({ title: "Create failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  const archiveMutation = useMutation({
    mutationFn: ({ id, is_archived }: { id: string; is_archived: boolean }) =>
      projectService.update(id, { is_archived }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      addToast({ title: "Project updated", variant: "success" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => projectService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["executive-dashboard"] });
      addToast({ title: "Project deleted", variant: "success" });
      setDeleteTarget(null);
    },
    onError: (err) => {
      addToast({ title: "Delete failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Projects</h1>
          <p className="text-xs text-ink-muted">
            Manage delivery portfolios, budgets, milestones, and team allocations.
          </p>
        </div>
        {canManage && (
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New Project
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or code..."
            className="h-9 w-full rounded-md border border-border bg-surface pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-lavender-500 focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        >
          <option value="">All Statuses</option>
          <option value="planning">Planning</option>
          <option value="active">Active</option>
          <option value="on_hold">On Hold</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          aria-label="Filter by health"
          value={healthFilter}
          onChange={(e) => setHealthFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        >
          <option value="">All Health</option>
          <option value="on_track">On Track</option>
          <option value="at_risk">At Risk</option>
          <option value="off_track">Off Track</option>
        </select>
        <label className="inline-flex items-center gap-1.5 text-xs text-ink-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="rounded border-border text-lavender-600 focus:ring-lavender-500"
          />
          Show archived
        </label>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No projects match your filters"
          description="Create a new project or adjust your search criteria."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Health</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Budget</th>
                <th className="px-4 py-3">Manager</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {projects.map((p) => (
                <tr key={p.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      to={`/projects/${p.id}`}
                      className="font-medium text-ink hover:text-lavender-700"
                    >
                      <span className="text-xs font-mono text-ink-muted mr-2">{p.code}</span>
                      {p.name}
                    </Link>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {p.completed_task_count}/{p.task_count} tasks · {p.member_count} members
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant[p.status] || "neutral"}>
                      {p.status.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={healthVariant[p.health] || "neutral"}>
                      {p.health.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 w-40">
                    <ProgressBar value={p.progress} showLabel />
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-ink-secondary">
                    ${p.spent_budget.toLocaleString()} / ${p.budget.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-secondary">
                    {p.manager_name || "Unassigned"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {canManage && (
                        <button
                          type="button"
                          title={p.is_archived ? "Restore" : "Archive"}
                          onClick={() =>
                            archiveMutation.mutate({ id: p.id, is_archived: !p.is_archived })
                          }
                          className="rounded p-1.5 text-ink-muted hover:bg-subtle hover:text-ink"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          title="Delete project"
                          onClick={() => setDeleteTarget(p)}
                          className="rounded p-1.5 text-ink-muted hover:bg-status-danger-bg hover:text-status-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Project"
        description="Initialize a tracked project workspace."
      >
        <form
          onSubmit={handleSubmit((data) => createMutation.mutate(data))}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input label="Project Name" error={errors.name?.message} {...register("name")} />
            </div>
            <Input
              label="Code"
              placeholder="VNG-201"
              error={errors.code?.message}
              {...register("code")}
            />
          </div>
          <Input
            label="Description"
            error={errors.description?.message}
            {...register("description")}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Status"
              options={[
                { label: "Planning", value: "planning" },
                { label: "Active", value: "active" },
                { label: "On Hold", value: "on_hold" },
                { label: "Completed", value: "completed" },
              ]}
              {...register("status")}
            />
            <Select
              label="Health"
              options={[
                { label: "On Track", value: "on_track" },
                { label: "At Risk", value: "at_risk" },
                { label: "Off Track", value: "off_track" },
              ]}
              {...register("health")}
            />
            <Input
              label="Budget ($)"
              type="number"
              error={errors.budget?.message}
              {...register("budget")}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start Date" type="date" {...register("start_date")} />
            <Input label="Target End Date" type="date" {...register("end_date")} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Project
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Project"
        description={`Are you sure you want to permanently delete ${deleteTarget?.code} (${deleteTarget?.name})?`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              Delete Project
            </Button>
          </>
        }
      >
        <p className="text-xs text-ink-secondary">
          All associated tasks, milestones, and member assignments will be removed.
        </p>
      </Modal>
    </div>
  );
}
