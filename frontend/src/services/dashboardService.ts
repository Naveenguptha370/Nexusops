import { api } from "@/services/api";

export interface DashboardKPIs {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  total_tasks: number;
  pending_tasks: number;
  overdue_tasks: number;
  team_members: number;
  completion_rate: number;
}

export interface NameValuePoint {
  name: string;
  value: number;
}

export interface MonthlyPerformancePoint {
  month: string;
  created: number;
  completed: number;
  hours_logged: number;
}

export interface WorkloadPoint {
  user_id: string;
  name: string;
  department: string;
  assigned_tasks: number;
  completed_tasks: number;
  workload_pct: number;
}

export interface ProjectHealthSummary {
  id: string;
  name: string;
  code: string;
  status: string;
  health: string;
  progress: number;
  end_date: string | null;
}

export interface ActivityItem {
  id: string;
  action: string;
  summary: string;
  entity_type: string;
  created_at: string;
}

export interface ExecutiveDashboardData {
  kpis: DashboardKPIs;
  task_status_distribution: NameValuePoint[];
  project_health_distribution: NameValuePoint[];
  monthly_performance: MonthlyPerformancePoint[];
  team_workload: WorkloadPoint[];
  projects_overview: ProjectHealthSummary[];
  recent_activity: ActivityItem[];
}

export const dashboardService = {
  async getExecutiveDashboard(params?: {
    project_id?: string;
    department_id?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<ExecutiveDashboardData> {
    const res = await api.get<ExecutiveDashboardData>("/dashboard/executive", { params });
    return res.data;
  },
};
