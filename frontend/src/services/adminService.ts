import { api } from "@/services/api";

export interface AdminUserItem {
  id: string;
  email: string;
  full_name: string;
  role: string;
  department_id: string | null;
  department_name: string | null;
  job_title: string | null;
  is_active: boolean;
  last_login_at: string | null;
}

export interface OrganizationSettings {
  id: string;
  name: string;
  slug: string;
  industry: string | null;
  description: string | null;
}

export interface AuditLogItem {
  id: string;
  actor_name: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details_json: Record<string, unknown> | null;
  created_at: string;
}

export const adminService = {
  async listUsers(): Promise<AdminUserItem[]> {
    const res = await api.get<AdminUserItem[]>("/admin/users");
    return res.data;
  },
  async updateUser(
    userId: string,
    payload: { role_name?: string; department_id?: string; is_active?: boolean }
  ): Promise<AdminUserItem> {
    const res = await api.patch<AdminUserItem>(`/admin/users/${userId}`, payload);
    return res.data;
  },
  async createDepartment(name: string, description?: string): Promise<{ id: string; name: string }> {
    const res = await api.post<{ id: string; name: string }>("/admin/departments", {
      name,
      description,
    });
    return res.data;
  },
  async deleteDepartment(id: string): Promise<void> {
    await api.delete(`/admin/departments/${id}`);
  },
  async getOrganization(): Promise<OrganizationSettings> {
    const res = await api.get<OrganizationSettings>("/admin/organization");
    return res.data;
  },
  async updateOrganization(payload: {
    name?: string;
    industry?: string;
    description?: string;
  }): Promise<OrganizationSettings> {
    const res = await api.patch<OrganizationSettings>("/admin/organization", payload);
    return res.data;
  },
  async listAuditLogs(): Promise<AuditLogItem[]> {
    const res = await api.get<AuditLogItem[]>("/admin/audit-logs");
    return res.data;
  },
};
