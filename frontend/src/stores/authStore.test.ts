import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "./authStore";

describe("authStore", () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
  });

  it("sets and clears user session and tokens", () => {
    useAuthStore.getState().setSession(
      {
        id: "u1",
        email: "elena@vanguardsys.io",
        full_name: "Elena Rostova",
        role: "super_admin",
        organization_id: "org1",
        is_active: true,
      },
      "acc-1",
      "ref-1"
    );

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().accessToken).toBe("acc-1");

    useAuthStore.getState().setTokens("acc-2", "ref-2");
    expect(useAuthStore.getState().refreshToken).toBe("ref-2");

    useAuthStore.getState().clearSession();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });
});
