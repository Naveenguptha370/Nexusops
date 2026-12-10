from fastapi.testclient import TestClient


def test_cross_organization_data_isolation(client: TestClient) -> None:
    """Users in Organization B cannot access or mutate Organization A resources."""
    vanguard_login = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()
    vanguard_headers = {"Authorization": f"Bearer {vanguard_login['access_token']}"}

    vanguard_projects = client.get("/api/v1/projects", headers=vanguard_headers).json()
    vanguard_proj_id = vanguard_projects[0]["id"]
    vanguard_tasks = client.get("/api/v1/tasks", headers=vanguard_headers).json()
    vanguard_task_id = vanguard_tasks[0]["id"]

    # Register a user in a separate organization
    org_b_reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "admin@zenithlabs.io",
            "full_name": "Zenith Admin",
            "password": "ZenithPassword!99",
            "organization_name": "Zenith Labs",
        },
    ).json()
    zenith_headers = {"Authorization": f"Bearer {org_b_reg['access_token']}"}

    # Zenith sees 0 projects and 0 tasks
    assert client.get("/api/v1/projects", headers=zenith_headers).json() == []
    assert client.get("/api/v1/tasks", headers=zenith_headers).json() == []

    # Direct ID access to Vanguard resources is blocked with 404
    res_p = client.get(f"/api/v1/projects/{vanguard_proj_id}", headers=zenith_headers)
    assert res_p.status_code == 404
    res_t = client.get(f"/api/v1/tasks/{vanguard_task_id}", headers=zenith_headers)
    assert res_t.status_code == 404
    res_d = client.delete(f"/api/v1/projects/{vanguard_proj_id}", headers=zenith_headers)
    assert res_d.status_code == 404
