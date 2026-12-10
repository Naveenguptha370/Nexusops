from collections import defaultdict
from datetime import date, timedelta

from sqlalchemy.orm import Session, joinedload

from app.models.automation import ActivityLog
from app.models.project import Project
from app.models.task import Task, TaskAssignee
from app.models.time_tracking import TimeEntry
from app.models.user import User
from app.schemas.dashboard import (
    ActivityItem,
    DashboardKPIs,
    ExecutiveDashboardResponse,
    MonthlyPerformancePoint,
    NameValuePoint,
    ProjectHealthSummary,
    WorkloadPoint,
)


def get_executive_dashboard(
    db: Session,
    organization_id: str,
    project_id: str | None = None,
    department_id: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
) -> ExecutiveDashboardResponse:
    """Calculate all executive KPIs, chart series, workload, and activity from DB records."""
    today = date.today()

    proj_query = db.query(Project).filter(
        Project.organization_id == organization_id,
        Project.is_archived.is_(False),
    )
    if project_id:
        proj_query = proj_query.filter(Project.id == project_id)
    if department_id:
        proj_query = proj_query.filter(Project.department_id == department_id)
    projects = proj_query.order_by(Project.created_at.desc()).all()
    project_ids = [p.id for p in projects]

    task_query = db.query(Task).filter(Task.organization_id == organization_id)
    if project_id:
        task_query = task_query.filter(Task.project_id == project_id)
    elif department_id and project_ids:
        task_query = task_query.filter(Task.project_id.in_(project_ids))
    elif department_id and not project_ids:
        task_query = task_query.filter(Task.id == "__none__")

    if start_date:
        task_query = task_query.filter(Task.created_at >= start_date)
    if end_date:
        task_query = task_query.filter(Task.created_at <= end_date + timedelta(days=1))

    tasks = task_query.options(joinedload(Task.assignees)).all()

    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.status == "active")
    completed_projects = sum(1 for p in projects if p.status == "completed")

    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.status == "completed")
    pending_tasks = total_tasks - completed_tasks
    overdue_tasks = sum(
        1
        for t in tasks
        if t.status != "completed" and t.due_date is not None and t.due_date < today
    )
    completion_rate = round((completed_tasks / total_tasks) * 100, 1) if total_tasks > 0 else 0.0

    users_query = (
        db.query(User)
        .options(joinedload(User.department))
        .filter(User.organization_id == organization_id, User.is_active.is_(True))
    )
    if department_id:
        users_query = users_query.filter(User.department_id == department_id)
    members = users_query.all()

    kpis = DashboardKPIs(
        total_projects=total_projects,
        active_projects=active_projects,
        completed_projects=completed_projects,
        total_tasks=total_tasks,
        pending_tasks=pending_tasks,
        overdue_tasks=overdue_tasks,
        team_members=len(members),
        completion_rate=completion_rate,
    )

    # Task status distribution
    status_order = ["backlog", "todo", "in_progress", "in_review", "completed"]
    status_counts = defaultdict(int)
    for t in tasks:
        status_counts[t.status] += 1
    task_status_distribution = [
        NameValuePoint(name=s.replace("_", " ").title(), value=status_counts[s])
        for s in status_order
    ]

    # Project health distribution
    health_order = ["on_track", "at_risk", "off_track"]
    health_counts = defaultdict(int)
    for p in projects:
        health_counts[p.health] += 1
    project_health_distribution = [
        NameValuePoint(name=h.replace("_", " ").title(), value=health_counts[h])
        for h in health_order
    ]

    # Monthly performance (last 6 months derived from task & time entry dates)
    month_keys: list[str] = []
    for i in range(5, -1, -1):
        m_date = (today.replace(day=1) - timedelta(days=i * 28)).replace(day=1)
        label = m_date.strftime("%b %Y")
        if label not in month_keys:
            month_keys.append(label)

    created_by_month = defaultdict(int)
    completed_by_month = defaultdict(int)
    for t in tasks:
        c_label = t.created_at.strftime("%b %Y")
        created_by_month[c_label] += 1
        if t.completed_at:
            completed_by_month[t.completed_at.strftime("%b %Y")] += 1

    time_query = db.query(TimeEntry).filter(TimeEntry.organization_id == organization_id)
    if project_id:
        time_query = time_query.filter(TimeEntry.project_id == project_id)
    hours_by_month = defaultdict(float)
    for entry in time_query.all():
        hours_by_month[entry.work_date.strftime("%b %Y")] += entry.duration_minutes / 60.0

    monthly_performance = [
        MonthlyPerformancePoint(
            month=m,
            created=created_by_month[m],
            completed=completed_by_month[m],
            hours_logged=round(hours_by_month[m], 1),
        )
        for m in month_keys
    ]

    # Team workload
    task_ids = {t.id for t in tasks}
    assigned_map = defaultdict(int)
    completed_map = defaultdict(int)
    task_status_by_id = {t.id: t.status for t in tasks}
    if task_ids:
        assignees = (
            db.query(TaskAssignee).filter(TaskAssignee.task_id.in_(task_ids)).all()
        )
        for a in assignees:
            assigned_map[a.user_id] += 1
            if task_status_by_id.get(a.task_id) == "completed":
                completed_map[a.user_id] += 1

    team_workload = []
    for u in members:
        total_u = assigned_map[u.id]
        comp_u = completed_map[u.id]
        pending_u = total_u - comp_u
        workload_pct = min(100, pending_u * 25)
        team_workload.append(
            WorkloadPoint(
                user_id=u.id,
                name=u.full_name,
                department=u.department.name if u.department else "General",
                assigned_tasks=total_u,
                completed_tasks=comp_u,
                workload_pct=workload_pct,
            )
        )

    projects_overview = [
        ProjectHealthSummary(
            id=p.id,
            name=p.name,
            code=p.code,
            status=p.status,
            health=p.health,
            progress=p.progress,
            end_date=p.end_date.isoformat() if p.end_date else None,
        )
        for p in projects[:6]
    ]

    activities = (
        db.query(ActivityLog)
        .filter(ActivityLog.organization_id == organization_id)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
        .all()
    )
    recent_activity = [
        ActivityItem(
            id=a.id,
            action=a.action,
            summary=a.summary,
            entity_type=a.entity_type,
            created_at=a.created_at.isoformat(),
        )
        for a in activities
    ]

    return ExecutiveDashboardResponse(
        kpis=kpis,
        task_status_distribution=task_status_distribution,
        project_health_distribution=project_health_distribution,
        monthly_performance=monthly_performance,
        team_workload=team_workload,
        projects_overview=projects_overview,
        recent_activity=recent_activity,
    )
