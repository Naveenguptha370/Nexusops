from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ConflictException, NotFoundException
from app.models.automation import ActivityLog
from app.models.project import Milestone, Project, ProjectMember
from app.models.task import Task
from app.models.user import User
from app.schemas.project import (
    AddProjectMemberRequest,
    MilestoneCreate,
    MilestoneOut,
    MilestoneUpdate,
    ProjectActivityOut,
    ProjectCreate,
    ProjectDetailOut,
    ProjectMemberOut,
    ProjectOut,
    ProjectUpdate,
)


def _record_activity(
    db: Session,
    org_id: str,
    actor_id: str | None,
    project_id: str,
    action: str,
    summary: str,
) -> None:
    db.add(
        ActivityLog(
            organization_id=org_id,
            actor_id=actor_id,
            entity_type="project",
            entity_id=project_id,
            action=action,
            summary=summary,
        )
    )


def _to_project_out(db: Session, project: Project) -> ProjectOut:
    manager_name = None
    if project.manager_id:
        mgr = db.query(User.full_name).filter(User.id == project.manager_id).first()
        manager_name = mgr[0] if mgr else None

    tasks = db.query(Task.status).filter(Task.project_id == project.id).all()
    task_count = len(tasks)
    completed_count = sum(1 for (s,) in tasks if s == "completed")
    member_count = (
        db.query(ProjectMember).filter(ProjectMember.project_id == project.id).count()
    )

    return ProjectOut(
        id=project.id,
        organization_id=project.organization_id,
        department_id=project.department_id,
        manager_id=project.manager_id,
        manager_name=manager_name,
        name=project.name,
        code=project.code,
        description=project.description,
        status=project.status,
        health=project.health,
        budget=project.budget,
        spent_budget=project.spent_budget,
        progress=project.progress,
        start_date=project.start_date,
        end_date=project.end_date,
        is_archived=project.is_archived,
        task_count=task_count,
        completed_task_count=completed_count,
        member_count=member_count,
        created_at=project.created_at,
    )


def list_projects(
    db: Session,
    organization_id: str,
    search: str | None = None,
    status: str | None = None,
    health: str | None = None,
    include_archived: bool = False,
    limit: int = 100,
    offset: int = 0,
) -> list[ProjectOut]:
    query = db.query(Project).filter(Project.organization_id == organization_id)
    if not include_archived:
        query = query.filter(Project.is_archived.is_(False))
    if status:
        query = query.filter(Project.status == status)
    if health:
        query = query.filter(Project.health == health)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter((Project.name.ilike(pattern)) | (Project.code.ilike(pattern)))

    projects = query.order_by(Project.created_at.desc()).offset(offset).limit(limit).all()
    return [_to_project_out(db, p) for p in projects]


def get_project_detail(db: Session, organization_id: str, project_id: str) -> ProjectDetailOut:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.organization_id == organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")

    base = _to_project_out(db, project)
    members_rows = (
        db.query(ProjectMember)
        .options(joinedload(ProjectMember.user))
        .filter(ProjectMember.project_id == project.id)
        .all()
    )
    members = [
        ProjectMemberOut(
            id=m.id,
            user_id=m.user_id,
            full_name=m.user.full_name,
            email=m.user.email,
            job_title=m.user.job_title,
            project_role=m.project_role,
        )
        for m in members_rows
        if m.user
    ]

    milestones = [
        MilestoneOut(
            id=ms.id,
            project_id=ms.project_id,
            title=ms.title,
            description=ms.description,
            due_date=ms.due_date,
            status=ms.status,
        )
        for ms in db.query(Milestone)
        .filter(Milestone.project_id == project.id)
        .order_by(Milestone.due_date.asc())
        .all()
    ]

    activities = [
        ProjectActivityOut(
            id=a.id, action=a.action, summary=a.summary, created_at=a.created_at
        )
        for a in db.query(ActivityLog)
        .filter(
            ActivityLog.organization_id == organization_id,
            ActivityLog.entity_type == "project",
            ActivityLog.entity_id == project.id,
        )
        .order_by(ActivityLog.created_at.desc())
        .limit(20)
        .all()
    ]

    return ProjectDetailOut(
        **base.model_dump(),
        members=members,
        milestones=milestones,
        activities=activities,
    )


