"""Use only the ordinary local URL, visible controls and keyboard/mouse input."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'.qa'
out.mkdir(exist_ok=True)
p=argparse.ArgumentParser()
p.add_argument('--channel',default='chrome')
p.add_argument('--html',type=Path,default=root/'index.html')
opt=p.parse_args()
errors=[]
with sync_playwright() as pl:
    browser=pl.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    page=browser.new_page(offline=True,viewport={'width':1280,'height':720})
    page.set_default_timeout(12000)
    page.on('pageerror',lambda e:errors.append(e.stack[:400]))
    page.on('request',lambda req:errors.append(req.url[:120]) if req.url.startswith(('http:','https:','ws:','wss:')) else None)
    page.goto(opt.html.resolve().as_uri())
    key=page.keyboard.press
    wait=page.wait_for_function
    wait("document.querySelector('#loader.done')&&!hud.hidden",timeout=90000)
    assert page.evaluate('!window.dev')
    key('k')
    wait("document.fullscreenElement&&document.querySelectorAll('.skillChoice').length===9&&!menuPointer.hidden")
    page.locator('[data-do="strike:9"]').click()
    wait("!skillHUD.hidden&&skillHUD.textContent.includes('翻滚')")
    wait('skillHUD.hidden')
    key('j')
    page.locator('[data-do="meet:0"]').click()
    wait("document.querySelector('#objective span')?.textContent==='3 m'&&!hud.hidden")
    page.keyboard.down('w')
    try:
        wait("document.querySelector('#objective span')?.textContent==='1 m'",timeout=2700)
    finally:
        page.keyboard.up('w')
    for k in '113':key(k)
    wait("!skillHUD.hidden&&skillHUD.textContent.includes('3 连击')",timeout=5500)
    page.screenshot(path=str(out/('plain-combo-'+opt.channel+'.jpg')),quality=92)
    wait("!interact.hidden&&interact.textContent.includes('交谈')",timeout=7000)
    key('e')
    wait("!!document.querySelector('.dialogBox')")
    key('Escape')
    wait('!hud.hidden')
    print('PASS normal file: K for fullscreen, roll, walk to host, manual three hits, recovery and conversation',flush=True)
    # Fast transitions, with the same key also providing the command for
    # closing a panel. No direct changes to engine state or scene objects.
    page.evaluate("""()=>{window.denials=0
       document.addEventListener('pointerlockerror',()=>denials++)}""")
    locked=0
    for i in range(5):
        if not page.evaluate("document.pointerLockElement===scene"):
            count=page.evaluate('denials')
            page.mouse.click(640,360)
            wait("n=>document.pointerLockElement===scene||denials>n",arg=count,timeout=4200)
        if page.evaluate("document.pointerLockElement===scene"):
            locked+=1
        else:
            # Some browsers rate-limit rapid reacquisition. The fallback
            # follows the mouse without a press and retains all 9 shortcuts.
            page.mouse.move(610,339)
            page.mouse.move(681,357,steps=3)
            key('1')
            wait("!skillHUD.hidden&&skillHUD.innerText.includes('直拳')")
            wait('skillHUD.hidden')
        key('k')
        wait("!document.pointerLockElement&&!menuPointer.hidden&&document.querySelector('.skillBook')")
        key('k')
        wait('!hud.hidden')
        key('p')
        wait('!viewfinder.hidden')
        page.keyboard.down('Alt')
        wait("!document.pointerLockElement&&!menuPointer.hidden")
        page.locator('[data-do="backPhoto"]').click()
        page.keyboard.up('Alt')
        wait('viewfinder.hidden')
        key('q')
        wait("document.querySelectorAll('.moveOpt').length===8")
        key('1')
        wait("!hud.hidden&&menuPointer.hidden&&skillHUD.hidden")
        page.keyboard.down("w");page.wait_for_timeout(110);page.keyboard.up("w")
        assert page.evaluate('!hud.hidden&&!window.dev')
    assert not errors,errors[:3]
    assert locked>=1
    print('PASS',opt.channel,'five rapid input cycles, locks',locked,'unlocked fallbacks',5-locked)
    browser.close()
