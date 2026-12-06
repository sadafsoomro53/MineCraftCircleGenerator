"""Render the article images to images/<id>.webp with headless Chrome.

Run:  python scripts/render_images.py
Uses scripts/render.html, which draws every scene from js/blockart.js in static mode.
"""
import base64, html, json, re, subprocess, sys
from io import BytesIO
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "images"
CHROMES = [r"C:\Program Files\Google\Chrome\Application\chrome.exe",
           r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
           "google-chrome", "chromium"]

def main():
    url = (ROOT / "scripts" / "render.html").as_uri()
    for exe in CHROMES:
        try:
            dom = subprocess.run([exe, "--headless=new", "--disable-gpu", "--window-size=1300,900",
                                  "--virtual-time-budget=20000", "--dump-dom", url],
                                 capture_output=True, text=True, encoding="utf-8", timeout=300).stdout
            break
        except (FileNotFoundError, OSError):
            continue
    else:
        sys.exit("Chrome or Edge not found")
    m = re.search(r'<pre id="out">(.*?)</pre>', dom, re.S)
    if not m or not m.group(1).strip():
        sys.exit("render page produced no output")
    data = json.loads(html.unescape(m.group(1)))
    OUT.mkdir(exist_ok=True)
    for key, url in data.items():
        img = Image.open(BytesIO(base64.b64decode(url.split(",", 1)[1]))).convert("RGB")
        path = OUT / f"{key}.webp"
        img.save(path, "WEBP", quality=88, method=6)
        print(f"{path.relative_to(ROOT)}  {img.width}x{img.height}  {path.stat().st_size // 1024} KB")

if __name__ == "__main__":
    main()
