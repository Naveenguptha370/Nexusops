# NexusOps

**Plan Smarter. Execute Faster. Measure Everything.**

NexusOps is a full-stack enterprise **Intelligent Operations & Project Management Platform** designed for Executives, Project Managers, and Team Members.

## Features
- **Authentication & RBAC**: JWT access tokens, refresh-token rotation with reuse detection, bcrypt password hashing, password recovery, and 4 backend-enforced roles (`super_admin`, `org_admin`, `project_manager`, `team_member`).
- **Executive Dashboard**: Database-driven KPI cards with drill-downs, Recharts monthly task performance & status distribution, project health, team workload, and activity feed.
- **Project Management**: Full CRUD, budgets, health tracking, milestones, team assignments, archiving, and project detail tabs.
- **Advanced Task Management**: Drag-and-drop Kanban board (`@dnd-kit`), List view, Calendar view, priorities, labels, comments, and automatic project progress rollups.
- **Team & Time Tracking**: Department-grouped directory, role-based visibility, single-active-timer enforcement, manual logs, and weekly timesheet approvals.
- **Analytics & Reporting**: Operational performance matrix, overdue task analysis, employee productivity charts, and real **CSV**, **Excel (`.xlsx`)**, and **PDF** exports.
- **Workflow Automation & Notifications**: Local rule-based trigger/action engine with execution logs, in-app notifications with unread polling, and activity feed.
- **Admin Console**: User role/department/access management, organization settings, and security audit logs.

## Technology Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, React Router, Recharts, React Hook Form + Zod, dnd-kit, Lucide React
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.x, Pydantic v2, Alembic, SQLite (local default) / PostgreSQL-ready, JWT (`python-jose`), `bcrypt`, `openpyxl`, `reportlab`
- **Testing & Quality**: Pytest, HTTPX, Vitest, React Testing Library, Ruff, ESLint, Prettier

## Local Setup (Windows PowerShell)

### 1. Backend (`http://localhost:8000`)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
- Swagger API Docs: http://localhost:8000/docs

### 2. Frontend (`http://localhost:5173`)
In a second PowerShell terminal:
```powershell
cd frontend
npm install
npm run dev
```
- Application UI: http://localhost:5173

## Demo Accounts (Vanguard Systems)
All seeded demo accounts use password `NexusOps!2026` (and can be one-click filled on the Login screen):
- **Executive (`super_admin`)**: `elena.rostova@vanguardsys.io`
- **Project Manager (`project_manager`)**: `priya.nair@vanguardsys.io`
- **Team Member (`team_member`)**: `liam.oconnor@vanguardsys.io`

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Database Schema](docs/DATABASE.md)
- [Testing Guide](docs/TESTING.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
