"""File-mode display checks using trusted Playwright mouse and keyboard events."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import argparse

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--html', type=Path, default=root/'index.html')
parser.add_argument('--channel', default='chrome')
parser.add_argument('--size', default='1280x720')
args = parser.parse_args()
w,h = map(int,args.size.split('x'))
errors = []
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel=args.channel, headless=True, args=['--enable-gpu','--use-angle=d3d11'])
    page = browser.new_page(viewport={'width':w,'height':h}, offline=True)
    page.set_default_timeout(15000)
    page.on('pageerror',lambda e:errors.append(e.stack))
    page.on('request',lambda req:errors.append(req.url[:80]) if req.url.startswith(('https:','http:','wss:')) else None)
    def load(suffix=''):
        page.goto(args.html.resolve().as_uri()+suffix)
        page.wait_for_function("document.querySelector('#loader.done') && !document.getElementById('hud').hidden", timeout=80000)
        page.wait_for_timeout(440)
    def cursor(selector):
        return page.locator(selector).first.evaluate("el=>getComputedStyle(el).cursor")
    key = page.keyboard.press
    wait = page.wait_for_function
    evaluate = page.evaluate
    full = 'document.fullscreenElement===document.documentElement'
    empty = 'document.fullscreenElement===null'
    # Use the shipped file with no test query string for all display actions.
    load()
    assert evaluate("!window.dev") and evaluate(empty)
    assert cursor('#scene')=='none'
    key('m')
    wait(full)
    wait("document.querySelector('#panels.show.map')!==null")
    assert cursor('#largeMap')=='crosshair'
    assert evaluate("document.querySelector('#scene').getBoundingClientRect().width===innerWidth")
    key('m')
    key('h')
    switch = page.locator('#panels [data-do=full]')
    assert switch.inner_text()=='退出全屏'
    switch.click()
    wait(empty)
    wait("document.querySelector('[data-do=full]').textContent==='进入全屏'")
    key('h')
    key('w')
    assert evaluate(empty)
    assert cursor('#scene')=='none'
    key('h')
    switch.click()
    wait(full)
    switch.click()
    wait(empty)
    key('h')
    print('PASS keyboard fullscreen, controls, windowed movement, manual re-entry',flush=True)
    load()
    page.locator('#swap').click()
    wait(full)
    wait("document.querySelectorAll('.portal').length===8")
    assert cursor('.portal')=='pointer'
    page.locator('.portal').nth(7).click()
    wait("document.querySelector('#campusLabel').innerText.includes('北苑')&&document.querySelector('#loader.done')",timeout=50000)
    assert evaluate(full) and cursor('#scene')=='none'
    evaluate('document.exitFullscreen()')
    key('q')
    wait("document.querySelector('#panels.show.wheel')!==null")
    assert cursor('#panels')!='none'
    key('Escape')
    key('w')
    assert evaluate(empty)
    print('PASS first click on HUD, travel, visible wheel and preserved exit',flush=True)
    load('?qa&campus=0')
    page.mouse.click(w/2,h/2)
    wait(full)
    assert cursor('#scene')=='none'
    page.mouse.move(w/2,h/2)
    wait('document.pointerLockElement===scene')
    page.mouse.move(w/2+31,h/2+14,steps=4)
    assert cursor('#scene')=='none'
    key('j')
    key('2')
    key('Enter')
    key('e')
    wait("dev.game.room?.g.samples?.cups?.length===8")
    evaluate("""()=>{const g=dev.game,m=g.room.g.stations.find(s=>s.kind==='cupPair')
       Object.assign(g.player,{x:m.x,z:m.z});g.life.cancel();g.update(1/60)}""")
    key('e')
    wait("!!dev.game.room?.cupping && document.getElementById('scene').classList.contains('selecting')")
    assert cursor('#scene')!='none'
    key('1')
    key('Backspace')
    wait("!dev.game.room?.cupping && !document.getElementById('scene').classList.contains('selecting')")
    assert cursor('#scene')=='none'
    evaluate('document.exitFullscreen()')
    print('PASS canvas click, hands-free look, cup selection, back to hidden pointer',flush=True)
    # Explicitly exercise denied and missing implementations without browser policy changes.
    page.add_init_script("""Object.defineProperty(Element.prototype,'requestFullscreen',{value:()=>Promise.reject(new Error('declined'))})""")
    load()
    key('j')
    wait("document.querySelectorAll('.siteEntry').length>0")
    key('j')
    key('w')
    assert evaluate(empty)
    assert cursor('#scene')=='none'
    assert not errors,errors
    print('PASS blocked API fallback, offline, no JS exceptions',args.channel,flush=True)
    browser.close()
