import { api } from "@/services/api";

export interface DepartmentSummary {
  id: string;
  name: string;
  description: string | null;
  member_count: number;
}

export interface TeamMemberItem {
  id: string;
  full_name: string;
  email: string | null;
  role: string;
  department_id: string | null;
  department_name: string | null;
  job_title: string | null;
  avatar_url: string | null;
  is_active: boolean;
  assigned_projects: number;
  assigned_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  workload_pct: number;
}

export interface TimeEntryItem {
  id: string;
  user_id: string;
  user_name: string;
  project_id: string;
  project_code: string;
  project_name: string;
  task_id: string | null;
  description: string | null;
  work_date: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number;
  is_running: boolean;
  billable: boolean;
}

export interface TimesheetItem {
  id: string;
  user_id: string;
  user_name: string;
  week_start: string;
  week_end: string;
  total_hours: number;
  status: "draft" | "submitted" | "approved" | "rejected";
  review_note: string | null;
}

export const teamService = {
  async listDepartments(): Promise<DepartmentSummary[]> {
    const res = await api.get<DepartmentSummary[]>("/team/departments");
    return res.data;
  },
  async listMembers(params?: { department_id?: string; search?: string }): Promise<TeamMemberItem[]> {
    const res = await api.get<TeamMemberItem[]>("/team/members", { params });
    return res.data;
  },
};

export const timeTrackingService = {
  async listEntries(mineOnly = true): Promise<TimeEntryItem[]> {
    const res = await api.get<TimeEntryItem[]>("/time-tracking/entries", {
      params: { mine_only: mineOnly },
    });
    return res.data;
  },
  async startTimer(payload: {
    project_id: string;
    task_id?: string;
    description?: string;
  }): Promise<TimeEntryItem> {
    const res = await api.post<TimeEntryItem>("/time-tracking/timer/start", payload);
    return res.data;
  },
  async stopTimer(entryId: string): Promise<TimeEntryItem> {
    const res = await api.post<TimeEntryItem>(`/time-tracking/timer/${entryId}/stop`);
    return res.data;
  },
  async createManualEntry(payload: {
    project_id: string;
    work_date: string;
    duration_minutes: number;
    description?: string;
  }): Promise<TimeEntryItem> {
    const res = await api.post<TimeEntryItem>("/time-tracking/entries", payload);
    return res.data;
  },
  async listTimesheets(): Promise<TimesheetItem[]> {
    const res = await api.get<TimesheetItem[]>("/time-tracking/timesheets");
    return res.data;
  },
  async submitTimesheet(id: string): Promise<TimesheetItem> {
    const res = await api.post<TimesheetItem>(`/time-tracking/timesheets/${id}/submit`);
    return res.data;
  },
  async reviewTimesheet(
    id: string,
    status: "approved" | "rejected",
    review_note?: string
  ): Promise<TimesheetItem> {
    const res = await api.post<TimesheetItem>(`/time-tracking/timesheets/${id}/review`, {
      status,
      review_note,
    });
    return res.data;
  },
};
