#!/usr/bin/env python3
"""Seam Financials rebrand of the Mifos X web app.

Run from the repository root after every merge from upstream (openMF/web-app):

    python3 -I seam/rebrand.py

It is idempotent. It changes only what a user sees (product name, logos, colours, app manifest) and leaves
code identifiers, file names and licence headers alone, so upstream merges stay small. The About page's
licensing and attribution text (Apache Fineract, Mifos X, MPL 2.0) is kept on purpose: the licences require
the notices, and the fork's source is published under MPL 2.0.
"""
import json
import pathlib
import re
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
BRAND = ROOT / "seam" / "brand"
NAME = "Seam Financials"

# Plum (brand) primary, orange accent. Dark mode uses lighter plum so it reads on dark backgrounds.
PRIMARY = {"5ba2ec": "c46bb7", "1074b9": "82176d", "004989": "5a0f4b"}
DARK_PRIMARY = {"100": "#f0cbe9", "500": "#d47cc4", "700": "#b04a9c"}
ACCENT = {"e7ffa5": "fad3c8", "b4d575": "e34b2a", "83a447": "b3361c"}

# Translation sections that carry upstream attribution and licensing: kept verbatim.
KEEP_SECTIONS = {("labels", "aboutUs"), ("labels", "licensing")}
# Values naming third-party things, not the product: kept.
KEEP_IF_CONTAINS = ("Initiative", "Plugin", "mifosforge", "mifos.org", "Mifos 2")

NAME_PATTERNS = [
    (re.compile(r"Mifos®? ?X WebApp|Mifos®? WebApp"), NAME),
    (re.compile(r"Mifos®? X"), NAME),
    (re.compile(r"Mifos®?"), NAME),
]


def rename(text: str) -> str:
    for pattern, replacement in NAME_PATTERNS:
        text = pattern.sub(replacement, text)
    return text


def rebrand_translations() -> int:
    changed = 0

    def walk(node, path):
        nonlocal changed
        for key, value in node.items():
            here = path + (key,)
            if isinstance(value, dict):
                if here[:2] not in KEEP_SECTIONS:
                    walk(value, here)
            elif isinstance(value, str) and "Mifos" in value and not any(k in value for k in KEEP_IF_CONTAINS):
                node[key] = rename(value)
                changed += 1

    for file in sorted((ROOT / "src/assets/translations").glob("*.json")):
        raw = file.read_text(encoding="utf-8")
        data = json.loads(raw)
        walk(data, ())
        out = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
        if out != raw:
            file.write_text(out, encoding="utf-8")
    return changed


def rebrand_colours() -> None:
    for file in list((ROOT / "src").rglob("*.scss")) + list((ROOT / "src").rglob("*.ts")):
        raw = file.read_text(encoding="utf-8")
        out = raw
        for old, new in PRIMARY.items():
            out = re.sub("#" + old, "#" + new, out, flags=re.IGNORECASE)
        if file.name == "theme.model.ts":
            # The default theme keeps its id (stored preferences point at it) and takes the brand's name.
            out = out.replace("{ id: 'blue', name: 'Blue', primary: '#82176d'", "{ id: 'blue', name: 'Seam Plum', primary: '#82176d'")
        if file.name == "_material-palette.scss":
            for old, new in ACCENT.items():
                out = re.sub("#" + old, "#" + new, out, flags=re.IGNORECASE)
            # Orange accent needs white text on its 500 and 700 shades.
            accent = re.search(r"\$accent-palette: \(.*?\n\);", out, flags=re.DOTALL)
            if accent:
                block = accent.group(0).replace(
                    "    500: rgb(0 0 0 / 87%),\n    700: rgb(0 0 0 / 87%)", "    500: white,\n    700: white")
                out = out[: accent.start()] + block + out[accent.end():]
            dark = re.search(r"\$dark-primary-palette: \(.*?\n\);", out, flags=re.DOTALL)
            if dark:
                block = dark.group(0)
                for shade, colour in DARK_PRIMARY.items():
                    block = re.sub(rf"({shade}: var\(--brand-primary-{shade}, )#[0-9A-Fa-f]{{6}}", rf"\g<1>{colour}", block)
                out = out[: dark.start()] + block + out[dark.end():]
        if out != raw:
            file.write_text(out, encoding="utf-8")


def rebrand_manifest() -> None:
    file = ROOT / "src/manifest.json"
    data = json.loads(file.read_text(encoding="utf-8"))
    data["short_name"] = NAME
    data["name"] = NAME
    data["description"] = f"{NAME}: SACCO and microfinance core banking by Seamline Innovations, built on Apache Fineract®."
    data["theme_color"] = "#82176d"
    file.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def rebrand_templates() -> None:
    receipt = ROOT / "src/app/organization/base-teller/savings-account-deposit/savings-account-deposit.component.html"
    raw = receipt.read_text(encoding="utf-8")
    out = raw.replace('alt="Mifos X" /><strong>Mifos X</strong>', f'alt="{NAME}" /><strong>{NAME}</strong>')
    if out != raw:
        receipt.write_text(out, encoding="utf-8")


def render(svg: str, target: str, width: int, height: int | None = None, background: str | None = None) -> None:
    args = ["rsvg-convert", "-w", str(width)]
    if height:
        args += ["-h", str(height), "--keep-aspect-ratio"]
    if background:
        args += ["-b", background]
    out = ROOT / target
    fmt = out.suffix.lower()
    if fmt == ".jpg":
        tmp = out.with_suffix(".tmp.png")
        subprocess.run(args + [str(BRAND / svg), "-o", str(tmp)], check=True)
        subprocess.run(["sips", "-s", "format", "jpeg", str(tmp), "--out", str(out)], check=True, capture_output=True)
        tmp.unlink()
    else:
        subprocess.run(args + [str(BRAND / svg), "-o", str(out)], check=True)


def rebrand_images() -> None:
    if not shutil.which("rsvg-convert"):
        sys.exit("rsvg-convert is needed (brew install librsvg).")
    # File names are upstream's, kept so templates and styles need no change.
    render("mark.svg", "src/assets/images/MifosX_logo.png", 184)
    render("logo-light.svg", "src/assets/images/MifosX_logoSmall.png", 106)
    render("logo-light.svg", "src/assets/images/default_home.png", 764)
    render("logo-dark.svg", "src/assets/images/white-mifos.png", 1400)
    render("logo-light.svg", "src/assets/images/mifos-logo-flat.png", 520)
    render("logo-light.svg", "src/assets/images/mifos_lg-logo.jpg", 764, background="#ffffff")
    render("mark.svg", "src/apple-touch-icon.png", 180)
    render("mark.svg", "src/favicon.ico", 32)  # upstream's favicon.ico is a PNG too


def format_changed() -> None:
    """Keeps the repository's Prettier rules (its pre-commit hook checks them)."""
    changed = subprocess.run(["git", "diff", "--name-only"], cwd=ROOT, check=True, capture_output=True, text=True).stdout.split()
    files = [f for f in changed if f.endswith((".scss", ".ts", ".html", ".json"))]
    if files:
        subprocess.run(["npx", "prettier", "--write", "--log-level", "warn", *files], cwd=ROOT, check=True)


def main() -> None:
    n = rebrand_translations()
    rebrand_colours()
    rebrand_manifest()
    rebrand_templates()
    rebrand_images()
    format_changed()
    print(f"Rebranded to {NAME}: {n} translated strings, colours, manifest, receipt, images.")


if __name__ == "__main__":
    main()
