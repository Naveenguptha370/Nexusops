import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { teamService } from "@/services/teamTimeService";
import TeamPage from "./TeamPage";

describe("TeamPage", () => {
  it("renders department cards and team directory", async () => {
    vi.spyOn(teamService, "listDepartments").mockResolvedValue([
      { id: "d1", name: "Platform Engineering", description: null, member_count: 2 },
    ]);
    vi.spyOn(teamService, "listMembers").mockResolvedValue([
      {
        id: "u1",
        full_name: "Liam O'Connor",
        email: null,
        role: "team_member",
        department_id: "d1",
        department_name: "Platform Engineering",
        job_title: "Senior Backend Engineer",
        avatar_url: null,
        is_active: true,
        assigned_projects: 4,
        assigned_tasks: 2,
        completed_tasks: 1,
        pending_tasks: 1,
        workload_pct: 25,
      },
    ]);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <TeamPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Liam O'Connor")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
  });
});
