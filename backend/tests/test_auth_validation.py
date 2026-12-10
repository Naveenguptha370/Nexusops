from fastapi.testclient import TestClient


def test_auth_register_and_login_validation(client: TestClient) -> None:
    short_pw = client.post(
        "/api/v1/auth/register",
        json={"email": "a@b.com", "full_name": "Ab", "password": "123"},
    )
    assert short_pw.status_code == 422
    assert short_pw.json()["error"]["code"] == "VALIDATION_ERROR"

    bad_email = client.post(
        "/api/v1/auth/login",
        json={"email": "not-an-email", "password": "secret"},
    )
    assert bad_email.status_code == 422
