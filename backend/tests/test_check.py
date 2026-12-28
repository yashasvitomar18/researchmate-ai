from fpdf import FPDF

from app.db.session import engine
from app.services import checker, llm
from tests.test_api import clean, client, login, upload  # noqa: F401


def datasheet():
    doc = FPDF()
    doc.add_page()
    doc.set_font("helvetica", size=12)
    for row in [("Parameter", "Min", "Typ", "Max", "Unit"), ("Quiescent current", "", "3", "15", "uA"), ("Supply voltage", "1.8", "3.3", "3.6", "V")]:
        for width, cell in zip((60, 25, 25, 25, 25), row):
            doc.cell(width, 10, cell, border=1)
        doc.ln()
    doc.cell(text="Interface: I2C")
    return bytes(doc.output())


def test_check_and_highlight(monkeypatch):
    def item(i, quote, label="Quiescent current", unit="uA", kind="max", page=1):
        return checker.Found(requirement=i, stated=True, page=page, label=label, quote=quote, unit=unit, kind=kind)

    # 0 fail, 1 typ wrongly called max, 2 invented number, 3 value from another row, 4 text, 5 pass after unit conversion
    found = [item(0, "15"), item(1, "3"), item(2, "4"), item(3, "3.6"), item(4, "Interface: I2C", "", "", "unspecified"), item(5, "15")]
    def generate(*args):
        assert engine.pool.checkedout() == 0, "connection held during an AI call"
        return checker.Extraction(items=found)

    monkeypatch.setattr(llm, "generate", generate)
    a, b = login(), login("b@example.com")
    pid = upload(a, datasheet()).json()["id"]
    need = lambda value, unit="uA", op="at_most": {"name": "Sleep current", "operator": op, "value": value, "unit": unit}
    body = {"paper_ids": [pid], "requirements": [need("5"), need("5"), need("5"), need("5"),
                                                 need("I2C", "", "includes"), need("0.02", "mA")]}
    assert client.post("/api/research/check", headers=b, json=body).status_code == 404
    results = client.post("/api/research/check", headers=a, json=body).json()[0]["results"]
    assert [r["verdict"] for r in results] == ["fail", "unverified", "unverified", "unverified", "pass", "pass"]
    assert "typical" in results[1]["reason"]
    url = f"/api/papers/{pid}/pages/1?quote=15&label=Quiescent current"
    marked = client.get(url, headers=a)
    assert marked.content.startswith(b"\x89PNG")
    assert marked.content != client.get(f"/api/papers/{pid}/pages/1", headers=a).content
    assert client.get(url, headers=b).status_code == 404
