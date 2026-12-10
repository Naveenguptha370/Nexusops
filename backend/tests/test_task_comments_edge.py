from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "liam.oconnor@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_task_comment_validation_and_missing_task(client: TestClient) -> None:
    headers = _login(client)
    tasks = client.get("/api/v1/tasks", headers=headers).json()
    task_id = tasks[0]["id"]

    empty = client.post(
        f"/api/v1/tasks/{task_id}/comments",
        json={"content": ""},
        headers=headers,
    )
    assert empty.status_code == 422

    missing = client.post(
        "/api/v1/tasks/nonexistent-task/comments",
        json={"content": "Hello"},
        headers=headers,
    )
    assert missing.status_code == 404
