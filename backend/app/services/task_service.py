import os
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.exceptions import AppException, ConflictException, NotFoundException
from app.models.automation import ActivityLog, Notification
from app.models.project import Project
from app.models.task import (
    Attachment,
    Task,
    TaskAssignee,
    TaskComment,
    TaskLabel,
    TaskLabelLink,
)
from app.models.user import User
from app.schemas.task import (
    AssigneeOut,
    AttachmentOut,
    CommentCreate,
    CommentOut,
    LabelCreate,
    LabelOut,
    TaskCreate,
    TaskDetailOut,
    TaskMoveRequest,
    TaskOut,
    TaskUpdate,
)

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".txt", ".csv", ".md", ".docx", ".xlsx"}


def _recalculate_project_progress(db: Session, project_id: str) -> None:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        return
    statuses = [s for (s,) in db.query(Task.status).filter(Task.project_id == project_id).all()]
    if not statuses:
        return
    completed = sum(1 for s in statuses if s == "completed")
    project.progress = round((completed / len(statuses)) * 100)
    if project.progress == 100 and project.status == "active":
        project.status = "completed"


def _record_task_activity(
    db: Session, org_id: str, actor_id: str | None, task_id: str, action: str, summary: str
) -> None:
    db.add(
        ActivityLog(
            organization_id=org_id,
            actor_id=actor_id,
            entity_type="task",
            entity_id=task_id,
            action=action,
            summary=summary,
        )
    )


def _to_task_out(db: Session, task: Task) -> TaskOut:
    assignees = [
        AssigneeOut(user_id=a.user.id, full_name=a.user.full_name, email=a.user.email)
        for a in task.assignees
        if a.user
    ]
    labels = [
        LabelOut(id=link.label.id, name=link.label.name, color=link.label.color)
        for link in task.label_links
        if link.label
    ]
    comment_count = db.query(TaskComment).filter(TaskComment.task_id == task.id).count()
    return TaskOut(
        id=task.id,
        organization_id=task.organization_id,
        project_id=task.project_id,
        project_code=task.project.code if task.project else "",
        project_name=task.project.name if task.project else "",
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        due_date=task.due_date,
        estimated_hours=task.estimated_hours,
        position=task.position,
        completed_at=task.completed_at,
        created_at=task.created_at,
        assignees=assignees,
        labels=labels,
        comment_count=comment_count,
    )


def _load_task(db: Session, org_id: str, task_id: str) -> Task:
    task = (
        db.query(Task)
        .options(
            joinedload(Task.project),
            joinedload(Task.assignees).joinedload(TaskAssignee.user),
            joinedload(Task.label_links).joinedload(TaskLabelLink.label),
        )
        .filter(Task.id == task_id, Task.organization_id == org_id)
        .first()
    )
    if not task:
        raise NotFoundException("Task not found")
    return task


def list_labels(db: Session, organization_id: str) -> list[LabelOut]:
    rows = (
        db.query(TaskLabel)
        .filter(TaskLabel.organization_id == organization_id)
        .order_by(TaskLabel.name.asc())
        .all()
    )
    return [LabelOut(id=r.id, name=r.name, color=r.color) for r in rows]


def create_label(db: Session, actor: User, payload: LabelCreate) -> LabelOut:
    name_clean = payload.name.strip()
    existing = (
        db.query(TaskLabel)
        .filter(TaskLabel.organization_id == actor.organization_id, TaskLabel.name == name_clean)
        .first()
    )
    if existing:
        raise ConflictException(f"Label '{name_clean}' already exists")
    lbl = TaskLabel(organization_id=actor.organization_id, name=name_clean, color=payload.color)
    db.add(lbl)
    db.commit()
    db.refresh(lbl)
    return LabelOut(id=lbl.id, name=lbl.name, color=lbl.color)


def delete_label(db: Session, actor: User, label_id: str) -> None:
    lbl = (
        db.query(TaskLabel)
        .filter(TaskLabel.id == label_id, TaskLabel.organization_id == actor.organization_id)
        .first()
    )
    if not lbl:
        raise NotFoundException("Label not found")
    db.delete(lbl)
    db.commit()


