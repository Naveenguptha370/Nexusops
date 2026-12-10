import { api } from "@/services/api";

export type TaskStatus = "backlog" | "todo" | "in_progress" | "in_review" | "completed";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface LabelItem {
  id: string;
  name: string;
  color: string;
}

export interface TaskAssignee {
  user_id: string;
  full_name: string;
  email: string;
}

export interface TaskItem {
  id: string;
  organization_id: string;
  project_id: string;
  project_code: string;
  project_name: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  estimated_hours: number;
  position: number;
  completed_at: string | null;
  created_at: string;
  assignees: TaskAssignee[];
  labels: LabelItem[];
  comment_count: number;
}

export interface TaskDetail extends TaskItem {
  comments: {
    id: string;
    task_id: string;
    author_id: string;
    author_name: string;
    content: string;
    created_at: string;
  }[];
  attachments: {
    id: string;
    task_id: string;
    file_name: string;
    content_type: string;
    file_size_bytes: number;
    created_at: string;
  }[];
  history: {
    id: string;
    action: string;
    summary: string;
    created_at: string;
  }[];
}

export const taskService = {
  async list(params?: {
    project_id?: string;
    status?: string;
    priority?: string;
    search?: string;
  }): Promise<TaskItem[]> {
    const res = await api.get<TaskItem[]>("/tasks", { params });
    return res.data;
  },

  async listLabels(): Promise<LabelItem[]> {
    const res = await api.get<LabelItem[]>("/tasks/labels");
    return res.data;
  },

  async get(taskId: string): Promise<TaskDetail> {
    const res = await api.get<TaskDetail>(`/tasks/${taskId}`);
    return res.data;
  },

  async create(payload: {
    project_id: string;
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    due_date?: string;
    estimated_hours?: number;
    assignee_ids?: string[];
    label_ids?: string[];
  }): Promise<TaskItem> {
    const res = await api.post<TaskItem>("/tasks", payload);
    return res.data;
  },

  async move(taskId: string, status: TaskStatus, position = 0): Promise<TaskItem> {
    const res = await api.patch<TaskItem>(`/tasks/${taskId}/move`, { status, position });
    return res.data;
  },

  async update(taskId: string, payload: Partial<TaskItem>): Promise<TaskItem> {
    const res = await api.patch<TaskItem>(`/tasks/${taskId}`, payload);
    return res.data;
  },

  async remove(taskId: string): Promise<void> {
    await api.delete(`/tasks/${taskId}`);
  },

  async addComment(taskId: string, content: string) {
    const res = await api.post(`/tasks/${taskId}/comments`, { content });
    return res.data;
  },

  async uploadAttachment(taskId: string, file: File) {
    const form = new FormData();
    form.append("file", file);
    const res = await api.post(`/tasks/${taskId}/attachments`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  async deleteAttachment(attachmentId: string): Promise<void> {
    await api.delete(`/tasks/attachments/${attachmentId}`);
  },
};
