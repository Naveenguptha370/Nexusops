from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.dashboard import ExecutiveDashboardResponse
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["Executive Dashboard"])


@router.get("/executive", response_model=ExecutiveDashboardResponse)
def executive_dashboard(
    project_id: str | None = Query(default=None),
    department_id: str | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExecutiveDashboardResponse:
    return dashboard_service.get_executive_dashboard(
        db=db,
        organization_id=current_user.organization_id,
        project_id=project_id,
        department_id=department_id,
        start_date=start_date,
        end_date=end_date,
    )
