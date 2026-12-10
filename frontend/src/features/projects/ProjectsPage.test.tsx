import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { projectService } from "@/services/projectService";
import ProjectsPage from "./ProjectsPage";

describe("ProjectsPage", () => {
  it("renders projects list from API", async () => {
    vi.spyOn(projectService, "list").mockResolvedValue([
      {
        id: "p1",
        organization_id: "org1",
        department_id: null,
        manager_id: "u1",
        manager_name: "Priya Nair",
        name: "Zero-Trust Identity Gateway",
        code: "VNG-101",
        description: "SSO gateway",
        status: "active",
        health: "on_track",
        budget: 145000,
        spent_budget: 84200,
        progress: 60,
        start_date: null,
        end_date: null,
        is_archived: false,
        task_count: 4,
        completed_task_count: 1,
        member_count: 4,
        created_at: new Date().toISOString(),
      },
    ]);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <ProjectsPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Zero-Trust Identity Gateway")).toBeInTheDocument();
    expect(screen.getByText("VNG-101")).toBeInTheDocument();
    expect(screen.getByText("Priya Nair")).toBeInTheDocument();
  });
});
