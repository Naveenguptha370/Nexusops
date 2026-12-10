from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

TaskStatus = Literal["backlog", "todo", "in_progress", "in_review", "completed"]
TaskPriority = Literal["low", "medium", "high", "urgent"]


class LabelCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    color: str = Field(default="#634EE2", max_length=20)


class LabelOut(BaseModel):
    id: str
    name: str
    color: str


class AssigneeOut(BaseModel):
    user_id: str
    full_name: str
    email: str


class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


class CommentOut(BaseModel):
    id: str
    task_id: str
    author_id: str
    author_name: str
    content: str
    created_at: datetime


class AttachmentOut(BaseModel):
    id: str
    task_id: str
    file_name: str
    content_type: str
    file_size_bytes: int
    created_at: datetime


class TaskCreate(BaseModel):
    project_id: str
    title: str = Field(..., min_length=2, max_length=200)
    description: str | None = None
    status: TaskStatus = "todo"
    priority: TaskPriority = "medium"
    due_date: date | None = None
    estimated_hours: float = Field(default=0.0, ge=0)
    assignee_ids: list[str] = []
    label_ids: list[str] = []


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    due_date: date | None = None
    estimated_hours: float | None = Field(default=None, ge=0)
    position: int | None = Field(default=None, ge=0)
    assignee_ids: list[str] | None = None
    label_ids: list[str] | None = None


class TaskMoveRequest(BaseModel):
    status: TaskStatus
    position: int = Field(default=0, ge=0)


class TaskOut(BaseModel):
    id: str
    organization_id: str
    project_id: str
    project_code: str
    project_name: str
    title: str
    description: str | None = None
    status: str
    priority: str
    due_date: date | None = None
    estimated_hours: float
    position: int
    completed_at: datetime | None = None
    created_at: datetime
    assignees: list[AssigneeOut] = []
    labels: list[LabelOut] = []
    comment_count: int = 0


class TaskDetailOut(TaskOut):
    comments: list[CommentOut] = []
    attachments: list[AttachmentOut] = []
    history: list[dict] = []
