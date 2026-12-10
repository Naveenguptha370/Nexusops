import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { dashboardService } from "@/services/dashboardService";
import { teamService } from "@/services/teamTimeService";
import ExecutiveDashboardPage from "./ExecutiveDashboardPage";

describe("ExecutiveDashboardPage", () => {
  it("renders KPIs and project health from API data", async () => {
    vi.spyOn(teamService, "listDepartments").mockResolvedValue([]);
    vi.spyOn(dashboardService, "getExecutiveDashboard").mockResolvedValue({
      kpis: {
        total_projects: 4,
        active_projects: 2,
        completed_projects: 1,
        total_tasks: 9,
        pending_tasks: 6,
        overdue_tasks: 2,
        team_members: 7,
        completion_rate: 33.3,
      },
      task_status_distribution: [
        { name: "Todo", value: 3 },
        { name: "Completed", value: 3 },
      ],
      project_health_distribution: [{ name: "On Track", value: 3 }],
      monthly_performance: [{ month: "Dec 2026", created: 9, completed: 3, hours_logged: 11.5 }],
      team_workload: [
        {
          user_id: "u1",
          name: "Liam O'Connor",
          department: "Platform Engineering",
          assigned_tasks: 2,
          completed_tasks: 1,
          workload_pct: 25,
        },
      ],
      projects_overview: [
        {
          id: "p1",
          name: "Zero-Trust Identity Gateway",
          code: "VNG-101",
          status: "active",
          health: "on_track",
          progress: 60,
          end_date: null,
        },
      ],
      recent_activity: [
        {
          id: "a1",
          action: "task_completed",
          summary: "Liam O'Connor completed refresh-token reuse detection",
          entity_type: "project",
          created_at: new Date().toISOString(),
        },
      ],
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <ExecutiveDashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Executive Overview")).toBeInTheDocument();
    expect(screen.getByText("33.3%")).toBeInTheDocument();
    expect(
      screen.getAllByText(/VNG-101 · Zero-Trust Identity Gateway/i).length
    ).toBeGreaterThan(0);
  });
});
