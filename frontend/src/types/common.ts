export type UserRole = "super_admin" | "org_admin" | "project_manager" | "team_member";

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  organization_id: string;
  department_id?: string | null;
  department_name?: string | null;
  job_title?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
}

export interface ApiErrorShape {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
  detail?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
