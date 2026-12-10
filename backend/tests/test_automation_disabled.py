from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_disabled_automation_rules_are_skipped_on_evaluate(client: TestClient) -> None:
    headers = _login(client)
    rules = client.get("/api/v1/automation/rules", headers=headers).json()

    # Disable all existing rules
    for r in rules:
        client.patch(
            f"/api/v1/automation/rules/{r['id']}",
            json={"is_enabled": False},
            headers=headers,
        )

    res = client.post("/api/v1/automation/evaluate", headers=headers).json()
    assert res["rules_executed"] == 0
