#!/usr/bin/env python3
"""Revisa las demos estáticas: pie, HTML, enlaces internos y WhatsApp."""

from __future__ import annotations

import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
FOOTER = "Sitio de demostración — CotitoHN"
PAGES = [
    ROOT / "index.html",
    ROOT / "barberia" / "index.html",
    ROOT / "taller" / "index.html",
]
VOID = {
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "source",
    "track",
    "wbr",
}
ALLOWED_HOSTS = {"maps.google.com", "www.google.com", "wa.me"}
TRACKERS = (
    "googletagmanager",
    "google-analytics",
    "gtag(",
    "fbq(",
    "facebook.net",
    "hotjar",
    "segment.com",
    "plausible",
    "mixpanel",
)
LABELED = {"text", "date", "time", "number", "file", "range", "select", "textarea", ""}
errors: list[str] = []


def fail(message: str) -> None:
    errors.append(message)


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[tuple[str, int]] = []
        self.ids: dict[str, int] = {}
        self.refs: list[tuple[str, str, int]] = []
        self.imgs_missing_alt: list[int] = []
        self.iframes_missing_title: list[int] = []
        self.controls: list[tuple[str, str, str, int]] = []
        self.label_for: set[str] = set()
        self.has_viewport = False
        self.has_title = False
        self.lang = ""
        self.h1 = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self._open(tag, attrs, void=tag in VOID)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self._open(tag, attrs, void=True)

    def _open(self, tag: str, attrs: list[tuple[str, str | None]], void: bool) -> None:
        line, _ = self.getpos()
        data = {key: (value if value is not None else "") for key, value in attrs}
        if tag == "html":
            self.lang = data.get("lang", "")
        if tag == "meta" and data.get("name", "").lower() == "viewport":
            self.has_viewport = True
        if tag == "title":
            self.has_title = True
        if tag == "h1":
            self.h1 += 1
        if "id" in data:
            if data["id"] in self.ids:
                fail(f"id duplicado #{data['id']} (línea {line})")
            self.ids[data["id"]] = line
        for attr in ("href", "src"):
            if attr in data and data[attr] and not data[attr].startswith("data:"):
                self.refs.append((attr, data[attr], line))
        if tag == "img" and not data.get("alt", "").strip():
            self.imgs_missing_alt.append(line)
        if tag == "iframe" and not data.get("title", "").strip():
            self.iframes_missing_title.append(line)
        if tag == "label" and data.get("for"):
            self.label_for.add(data["for"])
        if tag in {"input", "select", "textarea"}:
            self.controls.append((tag, data.get("id", ""), data.get("type", ""), line))
        if not void:
            self.stack.append((tag, line))

    def handle_endtag(self, tag: str) -> None:
        line, _ = self.getpos()
        if tag in VOID:
            return
        if not self.stack:
            fail(f"cierre </{tag}> sin apertura (línea {line})")
            return
        open_tag, open_line = self.stack.pop()
        if open_tag != tag:
            fail(
                f"se esperaba </{open_tag}> (abierto en la línea {open_line}) "
                f"y llegó </{tag}> (línea {line})"
            )
            self.stack.append((open_tag, open_line))


def check_asset(page: Path, url: str, line: int) -> None:
    parsed = urlparse(url)
    if parsed.scheme in {"http", "https"}:
        if parsed.netloc not in ALLOWED_HOSTS:
            fail(f"{page.relative_to(ROOT)}:{line} enlace externo no permitido: {url}")
        if parsed.netloc == "wa.me" and not parsed.path.strip("/").startswith("50433957261"):
            fail(f"{page.relative_to(ROOT)}:{line} WhatsApp distinto del número de CotitoHN: {url}")
        return
    if parsed.scheme not in {"",}:
        fail(f"{page.relative_to(ROOT)}:{line} esquema no permitido: {url}")
        return
    raw = unquote(parsed.path)
    if raw == "":
        fragment = parsed.fragment
        if fragment and fragment not in parser_ids:
            fail(f"{page.relative_to(ROOT)}:{line} ancla inexistente #{fragment}")
        return
    if raw.startswith("/"):
        fail(f"{page.relative_to(ROOT)}:{line} ruta absoluta (usá rutas relativas): {url}")
        return
    target = (page.parent / raw).resolve()
    root = ROOT.resolve()
    if root not in target.parents and target != root:
        fail(f"{page.relative_to(ROOT)}:{line} la ruta se sale del sitio: {url}")
        return
    if target.is_dir():
        if not (target / "index.html").is_file():
            fail(f"{page.relative_to(ROOT)}:{line} carpeta sin index.html: {url}")
        return
    if not target.is_file():
        fail(f"{page.relative_to(ROOT)}:{line} archivo inexistente: {url}")


