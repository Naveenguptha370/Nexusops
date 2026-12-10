import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { analyticsService } from "@/services/analyticsService";
import { projectService } from "@/services/projectService";
import AnalyticsPage from "./AnalyticsPage";

describe("AnalyticsPage", () => {
  it("renders analytics metrics and export buttons", async () => {
    vi.spyOn(projectService, "list").mockResolvedValue([]);
    vi.spyOn(analyticsService, "getOverview").mockResolvedValue({
      total_hours_logged: 24.5,
      billable_hours: 20.0,
      overdue_count: 1,
      avg_completion_rate: 55.0,
      project_performance: [
        {
          project_id: "p1",
          code: "VNG-101",
          name: "Zero-Trust Identity Gateway",
          status: "active",
          health: "on_track",
          progress: 60,
          total_tasks: 4,
          completed_tasks: 2,
          overdue_tasks: 1,
          hours_logged: 11.5,
          budget_utilization_pct: 58.1,
        },
      ],
      employee_productivity: [],
      overdue_tasks: [],
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AnalyticsPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("24.5h")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "CSV" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Excel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "PDF Report" })).toBeInTheDocument();
  });
});
