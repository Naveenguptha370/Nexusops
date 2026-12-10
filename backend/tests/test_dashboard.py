from fastapi.testclient import TestClient


def _auth_headers(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    )
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_executive_dashboard_metrics(client: TestClient) -> None:
    headers = _auth_headers(client)
    res = client.get("/api/v1/dashboard/executive", headers=headers)
    assert res.status_code == 200
    data = res.json()

    kpis = data["kpis"]
    assert kpis["total_projects"] == 6
    assert kpis["active_projects"] == 3
    assert kpis["completed_projects"] == 1
    assert kpis["total_tasks"] == 18
    assert kpis["team_members"] == 7
    assert kpis["overdue_tasks"] >= 3
    assert len(data["task_status_distribution"]) == 5
    assert len(data["project_health_distribution"]) == 3
    assert len(data["team_workload"]) == 7


def test_executive_dashboard_requires_auth(client: TestClient) -> None:
    res = client.get("/api/v1/dashboard/executive")
    assert res.status_code == 401
