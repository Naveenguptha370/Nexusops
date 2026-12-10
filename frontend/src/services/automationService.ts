import { api } from "@/services/api";

export interface AutomationRuleItem {
  id: string;
  name: string;
  description: string | null;
  trigger_event: string;
  condition_json: Record<string, unknown>;
  action_type: string;
  action_config_json: Record<string, unknown>;
  is_enabled: boolean;
  created_at: string;
}

export interface AutomationExecutionItem {
  id: string;
  rule_id: string;
  rule_name: string;
  trigger_event: string;
  status: string;
  details: string;
  error_message: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationsResponse {
  unread_count: number;
  items: NotificationItem[];
}

export interface ActivityFeedItem {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  summary: string;
  created_at: string;
}

export const automationService = {
  async listRules(): Promise<AutomationRuleItem[]> {
    const res = await api.get<AutomationRuleItem[]>("/automation/rules");
    return res.data;
  },
  async createRule(payload: {
    name: string;
    description?: string;
    trigger_event: string;
    action_type: string;
  }): Promise<AutomationRuleItem> {
    const res = await api.post<AutomationRuleItem>("/automation/rules", payload);
    return res.data;
  },
  async toggleRule(id: string, is_enabled: boolean): Promise<AutomationRuleItem> {
    const res = await api.patch<AutomationRuleItem>(`/automation/rules/${id}`, { is_enabled });
    return res.data;
  },
  async evaluate(): Promise<{ rules_executed: number; notifications_created: number }> {
    const res = await api.post<{ rules_executed: number; notifications_created: number }>(
      "/automation/evaluate"
    );
    return res.data;
  },
  async listExecutions(): Promise<AutomationExecutionItem[]> {
    const res = await api.get<AutomationExecutionItem[]>("/automation/executions");
    return res.data;
  },
};

export const notificationService = {
  async list(category?: string): Promise<NotificationsResponse> {
    const res = await api.get<NotificationsResponse>("/notifications", {
      params: category ? { category } : undefined,
    });
    return res.data;
  },
  async markRead(id: string): Promise<void> {
    await api.post(`/notifications/${id}/read`);
  },
  async markAllRead(): Promise<void> {
    await api.post("/notifications/read-all");
  },
  async listActivity(): Promise<ActivityFeedItem[]> {
    const res = await api.get<ActivityFeedItem[]>("/notifications/activity");
    return res.data;
  },
};
