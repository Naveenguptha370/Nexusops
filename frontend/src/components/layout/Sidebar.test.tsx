import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { Sidebar } from "./Sidebar";

describe("Sidebar", () => {
  beforeEach(() => {
    useUIStore.setState({ sidebarCollapsed: false, mobileNavOpen: false });
  });

  it("hides Admin link for team_member and shows it for super_admin", async () => {
    const user = userEvent.setup();
    useAuthStore.getState().setSession(
      {
        id: "u1",
        email: "liam@vanguardsys.io",
        full_name: "Liam O'Connor",
        role: "team_member",
        organization_id: "org1",
        is_active: true,
      },
      "t",
      "r"
    );

    const { rerender } = render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>
    );
    expect(screen.queryByText("Admin")).not.toBeInTheDocument();

    useAuthStore.getState().setUser({
      id: "u2",
      email: "elena@vanguardsys.io",
      full_name: "Elena Rostova",
      role: "super_admin",
      organization_id: "org1",
      is_active: true,
    });
    rerender(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>
    );
    expect(screen.getByText("Admin")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Collapse sidebar"));
    expect(useUIStore.getState().sidebarCollapsed).toBe(true);
  });
});
