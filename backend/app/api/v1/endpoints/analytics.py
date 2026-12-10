from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.analytics import AnalyticsOverviewResponse
from app.services import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview", response_model=AnalyticsOverviewResponse)
def analytics_overview(
    project_id: str | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnalyticsOverviewResponse:
    return analytics_service.get_analytics_overview(
        db=db,
        organization_id=current_user.organization_id,
        project_id=project_id,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/export")
def export_report(
    export_format: Literal["csv", "xlsx", "pdf"] = Query(default="csv", alias="format"),
    project_id: str | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    report = analytics_service.get_analytics_overview(
        db=db,
        organization_id=current_user.organization_id,
        project_id=project_id,
        start_date=start_date,
        end_date=end_date,
    )
    if export_format == "csv":
        content = analytics_service.export_csv(report)
        return Response(
            content=content,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=nexusops-analytics.csv"},
        )
    if export_format == "xlsx":
        content = analytics_service.export_xlsx(report)
        return Response(
            content=content,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=nexusops-analytics.xlsx"},
        )
    content = analytics_service.export_pdf(report)
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=nexusops-analytics.pdf"},
    )
