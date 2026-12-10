from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "priya.nair@vanguardsys.io", "password": "NexusOps!2026"},
    )
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_task_labels_crud(client: TestClient) -> None:
    headers = _login(client)
    res = client.post(
        "/api/v1/tasks/labels",
        json={"name": "Performance", "color": "#1F8A5B"},
        headers=headers,
    )
    assert res.status_code == 201
    lbl_id = res.json()["id"]

    # Duplicate label rejected
    dup = client.post(
        "/api/v1/tasks/labels",
        json={"name": "Performance", "color": "#1F8A5B"},
        headers=headers,
    )
    assert dup.status_code == 409

    assert client.delete(f"/api/v1/tasks/labels/{lbl_id}", headers=headers).status_code == 204
