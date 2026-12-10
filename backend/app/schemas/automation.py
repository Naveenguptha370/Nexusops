from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

TriggerEvent = Literal[
    "task_overdue",
    "task_completed",
    "task_assigned",
    "deadline_approaching",
    "project_completion_check",
]
ActionType = Literal[
    "create_notification",
    "update_project_progress",
    "mark_project_completed",
]


class AutomationRuleCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    description: str | None = None
    trigger_event: TriggerEvent
    condition_json: dict = {}
    action_type: ActionType
    action_config_json: dict = {}
    is_enabled: bool = True


class AutomationRuleUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = None
    trigger_event: TriggerEvent | None = None
    condition_json: dict | None = None
    action_type: ActionType | None = None
    action_config_json: dict | None = None
    is_enabled: bool | None = None


class AutomationRuleOut(BaseModel):
    id: str
    name: str
    description: str | None = None
    trigger_event: str
    condition_json: dict
    action_type: str
    action_config_json: dict
    is_enabled: bool
    created_at: datetime


class AutomationExecutionOut(BaseModel):
    id: str
    rule_id: str
    rule_name: str
    trigger_event: str
    status: str
    details: str
    error_message: str | None = None
    created_at: datetime


class NotificationOut(BaseModel):
    id: str
    category: str
    title: str
    message: str
    link: str | None = None
    is_read: bool
    created_at: datetime


class NotificationsListResponse(BaseModel):
    unread_count: int
    items: list[NotificationOut]


class ActivityFeedItem(BaseModel):
    id: str
    entity_type: str
    entity_id: str
    action: str
    summary: str
    created_at: datetime
