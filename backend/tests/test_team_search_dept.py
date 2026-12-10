from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_team_search_and_department_filtering(client: TestClient) -> None:
    headers = _login(client)
    depts = client.get("/api/v1/team/departments", headers=headers).json()
    eng = next(d for d in depts if d["name"] == "Platform Engineering")

    eng_members = client.get(
        f"/api/v1/team/members?department_id={eng['id']}", headers=headers
    ).json()
    assert len(eng_members) == 2
    assert all(m["department_name"] == "Platform Engineering" for m in eng_members)

    sofia = client.get("/api/v1/team/members?search=Sofia", headers=headers).json()
    assert len(sofia) == 1
    assert sofia[0]["full_name"] == "Sofia Mendez"
