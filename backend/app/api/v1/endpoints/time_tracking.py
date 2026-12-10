from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.user import User
from app.schemas.time_tracking import (
    ManualTimeEntryCreate,
    TimeEntryOut,
    TimerStartRequest,
    TimesheetOut,
    TimesheetReviewRequest,
)
from app.services import time_tracking_service

router = APIRouter(prefix="/time-tracking", tags=["Time Tracking"])


@router.get("/entries", response_model=list[TimeEntryOut])
def list_entries(
    mine_only: bool = Query(default=True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TimeEntryOut]:
    return time_tracking_service.list_entries(db, current_user, mine_only=mine_only)


@router.post("/timer/start", response_model=TimeEntryOut, status_code=status.HTTP_201_CREATED)
def start_timer(
    payload: TimerStartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TimeEntryOut:
    return time_tracking_service.start_timer(db, current_user, payload)


@router.post("/timer/{entry_id}/stop", response_model=TimeEntryOut)
def stop_timer(
    entry_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TimeEntryOut:
    return time_tracking_service.stop_timer(db, current_user, entry_id)


@router.post("/entries", response_model=TimeEntryOut, status_code=status.HTTP_201_CREATED)
def create_manual_entry(
    payload: ManualTimeEntryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TimeEntryOut:
    return time_tracking_service.create_manual_entry(db, current_user, payload)


@router.get("/timesheets", response_model=list[TimesheetOut])
def list_timesheets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TimesheetOut]:
    return time_tracking_service.list_timesheets(db, current_user)


@router.post("/timesheets/{timesheet_id}/submit", response_model=TimesheetOut)
def submit_timesheet(
    timesheet_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TimesheetOut:
    return time_tracking_service.submit_timesheet(db, current_user, timesheet_id)


@router.post("/timesheets/{timesheet_id}/review", response_model=TimesheetOut)
def review_timesheet(
    timesheet_id: str,
    payload: TimesheetReviewRequest,
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> TimesheetOut:
    return time_tracking_service.review_timesheet(db, current_user, timesheet_id, payload)
