from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.team import DepartmentSummary, TeamMemberOut
from app.services import team_service

router = APIRouter(prefix="/team", tags=["Team"])


@router.get("/departments", response_model=list[DepartmentSummary])
def list_departments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DepartmentSummary]:
    return team_service.list_departments(db, current_user.organization_id)


@router.get("/members", response_model=list[TeamMemberOut])
def list_members(
    department_id: str | None = Query(default=None),
    search: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TeamMemberOut]:
    return team_service.list_team_members(
        db=db, viewer=current_user, department_id=department_id, search=search
    )
