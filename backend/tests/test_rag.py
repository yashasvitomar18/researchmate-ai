import uuid
from contextlib import contextmanager
from types import SimpleNamespace

import numpy as np
import pytest
from fastapi import HTTPException
from fpdf import FPDF
from google.genai import errors
from pydantic import SecretStr

from app.core.config import Settings
from app.db.session import engine
from app.services import embeddings, llm, rag
from app.utils.text import split_pages
from tests.test_api import clean, client, login, upload  # noqa: F401

WORDS = ["dataset", "method", "limitation", "banana"]


@pytest.fixture
def fake(monkeypatch):
    calls = {"encode": 0, "prompts": [], "answerable": True}

    def encode(texts):
        assert engine.pool.checkedout() == 0, "connection held during an AI call"
        calls["encode"] += 1
        m = np.array([[t.lower().count(w) + 0.01 for w in WORDS] for t in texts], dtype="float32")
        return m / np.linalg.norm(m, axis=1, keepdims=True)

    def generate(system, prompt, schema):
        assert engine.pool.checkedout() == 0, "connection held during an AI call"
        calls["prompts"].append(prompt)
        if schema is rag.Answer:
            return rag.Answer(answerable=calls["answerable"], answer="Grounded", sources=[1, 99])
        return rag.PaperSummary(**{k: "" if k == "dataset" else "x" for k in rag.SECTIONS})

    monkeypatch.setattr(embeddings, "encode", encode)
    monkeypatch.setattr(llm, "generate", generate)
    return calls


def paper_pdf():
    doc = FPDF()
    doc.set_font("helvetica", size=12)
    for text in ["The method is sparse attention.", "The dataset is a public corpus.", "One limitation is size."]:
        doc.add_page()
        doc.cell(text=text)
    return bytes(doc.output())


def test_chunk_pages():
    chunks = split_pages(["a " * 900, "", "end"])
    assert {page for page, _ in chunks} == {1, 3} and all(len(t) <= 1000 for _, t in chunks)


def test_rag_flow(fake):
    a, b = login(), login("b@example.com")
    paper = upload(a, paper_pdf()).json()
    url = f"/api/papers/{paper['id']}"
    assert client.get(url + "/status", headers=a).json()["status"] == "not_indexed"
    assert client.post(url + "/process", headers=a).json()["status"] == "ready"
    client.post(url + "/process", headers=a)
    assert fake["encode"] == 1
    for path in ("/status", "/summary"):
        assert client.get(url + path, headers=b).status_code == 404
    assert client.post(url + "/process", headers=b).status_code == 404

    sid = client.post("/api/chat/sessions", headers=a, json={"paper_id": paper["id"]}).json()["id"]
    send = f"/api/chat/{sid}/message"
    assert client.post(send, headers=b, json={"content": "hi"}).status_code == 404
    reply = client.post(send, headers=a, json={"content": "Which dataset?"}).json()
    assert [c["page_number"] for c in reply["citations"]] == [2]
    fake["answerable"] = False
    reply = client.post(send, headers=a, json={"content": "And how big?"}).json()
    assert reply["content"] == rag.NOT_FOUND and reply["citations"] == []
    assert "Which dataset?" in fake["prompts"][-1]
    history = client.get(f"/api/chat/sessions/{sid}/messages", headers=a).json()
    assert [m["role"] for m in history] == ["user", "assistant"] * 2

    first = client.get(url + "/summary", headers=a).json()
    calls = len(fake["prompts"])
    assert client.get(url + "/summary", headers=a).json() == first and len(fake["prompts"]) == calls
    assert first["sections"][3]["body"] == rag.MISSING
    assert client.delete(f"/api/chat/sessions/{sid}", headers=a).status_code == 204
    assert client.delete(url, headers=a).status_code == 204


def test_no_key(monkeypatch):
    monkeypatch.setattr(llm.settings, "gemini_api_key", None)
    h = login()
    paper = upload(h, paper_pdf()).json()
    assert client.get(f"/api/papers/{paper['id']}/summary", headers=h).status_code == 503


