from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.user import User
from app.schemas.automation import (
    AutomationExecutionOut,
    AutomationRuleCreate,
    AutomationRuleOut,
    AutomationRuleUpdate,
)
from app.services import automation_service

router = APIRouter(prefix="/automation", tags=["Workflow Automation"])


@router.get("/rules", response_model=list[AutomationRuleOut])
def list_rules(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AutomationRuleOut]:
    return automation_service.list_rules(db, current_user.organization_id)


@router.post("/rules", response_model=AutomationRuleOut, status_code=status.HTTP_201_CREATED)
def create_rule(
    payload: AutomationRuleCreate,
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> AutomationRuleOut:
    return automation_service.create_rule(db, current_user, payload)


@router.patch("/rules/{rule_id}", response_model=AutomationRuleOut)
def update_rule(
    rule_id: str,
    payload: AutomationRuleUpdate,
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> AutomationRuleOut:
    return automation_service.update_rule(db, current_user, rule_id, payload)


@router.delete("/rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_rule(
    rule_id: str,
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
    db: Session = Depends(get_db),
) -> None:
    automation_service.delete_rule(db, current_user, rule_id)


@router.post("/evaluate")
def evaluate_rules(
    current_user: User = Depends(
        require_roles("super_admin", "org_admin", "project_manager")
    ),
    db: Session = Depends(get_db),
) -> dict[str, int]:
    return automation_service.evaluate_rules(db, current_user)


@router.get("/executions", response_model=list[AutomationExecutionOut])
def list_executions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AutomationExecutionOut]:
    return automation_service.list_executions(db, current_user.organization_id)
