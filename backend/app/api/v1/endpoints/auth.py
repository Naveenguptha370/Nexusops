from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.user import User
from app.schemas.auth import (
    LoginRequest,
    LogoutRequest,
    PasswordRecoveryConfirm,
    PasswordRecoveryRequest,
    ProfileUpdateRequest,
    RefreshRequest,
    RegisterRequest,
    TokenResponse,
    UserOut,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.register_user(db, payload)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.authenticate_user(db, payload)


@router.post("/refresh", response_model=TokenResponse)
def refresh(payload: RefreshRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.rotate_refresh_token(db, payload.refresh_token)


@router.post("/logout", status_code=status.HTTP_200_OK)
def logout(
    payload: LogoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    auth_service.revoke_refresh_token(db, current_user.id, payload.refresh_token)
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)) -> UserOut:
    return auth_service.to_user_out(current_user)


@router.patch("/me", response_model=UserOut)
def update_me(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    return auth_service.update_user_profile(db, current_user, payload)


@router.post("/password-recovery/request")
def request_recovery(
    payload: PasswordRecoveryRequest, db: Session = Depends(get_db)
) -> dict[str, str]:
    return auth_service.request_password_recovery(db, payload.email)


@router.post("/password-recovery/confirm")
def confirm_recovery(
    payload: PasswordRecoveryConfirm, db: Session = Depends(get_db)
) -> dict[str, str]:
    return auth_service.confirm_password_recovery(db, payload)


@router.get("/admin-check")
def admin_rbac_check(
    current_user: User = Depends(require_roles("super_admin", "org_admin")),
) -> dict[str, str]:
    return {
        "status": "authorized",
        "role": current_user.role_rel.name,
    }
