import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/api";
import { dashboardService } from "./dashboardService";

vi.mock("@/services/api", () => ({
  api: {
    get: vi.fn(),
  },
}));

describe("dashboardService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches executive dashboard data without filters", async () => {
    const payload = {
      kpis: {
        total_projects: 4,
        active_projects: 3,
        completed_projects: 1,
        total_tasks: 20,
        pending_tasks: 8,
        overdue_tasks: 2,
        team_members: 6,
        completion_rate: 60,
      },
      task_status_distribution: [{ name: "todo", value: 5 }],
      project_health_distribution: [{ name: "on_track", value: 3 }],
      monthly_performance: [{ month: "2026-12", created: 10, completed: 6, hours_logged: 42 }],
      team_workload: [],
      projects_overview: [],
      recent_activity: [],
    };
    vi.mocked(api.get).mockResolvedValueOnce({ data: payload });

    const result = await dashboardService.getExecutiveDashboard();
    expect(api.get).toHaveBeenCalledWith("/dashboard/executive", { params: undefined });
    expect(result).toEqual(payload);
  });

  it("forwards filter parameters when fetching executive dashboard", async () => {
    const payload = { kpis: { total_projects: 1 } };
    vi.mocked(api.get).mockResolvedValueOnce({ data: payload });

    const params = {
      project_id: "p1",
      department_id: "d1",
      start_date: "2026-01-01",
      end_date: "2026-12-31",
    };
    const result = await dashboardService.getExecutiveDashboard(params);

    expect(api.get).toHaveBeenCalledWith("/dashboard/executive", { params });
    expect(result).toEqual(payload);
  });
});
