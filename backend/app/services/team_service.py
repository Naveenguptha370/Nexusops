from collections import defaultdict

from sqlalchemy.orm import Session, joinedload

from app.models.department import Department
from app.models.project import ProjectMember
from app.models.task import Task, TaskAssignee
from app.models.user import User
from app.schemas.team import DepartmentSummary, TeamMemberOut


def list_departments(db: Session, organization_id: str) -> list[DepartmentSummary]:
    depts = (
        db.query(Department)
        .filter(Department.organization_id == organization_id)
        .order_by(Department.name.asc())
        .all()
    )
    counts = defaultdict(int)
    for (dept_id,) in (
        db.query(User.department_id)
        .filter(User.organization_id == organization_id, User.is_active.is_(True))
        .all()
    ):
        if dept_id:
            counts[dept_id] += 1

    return [
        DepartmentSummary(
            id=d.id,
            name=d.name,
            description=d.description,
            member_count=counts[d.id],
        )
        for d in depts
    ]


def list_team_members(
    db: Session,
    viewer: User,
    department_id: str | None = None,
    search: str | None = None,
) -> list[TeamMemberOut]:
    query = (
        db.query(User)
        .options(joinedload(User.role_rel), joinedload(User.department))
        .filter(User.organization_id == viewer.organization_id)
    )
    if department_id:
        query = query.filter(User.department_id == department_id)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter((User.full_name.ilike(pattern)) | (User.job_title.ilike(pattern)))

    users = query.order_by(User.full_name.asc()).all()
    viewer_role = viewer.role_rel.name if viewer.role_rel else "team_member"
    show_email = viewer_role in {"super_admin", "org_admin", "project_manager"}

    proj_counts = defaultdict(int)
    for (uid,) in db.query(ProjectMember.user_id).all():
        proj_counts[uid] += 1

    task_rows = (
        db.query(TaskAssignee.user_id, Task.status)
        .join(Task, Task.id == TaskAssignee.task_id)
        .filter(Task.organization_id == viewer.organization_id)
        .all()
    )
    assigned_map = defaultdict(int)
    completed_map = defaultdict(int)
    for uid, tstatus in task_rows:
        assigned_map[uid] += 1
        if tstatus == "completed":
            completed_map[uid] += 1

    result: list[TeamMemberOut] = []
    for u in users:
        assigned = assigned_map[u.id]
        completed = completed_map[u.id]
        pending = assigned - completed
        workload = min(100, pending * 25)
        result.append(
            TeamMemberOut(
                id=u.id,
                full_name=u.full_name,
                email=u.email if (show_email or u.id == viewer.id) else None,
                role=u.role_rel.name if u.role_rel else "team_member",
                department_id=u.department_id,
                department_name=u.department.name if u.department else None,
                job_title=u.job_title,
                avatar_url=u.avatar_url,
                is_active=u.is_active,
                assigned_projects=proj_counts[u.id],
                assigned_tasks=assigned,
                completed_tasks=completed,
                pending_tasks=pending,
                workload_pct=workload,
            )
        )
    return result
