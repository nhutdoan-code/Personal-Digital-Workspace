from fastapi.testclient import TestClient

from app import __version__
from app.main import app


def test_health_reports_up_and_version():
    r = TestClient(app).get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "UP"
    assert body["version"] == __version__


def test_api_docs_are_not_exposed():
    assert TestClient(app).get("/docs").status_code == 404
