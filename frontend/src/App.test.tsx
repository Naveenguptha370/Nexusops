import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/stores/authStore";
import App from "./App";

describe("App", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/");
    useAuthStore.getState().clearSession();
  });

  it("redirects unauthenticated users to login", async () => {
    render(<App />);
    expect(
      await screen.findByText("Sign in to your workspace", {}, { timeout: 4000 })
    ).toBeInTheDocument();
  });

  it("renders Executive Overview when authenticated", async () => {
    useAuthStore.getState().setSession(
      {
        id: "user-1",
        email: "elena.rostova@vanguardsys.io",
        full_name: "Elena Rostova",
        role: "super_admin",
        organization_id: "org-1",
        is_active: true,
      },
      "token-abc",
      "refresh-xyz"
    );

    render(<App />);
    expect(
      await screen.findByText("Plan Smarter. Execute Faster. Measure Everything.")
    ).toBeInTheDocument();
  });
});
