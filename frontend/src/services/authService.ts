import { api } from "@/services/api";
import type { AuthUser } from "@/types/common";

export interface AuthTokenPayload {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: AuthUser;
}

export const authService = {
  async login(email: string, password: string): Promise<AuthTokenPayload> {
    const res = await api.post<AuthTokenPayload>("/auth/login", { email, password });
    return res.data;
  },

  async register(payload: {
    email: string;
    full_name: string;
    password: string;
    organization_name?: string;
    job_title?: string;
  }): Promise<AuthTokenPayload> {
    const res = await api.post<AuthTokenPayload>("/auth/register", payload);
    return res.data;
  },

  async logout(refreshToken?: string | null): Promise<void> {
    await api.post("/auth/logout", { refresh_token: refreshToken ?? null });
  },

  async getMe(): Promise<AuthUser> {
    const res = await api.get<AuthUser>("/auth/me");
    return res.data;
  },

  async updateMe(payload: {
    full_name?: string;
    job_title?: string;
    avatar_url?: string;
  }): Promise<AuthUser> {
    const res = await api.patch<AuthUser>("/auth/me", payload);
    return res.data;
  },

  async requestRecovery(email: string): Promise<{ message: string; recovery_token?: string }> {
    const res = await api.post<{ message: string; recovery_token?: string }>(
      "/auth/password-recovery/request",
      { email }
    );
    return res.data;
  },

  async confirmRecovery(token: string, new_password: string): Promise<{ message: string }> {
    const res = await api.post<{ message: string }>("/auth/password-recovery/confirm", {
      token,
      new_password,
    });
    return res.data;
  },
};
