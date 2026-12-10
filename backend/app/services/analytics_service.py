import csv
from collections import defaultdict
from datetime import date, timedelta
from io import BytesIO, StringIO

import openpyxl
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session, joinedload

from app.models.project import Project
from app.models.task import Task, TaskAssignee
from app.models.time_tracking import TimeEntry
from app.models.user import User
from app.schemas.analytics import (
    AnalyticsOverviewResponse,
    EmployeeProductivityRow,
    OverdueTaskRow,
    ProjectPerformanceRow,
)


def get_analytics_overview(
    db: Session,
    organization_id: str,
    project_id: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
) -> AnalyticsOverviewResponse:
    today = date.today()

    proj_q = db.query(Project).filter(
        Project.organization_id == organization_id, Project.is_archived.is_(False)
    )
    if project_id:
        proj_q = proj_q.filter(Project.id == project_id)
    projects = proj_q.order_by(Project.code.asc()).all()

    task_q = (
        db.query(Task)
        .options(joinedload(Task.project), joinedload(Task.assignees))
        .filter(Task.organization_id == organization_id)
    )
    if project_id:
        task_q = task_q.filter(Task.project_id == project_id)
    if start_date:
        task_q = task_q.filter(Task.created_at >= start_date)
    if end_date:
        task_q = task_q.filter(Task.created_at <= end_date + timedelta(days=1))
    tasks = task_q.all()

    time_q = db.query(TimeEntry).filter(TimeEntry.organization_id == organization_id)
    if project_id:
        time_q = time_q.filter(TimeEntry.project_id == project_id)
    if start_date:
        time_q = time_q.filter(TimeEntry.work_date >= start_date)
    if end_date:
        time_q = time_q.filter(TimeEntry.work_date <= end_date)
    entries = time_q.all()

    total_hours_logged = round(sum(e.duration_minutes for e in entries) / 60.0, 2)
    billable_hours = round(sum(e.duration_minutes for e in entries if e.billable) / 60.0, 2)

    tasks_by_proj = defaultdict(list)
    for t in tasks:
        tasks_by_proj[t.project_id].append(t)

    hours_by_proj = defaultdict(float)
    hours_by_user = defaultdict(float)
    for e in entries:
        hours_by_proj[e.project_id] += e.duration_minutes / 60.0
        hours_by_user[e.user_id] += e.duration_minutes / 60.0

    project_performance: list[ProjectPerformanceRow] = []
    for p in projects:
        ptasks = tasks_by_proj[p.id]
        comp = sum(1 for t in ptasks if t.status == "completed")
        ov = sum(
            1
            for t in ptasks
            if t.status != "completed" and t.due_date is not None and t.due_date < today
        )
        budget_pct = round((p.spent_budget / p.budget) * 100, 1) if p.budget > 0 else 0.0
        project_performance.append(
            ProjectPerformanceRow(
                project_id=p.id,
                code=p.code,
                name=p.name,
                status=p.status,
                health=p.health,
                progress=p.progress,
                total_tasks=len(ptasks),
                completed_tasks=comp,
                overdue_tasks=ov,
                hours_logged=round(hours_by_proj[p.id], 2),
                budget_utilization_pct=budget_pct,
            )
        )

    users = (
        db.query(User)
        .options(joinedload(User.department))
        .filter(User.organization_id == organization_id, User.is_active.is_(True))
        .order_by(User.full_name.asc())
        .all()
    )

    task_ids = {t.id for t in tasks}
    assigned_by_user = defaultdict(int)
    completed_by_user = defaultdict(int)
    status_map = {t.id: t.status for t in tasks}
    if task_ids:
        for a in db.query(TaskAssignee).filter(TaskAssignee.task_id.in_(task_ids)).all():
            assigned_by_user[a.user_id] += 1
            if status_map.get(a.task_id) == "completed":
                completed_by_user[a.user_id] += 1

    employee_productivity: list[EmployeeProductivityRow] = []
    for u in users:
        assigned = assigned_by_user[u.id]
        comp = completed_by_user[u.id]
        rate = round((comp / assigned) * 100, 1) if assigned > 0 else 0.0
        employee_productivity.append(
            EmployeeProductivityRow(
                user_id=u.id,
                full_name=u.full_name,
                department=u.department.name if u.department else "General",
                assigned_tasks=assigned,
                completed_tasks=comp,
                completion_rate_pct=rate,
                hours_logged=round(hours_by_user[u.id], 2),
            )
        )

    overdue_tasks = [
        OverdueTaskRow(
            task_id=t.id,
            title=t.title,
            project_code=t.project.code if t.project else "",
            priority=t.priority,
            due_date=t.due_date.isoformat(),
            days_overdue=(today - t.due_date).days,
        )
        for t in tasks
        if t.status != "completed" and t.due_date is not None and t.due_date < today
    ]
    overdue_tasks.sort(key=lambda r: r.days_overdue, reverse=True)

    avg_completion = (
        round((sum(1 for t in tasks if t.status == "completed") / len(tasks)) * 100, 1)
        if tasks
        else 0.0
    )

    return AnalyticsOverviewResponse(
        total_hours_logged=total_hours_logged,
        billable_hours=billable_hours,
        overdue_count=len(overdue_tasks),
        avg_completion_rate=avg_completion,
        project_performance=project_performance,
        employee_productivity=employee_productivity,
        overdue_tasks=overdue_tasks,
    )


