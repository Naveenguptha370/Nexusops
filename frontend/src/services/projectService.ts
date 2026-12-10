import { api } from "@/services/api";

export interface ProjectItem {
  id: string;
  organization_id: string;
  department_id: string | null;
  manager_id: string | null;
  manager_name: string | null;
  name: string;
  code: string;
  description: string | null;
  status: "planning" | "active" | "on_hold" | "completed" | "cancelled";
  health: "on_track" | "at_risk" | "off_track";
  budget: number;
  spent_budget: number;
  progress: number;
  start_date: string | null;
  end_date: string | null;
  is_archived: boolean;
  task_count: number;
  completed_task_count: number;
  member_count: number;
  created_at: string;
}

export interface ProjectMember {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  job_title: string | null;
  project_role: string;
}

export interface MilestoneItem {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: "pending" | "in_progress" | "completed";
}

export interface ProjectDetail extends ProjectItem {
  members: ProjectMember[];
  milestones: MilestoneItem[];
  activities: { id: string; action: string; summary: string; created_at: string }[];
}

export const projectService = {
  async list(params?: {
    search?: string;
    status?: string;
    health?: string;
    include_archived?: boolean;
  }): Promise<ProjectItem[]> {
    const res = await api.get<ProjectItem[]>("/projects", { params });
    return res.data;
  },

  async get(projectId: string): Promise<ProjectDetail> {
    const res = await api.get<ProjectDetail>(`/projects/${projectId}`);
    return res.data;
  },

  async create(payload: {
    name: string;
    code: string;
    description?: string;
    status?: string;
    health?: string;
    budget?: number;
    start_date?: string;
    end_date?: string;
  }): Promise<ProjectItem> {
    const res = await api.post<ProjectItem>("/projects", payload);
    return res.data;
  },

  async update(projectId: string, payload: Partial<ProjectItem>): Promise<ProjectItem> {
    const res = await api.patch<ProjectItem>(`/projects/${projectId}`, payload);
    return res.data;
  },

  async remove(projectId: string): Promise<void> {
    await api.delete(`/projects/${projectId}`);
  },

  async createMilestone(
    projectId: string,
    payload: { title: string; due_date?: string; status?: string }
  ): Promise<MilestoneItem> {
    const res = await api.post<MilestoneItem>(`/projects/${projectId}/milestones`, payload);
    return res.data;
  },

  async updateMilestone(
    projectId: string,
    milestoneId: string,
    payload: { status?: string; title?: string }
  ): Promise<MilestoneItem> {
    const res = await api.patch<MilestoneItem>(
      `/projects/${projectId}/milestones/${milestoneId}`,
      payload
    );
    return res.data;
  },

  async addMember(
    projectId: string,
    userId: string,
    projectRole = "contributor"
  ): Promise<ProjectMember> {
    const res = await api.post<ProjectMember>(`/projects/${projectId}/members`, {
      user_id: userId,
      project_role: projectRole,
    });
    return res.data;
  },

  async removeMember(projectId: string, userId: string): Promise<void> {
    await api.delete(`/projects/${projectId}/members/${userId}`);
  },
};
