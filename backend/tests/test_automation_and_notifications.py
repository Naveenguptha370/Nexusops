from fastapi.testclient import TestClient


def _login(client: TestClient, email: str) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "NexusOps!2026"},
    )
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_automation_rule_lifecycle_and_evaluation(client: TestClient) -> None:
    headers = _login(client, "elena.rostova@vanguardsys.io")

    # List seeded rules
    rules = client.get("/api/v1/automation/rules", headers=headers).json()
    assert len(rules) == 3

    # Create custom rule
    create_res = client.post(
        "/api/v1/automation/rules",
        json={
            "name": "3-Day Deadline Reminder",
            "trigger_event": "deadline_approaching",
            "action_type": "create_notification",
        },
        headers=headers,
    )
    assert create_res.status_code == 201
    rule_id = create_res.json()["id"]

    # Evaluate rules engine
    eval_res = client.post("/api/v1/automation/evaluate", headers=headers)
    assert eval_res.status_code == 200
    assert eval_res.json()["rules_executed"] >= 4

    # Execution logs recorded
    execs = client.get("/api/v1/automation/executions", headers=headers).json()
    assert len(execs) >= 4

    # Toggle disable
    patch_res = client.patch(
        f"/api/v1/automation/rules/{rule_id}",
        json={"is_enabled": False},
        headers=headers,
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["is_enabled"] is False


def test_notifications_and_activity_feed(client: TestClient) -> None:
    headers = _login(client, "elena.rostova@vanguardsys.io")

    notifs = client.get("/api/v1/notifications", headers=headers).json()
    assert notifs["unread_count"] >= 1
    first_id = notifs["items"][0]["id"]

    assert client.post(f"/api/v1/notifications/{first_id}/read", headers=headers).status_code == 200
    assert client.post("/api/v1/notifications/read-all", headers=headers).status_code == 200

    after = client.get("/api/v1/notifications", headers=headers).json()
    assert after["unread_count"] == 0

    activity = client.get("/api/v1/notifications/activity", headers=headers)
    assert activity.status_code == 200
    assert len(activity.json()) >= 1
