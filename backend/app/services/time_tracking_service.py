from datetime import UTC, date, datetime, timedelta

from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ConflictException, NotFoundException
from app.models.project import Project
from app.models.time_tracking import TimeEntry, Timesheet
from app.models.user import User
from app.schemas.time_tracking import (
    ManualTimeEntryCreate,
    TimeEntryOut,
    TimerStartRequest,
    TimesheetOut,
    TimesheetReviewRequest,
)


def _to_entry_out(entry: TimeEntry) -> TimeEntryOut:
    return TimeEntryOut(
        id=entry.id,
        user_id=entry.user_id,
        user_name=entry.user.full_name if entry.user else "",
        project_id=entry.project_id,
        project_code=entry.project.code if entry.project else "",
        project_name=entry.project.name if entry.project else "",
        task_id=entry.task_id,
        description=entry.description,
        work_date=entry.work_date,
        start_time=entry.start_time,
        end_time=entry.end_time,
        duration_minutes=entry.duration_minutes,
        is_running=entry.is_running,
        billable=entry.billable,
    )


def _get_or_create_timesheet(db: Session, user: User, work_date: date) -> Timesheet:
    week_start = work_date - timedelta(days=work_date.weekday())
    week_end = week_start + timedelta(days=6)
    ts = (
        db.query(Timesheet)
        .filter(
            Timesheet.organization_id == user.organization_id,
            Timesheet.user_id == user.id,
            Timesheet.week_start == week_start,
        )
        .first()
    )
    if not ts:
        ts = Timesheet(
            organization_id=user.organization_id,
            user_id=user.id,
            week_start=week_start,
            week_end=week_end,
            total_hours=0.0,
            status="draft",
        )
        db.add(ts)
        db.flush()
    return ts


def _recalc_timesheet(db: Session, ts_id: str) -> None:
    ts = db.query(Timesheet).filter(Timesheet.id == ts_id).first()
    if not ts:
        return
    mins = sum(
        m
        for (m,) in db.query(TimeEntry.duration_minutes)
        .filter(TimeEntry.timesheet_id == ts.id)
        .all()
    )
    ts.total_hours = round(mins / 60.0, 2)


def list_entries(db: Session, user: User, mine_only: bool = True) -> list[TimeEntryOut]:
    query = (
        db.query(TimeEntry)
        .options(joinedload(TimeEntry.user), joinedload(TimeEntry.project))
        .filter(TimeEntry.organization_id == user.organization_id)
    )
    if mine_only:
        query = query.filter(TimeEntry.user_id == user.id)
    rows = query.order_by(TimeEntry.start_time.desc()).limit(100).all()
    return [_to_entry_out(r) for r in rows]


