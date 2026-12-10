from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.deps import require_roles
from app.database.session import get_db
from app.models.user import User
from app.schemas.admin import (
    AdminUserOut,
    AdminUserUpdate,
    AuditLogOut,
    DepartmentCreate,
    OrganizationOut,
    OrganizationUpdate,
)
from app.services import admin_service

router = APIRouter(prefix="/admin", tags=["Admin Console"])


@router.get("/users", response_model=list[AdminUserOut])
def list_users(
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
    db: Session = Depends(get_db),
) -> list[AdminUserOut]:
    return admin_service.list_users(db, current_user.organization_id)


@router.patch("/users/{user_id}", response_model=AdminUserOut)
def update_user(
    user_id: str,
    payload: AdminUserUpdate,
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
    db: Session = Depends(get_db),
) -> AdminUserOut:
    return admin_service.update_user(db, current_user, user_id, payload)


@router.post("/departments", status_code=status.HTTP_201_CREATED)
def create_department(
    payload: DepartmentCreate,
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    return admin_service.create_department(db, current_user, payload)


@router.delete("/departments/{department_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_department(
    department_id: str,
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
    db: Session = Depends(get_db),
) -> None:
    admin_service.delete_department(db, current_user, department_id)


@router.get("/organization", response_model=OrganizationOut)
def get_organization(
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
    db: Session = Depends(get_db),
) -> OrganizationOut:
    return admin_service.get_organization(db, current_user.organization_id)


@router.patch("/organization", response_model=OrganizationOut)
def update_organization(
    payload: OrganizationUpdate,
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
    db: Session = Depends(get_db),
) -> OrganizationOut:
    return admin_service.update_organization(db, current_user, payload)


@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
    db: Session = Depends(get_db),
) -> list[AuditLogOut]:
    return admin_service.list_audit_logs(db, current_user.organization_id)
