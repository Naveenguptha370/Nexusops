from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "priya.nair@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_task_completion_rolls_up_project_progress(client: TestClient) -> None:
    headers = _login(client)
    proj = client.post(
        "/api/v1/projects",
        json={"name": "Rollup Test", "code": "VNG-901", "status": "active"},
        headers=headers,
    ).json()

    t1 = client.post(
        "/api/v1/tasks",
        json={"project_id": proj["id"], "title": "Step 1", "status": "todo"},
        headers=headers,
    ).json()
    t2 = client.post(
        "/api/v1/tasks",
        json={"project_id": proj["id"], "title": "Step 2", "status": "todo"},
        headers=headers,
    ).json()

    client.patch(
        f"/api/v1/tasks/{t1['id']}/move",
        json={"status": "completed", "position": 0},
        headers=headers,
    )
    mid = client.get(f"/api/v1/projects/{proj['id']}", headers=headers).json()
    assert mid["progress"] == 50
    assert mid["status"] == "active"

    client.patch(
        f"/api/v1/tasks/{t2['id']}/move",
        json={"status": "completed", "position": 1},
        headers=headers,
    )
    done = client.get(f"/api/v1/projects/{proj['id']}", headers=headers).json()
    assert done["progress"] == 100
    assert done["status"] == "completed"
