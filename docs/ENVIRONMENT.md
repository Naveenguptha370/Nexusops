# Environment Variables Reference

| Variable | Default | Description |
|---|---|---|
| `APP_NAME` | `NexusOps` | Service display name |
| `APP_ENV` | `development` | Runtime environment (`development` / `production`) |
| `DEBUG` | `true` | Enable debug logging |
| `DATABASE_URL` | `sqlite:///./nexusops.db` | SQLite local path or PostgreSQL URI |
| `SECRET_KEY` | *(dev default)* | JWT signing key (must be rotated in production) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh token lifetime |
| `UPLOAD_DIR` | `./uploads` | Local directory for task attachments |
| `MAX_UPLOAD_SIZE_MB` | `10` | Maximum allowed attachment size |
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Backend API base URL for Vite frontend |
