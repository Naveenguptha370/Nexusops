from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

ProjectStatus = Literal["planning", "active", "on_hold", "completed", "cancelled"]
ProjectHealth = Literal["on_track", "at_risk", "off_track"]
MilestoneStatus = Literal["pending", "in_progress", "completed"]


class ProjectMemberOut(BaseModel):
    id: str
    user_id: str
    full_name: str
    email: str
    job_title: str | None = None
    project_role: str


class MilestoneCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=180)
    description: str | None = None
    due_date: date | None = None
    status: MilestoneStatus = "pending"


class MilestoneUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = None
    due_date: date | None = None
    status: MilestoneStatus | None = None


class MilestoneOut(BaseModel):
    id: str
    project_id: str
    title: str
    description: str | None = None
    due_date: date | None = None
    status: str


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=180)
    code: str = Field(..., min_length=2, max_length=24)
    description: str | None = None
    department_id: str | None = None
    manager_id: str | None = None
    status: ProjectStatus = "planning"
    health: ProjectHealth = "on_track"
    budget: float = Field(default=0.0, ge=0)
    spent_budget: float = Field(default=0.0, ge=0)
    start_date: date | None = None
    end_date: date | None = None


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = None
    department_id: str | None = None
    manager_id: str | None = None
    status: ProjectStatus | None = None
    health: ProjectHealth | None = None
    budget: float | None = Field(default=None, ge=0)
    spent_budget: float | None = Field(default=None, ge=0)
    progress: int | None = Field(default=None, ge=0, le=100)
    start_date: date | None = None
    end_date: date | None = None
    is_archived: bool | None = None


class ProjectOut(BaseModel):
    id: str
    organization_id: str
    department_id: str | None = None
    manager_id: str | None = None
    manager_name: str | None = None
    name: str
    code: str
    description: str | None = None
    status: str
    health: str
    budget: float
    spent_budget: float
    progress: int
    start_date: date | None = None
    end_date: date | None = None
    is_archived: bool
    task_count: int = 0
    completed_task_count: int = 0
    member_count: int = 0
    created_at: datetime


class ProjectActivityOut(BaseModel):
    id: str
    action: str
    summary: str
    created_at: datetime


class ProjectDetailOut(ProjectOut):
    members: list[ProjectMemberOut] = []
    milestones: list[MilestoneOut] = []
    activities: list[ProjectActivityOut] = []


class AddProjectMemberRequest(BaseModel):
    user_id: str
    project_role: str = Field(default="contributor", max_length=50)