def export_csv(report: AnalyticsOverviewResponse) -> bytes:
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "Code",
            "Project",
            "Status",
            "Health",
            "Progress (%)",
            "Tasks",
            "Completed",
            "Overdue",
            "Hours Logged",
            "Budget Used (%)",
        ]
    )
    for row in report.project_performance:
        writer.writerow(
            [
                row.code,
                row.name,
                row.status,
                row.health,
                row.progress,
                row.total_tasks,
                row.completed_tasks,
                row.overdue_tasks,
                row.hours_logged,
                row.budget_utilization_pct,
            ]
        )
    return buf.getvalue().encode("utf-8")


def export_xlsx(report: AnalyticsOverviewResponse) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Project Performance"
    ws.append(
        [
            "Code",
            "Project",
            "Status",
            "Health",
            "Progress (%)",
            "Total Tasks",
            "Completed",
            "Overdue",
            "Hours Logged",
            "Budget Used (%)",
        ]
    )
    for row in report.project_performance:
        ws.append(
            [
                row.code,
                row.name,
                row.status,
                row.health,
                row.progress,
                row.total_tasks,
                row.completed_tasks,
                row.overdue_tasks,
                row.hours_logged,
                row.budget_utilization_pct,
            ]
        )

    ws2 = wb.create_sheet("Employee Productivity")
    ws2.append(["Employee", "Department", "Assigned", "Completed", "Rate (%)", "Hours"])
    for emp in report.employee_productivity:
        ws2.append(
            [
                emp.full_name,
                emp.department,
                emp.assigned_tasks,
                emp.completed_tasks,
                emp.completion_rate_pct,
                emp.hours_logged,
            ]
        )

    out = BytesIO()
    wb.save(out)
    return out.getvalue()


def export_pdf(report: AnalyticsOverviewResponse) -> bytes:
    out = BytesIO()
    pdf = canvas.Canvas(out, pagesize=letter)
    pdf.setTitle("NexusOps Operational Analytics Report")

    y = 750
    pdf.setFont("Helvetica-Bold", 16)
    pdf.drawString(50, y, "NexusOps Operational Analytics Report")
    y -= 24
    pdf.setFont("Helvetica", 10)
    pdf.drawString(
        50,
        y,
        (
            f"Total Hours: {report.total_hours_logged}h | "
            f"Billable: {report.billable_hours}h | "
            f"Avg Completion: {report.avg_completion_rate}% | "
            f"Overdue Tasks: {report.overdue_count}"
        ),
    )
    y -= 30
    pdf.setFont("Helvetica-Bold", 11)
    pdf.drawString(50, y, "Project Performance Summary")
    y -= 18
    pdf.setFont("Helvetica", 9)
    for row in report.project_performance:
        line = (
            f"{row.code} - {row.name[:32]} | {row.status} | "
            f"{row.progress}% | Tasks: {row.completed_tasks}/{row.total_tasks} | "
            f"{row.hours_logged}h"
        )
        pdf.drawString(50, y, line)
        y -= 15
        if y < 60:
            pdf.showPage()
            y = 750

    pdf.save()
    return out.getvalue()
