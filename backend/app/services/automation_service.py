from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundException
from app.models.automation import (
    ActivityLog,
    AutomationExecution,
    AutomationRule,
    Notification,
)
from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.schemas.automation import (
    ActivityFeedItem,
    AutomationExecutionOut,
    AutomationRuleCreate,
    AutomationRuleOut,
    AutomationRuleUpdate,
    NotificationOut,
    NotificationsListResponse,
)


def list_rules(db: Session, organization_id: str) -> list[AutomationRuleOut]:
    rules = (
        db.query(AutomationRule)
        .filter(AutomationRule.organization_id == organization_id)
        .order_by(AutomationRule.created_at.desc())
        .all()
    )
    return [
        AutomationRuleOut(
            id=r.id,
            name=r.name,
            description=r.description,
            trigger_event=r.trigger_event,
            condition_json=r.condition_json,
            action_type=r.action_type,
            action_config_json=r.action_config_json,
            is_enabled=r.is_enabled,
            created_at=r.created_at,
        )
        for r in rules
    ]


def create_rule(
    db: Session, actor: User, payload: AutomationRuleCreate
) -> AutomationRuleOut:
    rule = AutomationRule(
        organization_id=actor.organization_id,
        created_by_id=actor.id,
        name=payload.name.strip(),
        description=payload.description,
        trigger_event=payload.trigger_event,
        condition_json=payload.condition_json,
        action_type=payload.action_type,
        action_config_json=payload.action_config_json,
        is_enabled=payload.is_enabled,
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return AutomationRuleOut(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        trigger_event=rule.trigger_event,
        condition_json=rule.condition_json,
        action_type=rule.action_type,
        action_config_json=rule.action_config_json,
        is_enabled=rule.is_enabled,
        created_at=rule.created_at,
    )


def update_rule(
    db: Session, actor: User, rule_id: str, payload: AutomationRuleUpdate
) -> AutomationRuleOut:
    rule = (
        db.query(AutomationRule)
        .filter(
            AutomationRule.id == rule_id,
            AutomationRule.organization_id == actor.organization_id,
        )
        .first()
    )
    if not rule:
        raise NotFoundException("Automation rule not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(rule, field, value)
    db.commit()
    db.refresh(rule)
    return AutomationRuleOut(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        trigger_event=rule.trigger_event,
        condition_json=rule.condition_json,
        action_type=rule.action_type,
        action_config_json=rule.action_config_json,
        is_enabled=rule.is_enabled,
        created_at=rule.created_at,
    )


def delete_rule(db: Session, actor: User, rule_id: str) -> None:
    rule = (
        db.query(AutomationRule)
        .filter(
            AutomationRule.id == rule_id,
            AutomationRule.organization_id == actor.organization_id,
        )
        .first()
    )
    if not rule:
        raise NotFoundException("Automation rule not found")
    db.delete(rule)
    db.commit()


def evaluate_rules(db: Session, actor: User) -> dict[str, int]:
    """Execute all enabled local rules against current database state and log executions."""
    today = date.today()
    org_id = actor.organization_id

    rules = (
        db.query(AutomationRule)
        .filter(AutomationRule.organization_id == org_id, AutomationRule.is_enabled.is_(True))
        .all()
    )
    tasks = db.query(Task).filter(Task.organization_id == org_id).all()
    projects = db.query(Project).filter(Project.organization_id == org_id).all()

    executed = 0
    notifications_created = 0

    for rule in rules:
        try:
            details = "No matching conditions."
            if rule.trigger_event == "task_overdue":
                overdue = [
                    t
                    for t in tasks
                    if t.status != "completed" and t.due_date is not None and t.due_date < today
                ]
                for t in overdue:
                    db.add(
                        Notification(
                            organization_id=org_id,
                            user_id=actor.id,
                            category="overdue",
                            title=f"Overdue Alert: {t.title}",
                            message=f"Task '{t.title}' was due on {t.due_date.isoformat()}.",
                            link="/tasks",
                        )
                    )
                    notifications_created += 1
                details = f"Processed {len(overdue)} overdue task(s)."
            elif rule.trigger_event == "deadline_approaching":
                soon = [
                    t
                    for t in tasks
                    if t.status != "completed"
                    and t.due_date is not None
                    and today <= t.due_date <= today + timedelta(days=3)
                ]
                for t in soon:
                    db.add(
                        Notification(
                            organization_id=org_id,
                            user_id=actor.id,
                            category="reminder",
                            title=f"Upcoming Deadline: {t.title}",
                            message=f"Task '{t.title}' is due on {t.due_date.isoformat()}.",
                            link="/tasks",
                        )
                    )
                    notifications_created += 1
                details = f"Generated reminders for {len(soon)} upcoming task(s)."
            elif rule.trigger_event in {"task_completed", "project_completion_check"}:
                updated_projects = 0
                for p in projects:
                    ptasks = [t for t in tasks if t.project_id == p.id]
                    if ptasks:
                        comp = sum(1 for t in ptasks if t.status == "completed")
                        p.progress = round((comp / len(ptasks)) * 100)
                        if p.progress == 100 and p.status == "active":
                            p.status = "completed"
                            updated_projects += 1
                details = f"Evaluated {len(projects)} projects; completed {updated_projects}."
            else:
                details = f"Evaluated trigger '{rule.trigger_event}'."

            db.add(
                AutomationExecution(
                    organization_id=org_id,
                    rule_id=rule.id,
                    trigger_event=rule.trigger_event,
                    status="success",
                    details=details,
                )
            )
            executed += 1
        except Exception as exc:  # pragma: no cover - defensive failure logging
            db.add(
                AutomationExecution(
                    organization_id=org_id,
                    rule_id=rule.id,
                    trigger_event=rule.trigger_event,
                    status="failed",
                    details="Rule execution failed",
                    error_message=str(exc),
                )
            )

    db.commit()
    return {"rules_executed": executed, "notifications_created": notifications_created}


def list_executions(db: Session, organization_id: str) -> list[AutomationExecutionOut]:
    rows = (
        db.query(AutomationExecution, AutomationRule.name)
        .join(AutomationRule, AutomationRule.id == AutomationExecution.rule_id)
        .filter(AutomationExecution.organization_id == organization_id)
        .order_by(AutomationExecution.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        AutomationExecutionOut(
            id=ex.id,
            rule_id=ex.rule_id,
            rule_name=rname,
            trigger_event=ex.trigger_event,
            status=ex.status,
            details=ex.details,
            error_message=ex.error_message,
            created_at=ex.created_at,
        )
        for ex, rname in rows
    ]


def list_notifications(
    db: Session, user: User, category: str | None = None
) -> NotificationsListResponse:
    query = db.query(Notification).filter(
        Notification.organization_id == user.organization_id,
        Notification.user_id == user.id,
    )
    unread_count = query.filter(Notification.is_read.is_(False)).count()
    if category:
        query = query.filter(Notification.category == category)
    items = query.order_by(Notification.created_at.desc()).limit(50).all()
    return NotificationsListResponse(
        unread_count=unread_count,
        items=[
            NotificationOut(
                id=n.id,
                category=n.category,
                title=n.title,
                message=n.message,
                link=n.link,
                is_read=n.is_read,
                created_at=n.created_at,
            )
            for n in items
        ],
    )


def mark_notification_read(db: Session, user: User, notification_id: str) -> None:
    notif = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.user_id == user.id)
        .first()
    )
    if not notif:
        raise NotFoundException("Notification not found")
    notif.is_read = True
    db.commit()


def mark_all_read(db: Session, user: User) -> int:
    count = (
        db.query(Notification)
        .filter(Notification.user_id == user.id, Notification.is_read.is_(False))
        .update({"is_read": True})
    )
    db.commit()
    return count


def list_activity_feed(db: Session, organization_id: str) -> list[ActivityFeedItem]:
    rows = (
        db.query(ActivityLog)
        .filter(ActivityLog.organization_id == organization_id)
        .order_by(ActivityLog.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        ActivityFeedItem(
            id=a.id,
            entity_type=a.entity_type,
            entity_id=a.entity_id,
            action=a.action,
            summary=a.summary,
            created_at=a.created_at,
        )
        for a in rows
    ]
