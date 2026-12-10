from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "priya.nair@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_duplicate_project_code_and_archive_filtering(client: TestClient) -> None:
    headers = _login(client)

    # Duplicate code VNG-101 rejected
    dup = client.post(
        "/api/v1/projects",
        json={"name": "Duplicate", "code": "vng-101"},
        headers=headers,
    )
    assert dup.status_code == 409

    # Archive VNG-104 and verify hidden unless include_archived=true
    projects = client.get("/api/v1/projects", headers=headers).json()
    target = next(p for p in projects if p["code"] == "VNG-104")
    arch = client.patch(
        f"/api/v1/projects/{target['id']}",
        json={"is_archived": True},
        headers=headers,
    )
    assert arch.status_code == 200

    active_codes = [p["code"] for p in client.get("/api/v1/projects", headers=headers).json()]
    assert "VNG-104" not in active_codes

    all_codes = [
        p["code"]
        for p in client.get("/api/v1/projects?include_archived=true", headers=headers).json()
    ]
    assert "VNG-104" in all_codes
