import pytest
from fastapi.testclient import TestClient
from fpdf import FPDF

from app.core.config import settings
from app.db.session import Base, engine
from app.main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)


def pdf(text="Hello research", pages=2):
    doc = FPDF()
    for _ in range(pages):
        doc.add_page()
        if text:
            doc.set_font("helvetica", size=12)
            doc.cell(text=text)
    return bytes(doc.output())


def login(email="a@example.com"):
    body = {"email": email, "password": "password123"}
    assert client.post("/api/auth/register", json=body).status_code == 201
    token = client.post("/api/auth/login", json=body).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def upload(headers, data, name="a.pdf"):
    return client.post("/api/papers/upload", headers=headers, files={"file": (name, data, "application/pdf")})


def test_auth():
    h = login()
    assert client.get("/api/auth/me", headers=h).json()["email"] == "a@example.com"
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer x"}).status_code == 401
    dup = {"email": "A@example.com", "password": "password123"}
    assert client.post("/api/auth/register", json=dup).status_code == 409
    assert client.post("/api/auth/login", json={**dup, "password": "wrongpass1"}).status_code == 401


def test_papers_and_isolation():
    a, b = login(), login("b@example.com")
    paper = upload(a, pdf()).json()
    url = f"/api/papers/{paper['id']}"
    assert paper["pages"] == 2 and paper["processing_status"] == "ready" and paper["status"] == "Unread"
    assert len(client.get("/api/papers", headers=a).json()) == 1
    assert client.get("/api/papers", headers=b).json() == []
    assert client.get(url, headers=b).status_code == 404
    assert client.delete(url, headers=b).status_code == 404
    assert client.get(url + "/summary", headers=a).status_code == 404
    assert client.post("/api/chat/sessions", headers=b, json={"paper_id": paper["id"]}).status_code == 404
    s = client.post("/api/chat/sessions", headers=a, json={"paper_id": paper["id"]}).json()
    assert client.get(f"/api/chat/sessions/{s['id']}/messages", headers=a).json() == []
    assert client.get(f"/api/chat/sessions/{s['id']}/messages", headers=b).status_code == 404
    assert client.delete(url, headers=a).status_code == 204
    assert client.get("/api/chat/sessions", headers=a).json() == []


def test_bad_files(tmp_path):
    h = login()
    assert upload(h, b"plain text").status_code == 415
    assert upload(h, pdf(), "a.txt").status_code == 415
    assert upload(h, b"%PDF-1.7 broken").status_code == 422
    assert upload(h, b"%PDF-" + b"0" * (20 * 1024 * 1024)).status_code == 413
    assert list(tmp_path.iterdir()) == []
    assert upload(h, pdf(text="")).json()["processing_status"] == "no_text"
