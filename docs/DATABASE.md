# NexusOps Database Architecture

NexusOps uses SQLAlchemy 2.x with Alembic migrations. It runs out of the box with local SQLite (`sqlite:///./nexusops.db`) for zero-friction local development and supports PostgreSQL (`postgresql+psycopg://...`) via `DATABASE_URL`.

## Normalized Tables
1. `organizations` — Enterprise tenant boundary
2. `roles` — RBAC roles (`super_admin`, `org_admin`, `project_manager`, `team_member`)
3. `departments` — Organizational units scoped to an organization
4. `users` — Authenticated accounts with bcrypt hashes and organization/role/department FKs
5. `refresh_tokens` — Persisted JWT refresh tokens with rotation & reuse-revocation tracking
6. `password_reset_tokens` — Expiring local recovery tokens
7. `projects` — Projects with status, health, budget, spent_budget, progress, and dates
8. `project_members` — Project team assignments
9. `milestones` — Project delivery milestones
10. `tasks` — Tasks with status, priority, due dates, position, and `completed_at`
11. `task_assignees` — Many-to-many task assignments
12. `task_comments` — Task discussion threads
13. `task_labels` & `task_label_links` — Organization labels linked to tasks
14. `attachments` — Validated file attachment metadata
15. `timesheets` — Weekly timesheets with draft/submitted/approved/rejected workflow
16. `time_entries` — Timer and manual time logs
17. `notifications` — Database-backed in-app notifications
18. `activity_logs` — Operational activity feed
19. `automation_rules` & `automation_executions` — Local rule engine definitions and logs
20. `audit_logs` — Administrative & security audit trail

## Migrations
```powershell
cd backend
.\.venv\Scripts\alembic.exe upgrade head
```