def start_timer(db: Session, user: User, payload: TimerStartRequest) -> TimeEntryOut:
    active = (
        db.query(TimeEntry)
        .filter(TimeEntry.user_id == user.id, TimeEntry.is_running.is_(True))
        .first()
    )
    if active:
        raise ConflictException("You already have an active timer running. Stop it first.")

    project = (
        db.query(Project)
        .filter(Project.id == payload.project_id, Project.organization_id == user.organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")

    now = datetime.now(UTC)
    ts = _get_or_create_timesheet(db, user, now.date())
    entry = TimeEntry(
        organization_id=user.organization_id,
        user_id=user.id,
        project_id=project.id,
        task_id=payload.task_id,
        timesheet_id=ts.id,
        description=payload.description,
        work_date=now.date(),
        start_time=now,
        duration_minutes=0,
        is_running=True,
        billable=payload.billable,
    )
    db.add(entry)
    db.commit()
    loaded = (
        db.query(TimeEntry)
        .options(joinedload(TimeEntry.user), joinedload(TimeEntry.project))
        .filter(TimeEntry.id == entry.id)
        .first()
    )
    assert loaded is not None
    return _to_entry_out(loaded)


def stop_timer(db: Session, user: User, entry_id: str) -> TimeEntryOut:
    entry = (
        db.query(TimeEntry)
        .options(joinedload(TimeEntry.user), joinedload(TimeEntry.project))
        .filter(
            TimeEntry.id == entry_id,
            TimeEntry.user_id == user.id,
            TimeEntry.is_running.is_(True),
        )
        .first()
    )
    if not entry:
        raise NotFoundException("Active timer not found")

    now = datetime.now(UTC)
    start = entry.start_time
    if start.tzinfo is None:
        start = start.replace(tzinfo=UTC)
    elapsed_mins = max(1, int((now - start).total_seconds() // 60))

    entry.end_time = now
    entry.duration_minutes = elapsed_mins
    entry.is_running = False
    if entry.timesheet_id:
        _recalc_timesheet(db, entry.timesheet_id)
    db.commit()
    db.refresh(entry)
    return _to_entry_out(entry)


def create_manual_entry(db: Session, user: User, payload: ManualTimeEntryCreate) -> TimeEntryOut:
    project = (
        db.query(Project)
        .filter(Project.id == payload.project_id, Project.organization_id == user.organization_id)
        .first()
    )
    if not project:
        raise NotFoundException("Project not found")

    start_dt = datetime.combine(payload.work_date, datetime.min.time(), tzinfo=UTC) + timedelta(
        hours=9
    )
    end_dt = start_dt + timedelta(minutes=payload.duration_minutes)
    ts = _get_or_create_timesheet(db, user, payload.work_date)

    entry = TimeEntry(
        organization_id=user.organization_id,
        user_id=user.id,
        project_id=project.id,
        task_id=payload.task_id,
        timesheet_id=ts.id,
        description=payload.description,
        work_date=payload.work_date,
        start_time=start_dt,
        end_time=end_dt,
        duration_minutes=payload.duration_minutes,
        is_running=False,
        billable=payload.billable,
    )
    db.add(entry)
    db.flush()
    _recalc_timesheet(db, ts.id)
    db.commit()
    loaded = (
        db.query(TimeEntry)
        .options(joinedload(TimeEntry.user), joinedload(TimeEntry.project))
        .filter(TimeEntry.id == entry.id)
        .first()
    )
    assert loaded is not None
    return _to_entry_out(loaded)


def list_timesheets(db: Session, viewer: User) -> list[TimesheetOut]:
    role = viewer.role_rel.name if viewer.role_rel else "team_member"
    query = (
        db.query(Timesheet)
        .options(joinedload(Timesheet.user))
        .filter(Timesheet.organization_id == viewer.organization_id)
    )
    if role == "team_member":
        query = query.filter(Timesheet.user_id == viewer.id)

    rows = query.order_by(Timesheet.week_start.desc()).all()
    return [
        TimesheetOut(
            id=ts.id,
            user_id=ts.user_id,
            user_name=ts.user.full_name if ts.user else "",
            week_start=ts.week_start,
            week_end=ts.week_end,
            total_hours=ts.total_hours,
            status=ts.status,
            review_note=ts.review_note,
        )
        for ts in rows
    ]


def submit_timesheet(db: Session, user: User, timesheet_id: str) -> TimesheetOut:
    ts = (
        db.query(Timesheet)
        .options(joinedload(Timesheet.user))
        .filter(Timesheet.id == timesheet_id, Timesheet.user_id == user.id)
        .first()
    )
    if not ts:
        raise NotFoundException("Timesheet not found")
    _recalc_timesheet(db, ts.id)
    ts.status = "submitted"
    db.commit()
    db.refresh(ts)
    return TimesheetOut(
        id=ts.id,
        user_id=ts.user_id,
        user_name=ts.user.full_name if ts.user else user.full_name,
        week_start=ts.week_start,
        week_end=ts.week_end,
        total_hours=ts.total_hours,
        status=ts.status,
        review_note=ts.review_note,
    )


def review_timesheet(
    db: Session, reviewer: User, timesheet_id: str, payload: TimesheetReviewRequest
) -> TimesheetOut:
    ts = (
        db.query(Timesheet)
        .options(joinedload(Timesheet.user))
        .filter(
            Timesheet.id == timesheet_id,
            Timesheet.organization_id == reviewer.organization_id,
        )
        .first()
    )
    if not ts:
        raise NotFoundException("Timesheet not found")
    ts.status = payload.status
    ts.reviewed_by_id = reviewer.id
    ts.reviewed_at = datetime.now(UTC)
    ts.review_note = payload.review_note
    db.commit()
    db.refresh(ts)
    return TimesheetOut(
        id=ts.id,
        user_id=ts.user_id,
        user_name=ts.user.full_name if ts.user else "",
        week_start=ts.week_start,
        week_end=ts.week_end,
        total_hours=ts.total_hours,
        status=ts.status,
        review_note=ts.review_note,
    )
