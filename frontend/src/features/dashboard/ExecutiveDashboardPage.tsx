import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderKanban,
  Layers,
  ListTodo,
  TrendingUp,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, Button, ProgressBar, Skeleton } from "@/components/common";
import { dashboardService } from "@/services/dashboardService";
import { teamService } from "@/services/teamTimeService";
import { cn } from "@/utils/cn";

const PIE_COLORS = ["#A1A1AA", "#634EE2", "#7C69EF", "#B45309", "#1F8A5B"];

const healthVariant: Record<string, "success" | "warning" | "danger"> = {
  on_track: "success",
  at_risk: "warning",
  off_track: "danger",
};

export default function ExecutiveDashboardPage() {
  const navigate = useNavigate();
  const [projectFilter, setProjectFilter] = useState<string>("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const { data: departments = [] } = useQuery({
    queryKey: ["team-departments"],
    queryFn: () => teamService.listDepartments(),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["executive-dashboard", projectFilter, departmentFilter, startDate, endDate],
    queryFn: () =>
      dashboardService.getExecutiveDashboard({
        project_id: projectFilter || undefined,
        department_id: departmentFilter || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <p className="text-sm font-medium text-ink">Unable to load executive telemetry</p>
        <p className="mt-1 text-xs text-ink-muted">
          Ensure the NexusOps backend API is running on port 8000.
        </p>
        <Button className="mt-4" size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const { kpis } = data;

  const kpiCards = [
    {
      label: "Total Projects",
      value: kpis.total_projects,
      icon: FolderKanban,
      to: "/projects",
    },
    {
      label: "Active Projects",
      value: kpis.active_projects,
      icon: Layers,
      to: "/projects",
    },
    {
      label: "Completed Projects",
      value: kpis.completed_projects,
      icon: CheckCircle2,
      to: "/projects",
    },
    {
      label: "Total Tasks",
      value: kpis.total_tasks,
      icon: ListTodo,
      to: "/tasks",
    },
    {
      label: "Pending Tasks",
      value: kpis.pending_tasks,
      icon: Clock,
      to: "/tasks",
    },
    {
      label: "Overdue Tasks",
      value: kpis.overdue_tasks,
      icon: AlertTriangle,
      to: "/tasks",
      alert: kpis.overdue_tasks > 0,
    },
    {
      label: "Team Members",
      value: kpis.team_members,
      icon: Users,
      to: "/team",
    },
    {
      label: "Completion Rate",
      value: `${kpis.completion_rate}%`,
      icon: TrendingUp,
      to: "/analytics",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Executive Overview</h1>
          <p className="text-xs text-ink-muted">
            Plan Smarter. Execute Faster. Measure Everything.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-ink focus:border-lavender-500 focus:outline-none"
          >
            <option value="">All Projects</option>
            {data.projects_overview.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-ink focus:border-lavender-500 focus:outline-none"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-ink focus:border-lavender-500 focus:outline-none"
          />
          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-ink focus:border-lavender-500 focus:outline-none"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="End date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-ink focus:border-lavender-500 focus:outline-none"
          />
          {(projectFilter || departmentFilter || startDate || endDate) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setProjectFilter("");
                setDepartmentFilter("");
                setStartDate("");
                setEndDate("");
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Compact KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => navigate(card.to)}
              className={cn(
                "text-left rounded-lg border bg-surface px-4 py-3.5 transition-colors hover:border-lavender-300",
                card.alert ? "border-red-200" : "border-border"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">{card.label}</span>
                <Icon
                  className={cn(
                    "h-4 w-4",
                    card.alert ? "text-status-danger" : "text-lavender-600"
                  )}
                />
              </div>
              <p
                className={cn(
                  "mt-2 text-2xl font-semibold tabular-nums tracking-tight",
                  card.alert ? "text-status-danger" : "text-ink"
                )}
              >
                {card.value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-lg border border-border bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Monthly Task Performance</h2>
              <p className="text-xs text-ink-muted">Created vs. completed deliverables</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_performance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#71717A" }} />
                <YAxis tick={{ fontSize: 11, fill: "#71717A" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 6,
                    border: "1px solid #E4E4E7",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="created" name="Created" fill="#C4B5FD" radius={[3, 3, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#634EE2" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-ink">Task Status Distribution</h2>
          <p className="text-xs text-ink-muted mb-2">Current workflow breakdown</p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.task_status_distribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={2}
                >
                  {data.task_status_distribution.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 6, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-1.5 mt-1">
            {data.task_status_distribution.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs px-1">
                <span className="flex items-center gap-1.5 text-ink-secondary truncate">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-medium tabular-nums text-ink">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Project Health, Team Workload, Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-lg border border-border bg-surface p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-ink">Project Health</h2>
            <button
              type="button"
              onClick={() => navigate("/projects")}
              className="text-xs font-medium text-lavender-600 hover:text-lavender-700"
            >
              View all
            </button>
          </div>
          <div className="space-y-3.5">
            {data.projects_overview.map((proj) => (
              <div key={proj.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink truncate">
                    {proj.code} · {proj.name}
                  </span>
                  <Badge variant={healthVariant[proj.health] || "neutral"}>
                    {proj.health.replace("_", " ")}
                  </Badge>
                </div>
                <ProgressBar value={proj.progress} showLabel />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-ink">Team Workload</h2>
            <button
              type="button"
              onClick={() => navigate("/team")}
              className="text-xs font-medium text-lavender-600 hover:text-lavender-700"
            >
              Directory
            </button>
          </div>
          <div className="space-y-3">
            {data.team_workload.slice(0, 5).map((member) => (
              <div key={member.user_id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink truncate">{member.name}</span>
                  <span className="text-ink-muted tabular-nums">
                    {member.assigned_tasks} tasks ({member.workload_pct}%)
                  </span>
                </div>
                <ProgressBar value={member.workload_pct} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-ink">Recent Activity</h2>
            <button
              type="button"
              onClick={() => navigate("/notifications")}
              className="text-xs font-medium text-lavender-600 hover:text-lavender-700"
            >
              Feed
            </button>
          </div>
          {data.recent_activity.length === 0 ? (
            <p className="text-xs text-ink-muted">No recent activity recorded.</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recent_activity.slice(0, 6).map((act) => (
                <li key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-xs text-ink leading-snug">{act.summary}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {new Date(act.created_at).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
