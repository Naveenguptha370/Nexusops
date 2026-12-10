from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_duplicate_department_rejected_with_409(client: TestClient) -> None:
    headers = _login(client)
    dup = client.post(
        "/api/v1/admin/departments",
        json={"name": "Platform Engineering"},
        headers=headers,
    )
    assert dup.status_code == 409
