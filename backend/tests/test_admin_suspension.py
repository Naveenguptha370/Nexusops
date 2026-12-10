from fastapi.testclient import TestClient


def _login(client: TestClient, email: str) -> dict:
    return client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "NexusOps!2026"},
    ).json()


def test_user_suspension_blocks_access_and_reactivation_restores(client: TestClient) -> None:
    admin_tok = _login(client, "elena.rostova@vanguardsys.io")["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_tok}"}

    member_tok = _login(client, "amara.okafor@vanguardsys.io")["access_token"]
    member_headers = {"Authorization": f"Bearer {member_tok}"}

    users = client.get("/api/v1/admin/users", headers=admin_headers).json()
    amara = next(u for u in users if u["email"] == "amara.okafor@vanguardsys.io")

    # Suspend user
    susp = client.patch(
        f"/api/v1/admin/users/{amara['id']}",
        json={"is_active": False},
        headers=admin_headers,
    )
    assert susp.status_code == 200
    assert susp.json()["is_active"] is False

    # Existing token & new login blocked
    assert client.get("/api/v1/auth/me", headers=member_headers).status_code == 403
    login_blocked = client.post(
        "/api/v1/auth/login",
        json={"email": "amara.okafor@vanguardsys.io", "password": "NexusOps!2026"},
    )
    assert login_blocked.status_code == 401

    # Reactivate user
    react = client.patch(
        f"/api/v1/admin/users/{amara['id']}",
        json={"is_active": True},
        headers=admin_headers,
    )
    assert react.status_code == 200
    assert client.get("/api/v1/auth/me", headers=member_headers).status_code == 200
