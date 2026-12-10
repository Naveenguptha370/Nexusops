from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_notifications_category_filter(client: TestClient) -> None:
    headers = _login(client)
    proj_notifs = client.get("/api/v1/notifications?category=project", headers=headers).json()
    assert all(n["category"] == "project" for n in proj_notifs["items"])

    empty_cat = client.get("/api/v1/notifications?category=nonexistent", headers=headers).json()
    assert empty_cat["items"] == []