def list_tasks(
    db: Session,
    organization_id: str,
    project_id: str | None = None,
    status: str | None = None,
    priority: str | None = None,
    assignee_id: str | None = None,
    search: str | None = None,
    limit: int = 200,
    offset: int = 0,
) -> list[TaskOut]:
    query = (
        db.query(Task)
        .options(
            joinedload(Task.project),
            joinedload(Task.assignees).joinedload(TaskAssignee.user),
            joinedload(Task.label_links).joinedload(TaskLabelLink.label),
        )
        .filter(Task.organization_id == organization_id)
    )
    if project_id:
        query = query.filter(Task.project_id == project_id)
    if status:
        query = query.filter(Task.status == status)
    if priority:
        query = query.filter(Task.priority == priority)
    if assignee_id:
        query = query.join(TaskAssignee).filter(TaskAssignee.user_id == assignee_id)
    if search:
        query = query.filter(Task.title.ilike(f"%{search.strip()}%"))

    tasks = (
        query.order_by(Task.position.asc(), Task.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [_to_task_out(db, t) for t in tasks]


def get_task_detail(db: Session, organization_id: str, task_id: str) -> TaskDetailOut:
    task = _load_task(db, organization_id, task_id)
    base = _to_task_out(db, task)
    comments_rows = (
        db.query(TaskComment)
        .options(joinedload(TaskComment.author))
        .filter(TaskComment.task_id == task.id)
        .order_by(TaskComment.created_at.asc())
        .all()
    )
    comments = [
        CommentOut(
            id=c.id,
            task_id=c.task_id,
            author_id=c.author_id,
            author_name=c.author.full_name if c.author else "Unknown",
            content=c.content,
            created_at=c.created_at,
        )
        for c in comments_rows
    ]
    attachments = [
        AttachmentOut(
            id=att.id,
            task_id=att.task_id,
            file_name=att.file_name,
            content_type=att.content_type,
            file_size_bytes=att.file_size_bytes,
            created_at=att.created_at,
        )
        for att in db.query(Attachment).filter(Attachment.task_id == task.id).all()
    ]
    history = [
        {
            "id": a.id,
            "action": a.action,
            "summary": a.summary,
            "created_at": a.created_at.isoformat(),
        }
        for a in db.query(ActivityLog)
        .filter(
            ActivityLog.organization_id == organization_id,
            ActivityLog.entity_type == "task",
            ActivityLog.entity_id == task.id,
        )
        .order_by(ActivityLog.created_at.desc())
        .limit(20)
        .all()
    ]
    return TaskDetailOut(
        **base.model_dump(),
        comments=comments,
        attachments=attachments,
        history=history,
    )


def create_task(db: Session, actor: User, payload: TaskCreate) -> TaskOut:
    project = (
        db.query(Project)
        .filter(Project.id == payload.project_id, Project.organization_id == actor.organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")

    now = datetime.now(UTC)
    task = Task(
        organization_id=actor.organization_id,
        project_id=project.id,
        created_by_id=actor.id,
        title=payload.title.strip(),
        description=payload.description,
        status=payload.status,
        priority=payload.priority,
        due_date=payload.due_date,
        estimated_hours=payload.estimated_hours,
        completed_at=now if payload.status == "completed" else None,
    )
    db.add(task)
    db.flush()

    for uid in payload.assignee_ids:
        db.add(TaskAssignee(task_id=task.id, user_id=uid))
        if uid != actor.id:
            db.add(
                Notification(
                    organization_id=actor.organization_id,
                    user_id=uid,
                    category="assignment",
                    title=f"Assigned to task: {task.title}",
                    message=f"{actor.full_name} assigned you to '{task.title}' in {project.code}.",
                    link="/tasks",
                )
            )
    for lid in payload.label_ids:
        db.add(TaskLabelLink(task_id=task.id, label_id=lid))

    _record_task_activity(
        db,
        actor.organization_id,
        actor.id,
        task.id,
        "task_created",
        f"{actor.full_name} created task '{task.title}'",
    )
    _recalculate_project_progress(db, project.id)
    db.commit()
    return _to_task_out(db, _load_task(db, actor.organization_id, task.id))


def update_task(db: Session, actor: User, task_id: str, payload: TaskUpdate) -> TaskOut:
    task = _load_task(db, actor.organization_id, task_id)
    data = payload.model_dump(exclude_unset=True)

    assignee_ids = data.pop("assignee_ids", None)
    label_ids = data.pop("label_ids", None)

    old_status = task.status
    for field, value in data.items():
        setattr(task, field, value)

    if "status" in data and data["status"] != old_status:
        task.completed_at = datetime.now(UTC) if data["status"] == "completed" else None
        _record_task_activity(
            db,
            actor.organization_id,
            actor.id,
            task.id,
            "status_changed",
            f"{actor.full_name} moved '{task.title}' from {old_status} to {task.status}",
        )

    if assignee_ids is not None:
        db.query(TaskAssignee).filter(TaskAssignee.task_id == task.id).delete()
        for uid in assignee_ids:
            db.add(TaskAssignee(task_id=task.id, user_id=uid))

    if label_ids is not None:
        db.query(TaskLabelLink).filter(TaskLabelLink.task_id == task.id).delete()
        for lid in label_ids:
            db.add(TaskLabelLink(task_id=task.id, label_id=lid))

    db.flush()
    _recalculate_project_progress(db, task.project_id)
    db.commit()
    return _to_task_out(db, _load_task(db, actor.organization_id, task.id))


def move_task(db: Session, actor: User, task_id: str, payload: TaskMoveRequest) -> TaskOut:
    task = _load_task(db, actor.organization_id, task_id)
    old_status = task.status
    task.status = payload.status
    task.position = payload.position
    task.completed_at = datetime.now(UTC) if payload.status == "completed" else None

    if old_status != payload.status:
        _record_task_activity(
            db,
            actor.organization_id,
            actor.id,
            task.id,
            "kanban_moved",
            f"{actor.full_name} moved '{task.title}' to {payload.status.replace('_', ' ')}",
        )
    db.flush()
    _recalculate_project_progress(db, task.project_id)
    db.commit()
    return _to_task_out(db, _load_task(db, actor.organization_id, task.id))


def delete_task(db: Session, actor: User, task_id: str) -> None:
    task = _load_task(db, actor.organization_id, task_id)
    project_id = task.project_id
    db.delete(task)
    db.flush()
    _recalculate_project_progress(db, project_id)
    db.commit()


def add_comment(db: Session, actor: User, task_id: str, payload: CommentCreate) -> CommentOut:
    task = _load_task(db, actor.organization_id, task_id)
    comment = TaskComment(task_id=task.id, author_id=actor.id, content=payload.content.strip())
    db.add(comment)
    _record_task_activity(
        db,
        actor.organization_id,
        actor.id,
        task.id,
        "comment_added",
        f"{actor.full_name} commented on '{task.title}'",
    )
    db.commit()
    db.refresh(comment)
    return CommentOut(
        id=comment.id,
        task_id=comment.task_id,
        author_id=actor.id,
        author_name=actor.full_name,
        content=comment.content,
        created_at=comment.created_at,
    )


async def upload_attachment(
    db: Session, actor: User, task_id: str, file: UploadFile
) -> AttachmentOut:
    task = _load_task(db, actor.organization_id, task_id)
    settings = get_settings()
    filename = Path(file.filename or "upload.bin").name
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise AppException(f"File type '{ext}' is not permitted")

    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise AppException(f"File exceeds {settings.MAX_UPLOAD_SIZE_MB}MB limit")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    stored_name = f"{uuid4().hex}_{filename}"
    dest_path = os.path.join(settings.UPLOAD_DIR, stored_name)
    with open(dest_path, "wb") as f:
        f.write(content)

    att = Attachment(
        task_id=task.id,
        uploaded_by_id=actor.id,
        file_name=filename,
        file_path=dest_path,
        content_type=file.content_type or "application/octet-stream",
        file_size_bytes=len(content),
    )
    db.add(att)
    db.commit()
    db.refresh(att)
    return AttachmentOut(
        id=att.id,
        task_id=att.task_id,
        file_name=att.file_name,
        content_type=att.content_type,
        file_size_bytes=att.file_size_bytes,
        created_at=att.created_at,
    )


def get_attachment(db: Session, org_id: str, attachment_id: str) -> Attachment:
    att = (
        db.query(Attachment)
        .join(Task, Task.id == Attachment.task_id)
        .filter(Attachment.id == attachment_id, Task.organization_id == org_id)
        .first()
    )
    if not att:
        raise NotFoundException("Attachment not found")
    return att


def delete_attachment(db: Session, org_id: str, attachment_id: str) -> None:
    att = get_attachment(db, org_id, attachment_id)
    if att.file_path and os.path.exists(att.file_path):
        os.remove(att.file_path)
    db.delete(att)
    db.commit()
