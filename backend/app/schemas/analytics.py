from pydantic import BaseModel


class ProjectPerformanceRow(BaseModel):
    project_id: str
    code: str
    name: str
    status: str
    health: str
    progress: int
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    hours_logged: float
    budget_utilization_pct: float


class EmployeeProductivityRow(BaseModel):
    user_id: str
    full_name: str
    department: str
    assigned_tasks: int
    completed_tasks: int
    completion_rate_pct: float
    hours_logged: float


class OverdueTaskRow(BaseModel):
    task_id: str
    title: str
    project_code: str
    priority: str
    due_date: str
    days_overdue: int


class AnalyticsOverviewResponse(BaseModel):
    total_hours_logged: float
    billable_hours: float
    overdue_count: int
    avg_completion_rate: float
    project_performance: list[ProjectPerformanceRow]
    employee_productivity: list[EmployeeProductivityRow]
    overdue_tasks: list[OverdueTaskRow]
