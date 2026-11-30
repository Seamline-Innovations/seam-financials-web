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
# Dark mode: a deeper plum than the first choice (#d47cc4 was garish on the toolbar); white text on 500 is 5.3:1.
DARK_PRIMARY = {"100": "#e7a6dc", "500": "#a8459a", "700": "#82176d"}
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


# ---- Loaders: the Mifos Lottie animation becomes the Seam Financials mark (bars rising in turn over the seam line).
PLUM = [0x82 / 255, 0x17 / 255, 0x6D / 255, 1]
SEAM_ORANGE = [0xF5 / 255, 0x9A / 255, 0x7F / 255, 1]
WHITE = [1, 1, 1, 1]
FRAMES = 120  # 2 seconds at 60 fps


def _static(v):
    return {"a": 0, "k": v}


def _rect_layer(ind, name, size, centre, radius, colour, position, scale=None):
    """A shape layer holding one rounded rectangle; the layer's anchor is its own origin at `position`."""
    return {
        "ddd": 0, "ind": ind, "ty": 4, "nm": name, "sr": 1, "ao": 0, "ip": 0, "op": FRAMES, "st": 0, "bm": 0,
        "ks": {"o": _static(100), "r": _static(0), "p": _static(position + [0]), "a": _static([0, 0, 0]),
               "s": scale or _static([100, 100, 100])},
        "shapes": [{"ty": "gr", "nm": name, "it": [
            {"ty": "rc", "d": 1, "s": _static(size), "p": _static(centre), "r": _static(radius)},
            {"ty": "fl", "c": _static(colour), "o": _static(100), "r": 1},
            {"ty": "tr", "p": _static([0, 0]), "a": _static([0, 0]), "s": _static([100, 100]), "r": _static(0), "o": _static(100)},
        ]}],
    }


def _rise(delay):
    """Bar height 0 -> full (eased), hold, then back to 0 before the loop restarts."""
    ease_in = {"x": [0.2, 0.2, 0.2], "y": [1, 1, 1]}
    ease_out = {"x": [0.6, 0.6, 0.6], "y": [0, 0, 0]}
    keys = [(0, 0), (delay, 0), (delay + 22, 100), (92, 100), (108, 0), (FRAMES, 0)]
    return {"a": 1, "k": [{"t": t, "s": [100, h, 100], "i": ease_in, "o": ease_out} for t, h in keys[:-1]] + [{"t": keys[-1][0], "s": [100, 0, 100]}]}


def loader_animation() -> dict:
    # The 64-unit mark from seam/brand/mark.svg, drawn 2.5x on a 160 canvas.
    k = 2.5
    bars = [(14, 34, "bar 1", 0), (27.5, 26, "bar 2", 10), (41, 17, "bar 3", 20)]  # x, top, name, delay (frames)
    layers = []
    for i, (x, top, name, delay) in enumerate(bars, start=1):
        w, h = 9 * k, (49 - top) * k
        layers.append(_rect_layer(i, name, [w, h], [0, -h / 2], 2.2 * k, WHITE, [(x + 4.5) * k, 49 * k], _rise(delay)))
    for j in range(7):  # the dashed seam line
        cx = (13 + 1.5 + j * 5.8) * k
        layers.append(_rect_layer(10 + j, f"seam {j + 1}", [3 * k, 2.4 * k], [0, 0], 1.2 * k, SEAM_ORANGE, [cx, 54.5 * k]))
    layers.append(_rect_layer(30, "tile", [60 * k, 60 * k], [0, 0], 15 * k, PLUM, [32 * k, 32 * k]))
    return {"v": "5.7.4", "fr": 60, "ip": 0, "op": FRAMES, "w": 160, "h": 160, "nm": f"{NAME} loader", "ddd": 0, "assets": [], "layers": layers}


