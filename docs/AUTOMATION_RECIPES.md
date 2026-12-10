# Local Workflow Automation Recipes

NexusOps includes a local, zero-external-API rule evaluation engine (`/api/v1/automation/evaluate`).

## Supported Triggers
- `task_overdue`: Detects incomplete tasks whose `due_date < today` and issues `overdue` notifications.
- `deadline_approaching`: Detects incomplete tasks due within the next 3 days and issues `reminder` notifications.
- `task_completed`: Recalculates project completion percentage and transitions 100% `active` projects to `completed`.
- `task_assigned`: Fires notification alerts on task assignment.
- `project_completion_check`: Evaluates all organization projects for completion readiness.
