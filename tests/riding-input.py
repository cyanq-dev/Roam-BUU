"""Unmodified local URL with no debug objects. Exercise the live input loop."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--html',type=Path,default=root/'index.html')
parser.add_argument('--channel',default='chrome')
args=parser.parse_args()
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=args.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    p=b.new_page(viewport={'width':1280,'height':720},offline=True)
    p.on('pageerror',lambda e:errors.append(e.stack[:440]))
    p.on('request',lambda r:errors.append(r.url[:90]) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
    p.set_default_timeout(8000)
    key=p.keyboard.press
    wait=p.wait_for_function
    p.goto(args.html.resolve().as_uri())
    wait("document.querySelector('#loader.done')&&!hud.hidden",timeout=81000)
    assert p.evaluate("!window.dev")
    for k,label in [('n','自行车'),('g','电动车')]:
        key(k);key('f')
        wait("label=>document.pointerLockElement===scene&&!speed.hidden&&speed.innerText.includes(label)",arg=label)
        for code,side in [('q','左'),('e','右')]:
            key(code)
            wait("s=>!skillHUD.hidden&&skillHUD.textContent.includes(s+'侧踹')",arg=side)
            wait('skillHUD.hidden')
        key('h')
        wait('!menuPointer.hidden&&!document.pointerLockElement')
        key('h')
        wait("document.pointerLockElement===scene")
        p.mouse.click(640,360,button='right')
        wait("!skillHUD.hidden&&skillHUD.textContent.includes('右侧踹')")
        p.mouse.click(640,360,button='left')
        wait("!skillHUD.hidden&&skillHUD.textContent.includes('左侧踹')")
        wait('skillHUD.hidden')
        p.keyboard.down('w')
        try:
            wait("parseFloat(speed.querySelector('b').textContent)>=2")
            key('q')
            wait("!skillHUD.hidden&&parseFloat(speed.querySelector('b').textContent)>1&&skillHUD.textContent.includes('左侧踹')")
        finally:
            p.keyboard.up('w')
        p.keyboard.down('Space')
        wait("speed.querySelector('b').textContent==='0'")
        p.keyboard.up('Space')
        key('f');wait('speed.hidden&&skillHUD.hidden')
        key('r')
        print('PASS',args.channel,label,'plain URL, ride, Q/E, H resume, R/L mouse, moving kick, braking, dismount',flush=True)
    assert not errors,errors[:3]
    b.close()
