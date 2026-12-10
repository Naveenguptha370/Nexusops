from fastapi.testclient import TestClient


def test_password_reset_unknown_email_and_reused_token(client: TestClient) -> None:
    unknown = client.post(
        "/api/v1/auth/password-recovery/request",
        json={"email": "nobody@unknown.io"},
    )
    assert unknown.status_code == 200
    assert "recovery_token" not in unknown.json()

    req = client.post(
        "/api/v1/auth/password-recovery/request",
        json={"email": "daniel.kim@vanguardsys.io"},
    ).json()
    tok = req["recovery_token"]

    assert (
        client.post(
            "/api/v1/auth/password-recovery/confirm",
            json={"token": tok, "new_password": "NewPassword!99"},
        ).status_code
        == 200
    )
    # Reusing the same token must fail with 404
    assert (
        client.post(
            "/api/v1/auth/password-recovery/confirm",
            json={"token": tok, "new_password": "AnotherPass!99"},
        ).status_code
        == 404
    )
