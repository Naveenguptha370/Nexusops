import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { projectService } from "@/services/projectService";
import { taskService } from "@/services/taskService";
import TasksPage from "./TasksPage";

describe("TasksPage", () => {
  it("renders Kanban columns and switches to List view", async () => {
    const user = userEvent.setup();
    vi.spyOn(projectService, "list").mockResolvedValue([]);
    vi.spyOn(taskService, "list").mockResolvedValue([
      {
        id: "t1",
        organization_id: "org1",
        project_id: "p1",
        project_code: "VNG-101",
        project_name: "Zero-Trust Identity Gateway",
        title: "Audit RBAC middleware",
        description: null,
        status: "in_review",
        priority: "high",
        due_date: "2026-12-15",
        estimated_hours: 8,
        position: 0,
        completed_at: null,
        created_at: new Date().toISOString(),
        assignees: [],
        labels: [],
        comment_count: 1,
      },
    ]);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <TasksPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Audit RBAC middleware")).toBeInTheDocument();
    expect(screen.getByText("In Review")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "List" }));
    expect(screen.getByText("VNG-101")).toBeInTheDocument();
  });
});
