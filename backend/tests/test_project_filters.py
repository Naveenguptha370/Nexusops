from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_project_search_status_and_health_filters(client: TestClient) -> None:
    headers = _login(client)

    by_search = client.get("/api/v1/projects?search=Failover", headers=headers).json()
    assert len(by_search) == 1
    assert by_search[0]["code"] == "VNG-105"

    at_risk = client.get("/api/v1/projects?health=at_risk", headers=headers).json()
    assert all(p["health"] == "at_risk" for p in at_risk)

    completed = client.get("/api/v1/projects?status=completed", headers=headers).json()
    assert len(completed) == 1
    assert completed[0]["code"] == "VNG-103"
