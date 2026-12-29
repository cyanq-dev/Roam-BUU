"""Render lineup art directly in Three.js, without source photographs."""

from pathlib import Path
import base64
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
work = root / ".qa"
work.mkdir(exist_ok=True)
bundle = work / "booster-preview.js"
subprocess.run(
    [
        "node",
        "--input-type=module",
        "-e",
        "import{build}from'esbuild';await build({entryPoints:['tools/booster-preview.mjs'],bundle:true,outfile:'.qa/booster-preview.js'})",
    ],
    cwd=root,
    check=True,
)
with sync_playwright() as pw:
    app = pw.chromium.launch(headless=True, channel="chrome", args=["--enable-gpu", "--use-angle=d3d11"])
    page = app.new_page()
    page.add_script_tag(path=str(bundle))
    for kind in ["K1", "T2"]:
        for team in [1, 2]:
            url = page.evaluate("([k,t])=>renderTeam(k,t)", [kind, team])
            assert url.startswith("data:image/webp;")
            (root / "assets" / f"lineup-{kind}-{team}.webp").write_bytes(
                base64.b64decode(url.split(",")[1])
            )
    app.close()
