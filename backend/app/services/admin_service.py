from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ConflictException, NotFoundException
from app.models.automation import AuditLog
from app.models.department import Department
from app.models.organization import Organization
from app.models.role import Role
from app.models.user import User
from app.schemas.admin import (
    AdminUserOut,
    AdminUserUpdate,
    AuditLogOut,
    DepartmentCreate,
    OrganizationOut,
    OrganizationUpdate,
)


def _write_audit(
    db: Session,
    actor: User,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    details: dict | None = None,
) -> None:
    db.add(
        AuditLog(
            organization_id=actor.organization_id,
            actor_id=actor.id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            details_json=details,
        )
    )


def list_users(db: Session, organization_id: str) -> list[AdminUserOut]:
    users = (
        db.query(User)
        .options(joinedload(User.role_rel), joinedload(User.department))
        .filter(User.organization_id == organization_id)
        .order_by(User.full_name.asc())
        .all()
    )
    return [
        AdminUserOut(
            id=u.id,
            email=u.email,
            full_name=u.full_name,
            role=u.role_rel.name if u.role_rel else "team_member",
            department_id=u.department_id,
            department_name=u.department.name if u.department else None,
            job_title=u.job_title,
            is_active=u.is_active,
            last_login_at=u.last_login_at,
        )
        for u in users
    ]


def update_user(
    db: Session, actor: User, user_id: str, payload: AdminUserUpdate
) -> AdminUserOut:
    target = (
        db.query(User)
        .options(joinedload(User.role_rel), joinedload(User.department))
        .filter(User.id == user_id, User.organization_id == actor.organization_id)
        .first()
    )
    if not target:
        raise NotFoundException("User not found")

    if payload.role_name is not None:
        role = db.query(Role).filter(Role.name == payload.role_name).first()
        if not role:
            raise NotFoundException("Role not found")
        target.role_id = role.id

    if payload.department_id is not None:
        target.department_id = payload.department_id or None

    if payload.is_active is not None:
        target.is_active = payload.is_active

    _write_audit(
        db,
        actor,
        "user_updated",
        "user",
        target.id,
        payload.model_dump(exclude_unset=True),
    )
    db.commit()
    db.refresh(target)
    reloaded = (
        db.query(User)
        .options(joinedload(User.role_rel), joinedload(User.department))
        .filter(User.id == target.id)
        .first()
    )
    assert reloaded is not None
    return AdminUserOut(
        id=reloaded.id,
        email=reloaded.email,
        full_name=reloaded.full_name,
        role=reloaded.role_rel.name if reloaded.role_rel else "team_member",
        department_id=reloaded.department_id,
        department_name=reloaded.department.name if reloaded.department else None,
        job_title=reloaded.job_title,
        is_active=reloaded.is_active,
        last_login_at=reloaded.last_login_at,
    )


def create_department(db: Session, actor: User, payload: DepartmentCreate) -> dict[str, str]:
    existing = (
        db.query(Department)
        .filter(
            Department.organization_id == actor.organization_id,
            Department.name == payload.name.strip(),
        )
        .first()
    )
    if existing:
        raise ConflictException("Department already exists")

    dept = Department(
        organization_id=actor.organization_id,
        name=payload.name.strip(),
        description=payload.description,
    )
    db.add(dept)
    db.flush()
    _write_audit(db, actor, "department_created", "department", dept.id, {"name": dept.name})
    db.commit()
    return {"id": dept.id, "name": dept.name}


def delete_department(db: Session, actor: User, department_id: str) -> None:
    dept = (
        db.query(Department)
        .filter(
            Department.id == department_id,
            Department.organization_id == actor.organization_id,
        )
        .first()
    )
    if not dept:
        raise NotFoundException("Department not found")
    _write_audit(db, actor, "department_deleted", "department", dept.id, {"name": dept.name})
    db.delete(dept)
    db.commit()


def get_organization(db: Session, organization_id: str) -> OrganizationOut:
    org = db.query(Organization).filter(Organization.id == organization_id).first()
    if not org:
        raise NotFoundException("Organization not found")
    return OrganizationOut(
        id=org.id,
        name=org.name,
        slug=org.slug,
        industry=org.industry,
        description=org.description,
    )


def update_organization(
    db: Session, actor: User, payload: OrganizationUpdate
) -> OrganizationOut:
    org = db.query(Organization).filter(Organization.id == actor.organization_id).first()
    if not org:
        raise NotFoundException("Organization not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(org, field, value)
    _write_audit(
        db,
        actor,
        "organization_updated",
        "organization",
        org.id,
        payload.model_dump(exclude_unset=True),
    )
    db.commit()
    db.refresh(org)
    return OrganizationOut(
        id=org.id,
        name=org.name,
        slug=org.slug,
        industry=org.industry,
        description=org.description,
    )


def list_audit_logs(db: Session, organization_id: str) -> list[AuditLogOut]:
    logs = (
        db.query(AuditLog)
        .filter(AuditLog.organization_id == organization_id)
        .order_by(AuditLog.created_at.desc())
        .limit(100)
        .all()
    )
    user_names = {
        uid: name
        for uid, name in db.query(User.id, User.full_name)
        .filter(User.organization_id == organization_id)
        .all()
    }
    return [
        AuditLogOut(
            id=log.id,
            actor_name=user_names.get(log.actor_id) if log.actor_id else "System",
            action=log.action,
            resource_type=log.resource_type,
            resource_id=log.resource_id,
            details_json=log.details_json,
            created_at=log.created_at,
        )
        for log in logs
    ]
