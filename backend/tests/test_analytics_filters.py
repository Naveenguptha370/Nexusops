from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_analytics_and_dashboard_project_and_date_filters(client: TestClient) -> None:
    headers = _login(client)
    projects = client.get("/api/v1/projects", headers=headers).json()
    vng101 = next(p for p in projects if p["code"] == "VNG-101")

    # Project filter narrows analytics to 1 project
    filtered = client.get(
        f"/api/v1/analytics/overview?project_id={vng101['id']}", headers=headers
    ).json()
    assert len(filtered["project_performance"]) == 1
    assert filtered["project_performance"][0]["code"] == "VNG-101"

    # Future date range returns 0 tasks on dashboard
    empty_dash = client.get(
        "/api/v1/dashboard/executive?start_date=2099-01-01&end_date=2099-01-31",
        headers=headers,
    ).json()
    assert empty_dash["kpis"]["total_tasks"] == 0
    assert empty_dash["kpis"]["completion_rate"] == 0.0
