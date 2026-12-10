from collections.abc import Callable

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ForbiddenException, UnauthorizedException
from app.core.security import decode_token
from app.database.session import get_db
from app.models.user import User

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Validate Bearer JWT and return the active User with role & department loaded."""
    if not credentials or not credentials.credentials:
        raise UnauthorizedException("Missing authentication credentials")

    payload = decode_token(credentials.credentials)
    if not payload or payload.get("type") != "access":
        raise UnauthorizedException("Invalid or expired access token")

    user_id = payload.get("sub")
    if not user_id:
        raise UnauthorizedException("Malformed token subject")

    user = (
        db.query(User)
        .options(joinedload(User.role_rel), joinedload(User.department))
        .filter(User.id == user_id)
        .first()
    )
    if not user:
        raise UnauthorizedException("User account not found")
    if not user.is_active:
        raise ForbiddenException("User account is deactivated")
    return user


def require_roles(*allowed_roles: str) -> Callable[[User], User]:
    """Dependency factory enforcing backend RBAC role authorization."""

    def _role_checker(current_user: User = Depends(get_current_user)) -> User:
        role_name = current_user.role_rel.name if current_user.role_rel else None
        if role_name not in allowed_roles:
            raise ForbiddenException(
                f"Role '{role_name}' does not have permission for this action"
            )
        return current_user

    return _role_checker