def test_multi_paper(fake):
    a, b = login(), login("b@example.com")
    ids = [upload(a, paper_pdf(), n).json()["id"] for n in ("one.pdf", "two.pdf")]
    body = {"paper_ids": ids, "question": "Which dataset?"}
    assert client.post("/api/research/ask", headers=b, json=body).status_code == 404
    assert fake["prompts"] == []
    cites = client.post("/api/research/ask", headers=a, json=body).json()["citations"]
    assert cites[0]["paper_id"] == ids[0] and cites[0]["page_number"] == 2 and cites[0]["title"] == "one"
    assert '"paper": "two"' in fake["prompts"][-1]
    assert client.post("/api/research/ask", headers=a, json={**body, "paper_ids": ids[:1]}).status_code == 422


def test_login_rate_limit():
    body = {"email": "x@example.com", "password": "password123"}
    codes = [client.post("/api/auth/login", json=body).status_code for _ in range(11)]
    assert codes == [401] * 10 + [429]


def test_deployment_behaviour(fake, tmp_path):
    h = login()
    paper = upload(h, paper_pdf()).json()
    url = f"/api/papers/{paper['id']}"
    client.post(url + "/process", headers=h)
    for file in tmp_path.iterdir():
        file.unlink()  # a restart on an ephemeral disk
    rag.forget(uuid.UUID(paper["id"]))
    sid = client.post("/api/chat/sessions", headers=h, json={"paper_id": paper["id"]}).json()["id"]
    assert client.post(f"/api/chat/{sid}/message", headers=h, json={"content": "dataset?"}).status_code == 201
    assert client.get(url + "/summary", headers=h).status_code == 200  # restored from the database
    assert list(tmp_path.iterdir())
    assert client.get("/api/health/ready").status_code == 200
    assert Settings.use_psycopg("postgres://u:p@h/d") == "postgresql+psycopg://u:p@h/d"


def test_gemini_embeddings(monkeypatch):
    sizes = []

    class Models:
        def embed_content(self, model, contents, config):
            sizes.append(len(contents))
            return SimpleNamespace(embeddings=[SimpleNamespace(values=[3.0, 4.0])] * len(contents))

    @contextmanager
    def stub():
        yield SimpleNamespace(models=Models())

    monkeypatch.setattr(llm, "gemini", stub)
    monkeypatch.setattr(embeddings.settings, "embedding_provider", "gemini")
    vectors = embeddings.encode(["x"] * 101)
    assert sizes == [100, 1] and np.allclose(np.linalg.norm(vectors, axis=1), 1)


def test_fallback_model_and_visible_errors(monkeypatch):
    used = []

    class Models:
        def generate_content(self, model, contents, config):
            used.append(model)
            if len(used) != 2:
                raise errors.APIError(503, {"error": {"status": "UNAVAILABLE", "message": "secret"}})
            return SimpleNamespace(text='{"answerable": true, "answer": "ok", "sources": []}')

    class Client:
        def __init__(self, **_):
            self.models = Models()

        def __enter__(self):
            return self

        def __exit__(self, *_):
            return False

    monkeypatch.setattr(llm.genai, "Client", Client)
    monkeypatch.setattr(llm.settings, "gemini_api_key", SecretStr("test"))
    assert llm.generate("s", "p", rag.Answer).answer == "ok"
    assert used == [llm.settings.gemini_model, llm.settings.gemini_fallback_model]
    with pytest.raises(HTTPException) as error:
        llm.generate("s", "p", rag.Answer)
    assert "503 UNAVAILABLE" in error.value.detail and "secret" not in error.value.detail

    headers = login()

    def boom(*_):
        raise RuntimeError("private detail")

    monkeypatch.setattr(rag, "status", boom)
    paper = upload(headers, paper_pdf()).json()
    reply = client.get(f"/api/papers/{paper['id']}/status", headers={**headers, "Origin": "http://localhost:3000"})
    assert reply.status_code == 500 and "RuntimeError" in reply.json()["detail"]
    assert reply.headers["access-control-allow-origin"] == "http://localhost:3000"
