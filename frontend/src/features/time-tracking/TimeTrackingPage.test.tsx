import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { projectService } from "@/services/projectService";
import { timeTrackingService } from "@/services/teamTimeService";
import TimeTrackingPage from "./TimeTrackingPage";

describe("TimeTrackingPage", () => {
  it("renders logged hours summary and time entries", async () => {
    vi.spyOn(projectService, "list").mockResolvedValue([]);
    vi.spyOn(timeTrackingService, "listEntries").mockResolvedValue([
      {
        id: "e1",
        user_id: "u1",
        user_name: "Liam O'Connor",
        project_id: "p1",
        project_code: "VNG-101",
        project_name: "Zero-Trust Identity Gateway",
        task_id: null,
        description: "RBAC audit",
        work_date: "2026-12-10",
        start_time: new Date().toISOString(),
        end_time: new Date().toISOString(),
        duration_minutes: 120,
        is_running: false,
        billable: true,
      },
    ]);
    vi.spyOn(timeTrackingService, "listTimesheets").mockResolvedValue([]);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <TimeTrackingPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("RBAC audit")).toBeInTheDocument();
    expect(screen.getAllByText("2.0h").length).toBeGreaterThan(0);
  });
});
