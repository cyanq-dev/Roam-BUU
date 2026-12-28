"""Verify the first Chromium window starts fullscreen and remains in native
fullscreen on input. Playwright uses a fresh temporary browser profile.
The player's browser is never controlled. Also exercise the CMD path lookup.
"""
from pathlib import Path
import argparse
import subprocess
import sys
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--root', type=Path, default=base)
parser.add_argument('--channel', default='chrome')
args=parser.parse_args()
root = args.root.resolve()
if sys.platform=='win32':
    result=subprocess.run(['cmd.exe','/d','/c','全屏启动.cmd','--check'],cwd=root, capture_output=True, check=True)
    assert b'index.html"' in result.stdout and b'.exe"' in result.stdout, result.stdout
    print('PASS launcher resolves local HTML and browser')
flags = ('--new-window','--start-fullscreen','--use-angle=d3d11','--force-high-performance-gpu')
assert ' '.join(flags) in (root/'全屏启动.cmd').read_text('ascii')
with sync_playwright() as pw:
    ctx=pw.chromium.launch_persistent_context('',channel=args.channel,no_viewport=True,headless=True,offline=True,
                args=[*flags,'--enable-gpu'])
    page = ctx.pages[0]
    page.goto((root/'index.html').as_uri())
    page.wait_for_function("document.querySelector('#loader.done')",timeout=80000)
    cdp=ctx.browser.new_browser_cdp_session()
    target=next(i['targetId'] for i in cdp.send('Target.getTargets')['targetInfos']
                if i['type']=='page' and i['url']==page.url)
    for move in [False,True]:
        if move:
            page.keyboard.press('w')
            page.wait_for_timeout(420)
        bounds=cdp.send('Browser.getWindowForTarget',{'targetId':target})['bounds']
        state=page.evaluate("""[!!document.fullscreenElement,matchMedia('(display-mode: fullscreen)').matches,
                             innerWidth==screen.width, innerHeight==screen.height,
                             getComputedStyle(document.getElementById('scene')).cursor]""")
        assert bounds['windowState']=='fullscreen' and state==[False,True,True,True,'none'], (bounds,state)
    cdp.detach()
    ctx.close()
    print('PASS',args.channel, 'fullscreen browser startup and no second fullscreen on movement')
