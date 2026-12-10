from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_request_context_headers_present() -> None:
    res = client.get("/api/v1/health", headers={"X-Request-ID": "req-nexus-123"})
    assert res.status_code == 200
    assert res.headers["X-Request-ID"] == "req-nexus-123"
    assert float(res.headers["X-Process-Time-Ms"]) >= 0.0
