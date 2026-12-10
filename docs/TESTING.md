# NexusOps Testing Guide

## Backend Test Suite (Pytest + HTTPX)
Covers authentication, refresh-token rotation, RBAC authorization, executive dashboard KPIs, project & milestone CRUD, task Kanban moves & comments, team visibility, time tracking & timesheet approvals, analytics & CSV/XLSX/PDF exports, automation engine, admin audit logs, and a full 10-module E2E workflow.

```powershell
cd backend
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\pytest.exe
```

## Frontend Test Suite (Vitest + React Testing Library)
Covers design system components, auth form validation, Executive Dashboard, Projects list, Tasks Kanban/List views, Team Directory, Automation Rules, Admin Console, and protected route redirects.

```powershell
cd frontend
npm test
npm run lint
npm run build
```
