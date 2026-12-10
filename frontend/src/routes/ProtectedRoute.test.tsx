import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/stores/authStore";
import { ProtectedRoute } from "./ProtectedRoute";

describe("ProtectedRoute", () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
  });

  it("redirects team_member away from admin-only route", () => {
    useAuthStore.getState().setSession(
      {
        id: "u1",
        email: "liam@vanguardsys.io",
        full_name: "Liam",
        role: "team_member",
        organization_id: "org1",
        is_active: true,
      },
      "t",
      "r"
    );

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/dashboard" element={<p>Dashboard View</p>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["super_admin", "org_admin"]}>
                <p>Admin Console</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Dashboard View")).toBeInTheDocument();
  });
});
