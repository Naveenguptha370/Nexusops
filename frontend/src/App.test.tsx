import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dashboardService } from "@/services/dashboardService";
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
    expect(
      await screen.findByText("Plan Smarter. Execute Faster. Measure Everything.", {}, { timeout: 8000 })
    ).toBeInTheDocument();
  });
});
