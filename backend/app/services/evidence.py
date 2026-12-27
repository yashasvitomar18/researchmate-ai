"""Deterministic checks: a value counts only if it can be found on the cited PDF page."""
import re
from pathlib import Path

import pymupdf

NUMBER = re.compile(r"-?\d+(?:\.\d+)?")
PREFIX = {"p": 1e-12, "n": 1e-9, "u": 1e-6, "m": 1e-3, "": 1.0, "k": 1e3, "M": 1e6, "G": 1e9}


def plain(text: str) -> str:
    return text.replace("\u2212", "-").replace("\u00b5", "u").replace("\u03bc", "u").strip()


def convert(value: float, unit: str, target: str) -> float | None:
    """Express value in the target unit, or None if the units are incompatible."""
    unit, target = plain(unit), plain(target)
    if unit == target:
        return value
    for base in ("Hz", "V", "A", "W", "s", "F", "\u03a9", "\u00b0C", "B", "bit"):
        if unit.endswith(base) and target.endswith(base):
            a, b = unit[: -len(base)], target[: -len(base)]
            if a in PREFIX and b in PREFIX and base != "\u00b0C":
                return value * PREFIX[a] / PREFIX[b]
    return None


def locate(page: pymupdf.Page, quote: str, label: str = "") -> list[pymupdf.Rect]:
    """Rectangles for the quote; with a label, only matches on the label's row."""
    if not quote.strip():
        return []
    number = NUMBER.fullmatch(plain(quote))
    if number:  # whole numbers only, so 5 does not match 15 or 0.5
        exact = re.compile(rf"(?<![\d.\-]){re.escape(number[0])}(?![\d.]\d|\d)")
        rects = [pymupdf.Rect(w[:4]) for w in page.get_text("words") if exact.search(plain(w[4]))]
    else:
        rects = page.search_for(quote)
    if not label:
        return rects
    rows = page.search_for(label)
    return [r for r in rects if any(r.y0 < row.y1 and r.y1 > row.y0 for row in rows)]


def column_kind(page: pymupdf.Page, rect: pymupdf.Rect) -> str | None:
    """Read the min/typ/max column header above a value, if there is one."""
    kinds = {"min": "min", "minimum": "min", "typ": "typ", "typical": "typ", "max": "max", "maximum": "max"}
    above = [(w[3], kinds[w[4].lower().strip(".:")]) for w in page.get_text("words")
             if w[4].lower().strip(".:") in kinds and w[3] <= rect.y0 and w[0] < rect.x1 + 8 and w[2] > rect.x0 - 8]
    return max(above)[1] if above else None


def render(path: Path, number: int, quote: str, label: str) -> bytes:
    with pymupdf.open(path) as doc:
        page = doc[number - 1]
        rects = locate(page, quote, label)
        if not rects:  # long excerpts: highlight line by line
            rects = [r for line in quote.splitlines() if len(line.strip()) > 8 for r in page.search_for(line.strip())]
        for rect in rects:
            page.add_highlight_annot(rect)
        return page.get_pixmap(dpi=110).tobytes("png")
