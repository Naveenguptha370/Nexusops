# NexusOps REST API Reference

Base URL: `http://localhost:8000/api/v1`  
Interactive Swagger UI: `http://localhost:8000/docs`

## Authentication (`/auth`)
- `POST /auth/register` — Register a user (optionally creating a new organization as `org_admin`)
- `POST /auth/login` — Authenticate and receive JWT access + refresh tokens
- `POST /auth/refresh` — Rotate refresh token (with reuse detection)
- `POST /auth/logout` — Revoke active refresh token
- `GET /auth/me` / `PATCH /auth/me` — Fetch or update current user profile
- `POST /auth/password-recovery/request` & `POST /auth/password-recovery/confirm` — Local password recovery

## Executive Dashboard (`/dashboard`)
- `GET /dashboard/executive` — Database-driven KPIs, task status & project health distributions, monthly performance, team workload, and activity feed (supports `project_id`, `department_id`, `start_date`, `end_date`)

## Projects (`/projects`)
- `GET /projects` — List projects with `search`, `status`, `health`, `include_archived`
- `POST /projects` — Create project (PM/Admin)
- `GET /projects/{project_id}` — Full project details, members, milestones, and activity
- `PATCH /projects/{project_id}` / `DELETE /projects/{project_id}` — Update, archive, or delete
- `POST /projects/{project_id}/members` / `DELETE /projects/{project_id}/members/{user_id}`
- `POST /projects/{project_id}/milestones` / `PATCH /projects/{project_id}/milestones/{milestone_id}`

## Tasks (`/tasks`)
- `GET /tasks` — Filterable by `project_id`, `status`, `priority`, `assignee_id`, `search`
- `POST /tasks` / `GET /tasks/{task_id}` / `PATCH /tasks/{task_id}` / `DELETE /tasks/{task_id}`
- `PATCH /tasks/{task_id}/move` — Persist Kanban drag-and-drop status & recalculate project progress
- `POST /tasks/{task_id}/comments` — Add task comment
- `POST /tasks/{task_id}/attachments` — Upload task attachment (validated extension & size)
- `GET /tasks/labels` — List organization task labels

## Team & Time Tracking (`/team`, `/time-tracking`)
- `GET /team/departments` & `GET /team/members` — Department directory & workload (role-based email visibility)
- `GET /time-tracking/entries` & `POST /time-tracking/entries` — Time logs
- `POST /time-tracking/timer/start` & `POST /time-tracking/timer/{entry_id}/stop` — Single-active-timer enforcement
- `GET /time-tracking/timesheets`, `POST .../submit`, `POST .../review` — Weekly timesheet approvals

## Analytics (`/analytics`)
- `GET /analytics/overview` — Project performance matrix, employee productivity, overdue analysis
- `GET /analytics/export?format=csv|xlsx|pdf` — Downloadable CSV, Excel, or PDF report

## Automation & Notifications (`/automation`, `/notifications`)
- `GET/POST/PATCH/DELETE /automation/rules` — Local rule definitions
- `POST /automation/evaluate` — Execute enabled rules against live DB state
- `GET /automation/executions` — Execution history and failure logs
- `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all`, `GET /notifications/activity`

## Admin Console (`/admin`)
Strictly restricted to `super_admin` and `org_admin`:
- `GET /admin/users`, `PATCH /admin/users/{user_id}`
- `POST /admin/departments`, `DELETE /admin/departments/{department_id}`
- `GET /admin/organization`, `PATCH /admin/organization`
- `GET /admin/audit-logs`
