from pydantic import BaseModel


class DepartmentSummary(BaseModel):
    id: str
    name: str
    description: str | None = None
    member_count: int = 0


class TeamMemberOut(BaseModel):
    id: str
    full_name: str
    email: str | None = None
    role: str
    department_id: str | None = None
    department_name: str | None = None
    job_title: str | None = None
    avatar_url: str | None = None
    is_active: bool
    assigned_projects: int = 0
    assigned_tasks: int = 0
    completed_tasks: int = 0
    pending_tasks: int = 0
    workload_pct: int = 0
