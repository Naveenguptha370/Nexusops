import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { notificationService } from "@/services/automationService";
import { dashboardService } from "@/services/dashboardService";
import { teamService } from "@/services/teamTimeService";
import { useAuthStore } from "@/stores/authStore";
import App from "./App";

describe("App", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/");
    useAuthStore.getState().clearSession();
  });

  it("redirects unauthenticated users to login", async () => {
    render(<App />);
    expect(
      await screen.findByText("Sign in to your workspace", {}, { timeout: 4000 })
    ).toBeInTheDocument();
  });

  it("renders Executive Overview when authenticated", async () => {
    vi.spyOn(notificationService, "list").mockResolvedValue({ unread_count: 0, items: [] });
    vi.spyOn(teamService, "listDepartments").mockResolvedValue([]);
    vi.spyOn(dashboardService, "getExecutiveDashboard").mockResolvedValue({
      kpis: {
        total_projects: 4,
        active_projects: 2,
        completed_projects: 1,
        total_tasks: 9,
        pending_tasks: 6,
        overdue_tasks: 1,
        team_members: 7,
        completion_rate: 33.3,
      },
      task_status_distribution: [],
      project_health_distribution: [],
      monthly_performance: [],
      team_workload: [],
      projects_overview: [],
      recent_activity: [],
    });

    useAuthStore.getState().setSession(
      {
        id: "user-1",
        email: "elena.rostova@vanguardsys.io",
        full_name: "Elena Rostova",
        role: "super_admin",
        organization_id: "org-1",
        is_active: true,
      },
      "token-abc",
      "refresh-xyz"
    );

    render(<App />);
    expect(await screen.findByText("Executive Overview")).toBeInTheDocument();
  });
});
