import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { projectService } from "@/services/projectService";
import ProjectDetailPage from "./ProjectDetailPage";

describe("ProjectDetailPage", () => {
  it("renders project detail tabs and charter", async () => {
    vi.spyOn(projectService, "get").mockResolvedValue({
      id: "p1",
      organization_id: "org1",
      department_id: null,
      manager_id: "u1",
      manager_name: "Priya Nair",
      name: "Zero-Trust Identity Gateway",
      code: "VNG-101",
      description: "Enterprise SSO gateway",
      status: "active",
      health: "on_track",
      budget: 145000,
      spent_budget: 84200,
      progress: 60,
      start_date: null,
      end_date: null,
      is_archived: false,
      task_count: 5,
      completed_task_count: 2,
      member_count: 4,
      created_at: new Date().toISOString(),
      members: [],
      milestones: [],
      activities: [],
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/projects/p1"]}>
          <Routes>
            <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Zero-Trust Identity Gateway")).toBeInTheDocument();
    expect(screen.getByText("Enterprise SSO gateway")).toBeInTheDocument();
  });
});
