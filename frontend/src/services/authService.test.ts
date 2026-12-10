import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/api";
import { authService } from "./authService";

vi.mock("@/services/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

describe("authService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls login and getMe endpoints with expected payloads", async () => {
    const tokenPayload = {
      access_token: "acc",
      refresh_token: "ref",
      token_type: "bearer",
      user: { id: "u1", email: "a@b.com", full_name: "Alice" },
    };
    vi.mocked(api.post).mockResolvedValueOnce({ data: tokenPayload });
    const loginRes = await authService.login("a@b.com", "secret");
    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: "a@b.com",
      password: "secret",
    });
    expect(loginRes).toEqual(tokenPayload);

    vi.mocked(api.get).mockResolvedValueOnce({ data: tokenPayload.user });
    const me = await authService.getMe();
    expect(api.get).toHaveBeenCalledWith("/auth/me");
    expect(me).toEqual(tokenPayload.user);
  });
});
