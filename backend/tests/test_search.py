from fastapi.testclient import TestClient


def _login(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "elena.rostova@vanguardsys.io", "password": "NexusOps!2026"},
    )
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_global_search_across_entities(client: TestClient) -> None:
    headers = _login(client)
    proj_res = client.get("/api/v1/search?q=VNG-101", headers=headers)
    assert proj_res.status_code == 200
    assert any(r["kind"] == "project" for r in proj_res.json()["results"])

    member_res = client.get("/api/v1/search?q=Liam", headers=headers)
    assert member_res.status_code == 200
    assert any(r["kind"] == "member" for r in member_res.json()["results"])
