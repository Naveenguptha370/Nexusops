import secrets
from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import (
    ConflictException,
    NotFoundException,
    UnauthorizedException,
)
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.database.seed import ensure_roles
from app.models.department import Department
from app.models.organization import Organization
from app.models.user import PasswordResetToken, RefreshToken, User
from app.schemas.auth import (
    LoginRequest,
    PasswordRecoveryConfirm,
    ProfileUpdateRequest,
    RegisterRequest,
    TokenResponse,
    UserOut,
)


def to_user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role_rel.name if user.role_rel else "team_member",
        organization_id=user.organization_id,
        department_id=user.department_id,
        department_name=user.department.name if user.department else None,
        job_title=user.job_title,
        avatar_url=user.avatar_url,
        weekly_capacity_hours=user.weekly_capacity_hours,
        is_active=user.is_active,
    )


def _issue_session_tokens(db: Session, user: User) -> TokenResponse:
    role_name = user.role_rel.name if user.role_rel else "team_member"
    access_token = create_access_token(
        subject=user.id,
        extra_claims={"org_id": user.organization_id, "role": role_name},
    )
    refresh_token, jti, expires_at = create_refresh_token(subject=user.id)

    db.add(
        RefreshToken(
            user_id=user.id,
            token_jti=jti,
            expires_at=expires_at,
            is_revoked=False,
        )
    )
    db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=to_user_out(user),
    )


def register_user(db: Session, payload: RegisterRequest) -> TokenResponse:
    normalized_email = payload.email.lower().strip()
    if db.query(User).filter(User.email == normalized_email).first():
        raise ConflictException("An account with this email already exists")

    roles = ensure_roles(db)

    if payload.organization_name:
        slug_base = (
            "".join(c if c.isalnum() else "-" for c in payload.organization_name.lower())
            .strip("-")
        ) or "org"
        slug = f"{slug_base}-{secrets.token_hex(3)}"
        org = Organization(name=payload.organization_name.strip(), slug=slug)
        db.add(org)
        db.flush()
        dept = Department(organization_id=org.id, name="General Operations")
        db.add(dept)
        db.flush()
        assigned_role = roles["org_admin"]
    else:
        org = db.query(Organization).filter(Organization.slug == "vanguard-systems").first()
        if not org:
            org = Organization(name="Vanguard Systems", slug="vanguard-systems")
            db.add(org)
            db.flush()
        dept = db.query(Department).filter(Department.organization_id == org.id).first()
        assigned_role = roles["team_member"]

    user = User(
        organization_id=org.id,
        role_id=assigned_role.id,
        department_id=dept.id if dept else None,
        email=normalized_email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        job_title=payload.job_title,
        is_active=True,
    )
    db.add(user)
    db.flush()

    loaded = (
        db.query(User)
        .options(joinedload(User.role_rel), joinedload(User.department))
        .filter(User.id == user.id)
        .first()
    )
    assert loaded is not None
    return _issue_session_tokens(db, loaded)


def authenticate_user(db: Session, payload: LoginRequest) -> TokenResponse:
    normalized_email = payload.email.lower().strip()
    user = (
        db.query(User)
        .options(joinedload(User.role_rel), joinedload(User.department))
        .filter(User.email == normalized_email)
        .first()
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedException("Invalid email or password")
    if not user.is_active:
        raise UnauthorizedException("Account is deactivated")

    user.last_login_at = datetime.now(UTC)
    db.add(user)
    return _issue_session_tokens(db, user)


def rotate_refresh_token(db: Session, refresh_token: str) -> TokenResponse:
    payload = decode_token(refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise UnauthorizedException("Invalid or expired refresh token")

    jti = payload.get("jti")
    user_id = payload.get("sub")
    if not jti or not user_id:
        raise UnauthorizedException("Malformed refresh token")

    stored = db.query(RefreshToken).filter(RefreshToken.token_jti == jti).first()
    if not stored:
        raise UnauthorizedException("Refresh token not recognized")

    if stored.is_revoked:
        # Token reuse detected: revoke all active refresh tokens for this user
        db.query(RefreshToken).filter(
            RefreshToken.user_id == user_id, RefreshToken.is_revoked.is_(False)
        ).update({"is_revoked": True})
        db.commit()
        raise UnauthorizedException("Refresh token has already been revoked")

    expires_at = stored.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    if expires_at < datetime.now(UTC):
        stored.is_revoked = True
        db.commit()
        raise UnauthorizedException("Refresh token has expired")

    user = (
        db.query(User)
        .options(joinedload(User.role_rel), joinedload(User.department))
        .filter(User.id == user_id, User.is_active.is_(True))
        .first()
    )
    if not user:
        raise UnauthorizedException("User not found or inactive")

    new_access = create_access_token(
        subject=user.id,
        extra_claims={
            "org_id": user.organization_id,
            "role": user.role_rel.name if user.role_rel else "team_member",
        },
    )
    new_refresh, new_jti, new_exp = create_refresh_token(subject=user.id)

    stored.is_revoked = True
    stored.replaced_by_jti = new_jti
    db.add(
        RefreshToken(
            user_id=user.id,
            token_jti=new_jti,
            expires_at=new_exp,
            is_revoked=False,
        )
    )
    db.commit()

    return TokenResponse(
        access_token=new_access,
        refresh_token=new_refresh,
        user=to_user_out(user),
    )


def revoke_refresh_token(db: Session, user_id: str, refresh_token: str | None) -> None:
    if refresh_token:
        payload = decode_token(refresh_token)
        jti = payload.get("jti") if payload else None
        if jti:
            db.query(RefreshToken).filter(
                RefreshToken.token_jti == jti, RefreshToken.user_id == user_id
            ).update({"is_revoked": True})
            db.commit()
            return

    db.query(RefreshToken).filter(
        RefreshToken.user_id == user_id, RefreshToken.is_revoked.is_(False)
    ).update({"is_revoked": True})
    db.commit()


def update_user_profile(db: Session, user: User, payload: ProfileUpdateRequest) -> UserOut:
    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.job_title is not None:
        user.job_title = payload.job_title.strip() or None
    if payload.avatar_url is not None:
        user.avatar_url = payload.avatar_url.strip() or None
    db.add(user)
    db.commit()
    db.refresh(user)
    return to_user_out(user)


def request_password_recovery(db: Session, email: str) -> dict[str, str]:
    user = db.query(User).filter(User.email == email.lower().strip()).first()
    if not user:
        # Return uniform message without leaking user existence
        return {
            "message": "If an account exists for that email, a recovery token has been issued.",
        }

    token = secrets.token_urlsafe(32)
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token=token,
            expires_at=datetime.now(UTC) + timedelta(hours=1),
            is_used=False,
        )
    )
    db.commit()
    return {
        "message": "If an account exists for that email, a recovery token has been issued.",
        "recovery_token": token,
    }


def confirm_password_recovery(db: Session, payload: PasswordRecoveryConfirm) -> dict[str, str]:
    record = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.token == payload.token)
        .first()
    )
    if not record or record.is_used:
        raise NotFoundException("Invalid or already used recovery token")

    expires_at = record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    if expires_at < datetime.now(UTC):
        raise UnauthorizedException("Recovery token has expired")

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise NotFoundException("User account not found")

    user.password_hash = hash_password(payload.new_password)
    record.is_used = True
    db.query(RefreshToken).filter(RefreshToken.user_id == user.id).update({"is_revoked": True})
    db.commit()
    return {"message": "Password has been reset successfully"}