INDEX_LOADER = """<div class="loader-wrapper" role="status" aria-label="Loading Seam Financials">
        <svg class="seam-loader" viewBox="0 0 64 64" width="120" height="120" aria-hidden="true">
          <rect x="2" y="2" width="60" height="60" rx="15" fill="#82176d" />
          <rect class="bar b1" x="14" y="34" width="9" height="15" rx="2.2" fill="#fff" />
          <rect class="bar b2" x="27.5" y="26" width="9" height="23" rx="2.2" fill="#fff" />
          <rect class="bar b3" x="41" y="17" width="9" height="32" rx="2.2" fill="#fff" />
          <path d="M13 54.5H51" stroke="#f59a7f" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 2.8" />
        </svg>
        <style>
          .seam-loader .bar { transform-box: fill-box; transform-origin: bottom; animation: seam-rise 2s ease-in-out infinite; }
          .seam-loader .b2 { animation-delay: 0.17s; }
          .seam-loader .b3 { animation-delay: 0.33s; }
          @keyframes seam-rise { 0%, 8% { transform: scaleY(0); } 30%, 76% { transform: scaleY(1); } 90%, 100% { transform: scaleY(0); } }
          @media (prefers-reduced-motion: reduce) { .seam-loader .bar { animation: none; } }
        </style>
      </div>"""


def rebrand_loaders() -> None:
    (ROOT / "src/assets/loading_animation.json").write_text(json.dumps(loader_animation(), separators=(",", ":")) + "\n", encoding="utf-8")
    index = ROOT / "src/index.html"
    raw = index.read_text(encoding="utf-8")
    out = re.sub(r'\s*<script src="https://unpkg\.com/@lottiefiles/lottie-player@[^"]*"></script>', "", raw)
    out = re.sub(r'<div class="loader-wrapper">\s*<lottie-player.*?</lottie-player>\s*</div>', INDEX_LOADER, out, flags=re.DOTALL)
    if out != raw:
        index.write_text(out, encoding="utf-8")


# ---- SACCO words (English): a SACCO has members, not clients. Values only; keys, code and attribution stay.
SACCO_TERMS = [
    (re.compile(r"\bClients\b"), "Members"),
    (re.compile(r"\bClient\b"), "Member"),
    (re.compile(r"\bclients\b"), "members"),
    (re.compile(r"\bclient\b"), "member"),
]


def rebrand_sacco_terms() -> int:
    file = ROOT / "src/assets/translations/en-US.json"
    raw = file.read_text(encoding="utf-8")
    data = json.loads(raw)
    changed = 0

    def walk(node, path):
        nonlocal changed
        for key, value in node.items():
            here = path + (key,)
            if isinstance(value, dict):
                if here[:2] not in KEEP_SECTIONS:
                    walk(value, here)
            elif isinstance(value, str) and re.search(r"\b[Cc]lients?\b", value) and "mifos" not in value.lower():
                out = value
                for pattern, replacement in SACCO_TERMS:
                    out = pattern.sub(replacement, out)
                if out != value:
                    node[key] = out
                    changed += 1

    walk(data, ())
    out = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    if out != raw:
        file.write_text(out, encoding="utf-8")
    return changed


def format_changed() -> None:
    """Keeps the repository's Prettier rules (its pre-commit hook checks them)."""
    changed = subprocess.run(["git", "diff", "--name-only"], cwd=ROOT, check=True, capture_output=True, text=True).stdout.split()
    files = [f for f in changed if f.endswith((".scss", ".ts", ".html", ".json"))]
    if files:
        subprocess.run(["npx", "prettier", "--write", "--log-level", "warn", *files], cwd=ROOT, check=True)


def main() -> None:
    n = rebrand_translations()
    terms = rebrand_sacco_terms()
    rebrand_colours()
    rebrand_manifest()
    rebrand_templates()
    rebrand_images()
    rebrand_loaders()
    format_changed()
    print(f"Rebranded to {NAME}: {n} translated strings, {terms} SACCO terms, colours, manifest, receipt, images, loaders.")


if __name__ == "__main__":
    main()
