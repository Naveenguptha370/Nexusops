from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    )
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_analytics_overview_and_exports(client: TestClient) -> None:
    headers = _login(client)

    res = client.get("/api/v1/analytics/overview", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total_hours_logged"] >= 40.0
    assert len(data["project_performance"]) == 6
    assert len(data["employee_productivity"]) == 7

    csv_res = client.get("/api/v1/analytics/export?format=csv", headers=headers)
    assert csv_res.status_code == 200
    assert "VNG-101" in csv_res.text

    xlsx_res = client.get("/api/v1/analytics/export?format=xlsx", headers=headers)
    assert xlsx_res.status_code == 200
    assert xlsx_res.content[:2] == b"PK"

    pdf_res = client.get("/api/v1/analytics/export?format=pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.content[:4] == b"%PDF"
