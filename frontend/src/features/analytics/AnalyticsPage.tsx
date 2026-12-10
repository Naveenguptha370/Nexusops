import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, Button, ProgressBar, Skeleton } from "@/components/common";
import { analyticsService } from "@/services/analyticsService";
import { getErrorMessage } from "@/services/api";
import { projectService } from "@/services/projectService";
import { useUIStore } from "@/stores/uiStore";

export default function AnalyticsPage() {
  const addToast = useUIStore((s) => s.addToast);
  const [projectId, setProjectId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [exporting, setExporting] = useState<string | null>(null);

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectService.list(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["analytics-overview", projectId, startDate, endDate],
    queryFn: () =>
      analyticsService.getOverview({
        project_id: projectId || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }),
  });

  const handleExport = async (format: "csv" | "xlsx" | "pdf") => {
    setExporting(format);
    try {
      await analyticsService.downloadExport(format, {
        project_id: projectId || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
      addToast({ title: `Exported ${format.toUpperCase()} report`, variant: "success" });
    } catch (err) {
      addToast({ title: "Export failed", description: getErrorMessage(err), variant: "error" });
    } finally {
      setExporting(null);
    }
  };

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Analytics &amp; Reporting</h1>
          <p className="text-xs text-ink-muted">
            Operational performance, time utilization, overdue analysis, and exportable reports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            loading={exporting === "csv"}
            onClick={() => handleExport("csv")}
          >
            CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            loading={exporting === "xlsx"}
            onClick={() => handleExport("xlsx")}
          >
            Excel
          </Button>
          <Button
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            loading={exporting === "pdf"}
            onClick={() => handleExport("pdf")}
          >
            PDF Report
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter by project"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} · {p.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          aria-label="Start date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        />
        <input
          type="date"
          aria-label="End date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        />
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs text-ink-muted">Total Hours Logged</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-ink">
            {data.total_hours_logged}h
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs text-ink-muted">Billable Hours</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-ink">
            {data.billable_hours}h
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs text-ink-muted">Task Completion Rate</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-ink">
            {data.avg_completion_rate}%
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs text-ink-muted">Overdue Tasks</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-status-danger">
            {data.overdue_count}
          </p>
        </div>
      </div>

      {/* Productivity Chart */}
      <div className="rounded-lg border border-border bg-surface p-5">
        <h2 className="text-sm font-semibold text-ink mb-3">
          Employee Task Completion &amp; Hours Logged
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.employee_productivity}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              <XAxis dataKey="full_name" tick={{ fontSize: 11, fill: "#71717A" }} />
              <YAxis tick={{ fontSize: 11, fill: "#71717A" }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 6, fontSize: 12 }} />
              <Bar dataKey="assigned_tasks" name="Assigned" fill="#DDD6FE" radius={[3, 3, 0, 0]} />
              <Bar
                dataKey="completed_tasks"
                name="Completed"
                fill="#634EE2"
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Project Performance Table */}
      <div className="rounded-lg border border-border bg-surface overflow-x-auto">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-ink">Project Performance Matrix</h2>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <th className="px-4 py-2.5">Project</th>
              <th className="px-4 py-2.5">Progress</th>
              <th className="px-4 py-2.5">Tasks</th>
              <th className="px-4 py-2.5">Overdue</th>
              <th className="px-4 py-2.5">Hours</th>
              <th className="px-4 py-2.5">Budget Used</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {data.project_performance.map((row) => (
              <tr key={row.project_id}>
                <td className="px-4 py-2.5 font-medium text-ink">
                  <span className="font-mono text-ink-muted mr-2">{row.code}</span>
                  {row.name}
                </td>
                <td className="px-4 py-2.5 w-36">
                  <ProgressBar value={row.progress} showLabel />
                </td>
                <td className="px-4 py-2.5 tabular-nums">
                  {row.completed_tasks}/{row.total_tasks}
                </td>
                <td className="px-4 py-2.5 tabular-nums">
                  {row.overdue_tasks > 0 ? (
                    <Badge variant="danger">{row.overdue_tasks}</Badge>
                  ) : (
                    "0"
                  )}
                </td>
                <td className="px-4 py-2.5 tabular-nums">{row.hours_logged}h</td>
                <td className="px-4 py-2.5 tabular-nums">{row.budget_utilization_pct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Overdue Tasks */}
      {data.overdue_tasks.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-surface overflow-x-auto">
          <div className="border-b border-red-100 bg-status-danger-bg/40 px-4 py-3">
            <h2 className="text-sm font-semibold text-status-danger">Overdue Task Analysis</h2>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-2.5">Task</th>
                <th className="px-4 py-2.5">Project</th>
                <th className="px-4 py-2.5">Priority</th>
                <th className="px-4 py-2.5">Due Date</th>
                <th className="px-4 py-2.5 text-right">Days Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {data.overdue_tasks.map((t) => (
                <tr key={t.task_id}>
                  <td className="px-4 py-2.5 font-medium text-ink">{t.title}</td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">{t.project_code}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant="danger">{t.priority}</Badge>
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">{t.due_date}</td>
                  <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-status-danger">
                    {t.days_overdue}d
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
