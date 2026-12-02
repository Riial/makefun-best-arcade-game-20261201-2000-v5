#!/usr/bin/env python3
"""Process raw AI assets: chroma-key the magenta matte, despill, trim,
resize to game boxes, and build a contact sheet for QA.
Usage: python3 process-assets.py
"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "game", "assets", "raw")
OUT = os.path.join(HERE, "game", "assets")

# name -> (target height px, magenta-keyed?)
TARGETS = {
    "bg-screen": (720, False),
    "kayon": (460, True),
    "hero": (300, True),
    "ogre": (320, True),
    "dancer": (290, True),
    "eater": (290, True),
    "ninth": (430, True),
    "lamp": (130, True),
    "kendi": (110, True),
}


def find_raw(name):
    exact = os.path.join(RAW, name + ".png")
    if os.path.exists(exact):
        return exact
    for f in sorted(os.listdir(RAW)):
        if name in f and f.endswith(".png"):
            return os.path.join(RAW, f)
    return None


def key_magenta(img):
    img = img.convert("RGBA")
    px = img.load()
    w, h = img.size
    residue = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            # distance to pure magenta in the r/b-vs-g plane
            d = min(r, b) - g
            if d > 90:
                px[x, y] = (r, g, b, 0)
            elif d > 30:
                # fringe: fade alpha and pull the magenta cast down
                alpha = int(a * (90 - d) / 60)
                m = min(r, b)
                px[x, y] = (r - (m - g) // 2, g, b - (m - g) // 2, alpha)
                if alpha > 40:
                    residue += 1
    return img, residue


def main():
    os.makedirs(OUT, exist_ok=True)
    thumbs = []
    for name, (target_h, keyed) in TARGETS.items():
        path = find_raw(name)
        if not path:
            print(f"MISSING {name}")
            continue
        img = Image.open(path)
        residue = 0
        if keyed:
            img, residue = key_magenta(img)
            bbox = img.getbbox()
            if bbox:
                img = img.crop(bbox)
        else:
            img = img.convert("RGB").resize((1280, 720), Image.LANCZOS)
        if keyed:
            scale = target_h / img.height
            img = img.resize((max(1, round(img.width * scale)), target_h), Image.LANCZOS)
        out_path = os.path.join(OUT, name + ".png")
        img.save(out_path, optimize=True)
        alpha_pct = ""
        if keyed:
            a = img.getchannel("A")
            hist = a.histogram()
            transp = hist[0] / (img.width * img.height) * 100
            alpha_pct = f"transp {transp:.0f}% magenta-residue {residue}"
        print(f"{name} {img.size} {alpha_pct} -> {os.path.getsize(out_path) // 1024} KiB")
        thumbs.append((name, img.copy()))
    # Contact sheet on parchment + magenta checker for QA.
    cols = 3
    cell = 260
    rows = (len(thumbs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * cell), (243, 227, 194))
    for i, (name, img) in enumerate(thumbs):
        t = img.copy()
        t.thumbnail((cell - 16, cell - 16))
        x = (i % cols) * cell + (cell - t.width) // 2
        y = (i // cols) * cell + (cell - t.height) // 2
        if t.mode == "RGBA":
            sheet.paste(t, (x, y), t)
        else:
            sheet.paste(t, (x, y))
    sheet.save(os.path.join(HERE, "contact-sheet.png"))
    print("contact sheet ok")


if __name__ == "__main__":
    main()
