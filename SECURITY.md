# NexusOps Security Policy

## Implemented Security Controls
- **Password Storage**: Salted `bcrypt` hashing (`app/core/security.py`). Passwords are never logged or returned in API schemas.
- **JWT & Refresh Token Rotation**: Short-lived access tokens (`HS256`) paired with persisted refresh tokens (`refresh_tokens` table). Reusing a rotated/revoked refresh token immediately revokes all active refresh tokens for that user.
- **Backend RBAC Enforcement**: Endpoint-level role checks (`super_admin`, `org_admin`, `project_manager`, `team_member`) via `require_roles(...)`.
- **Organization-Level Isolation**: Every query and mutation filters by `current_user.organization_id`.
- **Rate Limiting**: `RateLimitMiddleware` enforces per-IP sliding-window throttling (`429 RATE_LIMIT_EXCEEDED`).
- **File Upload Validation**: Task attachments validate allowed extensions and `MAX_UPLOAD_SIZE_MB` before disk write.
- **Audit Logging**: Administrative actions (role updates, suspensions, department changes, organization updates) are recorded in `audit_logs`.

## Secret Management
- Never commit `.env` files, database files (`*.db`), or production `SECRET_KEY` values.
