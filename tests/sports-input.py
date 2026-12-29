"""Test the shipped page via visible controls only, without enabling the QA bridge.
Run normally for desktop Chrome and simulated touch, or --webkit for iPhone/WebKit.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--html',type=Path,default=ROOT/'index.html')
parser.add_argument('--webkit',action='store_true')
parser.add_argument('--channel',default='chrome')
opt=parser.parse_args()

def check(page,touch):
    mode='touch' if touch else 'keyboard'
    errors=[]
    page.set_default_timeout(25000)
    page.on('pageerror',lambda e:errors.append(e.stack))
    page.on('request',lambda r:errors.append('external request '+r.url[:80]) if r.url.startswith(('http:','https:')) else None)
    page.goto(opt.html.resolve().as_uri(),wait_until='domcontentloaded')
    page.wait_for_function('document.querySelector("#loader.done")!==null',timeout=90000)
    assert not page.evaluate("typeof window.dev==='object'")
    def button(selector):
        el=page.locator(selector).first
        if touch:el.tap()
        else:el.click()
    def menu():
        if touch:button('#sportsOpen')
        else:page.keyboard.press('o')
        page.wait_for_selector('.sportsDesk')
    def launch(n):
        if touch:button('[data-do="sportTab:'+['track','shootout','badminton'][n-1]+'"]')
        else:page.keyboard.press(str(n))
        if n==1:button('[data-do="sportmode:car"]')
        if touch:button('[data-do="startSport"]')
        else:page.keyboard.press('Enter')
        page.wait_for_selector(['#boostBar','#goalDots','#sportHUD.board-badminton'][n-1])
    def stop():
        if touch:button('#touchActions [data-pad="Escape"]')
        else:
            menu()
            button('[data-do="cancelAct"]')
        page.wait_for_selector('#sportHUD',state='hidden')
    try:
        menu()
        launch(1)
        if touch:
            page.wait_for_selector('#touchActions [data-pad="KeyW"]')
            page.wait_for_selector('#touchActions [data-pad="ShiftLeft"]')
            button('#touchActions [data-pad="KeyR"]')
            page.wait_for_selector('#boostBar')
        else:
            page.keyboard.down('w')
            page.keyboard.down('Shift')
            page.wait_for_selector('#boostBar.active')
            page.wait_for_function("parseFloat(document.getElementById('runProgress').style.width)>0.15")
            page.keyboard.up('Shift')
            page.keyboard.up('w')
        stop()
        menu()
        launch(2)
        if touch:button('#touchActions [data-pad="Space"]')
        else:
            page.mouse.move(507,302)
            page.mouse.down()
            page.wait_for_timeout(640)
            page.mouse.up()
        page.wait_for_selector('#goalDots .made, #goalDots .miss')
        page.wait_for_function("document.querySelector('#scoreLeft').textContent.includes('2 / 5')")
        assert page.locator('#goalDots .made, #goalDots .miss').count()==1
        stop()
        menu()
        launch(3)
        if touch:button('#touchActions [data-pad="Space"]')
        else:page.keyboard.press('Space')
        page.wait_for_function("parseInt(document.querySelector('#scoreMain').textContent)>0")
        stop()
        assert not errors,errors
        print('PASS',mode,'public page, car entry, penalty result, serve, exits',flush=True)
    except Exception:
        print('FAILED',mode,errors,page.locator('body').inner_text()[:500],flush=True)
        raise
    finally:
        page.close()

with sync_playwright() as pw:
    if opt.webkit:
        b=pw.webkit.launch(headless=True)
        check(b.new_page(**pw.devices['iPhone 13']),True)
    else:
        b=pw.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
        check(b.new_page(viewport={'width':1280,'height':720}),False)
        check(b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True),True)
    b.close()
