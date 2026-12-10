import { api } from "@/services/api";

export interface AnalyticsOverview {
  total_hours_logged: number;
  billable_hours: number;
  overdue_count: number;
  avg_completion_rate: number;
  project_performance: {
    project_id: string;
    code: string;
    name: string;
    status: string;
    health: string;
    progress: number;
    total_tasks: number;
    completed_tasks: number;
    overdue_tasks: number;
    hours_logged: number;
    budget_utilization_pct: number;
  }[];
  employee_productivity: {
    user_id: string;
    full_name: string;
    department: string;
    assigned_tasks: number;
    completed_tasks: number;
    completion_rate_pct: number;
    hours_logged: number;
  }[];
  overdue_tasks: {
    task_id: string;
    title: string;
    project_code: string;
    priority: string;
    due_date: string;
    days_overdue: number;
  }[];
}

export const analyticsService = {
  async getOverview(params?: {
    project_id?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<AnalyticsOverview> {
    const res = await api.get<AnalyticsOverview>("/analytics/overview", { params });
    return res.data;
  },

  async downloadExport(
    format: "csv" | "xlsx" | "pdf",
    params?: { project_id?: string; start_date?: string; end_date?: string }
  ): Promise<void> {
    const res = await api.get("/analytics/export", {
      params: { format, ...params },
      responseType: "blob",
    });
    const url = URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nexusops-analytics.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
