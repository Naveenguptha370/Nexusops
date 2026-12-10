from fastapi.testclient import TestClient


def _login(client: TestClient, email: str) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_project_member_add_duplicate_and_remove(client: TestClient) -> None:
    pm_headers = _login(client, "priya.nair@vanguardsys.io")
    member_headers = _login(client, "liam.oconnor@vanguardsys.io")

    projects = client.get("/api/v1/projects", headers=pm_headers).json()
    proj_id = projects[0]["id"]
    members = client.get("/api/v1/team/members", headers=pm_headers).json()
    elena = next(m for m in members if m["full_name"] == "Elena Rostova")

    # Team member cannot add project members (403)
    assert (
        client.post(
            f"/api/v1/projects/{proj_id}/members",
            json={"user_id": elena["id"]},
            headers=member_headers,
        ).status_code
        == 403
    )

    # PM adds Elena, duplicate returns 409, then removes
    assert (
        client.post(
            f"/api/v1/projects/{proj_id}/members",
            json={"user_id": elena["id"], "project_role": "sponsor"},
            headers=pm_headers,
        ).status_code
        == 201
    )
    assert (
        client.post(
            f"/api/v1/projects/{proj_id}/members",
            json={"user_id": elena["id"]},
            headers=pm_headers,
        ).status_code
        == 409
    )
    assert (
        client.delete(
            f"/api/v1/projects/{proj_id}/members/{elena['id']}", headers=pm_headers
        ).status_code
        == 204
    )
