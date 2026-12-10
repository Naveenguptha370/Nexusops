from datetime import date

from fastapi.testclient import TestClient


def _login(client: TestClient, email: str) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "NexusOps!2026"},
    )
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_team_directory_and_visibility(client: TestClient) -> None:
    member_headers = _login(client, "liam.oconnor@vanguardsys.io")
    pm_headers = _login(client, "priya.nair@vanguardsys.io")

    depts = client.get("/api/v1/team/departments", headers=member_headers)
    assert depts.status_code == 200
    assert len(depts.json()) == 4

    # Team member sees other members without emails (role-based visibility)
    members_as_member = client.get("/api/v1/team/members", headers=member_headers).json()
    assert len(members_as_member) == 7
    other = next(m for m in members_as_member if m["full_name"] == "Elena Rostova")
    assert other["email"] is None

    # PM sees member emails
    members_as_pm = client.get("/api/v1/team/members", headers=pm_headers).json()
    elena_pm = next(m for m in members_as_pm if m["full_name"] == "Elena Rostova")
    assert elena_pm["email"] == "elena.rostova@vanguardsys.io"


def test_timer_prevent_duplicate_and_timesheet_approval(client: TestClient) -> None:
    member_headers = _login(client, "sofia.mendez@vanguardsys.io")
    pm_headers = _login(client, "priya.nair@vanguardsys.io")

    projects = client.get("/api/v1/projects", headers=member_headers).json()
    project_id = projects[0]["id"]

    # Start timer
    start_res = client.post(
        "/api/v1/time-tracking/timer/start",
        json={"project_id": project_id, "description": "Design review"},
        headers=member_headers,
    )
    assert start_res.status_code == 201
    entry_id = start_res.json()["id"]

    # Duplicate active timer must be rejected (409)
    dup_res = client.post(
        "/api/v1/time-tracking/timer/start",
        json={"project_id": project_id},
        headers=member_headers,
    )
    assert dup_res.status_code == 409

    # Stop timer
    stop_res = client.post(
        f"/api/v1/time-tracking/timer/{entry_id}/stop",
        headers=member_headers,
    )
    assert stop_res.status_code == 200
    assert stop_res.json()["is_running"] is False
    assert stop_res.json()["duration_minutes"] >= 1

    # Manual entry
    manual_res = client.post(
        "/api/v1/time-tracking/entries",
        json={
            "project_id": project_id,
            "work_date": date.today().isoformat(),
            "duration_minutes": 120,
            "description": "Component specs",
        },
        headers=member_headers,
    )
    assert manual_res.status_code == 201

    # Submit and PM approve timesheet
    sheets = client.get("/api/v1/time-tracking/timesheets", headers=member_headers).json()
    ts_id = sheets[0]["id"]
    sub_res = client.post(
        f"/api/v1/time-tracking/timesheets/{ts_id}/submit", headers=member_headers
    )
    assert sub_res.status_code == 200
    assert sub_res.json()["status"] == "submitted"

    app_res = client.post(
        f"/api/v1/time-tracking/timesheets/{ts_id}/review",
        json={"status": "approved", "review_note": "Approved for sprint"},
        headers=pm_headers,
    )
    assert app_res.status_code == 200
    assert app_res.json()["status"] == "approved"
