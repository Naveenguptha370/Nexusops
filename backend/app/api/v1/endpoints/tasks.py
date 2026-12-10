from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.task import (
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
from app.services import task_service

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.get("/labels", response_model=list[LabelOut])
def list_labels(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LabelOut]:
    return task_service.list_labels(db, current_user.organization_id)


@router.post("/labels", response_model=LabelOut, status_code=status.HTTP_201_CREATED)
def create_label(
    payload: LabelCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LabelOut:
    return task_service.create_label(db, current_user, payload)


@router.delete("/labels/{label_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_label(
    label_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    task_service.delete_label(db, current_user, label_id)


@router.get("", response_model=list[TaskOut])
def list_tasks(
    project_id: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = Query(default=None),
    assignee_id: str | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=200, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TaskOut]:
    return task_service.list_tasks(
        db=db,
        organization_id=current_user.organization_id,
        project_id=project_id,
        status=status_filter,
        priority=priority,
        assignee_id=assignee_id,
        search=search,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskOut:
    return task_service.create_task(db, current_user, payload)


@router.get("/{task_id}", response_model=TaskDetailOut)
def get_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskDetailOut:
    return task_service.get_task_detail(db, current_user.organization_id, task_id)


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: str,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskOut:
    return task_service.update_task(db, current_user, task_id, payload)


@router.patch("/{task_id}/move", response_model=TaskOut)
def move_task(
    task_id: str,
    payload: TaskMoveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskOut:
    return task_service.move_task(db, current_user, task_id, payload)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    task_service.delete_task(db, current_user, task_id)


@router.post("/{task_id}/comments", response_model=CommentOut, status_code=201)
def add_comment(
    task_id: str,
    payload: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CommentOut:
    return task_service.add_comment(db, current_user, task_id, payload)


@router.post("/{task_id}/attachments", response_model=AttachmentOut, status_code=201)
async def upload_attachment(
    task_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AttachmentOut:
    return await task_service.upload_attachment(db, current_user, task_id, file)


@router.get("/attachments/{attachment_id}")
def download_attachment(
    attachment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FileResponse:
    att = task_service.get_attachment(db, current_user.organization_id, attachment_id)
    return FileResponse(
        path=att.file_path,
        media_type=att.content_type,
        filename=att.file_name,
    )


@router.delete("/attachments/{attachment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_attachment(
    attachment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    task_service.delete_attachment(db, current_user.organization_id, attachment_id)
