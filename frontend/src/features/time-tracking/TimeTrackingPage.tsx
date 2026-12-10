import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Play, Plus, Square, X } from "lucide-react";
import { useState } from "react";
import { Badge, Button, Input, Modal, Select, Skeleton } from "@/components/common";
import { getErrorMessage } from "@/services/api";
import { projectService } from "@/services/projectService";
import { timeTrackingService } from "@/services/teamTimeService";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";

const tsStatusVariant: Record<string, "neutral" | "lavender" | "success" | "danger"> = {
  draft: "neutral",
  submitted: "lavender",
  approved: "success",
  rejected: "danger",
};

export default function TimeTrackingPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const addToast = useUIStore((s) => s.addToast);

  const [timerProjectId, setTimerProjectId] = useState("");
  const [timerDesc, setTimerDesc] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [manualProject, setManualProject] = useState("");
  const [manualDate, setManualDate] = useState(new Date().toISOString().slice(0, 10));
  const [manualMinutes, setManualMinutes] = useState("60");
  const [manualDesc, setManualDesc] = useState("");

  const isManager =
    user?.role === "super_admin" ||
    user?.role === "org_admin" ||
    user?.role === "project_manager";

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectService.list(),
  });

  const { data: entries = [], isLoading: entriesLoading } = useQuery({
    queryKey: ["time-entries"],
    queryFn: () => timeTrackingService.listEntries(true),
  });

  const { data: timesheets = [] } = useQuery({
    queryKey: ["timesheets"],
    queryFn: () => timeTrackingService.listTimesheets(),
  });

  const activeTimer = entries.find((e) => e.is_running);
  const totalMinutesLogged = entries.reduce((sum, e) => sum + e.duration_minutes, 0);
  const billableMinutes = entries
    .filter((e) => e.billable)
    .reduce((sum, e) => sum + e.duration_minutes, 0);

  const startMutation = useMutation({
    mutationFn: () =>
      timeTrackingService.startTimer({
        project_id: timerProjectId || projects[0]?.id || "",
        description: timerDesc || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      setTimerDesc("");
      addToast({ title: "Timer started", variant: "success" });
    },
    onError: (err) => {
      addToast({ title: "Cannot start timer", description: getErrorMessage(err), variant: "error" });
    },
  });

  const stopMutation = useMutation({
    mutationFn: (id: string) => timeTrackingService.stopTimer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
      addToast({ title: "Timer stopped & saved", variant: "success" });
    },
  });

  const manualMutation = useMutation({
    mutationFn: () =>
      timeTrackingService.createManualEntry({
        project_id: manualProject || projects[0]?.id || "",
        work_date: manualDate,
        duration_minutes: Number(manualMinutes) || 60,
        description: manualDesc || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
      setManualOpen(false);
      setManualDesc("");
      addToast({ title: "Time entry logged", variant: "success" });
    },
    onError: (err) => {
      addToast({ title: "Failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  const submitTsMutation = useMutation({
    mutationFn: (id: string) => timeTrackingService.submitTimesheet(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
      addToast({ title: "Timesheet submitted for approval", variant: "success" });
    },
  });

  const reviewTsMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "approved" | "rejected" }) =>
      timeTrackingService.reviewTimesheet(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
      addToast({ title: "Timesheet reviewed", variant: "success" });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Time Tracking &amp; Timesheets</h1>
          <p className="text-xs text-ink-muted">
            Track live working hours, log manual entries, and manage weekly timesheet approvals.
          </p>
        </div>
        <Button
          variant="outline"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setManualOpen(true)}
        >
          Log Manual Time
        </Button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs text-ink-muted">Logged Hours</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-ink">
            {(totalMinutesLogged / 60).toFixed(1)}h
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs text-ink-muted">Billable Hours</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-ink">
            {(billableMinutes / 60).toFixed(1)}h
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs text-ink-muted">Timesheets</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-ink">{timesheets.length}</p>
        </div>
      </div>

      {/* Live Timer Bar */}
      <div className="rounded-lg border border-border bg-surface p-4">
        {activeTimer ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-status-success animate-pulse" />
                <span className="text-xs font-semibold text-ink">
                  Running · {activeTimer.project_code} ({activeTimer.project_name})
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                {activeTimer.description || "Active work session"} · Started{" "}
                {new Date(activeTimer.start_time).toLocaleTimeString()}
              </p>
            </div>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Square className="h-3.5 w-3.5" />}
              loading={stopMutation.isPending}
              onClick={() => stopMutation.mutate(activeTimer.id)}
            >
              Stop Timer
            </Button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <select
              aria-label="Timer project"
              value={timerProjectId || projects[0]?.id || ""}
              onChange={(e) => setTimerProjectId(e.target.value)}
              className="h-9 rounded-md border border-border bg-canvas px-3 text-xs text-ink sm:w-56"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
            <input
              value={timerDesc}
              onChange={(e) => setTimerDesc(e.target.value)}
              placeholder="What are you working on?"
              className="h-9 flex-1 rounded-md border border-border bg-canvas px-3 text-xs text-ink"
            />
            <Button
              leftIcon={<Play className="h-3.5 w-3.5" />}
              disabled={projects.length === 0}
              loading={startMutation.isPending}
              onClick={() => startMutation.mutate()}
            >
              Start Timer
            </Button>
          </div>
        )}
      </div>

      {/* Recent Time Entries */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold text-ink">Time Entries</h2>
        {entriesLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Project</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5 text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-2.5 tabular-nums text-ink-secondary">{e.work_date}</td>
                    <td className="px-4 py-2.5 font-medium text-ink">
                      {e.project_code} · {e.project_name}
                    </td>
                    <td className="px-4 py-2.5 text-ink-secondary">{e.description || "—"}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-medium text-ink">
                      {e.is_running ? "Running..." : `${e.duration_minutes} min`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Weekly Timesheets */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold text-ink">Weekly Timesheets</h2>
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-2.5">Employee</th>
                <th className="px-4 py-2.5">Week</th>
                <th className="px-4 py-2.5">Hours</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {timesheets.map((ts) => (
                <tr key={ts.id}>
                  <td className="px-4 py-2.5 font-medium text-ink">{ts.user_name}</td>
                  <td className="px-4 py-2.5 tabular-nums text-ink-secondary">
                    {ts.week_start} → {ts.week_end}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums font-semibold text-ink">
                    {ts.total_hours.toFixed(1)} hrs
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={tsStatusVariant[ts.status] || "neutral"}>{ts.status}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-1.5">
                    {ts.user_id === user?.id && ts.status === "draft" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => submitTsMutation.mutate(ts.id)}
                      >
                        Submit
                      </Button>
                    )}
                    {isManager && ts.status === "submitted" && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Check className="h-3 w-3" />}
                          onClick={() =>
                            reviewTsMutation.mutate({ id: ts.id, status: "approved" })
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<X className="h-3 w-3" />}
                          onClick={() =>
                            reviewTsMutation.mutate({ id: ts.id, status: "rejected" })
                          }
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Time Entry Modal */}
      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Log Manual Time Entry"
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            manualMutation.mutate();
          }}
          className="space-y-3.5"
        >
          <Select
            label="Project"
            value={manualProject || projects[0]?.id || ""}
            onChange={(e) => setManualProject(e.target.value)}
            options={projects.map((p) => ({ label: `${p.code} · ${p.name}`, value: p.id }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Date"
              type="date"
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
            />
            <Input
              label="Duration (minutes)"
              type="number"
              min={1}
              max={1440}
              value={manualMinutes}
              onChange={(e) => setManualMinutes(e.target.value)}
            />
          </div>
          <Input
            label="Work Description"
            value={manualDesc}
            onChange={(e) => setManualDesc(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setManualOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={manualMutation.isPending}>
              Save Entry
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
