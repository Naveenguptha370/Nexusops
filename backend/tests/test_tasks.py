from fastapi.testclient import TestClient


def _login(client: TestClient, email: str) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "NexusOps!2026"},
    )
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_task_lifecycle_kanban_move_and_comments(client: TestClient) -> None:
    headers = _login(client, "priya.nair@vanguardsys.io")

    projects = client.get("/api/v1/projects", headers=headers).json()
    project_id = projects[0]["id"]

    # Create task
    create_res = client.post(
        "/api/v1/tasks",
        json={
            "project_id": project_id,
            "title": "Validate token expiration skew",
            "priority": "high",
            "status": "todo",
        },
        headers=headers,
    )
    assert create_res.status_code == 201
    task = create_res.json()
    assert task["status"] == "todo"

    # Kanban move to completed
    move_res = client.patch(
        f"/api/v1/tasks/{task['id']}/move",
        json={"status": "completed", "position": 0},
        headers=headers,
    )
    assert move_res.status_code == 200
    assert move_res.json()["status"] == "completed"
    assert move_res.json()["completed_at"] is not None

    # Add comment
    comment_res = client.post(
        f"/api/v1/tasks/{task['id']}/comments",
        json={"content": "Verified 60-second leeway across nodes."},
        headers=headers,
    )
    assert comment_res.status_code == 201

    # Detail includes comment & history
    detail = client.get(f"/api/v1/tasks/{task['id']}", headers=headers).json()
    assert len(detail["comments"]) == 1
    assert len(detail["history"]) >= 3

    # Delete task
    del_res = client.delete(f"/api/v1/tasks/{task['id']}", headers=headers)
    assert del_res.status_code == 204
