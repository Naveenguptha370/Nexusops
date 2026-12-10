import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useAuthStore } from "@/stores/authStore";
import ProfilePage from "./ProfilePage";

describe("ProfilePage", () => {
  it("displays authenticated user profile details", () => {
    useAuthStore.getState().setSession(
      {
        id: "u1",
        email: "elena.rostova@vanguardsys.io",
        full_name: "Elena Rostova",
        role: "super_admin",
        organization_id: "org1",
        department_name: "Operations & Delivery",
        job_title: "VP of Operations",
        is_active: true,
      },
      "t",
      "r"
    );

    render(<ProfilePage />);
    expect(screen.getByText("Elena Rostova")).toBeInTheDocument();
    expect(screen.getByText("elena.rostova@vanguardsys.io")).toBeInTheDocument();
    expect(screen.getByLabelText("Full Name")).toHaveValue("Elena Rostova");
  });
});
