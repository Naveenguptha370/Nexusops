from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.automation import ActivityFeedItem, NotificationsListResponse
from app.services import automation_service

router = APIRouter(prefix="/notifications", tags=["Notifications & Activity"])


@router.get("", response_model=NotificationsListResponse)
def list_notifications(
    category: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationsListResponse:
    return automation_service.list_notifications(db, current_user, category=category)


@router.post("/{notification_id}/read")
def mark_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    automation_service.mark_notification_read(db, current_user, notification_id)
    return {"status": "read"}


@router.post("/read-all")
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, int]:
    updated = automation_service.mark_all_read(db, current_user)
    return {"marked_read": updated}


@router.get("/activity", response_model=list[ActivityFeedItem])
def activity_feed(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ActivityFeedItem]:
    return automation_service.list_activity_feed(db, current_user.organization_id)
