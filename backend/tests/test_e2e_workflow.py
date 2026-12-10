from datetime import date

from fastapi.testclient import TestClient


def test_full_enterprise_e2e_workflow(client: TestClient) -> None:
    """Verify the entire 10-module NexusOps user journey end-to-end."""
    # 1. Register a new organization & org_admin
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "claire.bennett@meridianops.io",
            "full_name": "Claire Bennett",
            "password": "Meridian!2026",
            "organization_name": "Meridian Operations",
            "job_title": "COO",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create a project
    proj_res = client.post(
        "/api/v1/projects",
        json={
            "name": "Global Supply Telemetry",
            "code": "MRD-101",
            "status": "active",
            "health": "on_track",
            "budget": 120000,
        },
        headers=headers,
    )
    assert proj_res.status_code == 201
    proj_id = proj_res.json()["id"]

    # 3. Create milestone & task
    ms_res = client.post(
        f"/api/v1/projects/{proj_id}/milestones",
        json={"title": "Phase 1 Ingestion", "status": "in_progress"},
        headers=headers,
    )
    assert ms_res.status_code == 201

    task_res = client.post(
        "/api/v1/tasks",
        json={
            "project_id": proj_id,
            "title": "Deploy regional telemetry collector",
            "priority": "high",
            "status": "todo",
            "due_date": date.today().isoformat(),
        },
        headers=headers,
    )
    assert task_res.status_code == 201
    task_id = task_res.json()["id"]

    # 4. Move Kanban card to completed & add comment
    move_res = client.patch(
        f"/api/v1/tasks/{task_id}/move",
        json={"status": "completed", "position": 0},
        headers=headers,
    )
    assert move_res.status_code == 200
    assert move_res.json()["status"] == "completed"

    comment_res = client.post(
        f"/api/v1/tasks/{task_id}/comments",
        json={"content": "Collector verified across EU & US regions."},
        headers=headers,
    )
    assert comment_res.status_code == 201

    # 5. Track time (start -> stop -> manual -> submit -> approve)
    start_res = client.post(
        "/api/v1/time-tracking/timer/start",
        json={"project_id": proj_id, "description": "Deployment verification"},
        headers=headers,
    )
    assert start_res.status_code == 201
    entry_id = start_res.json()["id"]

    stop_res = client.post(
        f"/api/v1/time-tracking/timer/{entry_id}/stop",
        headers=headers,
    )
    assert stop_res.status_code == 200

    sheets = client.get("/api/v1/time-tracking/timesheets", headers=headers).json()
    assert len(sheets) == 1
    ts_id = sheets[0]["id"]
    assert (
        client.post(f"/api/v1/time-tracking/timesheets/{ts_id}/submit", headers=headers).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/v1/time-tracking/timesheets/{ts_id}/review",
            json={"status": "approved"},
            headers=headers,
        ).status_code
        == 200
    )

    # 6. Verify Dashboard & Analytics reflect real DB state
    dash = client.get("/api/v1/dashboard/executive", headers=headers).json()
    assert dash["kpis"]["total_projects"] == 1
    assert dash["kpis"]["total_tasks"] == 1
    assert dash["kpis"]["completion_rate"] == 100.0

    csv_export = client.get("/api/v1/analytics/export?format=csv", headers=headers)
    assert csv_export.status_code == 200
    assert "MRD-101" in csv_export.text

    # 7. Create & run automation rule
    rule_res = client.post(
        "/api/v1/automation/rules",
        json={
            "name": "Check project completion",
            "trigger_event": "project_completion_check",
            "action_type": "mark_project_completed",
        },
        headers=headers,
    )
    assert rule_res.status_code == 201
    eval_res = client.post("/api/v1/automation/evaluate", headers=headers)
    assert eval_res.status_code == 200
    assert eval_res.json()["rules_executed"] == 1

    # 8. Admin audit log verification
    dept_res = client.post(
        "/api/v1/admin/departments",
        json={"name": "Cloud Reliability"},
        headers=headers,
    )
    assert dept_res.status_code == 201
    logs = client.get("/api/v1/admin/audit-logs", headers=headers).json()
    assert any(entry["action"] == "department_created" for entry in logs)
