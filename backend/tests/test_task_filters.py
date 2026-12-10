from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "priya.nair@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_task_status_priority_and_search_filters(client: TestClient) -> None:
    headers = _login(client)

    urgent = client.get("/api/v1/tasks?priority=urgent", headers=headers).json()
    assert len(urgent) >= 2
    assert all(t["priority"] == "urgent" for t in urgent)

    in_review = client.get("/api/v1/tasks?status=in_review", headers=headers).json()
    assert all(t["status"] == "in_review" for t in in_review)

    searched = client.get("/api/v1/tasks?search=RBAC", headers=headers).json()
    assert any("RBAC" in t["title"] for t in searched)
