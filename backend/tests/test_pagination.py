from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    )
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_projects_and_tasks_pagination(client: TestClient) -> None:
    headers = _login(client)

    p_page1 = client.get("/api/v1/projects?limit=2&offset=0", headers=headers).json()
    p_page2 = client.get("/api/v1/projects?limit=2&offset=2", headers=headers).json()
    assert len(p_page1) == 2
    assert len(p_page2) == 2
    assert p_page1[0]["id"] != p_page2[0]["id"]

    t_page1 = client.get("/api/v1/tasks?limit=5&offset=0", headers=headers).json()
    t_page2 = client.get("/api/v1/tasks?limit=5&offset=5", headers=headers).json()
    assert len(t_page1) == 5
    assert len(t_page2) == 5
    assert t_page1[0]["id"] != t_page2[0]["id"]