def create_project(db: Session, actor: User, payload: ProjectCreate) -> ProjectOut:
    code_upper = payload.code.strip().upper()
    existing = (
        db.query(Project)
        .filter(Project.organization_id == actor.organization_id, Project.code == code_upper)
        .first()
    )
    if existing:
        raise ConflictException(f"Project code '{code_upper}' already exists")

    project = Project(
        organization_id=actor.organization_id,
        department_id=payload.department_id,
        manager_id=payload.manager_id or actor.id,
        name=payload.name.strip(),
        code=code_upper,
        description=payload.description,
        status=payload.status,
        health=payload.health,
        budget=payload.budget,
        spent_budget=payload.spent_budget,
        start_date=payload.start_date,
        end_date=payload.end_date,
    )
    db.add(project)
    db.flush()

    db.add(
        ProjectMember(
            project_id=project.id,
            user_id=project.manager_id or actor.id,
            project_role="manager",
        )
    )
    _record_activity(
        db,
        actor.organization_id,
        actor.id,
        project.id,
        "project_created",
        f"{actor.full_name} created project {project.code} ({project.name})",
    )
    db.commit()
    db.refresh(project)
    return _to_project_out(db, project)


def update_project(
    db: Session, actor: User, project_id: str, payload: ProjectUpdate
) -> ProjectOut:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.organization_id == actor.organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(project, field, value)

    _record_activity(
        db,
        actor.organization_id,
        actor.id,
        project.id,
        "project_updated",
        f"{actor.full_name} updated project {project.code}",
    )
    db.commit()
    db.refresh(project)
    return _to_project_out(db, project)


def delete_project(db: Session, actor: User, project_id: str) -> None:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.organization_id == actor.organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")
    db.delete(project)
    db.commit()


def add_member(
    db: Session, actor: User, project_id: str, payload: AddProjectMemberRequest
) -> ProjectMemberOut:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.organization_id == actor.organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")

    user = (
        db.query(User)
        .filter(User.id == payload.user_id, User.organization_id == actor.organization_id)
        .first()
    )
    if not user:
        raise NotFoundException("Team member not found in organization")

    existing = (
        db.query(ProjectMember)
        .filter(ProjectMember.project_id == project.id, ProjectMember.user_id == user.id)
        .first()
    )
    if existing:
        raise ConflictException("User is already assigned to this project")

    member = ProjectMember(
        project_id=project.id, user_id=user.id, project_role=payload.project_role
    )
    db.add(member)
    _record_activity(
        db,
        actor.organization_id,
        actor.id,
        project.id,
        "member_added",
        f"{actor.full_name} added {user.full_name} to {project.code}",
    )
    db.commit()
    db.refresh(member)
    return ProjectMemberOut(
        id=member.id,
        user_id=user.id,
        full_name=user.full_name,
        email=user.email,
        job_title=user.job_title,
        project_role=member.project_role,
    )


def remove_member(db: Session, actor: User, project_id: str, user_id: str) -> None:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.organization_id == actor.organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")
    member = (
        db.query(ProjectMember)
        .filter(ProjectMember.project_id == project.id, ProjectMember.user_id == user_id)
        .first()
    )
    if not member:
        raise NotFoundException("Member assignment not found")
    db.delete(member)
    db.commit()


def create_milestone(
    db: Session, actor: User, project_id: str, payload: MilestoneCreate
) -> MilestoneOut:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.organization_id == actor.organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")

    ms = Milestone(
        project_id=project.id,
        title=payload.title.strip(),
        description=payload.description,
        due_date=payload.due_date,
        status=payload.status,
    )
    db.add(ms)
    _record_activity(
        db,
        actor.organization_id,
        actor.id,
        project.id,
        "milestone_created",
        f"{actor.full_name} added milestone '{ms.title}'",
    )
    db.commit()
    db.refresh(ms)
    return MilestoneOut(
        id=ms.id,
        project_id=ms.project_id,
        title=ms.title,
        description=ms.description,
        due_date=ms.due_date,
        status=ms.status,
    )


def update_milestone(
    db: Session, actor: User, project_id: str, milestone_id: str, payload: MilestoneUpdate
) -> MilestoneOut:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.organization_id == actor.organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")
    ms = (
        db.query(Milestone)
        .filter(Milestone.id == milestone_id, Milestone.project_id == project.id)
        .first()
    )
    if not ms:
        raise NotFoundException("Milestone not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(ms, field, value)
    db.commit()
    db.refresh(ms)
    return MilestoneOut(
        id=ms.id,
        project_id=ms.project_id,
        title=ms.title,
        description=ms.description,
        due_date=ms.due_date,
        status=ms.status,
    )
