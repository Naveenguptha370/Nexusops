from pydantic import BaseModel


class DashboardKPIs(BaseModel):
    total_projects: int
    active_projects: int
    completed_projects: int
    total_tasks: int
    pending_tasks: int
    overdue_tasks: int
    team_members: int
    completion_rate: float


class NameValuePoint(BaseModel):
    name: str
    value: int


class MonthlyPerformancePoint(BaseModel):
    month: str
    created: int
    completed: int
    hours_logged: float


class WorkloadPoint(BaseModel):
    user_id: str
    name: str
    department: str
    assigned_tasks: int
    completed_tasks: int
    workload_pct: int


class ProjectHealthSummary(BaseModel):
    id: str
    name: str
    code: str
    status: str
    health: str
    progress: int
    end_date: str | None = None


class ActivityItem(BaseModel):
    id: str
    action: str
    summary: str
    entity_type: str
    created_at: str


class ExecutiveDashboardResponse(BaseModel):
    kpis: DashboardKPIs
    task_status_distribution: list[NameValuePoint]
    project_health_distribution: list[NameValuePoint]
    monthly_performance: list[MonthlyPerformancePoint]
    team_workload: list[WorkloadPoint]
    projects_overview: list[ProjectHealthSummary]
    recent_activity: list[ActivityItem]