parser_ids: set[str] = set()


def check_page(page: Path) -> None:
    global parser_ids
    text = page.read_text(encoding="utf-8")
    if FOOTER not in text:
        fail(f"{page.relative_to(ROOT)} no tiene el pie exacto: {FOOTER}")
    if 'class="demo-ribbon"' not in text or ">DEMO<" not in text:
        fail(f"{page.relative_to(ROOT)} no tiene la banda DEMO")
    if not text.startswith("<!DOCTYPE html>"):
        fail(f"{page.relative_to(ROOT)} no empieza con <!DOCTYPE html>")
    lowered = text.lower()
    for tracker in TRACKERS:
        if tracker in lowered:
            fail(f"{page.relative_to(ROOT)} parece incluir analítica: {tracker}")
    parser = PageParser()
    parser.feed(text)
    parser.close()
    if parser.stack:
        still = ", ".join(f"{tag}:{line}" for tag, line in parser.stack)
        fail(f"{page.relative_to(ROOT)} tiene etiquetas sin cerrar: {still}")
    if parser.lang != "es-HN":
        fail(f"{page.relative_to(ROOT)} debe usar lang=\"es-HN\"")
    if not parser.has_viewport:
        fail(f"{page.relative_to(ROOT)} no tiene meta viewport")
    if not parser.has_title:
        fail(f"{page.relative_to(ROOT)} no tiene <title>")
    if parser.h1 != 1:
        fail(f"{page.relative_to(ROOT)} debe tener un solo h1 (hay {parser.h1})")
    for line in parser.imgs_missing_alt:
        fail(f"{page.relative_to(ROOT)}:{line} img sin alt")
    for line in parser.iframes_missing_title:
        fail(f"{page.relative_to(ROOT)}:{line} iframe sin title")
    for tag, control_id, control_type, line in parser.controls:
        kind = control_type if tag == "input" else tag
        if kind in {"hidden", "submit", "button"}:
            continue
        if kind in LABELED and control_id not in parser.label_for:
            fail(f"{page.relative_to(ROOT)}:{line} {tag} sin label asociado")
    parser_ids = set(parser.ids)
    for _attr, url, line in parser.refs:
        check_asset(page, url, line)


def check_whatsapp() -> None:
    for site in ("barberia", "taller"):
        config = (ROOT / site / "js" / "config.js").read_text(encoding="utf-8")
        mains = (ROOT / site / "js" / "main.js").read_text(encoding="utf-8")
        assigns = re.findall(r"const\s+WHATSAPP_NUMBER\s*=\s*\"(\d+)\"", config)
        if assigns != ["50433957261"]:
            fail(f"{site}/js/config.js debe definir una sola constante WHATSAPP_NUMBER = \"50433957261\"")
        if "encodeURIComponent" not in mains or "https://wa.me/" not in mains:
            fail(f"{site}/js/main.js debe armar wa.me con encodeURIComponent")
        subprocess.run(
            ["node", "--check", str(ROOT / site / "js" / "config.js")],
            check=True,
        )
        subprocess.run(
            ["node", "--check", str(ROOT / site / "js" / "main.js")],
            check=True,
        )
    site_files = [
        path
        for path in ROOT.rglob("*")
        if path.is_file()
        and ".git" not in path.parts
        and "node_modules" not in path.parts
        and "scripts" not in path.parts
        and path.suffix in {".html", ".js", ".css", ".svg", ".md"}
    ]
    blob = "\n".join(path.read_text(encoding="utf-8") for path in site_files)
    for match in re.finditer(r"504\d{8}", blob):
        if match.group() != "50433957261":
            fail(f"hay otro teléfono hondureño en el repo: {match.group()}")
    pages = "\n".join(path.read_text(encoding="utf-8") for path in site_files if path.suffix in {".html", ".js", ".css"})
    if "tel:" in pages.lower():
        fail("no debe haber enlaces tel:")


def main() -> int:
    if not (ROOT / ".nojekyll").is_file():
        fail("falta .nojekyll en la raíz")
    for page in PAGES:
        if not page.is_file():
            fail(f"falta {page.relative_to(ROOT)}")
            continue
        check_page(page)
    check_whatsapp()
    if errors:
        print("Validación fallida:")
        for item in errors:
            print(f"- {item}")
        return 1
    print("Validación correcta.")
    print(f"- Pie «{FOOTER}» presente en las 3 páginas.")
    print("- HTML con etiquetas cerradas, un solo h1, alt, labels y viewport.")
    print("- Banda DEMO presente.")
    print("- Enlaces internos resueltos. Sin rutas absolutas del sitio.")
    print("- WhatsApp 50433957261 (CotitoHN) y encodeURIComponent en cada demo.")
    print("- Sin analítica ni otro teléfono.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
