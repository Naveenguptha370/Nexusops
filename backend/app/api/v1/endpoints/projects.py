from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.user import User
from app.schemas.project import (
    AddProjectMemberRequest,
    MilestoneCreate,
    MilestoneOut,
    MilestoneUpdate,
    ProjectCreate,
    ProjectDetailOut,
    ProjectMemberOut,
    ProjectOut,
    ProjectUpdate,
)
from app.services import project_service

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.get("", response_model=list[ProjectOut])
def list_projects(
    search: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    health: str | None = Query(default=None),
    include_archived: bool = Query(default=False),
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ProjectOut]:
    return project_service.list_projects(
        db=db,
        organization_id=current_user.organization_id,
        search=search,
        status=status_filter,
        health=health,
        include_archived=include_archived,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> ProjectOut:
    return project_service.create_project(db, current_user, payload)


@router.get("/{project_id}", response_model=ProjectDetailOut)
def get_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectDetailOut:
    return project_service.get_project_detail(db, current_user.organization_id, project_id)


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: str,
    payload: ProjectUpdate,
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> ProjectOut:
    return project_service.update_project(db, current_user, project_id, payload)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: str,
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
    db: Session = Depends(get_db),
) -> None:
    project_service.delete_project(db, current_user, project_id)


@router.post("/{project_id}/members", response_model=ProjectMemberOut, status_code=201)
def add_project_member(
    project_id: str,
    payload: AddProjectMemberRequest,
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> ProjectMemberOut:
    return project_service.add_member(db, current_user, project_id, payload)


@router.delete("/{project_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_project_member(
    project_id: str,
    user_id: str,
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> None:
    project_service.remove_member(db, current_user, project_id, user_id)


@router.post("/{project_id}/milestones", response_model=MilestoneOut, status_code=201)
def create_milestone(
    project_id: str,
    payload: MilestoneCreate,
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> MilestoneOut:
    return project_service.create_milestone(db, current_user, project_id, payload)


@router.patch("/{project_id}/milestones/{milestone_id}", response_model=MilestoneOut)
def update_milestone(
    project_id: str,
    milestone_id: str,
    payload: MilestoneUpdate,
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> MilestoneOut:
    return project_service.update_milestone(db, current_user, project_id, milestone_id, payload)
