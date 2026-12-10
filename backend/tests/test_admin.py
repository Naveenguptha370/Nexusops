from fastapi.testclient import TestClient


def _login(client: TestClient, email: str) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "NexusOps!2026"},
    )
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_admin_rbac_and_audit_trail(client: TestClient) -> None:
    admin_headers = _login(client, "elena.rostova@vanguardsys.io")
    pm_headers = _login(client, "priya.nair@vanguardsys.io")
    member_headers = _login(client, "liam.oconnor@vanguardsys.io")

    # Non-admins are denied
    assert client.get("/api/v1/admin/users", headers=pm_headers).status_code == 403
    assert client.get("/api/v1/admin/audit-logs", headers=member_headers).status_code == 403

    # Admin creates department
    dept_res = client.post(
        "/api/v1/admin/departments",
        json={"name": "Security Operations", "description": "SOC & Compliance"},
        headers=admin_headers,
    )
    assert dept_res.status_code == 201
    dept_id = dept_res.json()["id"]

    # Admin updates organization
    org_res = client.patch(
        "/api/v1/admin/organization",
        json={"industry": "Enterprise SaaS & Cloud Security"},
        headers=admin_headers,
    )
    assert org_res.status_code == 200
    assert org_res.json()["industry"] == "Enterprise SaaS & Cloud Security"

    # Admin updates a user's department
    users = client.get("/api/v1/admin/users", headers=admin_headers).json()
    target = next(u for u in users if u["email"] == "liam.oconnor@vanguardsys.io")
    upd_user = client.patch(
        f"/api/v1/admin/users/{target['id']}",
        json={"department_id": dept_id},
        headers=admin_headers,
    )
    assert upd_user.status_code == 200
    assert upd_user.json()["department_name"] == "Security Operations"

    # Audit logs recorded
    logs = client.get("/api/v1/admin/audit-logs", headers=admin_headers).json()
    actions = [entry["action"] for entry in logs]
    assert "department_created" in actions
    assert "organization_updated" in actions
    assert "user_updated" in actions
