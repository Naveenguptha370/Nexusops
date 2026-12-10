import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  Kanban,
  List,
  MessageSquare,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
} from "@/components/common";
import { getErrorMessage } from "@/services/api";
import { projectService } from "@/services/projectService";
import {
  taskService,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
} from "@/services/taskService";
import { useUIStore } from "@/stores/uiStore";
import { cn } from "@/utils/cn";

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: "backlog", label: "Backlog" },
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "In Progress" },
  { id: "in_review", label: "In Review" },
  { id: "completed", label: "Completed" },
];

const priorityVariant: Record<TaskPriority, "neutral" | "lavender" | "warning" | "danger"> = {
  low: "neutral",
  medium: "lavender",
  high: "warning",
  urgent: "danger",
};

const taskSchema = z.object({
  project_id: z.string().min(1, "Project is required"),
  title: z.string().min(2, "Task title is required"),
  description: z.string().optional(),
  status: z.enum(["backlog", "todo", "in_progress", "in_review", "completed"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  due_date: z.string().optional(),
  estimated_hours: z.coerce.number().min(0).default(4),
});

type TaskForm = z.infer<typeof taskSchema>;

function KanbanCard({ task, onSelect }: { task: TaskItem; onSelect: (t: TaskItem) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onSelect(task)}
      className={cn(
        "cursor-grab active:cursor-grabbing rounded-md border border-border bg-surface p-3 space-y-2 transition-colors hover:border-lavender-300",
        isDragging && "opacity-60 shadow-sm ring-2 ring-lavender-400"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono text-ink-muted">{task.project_code}</span>
        <Badge variant={priorityVariant[task.priority]}>{task.priority}</Badge>
      </div>
      <p className="text-xs font-medium text-ink leading-snug">{task.title}</p>
      {task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {task.labels.map((lbl) => (
            <span
              key={lbl.id}
              className="rounded px-1.5 py-0.5 text-[10px] font-medium bg-lavender-50 text-lavender-700"
            >
              {lbl.name}
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between pt-1 border-t border-border/60">
        <div className="flex -space-x-1.5">
          {task.assignees.slice(0, 3).map((a) => (
            <Avatar key={a.user_id} name={a.full_name} size="xs" />
          ))}
        </div>
        <div className="flex items-center gap-2 text-[11px] text-ink-muted">
          {task.comment_count > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <MessageSquare className="h-3 w-3" />
              {task.comment_count}
            </span>
          )}
          {task.due_date && <span className="tabular-nums">{task.due_date}</span>}
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({
  id,
  label,
  tasks,
  onSelect,
}: {
  id: TaskStatus;
  label: string;
  tasks: TaskItem[];
  onSelect: (t: TaskItem) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-col rounded-lg border border-border bg-subtle/50 p-2.5 min-h-[420px]",
        isOver && "border-lavender-400 bg-lavender-50/40"
      )}
    >
      <div className="flex items-center justify-between px-1 pb-2.5">
        <span className="text-xs font-semibold text-ink">{label}</span>
        <span className="rounded bg-surface px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-ink-muted border border-border">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-2 flex-1">
        {tasks.map((task) => (
          <KanbanCard key={task.id} task={task} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );
}

export default function TasksPage() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const [view, setView] = useState<"kanban" | "list" | "calendar">("kanban");
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [detailTab, setDetailTab] = useState<"comments" | "attachments" | "history">("comments");
  const [commentText, setCommentText] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", projectFilter, priorityFilter, search],
    queryFn: () =>
      taskService.list({
        project_id: projectFilter || undefined,
        priority: priorityFilter || undefined,
        search: search || undefined,
      }),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectService.list(),
  });

  const { data: taskDetail } = useQuery({
    queryKey: ["task-detail", selectedTask?.id],
    queryFn: () => taskService.get(selectedTask!.id),
    enabled: Boolean(selectedTask?.id),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TaskForm>({
    resolver: zodResolver(taskSchema),
    defaultValues: { status: "todo", priority: "medium", estimated_hours: 4 },
  });

  const createMutation = useMutation({
    mutationFn: (data: TaskForm) =>
      taskService.create({
        ...data,
        due_date: data.due_date || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["executive-dashboard"] });
      addToast({ title: "Task created", variant: "success" });
      setCreateOpen(false);
      reset();
    },
    onError: (err) => {
      addToast({ title: "Failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  const moveMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => taskService.move(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["executive-dashboard"] });
    },
    onError: (err) => {
      addToast({ title: "Move failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  const commentMutation = useMutation({
    mutationFn: () => taskService.addComment(selectedTask!.id, commentText),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["task-detail", selectedTask?.id] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setCommentText("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => taskService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["executive-dashboard"] });
      setSelectedTask(null);
      addToast({ title: "Task deleted", variant: "success" });
    },
  });

  const uploadAttachmentMutation = useMutation({
    mutationFn: (file: File) => taskService.uploadAttachment(selectedTask!.id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["task-detail", selectedTask?.id] });
      addToast({ title: "Attachment uploaded", variant: "success" });
    },
    onError: (err) => {
      addToast({ title: "Upload failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  const deleteAttachmentMutation = useMutation({
    mutationFn: (attachmentId: string) => taskService.deleteAttachment(attachmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["task-detail", selectedTask?.id] });
      addToast({ title: "Attachment removed", variant: "success" });
    },
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const taskId = String(active.id);
    const newStatus = String(over.id) as TaskStatus;
    const existing = tasks.find((t) => t.id === taskId);
    if (existing && existing.status !== newStatus) {
      moveMutation.mutate({ id: taskId, status: newStatus });
    }
  };

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, TaskItem[]> = {
      backlog: [],
      todo: [],
      in_progress: [],
      in_review: [],
      completed: [],
    };
    for (const t of tasks) {
      grouped[t.status]?.push(t);
    }
    return grouped;
  }, [tasks]);

  const calendarDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const d = i + 1;
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      return {
        day: d,
        iso,
        tasks: tasks.filter((t) => t.due_date === iso),
      };
    });
  }, [tasks]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Tasks</h1>
          <p className="text-xs text-ink-muted">
            Coordinate deliverables across Kanban, List, and Calendar views.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium",
                view === "kanban" ? "bg-lavender-50 text-lavender-700" : "text-ink-muted"
              )}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium",
                view === "list" ? "bg-lavender-50 text-lavender-700" : "text-ink-muted"
              )}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setView("calendar")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium",
                view === "calendar" ? "bg-lavender-50 text-lavender-700" : "text-ink-muted"
              )}
            >
              <Calendar className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>

          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New Task
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="h-9 w-full rounded-md border border-border bg-surface pl-8 pr-3 text-xs text-ink"
          />
        </div>
        <select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} · {p.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        >
          <option value="">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {COLUMNS.map((c) => (
            <Skeleton key={c.id} className="h-80 w-full" />
          ))}
        </div>
      ) : view === "kanban" ? (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                id={col.id}
                label={col.label}
                tasks={tasksByStatus[col.id]}
                onSelect={setSelectedTask}
              />
            ))}
          </div>
        </DndContext>
      ) : view === "list" ? (
        tasks.length === 0 ? (
          <EmptyState title="No tasks found" description="Create a new task to begin." />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {tasks.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedTask(t)}
                    className="cursor-pointer hover:bg-canvas/60"
                  >
                    <td className="px-4 py-3 font-medium text-ink">{t.title}</td>
                    <td className="px-4 py-3 text-xs font-mono text-ink-muted">{t.project_code}</td>
                    <td className="px-4 py-3">
                      <Badge variant="lavender">{t.status.replace("_", " ")}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={priorityVariant[t.priority]}>{t.priority}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-ink-secondary">
                      {t.due_date || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((cell) => (
              <div
                key={cell.iso}
                className="min-h-[86px] rounded border border-border/80 bg-canvas/50 p-1.5"
              >
                <span className="text-[11px] font-medium tabular-nums text-ink-muted">
                  {cell.day}
                </span>
                <div className="mt-1 space-y-1">
                  {cell.tasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTask(t)}
                      className="block w-full truncate rounded bg-lavender-100 px-1.5 py-0.5 text-left text-[10px] font-medium text-lavender-700 hover:bg-lavender-200"
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Task"
        description="Assign a deliverable to a project."
      >
        <form
          onSubmit={handleSubmit((data) => createMutation.mutate(data))}
          className="space-y-3.5"
        >
          <Select
            label="Project"
            options={projects.map((p) => ({ label: `${p.code} · ${p.name}`, value: p.id }))}
            error={errors.project_id?.message}
            {...register("project_id")}
          />
          <Input label="Title" error={errors.title?.message} {...register("title")} />
          <Input label="Description" {...register("description")} />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Select
              label="Status"
              options={COLUMNS.map((c) => ({ label: c.label, value: c.id }))}
              {...register("status")}
            />
            <Select
              label="Priority"
              options={[
                { label: "Low", value: "low" },
                { label: "Medium", value: "medium" },
                { label: "High", value: "high" },
                { label: "Urgent", value: "urgent" },
              ]}
              {...register("priority")}
            />
            <Input label="Due Date" type="date" {...register("due_date")} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Task
            </Button>
          </div>
        </form>
      </Modal>

      {/* Task Detail Modal */}
      <Modal
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title || "Task Details"}
        description={
          selectedTask ? `${selectedTask.project_code} · ${selectedTask.project_name}` : ""
        }
        size="lg"
      >
        {selectedTask && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <select
                  aria-label="Change task status"
                  value={taskDetail?.status || selectedTask.status}
                  onChange={(e) => {
                    const next = e.target.value as TaskStatus;
                    moveMutation.mutate({ id: selectedTask.id, status: next });
                    setSelectedTask({ ...selectedTask, status: next });
                  }}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-ink"
                >
                  {COLUMNS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <Badge variant={priorityVariant[selectedTask.priority]}>
                  {selectedTask.priority}
                </Badge>
              </div>
              <Button
                size="sm"
                variant="ghost"
                leftIcon={<Trash2 className="h-3.5 w-3.5 text-status-danger" />}
                onClick={() => deleteMutation.mutate(selectedTask.id)}
              >
                Delete
              </Button>
            </div>

            {selectedTask.description && (
              <p className="text-xs text-ink-secondary leading-relaxed">
                {selectedTask.description}
              </p>
            )}

            <div className="flex gap-2 border-b border-border pb-2 text-xs font-medium">
              <button
                type="button"
                onClick={() => setDetailTab("comments")}
                className={cn(
                  "px-2.5 py-1 rounded",
                  detailTab === "comments"
                    ? "bg-lavender-50 text-lavender-700"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                Comments ({taskDetail?.comments.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setDetailTab("attachments")}
                className={cn(
                  "px-2.5 py-1 rounded",
                  detailTab === "attachments"
                    ? "bg-lavender-50 text-lavender-700"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                Attachments ({taskDetail?.attachments.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setDetailTab("history")}
                className={cn(
                  "px-2.5 py-1 rounded",
                  detailTab === "history"
                    ? "bg-lavender-50 text-lavender-700"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                History ({taskDetail?.history.length ?? 0})
              </button>
            </div>

            {detailTab === "comments" && (
              <div className="space-y-2">
                <div className="max-h-40 overflow-y-auto space-y-2">
                  {taskDetail?.comments.map((c) => (
                    <div key={c.id} className="rounded border border-border bg-canvas p-2.5">
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span className="font-medium text-ink">{c.author_name}</span>
                        <span>{new Date(c.created_at).toLocaleString()}</span>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">{c.content}</p>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (commentText.trim()) commentMutation.mutate();
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write a comment..."
                    className="h-8 flex-1 rounded-md border border-border bg-surface px-3 text-xs text-ink"
                  />
                  <Button type="submit" size="sm" loading={commentMutation.isPending}>
                    Post
                  </Button>
                </form>
              </div>
            )}

            {detailTab === "attachments" && (
              <div className="space-y-2.5">
                <input
                  type="file"
                  aria-label="Upload attachment"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadAttachmentMutation.mutate(file);
                  }}
                  className="block w-full text-xs text-ink-secondary file:mr-3 file:rounded file:border file:border-border file:bg-canvas file:px-3 file:py-1 file:text-xs file:font-medium"
                />
                <div className="max-h-40 overflow-y-auto divide-y divide-border rounded border border-border">
                  {(taskDetail?.attachments ?? []).length === 0 ? (
                    <p className="p-3 text-xs text-ink-muted">No files attached.</p>
                  ) : (
                    taskDetail?.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-ink truncate">{att.file_name}</span>
                        <button
                          type="button"
                          onClick={() => deleteAttachmentMutation.mutate(att.id)}
                          className="text-status-danger hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {detailTab === "history" && (
              <div className="max-h-44 overflow-y-auto divide-y divide-border rounded border border-border">
                {(taskDetail?.history ?? []).length === 0 ? (
                  <p className="p-3 text-xs text-ink-muted">No history recorded.</p>
                ) : (
                  taskDetail?.history.map((h) => (
                    <div key={h.id} className="px-3 py-2 text-xs">
                      <p className="text-ink">{h.summary}</p>
                      <p className="text-[11px] text-ink-muted">
                        {new Date(h.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
