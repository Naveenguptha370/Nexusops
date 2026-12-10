from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "liam.oconnor@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_list_my_time_entries_and_invalid_project(client: TestClient) -> None:
    headers = _login(client)
    entries = client.get("/api/v1/time-tracking/entries?mine_only=true", headers=headers).json()
    assert len(entries) >= 3

    bad_proj = client.post(
        "/api/v1/time-tracking/timer/start",
        json={"project_id": "missing-proj"},
        headers=headers,
    )
    assert bad_proj.status_code == 404
