import json
from typing import Literal

import pymupdf
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models import Paper
from app.services import evidence, llm, rag
from app.services.papers import stored_file


class Requirement(BaseModel):
    name: str
    operator: Literal["at_most", "at_least", "includes"]
    value: str
    unit: str = ""


class Found(BaseModel):
    requirement: int
    stated: bool
    page: int
    label: str
    quote: str
    unit: str
    kind: Literal["min", "typ", "max", "unspecified"]


class Extraction(BaseModel):
    items: list[Found]


PROMPT = (f"{rag.RULES} For each numbered requirement find the document's value. Do not judge pass or fail. "
          "quote: for numbers, only the number exactly as printed; for 'includes', the exact short phrase. "
          "label: the parameter name exactly as printed on the same line or table row (required for numbers). "
          "unit and kind as the document gives them. Use the guaranteed limit relevant to the requirement. "
          "If absent, set stated to false.")


def judge(doc: pymupdf.Document, need: Requirement, found: Found | None) -> dict:
    result = {"requirement": need.name, "verdict": "not_stated", "reason": "No value was found in this document.",
              "value": "", "page": None, "quote": "", "label": ""}
    if not found or not found.stated:
        return result
    result["verdict"] = "unverified"
    numeric = need.operator != "includes"
    quote = found.quote.strip()
    if not 1 <= found.page <= doc.page_count or (numeric and not (found.label and evidence.NUMBER.fullmatch(evidence.plain(quote)))):
        result["reason"] = "The evidence returned could not be checked."
        return result
    page = doc[found.page - 1]
    rects = evidence.locate(page, quote, found.label if numeric else "")
    if not rects:
        result["reason"] = "The quoted value is not where the AI said it was."
        return result
    result.update(page=found.page, quote=quote, label=found.label if numeric else "", value=f"{quote} {found.unit}".strip())
    if not numeric:
        ok = need.value.strip().lower() in quote.lower()
        result.update(verdict="pass" if ok else "unverified", reason="Found in the document." if ok else "The quote does not contain the term.")
        return result
    actual = evidence.convert(float(evidence.plain(quote)), found.unit, need.unit)
    if actual is None or found.unit not in page.get_text():
        result["reason"] = "The unit could not be confirmed or converted."
        return result
    limit = float(need.value)
    meets = actual <= limit if need.operator == "at_most" else actual >= limit
    kind = evidence.column_kind(page, rects[0]) or found.kind
    wanted = "max" if need.operator == "at_most" else "min"
    if kind == "typ":
        result["reason"] = "Only a typical value was found, which is not a guarantee."
    elif kind not in (wanted, "unspecified"):
        result["reason"] = f"This is a {kind} value, but the requirement needs the {wanted}."
    else:
        result.update(verdict="pass" if meets else "fail",
                      reason=("Meets" if meets else "Misses") + " the limit." + (" The document does not say min, typ or max." if kind == "unspecified" else ""))
    return result


def check(db: Session, paper: Paper, needs: list[Requirement]) -> list[dict]:
    pages = rag._pages(paper)
    with pymupdf.open(stored_file(paper)) as doc:
        tables = ["\n".join(" | ".join(str(c or "") for c in row) for t in page.find_tables().tables for row in t.extract()) for page in doc]
        text = "\n".join(f"[Page {n}]\n{body}\n{table}" for n, (body, table) in enumerate(zip(pages, tables), 1))
        prompt = json.dumps({"requirements": [{"requirement": i, **n.model_dump()} for i, n in enumerate(needs)],
                             "document": text[: rag.settings.summary_max_chars]})
        db.commit()  # release the connection during the AI call
        found = {f.requirement: f for f in llm.generate(PROMPT, prompt, Extraction).items}
        return [judge(doc, need, found.get(i)) for i, need in enumerate(needs)]
