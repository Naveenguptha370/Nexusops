from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field


class TimerStartRequest(BaseModel):
    project_id: str
    task_id: str | None = None
    description: str | None = None
    billable: bool = True


class ManualTimeEntryCreate(BaseModel):
    project_id: str
    task_id: str | None = None
    description: str | None = None
    work_date: date
    duration_minutes: int = Field(..., gt=0, le=1440)
    billable: bool = True


class TimeEntryOut(BaseModel):
    id: str
    user_id: str
    user_name: str
    project_id: str
    project_code: str
    project_name: str
    task_id: str | None = None
    description: str | None = None
    work_date: date
    start_time: datetime
    end_time: datetime | None = None
    duration_minutes: int
    is_running: bool
    billable: bool


class TimesheetOut(BaseModel):
    id: str
    user_id: str
    user_name: str
    week_start: date
    week_end: date
    total_hours: float
    status: str
    review_note: str | None = None


class TimesheetReviewRequest(BaseModel):
    status: Literal["approved", "rejected"]
    review_note: str | None = None
