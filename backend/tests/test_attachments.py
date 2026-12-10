from io import BytesIO

from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "priya.nair@vanguardsys.io", "password": "NexusOps!2026"},
    )
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_attachment_upload_download_and_delete(client: TestClient) -> None:
    headers = _login(client)
    tasks = client.get("/api/v1/tasks", headers=headers).json()
    task_id = tasks[0]["id"]

    # Invalid extension rejected
    bad = client.post(
        f"/api/v1/tasks/{task_id}/attachments",
        files={"file": ("malware.exe", BytesIO(b"bad"), "application/octet-stream")},
        headers=headers,
    )
    assert bad.status_code == 400

    # Valid upload
    up = client.post(
        f"/api/v1/tasks/{task_id}/attachments",
        files={"file": ("spec.txt", BytesIO(b"NexusOps Spec"), "text/plain")},
        headers=headers,
    )
    assert up.status_code == 201
    att_id = up.json()["id"]

    # Download
    dl = client.get(f"/api/v1/tasks/attachments/{att_id}", headers=headers)
    assert dl.status_code == 200
    assert dl.content == b"NexusOps Spec"

    # Delete
    rm = client.delete(f"/api/v1/tasks/attachments/{att_id}", headers=headers)
    assert rm.status_code == 204
