from fastapi.testclient import TestClient


def test_register_and_login_flow(client: TestClient) -> None:
    reg_res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "nina.patel@horizonops.io",
            "full_name": "Nina Patel",
            "password": "StrongPassword!123",
            "organization_name": "Horizon Operations",
            "job_title": "Operations Director",
        },
    )
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["user"]["email"] == "nina.patel@horizonops.io"
    assert reg_data["user"]["role"] == "org_admin"
    assert "access_token" in reg_data
    assert "refresh_token" in reg_data

    # Duplicate email returns 409
    dup_res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "nina.patel@horizonops.io",
            "full_name": "Nina Patel",
            "password": "StrongPassword!123",
        },
    )
    assert dup_res.status_code == 409

    # Login with valid credentials
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "nina.patel@horizonops.io", "password": "StrongPassword!123"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["full_name"] == "Nina Patel"

    # Login with wrong password
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "nina.patel@horizonops.io", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401


def test_refresh_token_rotation_and_revocation(client: TestClient) -> None:
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "priya.nair@vanguardsys.io", "password": "NexusOps!2026"},
    )
    assert login_res.status_code == 200
    tokens = login_res.json()

    # Rotate refresh token
    refresh_res = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert refresh_res.status_code == 200
    new_tokens = refresh_res.json()
    assert new_tokens["refresh_token"] != tokens["refresh_token"]

    # Reusing the old refresh token must fail
    reuse_res = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert reuse_res.status_code == 401

    # Logout revokes active token
    logout_res = client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": new_tokens["refresh_token"]},
        headers={"Authorization": f"Bearer {new_tokens['access_token']}"},
    )
    assert logout_res.status_code == 200


def test_protected_routes_and_rbac(client: TestClient) -> None:
    # Unauthenticated /me is rejected
    assert client.get("/api/v1/auth/me").status_code == 401

    # Team member cannot access admin-check
    member_login = client.post(
        "/api/v1/auth/login",
        json={"email": "liam.oconnor@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()
    member_headers = {"Authorization": f"Bearer {member_login['access_token']}"}
    assert client.get("/api/v1/auth/me", headers=member_headers).status_code == 200
    assert client.get("/api/v1/auth/admin-check", headers=member_headers).status_code == 403

    # Update profile
    patch_res = client.patch(
        "/api/v1/auth/me",
        json={"job_title": "Staff Platform Engineer"},
        headers=member_headers,
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["job_title"] == "Staff Platform Engineer"

    # Org admin can access admin-check
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "marcus.vance@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()
    admin_headers = {"Authorization": f"Bearer {admin_login['access_token']}"}
    admin_check = client.get("/api/v1/auth/admin-check", headers=admin_headers)
    assert admin_check.status_code == 200
    assert admin_check.json()["role"] == "org_admin"


def test_password_recovery_flow(client: TestClient) -> None:
    req_res = client.post(
        "/api/v1/auth/password-recovery/request",
        json={"email": "sofia.mendez@vanguardsys.io"},
    )
    assert req_res.status_code == 200
    token = req_res.json()["recovery_token"]

    conf_res = client.post(
        "/api/v1/auth/password-recovery/confirm",
        json={"token": token, "new_password": "UpdatedSecurePass!99"},
    )
    assert conf_res.status_code == 200

    new_login = client.post(
        "/api/v1/auth/login",
        json={"email": "sofia.mendez@vanguardsys.io", "password": "UpdatedSecurePass!99"},
    )
    assert new_login.status_code == 200
