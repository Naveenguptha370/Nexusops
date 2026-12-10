# NexusOps Deployment Guide

## Local Development (Windows PowerShell)
1. Backend:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\pip.exe install -r requirements.txt
   .\.venv\Scripts\alembic.exe upgrade head
   .\.venv\Scripts\uvicorn.exe app.main:app --port 8000
   ```
2. Frontend:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

## Production PostgreSQL Configuration
Set `DATABASE_URL` in `.env` to a PostgreSQL connection string:
```
DATABASE_URL=postgresql+psycopg://postgres:STRONG_PASSWORD@db-host:5432/nexusops
```
Run `alembic upgrade head` before starting `uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4`.
Build the frontend static bundle with `npm run build` and serve `frontend/dist/`.
