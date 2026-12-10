from fastapi.testclient import TestClient


def _login(client: TestClient, email: str) -> dict[str, str]:
    tok = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "NexusOps!2026"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def test_timesheet_rejection_and_rbac_enforcement(client: TestClient) -> None:
    member_headers = _login(client, "liam.oconnor@vanguardsys.io")
    pm_headers = _login(client, "priya.nair@vanguardsys.io")

    # Stopping non-existent timer returns 404
    assert (
        client.post("/api/v1/time-tracking/timer/nonexistent-id/stop", headers=member_headers)
        .status_code
        == 404
    )

    sheets = client.get("/api/v1/time-tracking/timesheets", headers=member_headers).json()
    ts_id = sheets[0]["id"]

    # Team member cannot review their own or others' timesheets (403)
    denied = client.post(
        f"/api/v1/time-tracking/timesheets/{ts_id}/review",
        json={"status": "approved"},
        headers=member_headers,
    )
    assert denied.status_code == 403

    # PM rejects with review note
    rej = client.post(
        f"/api/v1/time-tracking/timesheets/{ts_id}/review",
        json={"status": "rejected", "review_note": "Please split project hours"},
        headers=pm_headers,
    )
    assert rej.status_code == 200
    assert rej.json()["status"] == "rejected"
    assert rej.json()["review_note"] == "Please split project hours"
