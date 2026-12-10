import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { adminService } from "@/services/adminService";
import { teamService } from "@/services/teamTimeService";
import AdminPage from "./AdminPage";

describe("AdminPage", () => {
  it("renders users, roles, and audit tabs", async () => {
    vi.spyOn(adminService, "listUsers").mockResolvedValue([
      {
        id: "u1",
        email: "elena.rostova@vanguardsys.io",
        full_name: "Elena Rostova",
        role: "super_admin",
        department_id: null,
        department_name: "Operations & Delivery",
        job_title: "VP of Operations",
        is_active: true,
        last_login_at: null,
      },
    ]);
    vi.spyOn(teamService, "listDepartments").mockResolvedValue([]);
    vi.spyOn(adminService, "getOrganization").mockResolvedValue({
      id: "org1",
      name: "Vanguard Systems",
      slug: "vanguard-systems",
      industry: "Cloud",
      description: null,
    });
    vi.spyOn(adminService, "listAuditLogs").mockResolvedValue([]);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AdminPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Elena Rostova")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Audit Logs/i })).toBeInTheDocument();
  });
});
