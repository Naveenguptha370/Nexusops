from fastapi.testclient import TestClient


def _login(client: TestClient, email: str) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "NexusOps!2026"},
    )
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_project_crud_and_milestones(client: TestClient) -> None:
    pm_headers = _login(client, "priya.nair@vanguardsys.io")
    admin_headers = _login(client, "elena.rostova@vanguardsys.io")
    member_headers = _login(client, "liam.oconnor@vanguardsys.io")

    # Team member cannot create project
    denied = client.post(
        "/api/v1/projects",
        json={"name": "Unauthorized Proj", "code": "UNAUTH-1"},
        headers=member_headers,
    )
    assert denied.status_code == 403

    # PM creates project
    create_res = client.post(
        "/api/v1/projects",
        json={
            "name": "Cloud Cost Optimization",
            "code": "VNG-205",
            "status": "active",
            "health": "on_track",
            "budget": 75000.0,
        },
        headers=pm_headers,
    )
    assert create_res.status_code == 201
    proj = create_res.json()
    assert proj["code"] == "VNG-205"

    # Add milestone
    ms_res = client.post(
        f"/api/v1/projects/{proj['id']}/milestones",
        json={"title": "Cluster Rightsizing", "status": "in_progress"},
        headers=pm_headers,
    )
    assert ms_res.status_code == 201
    ms = ms_res.json()

    # Update milestone
    ms_upd = client.patch(
        f"/api/v1/projects/{proj['id']}/milestones/{ms['id']}",
        json={"status": "completed"},
        headers=pm_headers,
    )
    assert ms_upd.status_code == 200
    assert ms_upd.json()["status"] == "completed"

    # Detail includes milestone & activity
    detail = client.get(f"/api/v1/projects/{proj['id']}", headers=member_headers)
    assert detail.status_code == 200
    assert len(detail.json()["milestones"]) == 1
    assert len(detail.json()["activities"]) >= 2

    # Archive & delete (only admin can delete)
    assert (
        client.delete(f"/api/v1/projects/{proj['id']}", headers=pm_headers).status_code == 403
    )
    assert (
        client.delete(f"/api/v1/projects/{proj['id']}", headers=admin_headers).status_code == 204
    )
