"""Simulate denied browser storage and a missing WebGL 2 context in throwaway profiles."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json

ROOT=Path(__file__).resolve().parents[1]
URL=(ROOT/'index.html').as_uri()
with sync_playwright() as pl:
    browser=pl.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    page=browser.new_page(offline=True,viewport={'width':1024,'height':640})
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.stack))
    page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
    page.add_init_script("""for(const key of ['indexedDB','localStorage']){
        Object.defineProperty(window,key,{get(){throw new DOMException('Disabled in test','SecurityError')}})
    }""")
    page.goto(URL+'?qa',wait_until='domcontentloaded')
    page.wait_for_function('window.framesDrawn>3',timeout=65000)
    press=page.keyboard.press
    assert page.evaluate('!dev.game.book.local&&!dev.game.album.saved&&dev.game.active')
    press('p')
    press('Space')
    page.wait_for_function("dev.game.panel==='picture' && document.querySelector('.shot').naturalWidth>30")
    assert page.evaluate("dev.game.count===1 && !!document.querySelector('.warn')")
    with page.expect_download() as jpg:
        page.locator('[data-do="download"]').click()
    assert jpg.value.path().read_bytes()[:3]==bytes([255,216,255])
    press('Escape')
    press('b')
    page.locator('[data-do="passport"]').click()
    with page.expect_download() as backup:
        page.locator('[data-do="export"]').click()
    exported=json.loads(backup.value.path().read_bytes())
    assert exported['stamps']['bsh-0']>0
    assert exported['honors']['counts']['photos']==1
    assert page.evaluate("dev.game.honors.value('stamps')===1&&dev.game.honors.value('photos')===1")
    assert 'data:image' not in json.dumps(exported)
    press('Tab')
    page.locator('[data-do="switch:1"]').click()
    page.wait_for_function('dev.game.plan.index===1&&!dev.game.busy',timeout=45000)
    assert page.evaluate('dev.game.book.count("bsh")===1 && dev.game.active')
    assert not errors,errors
    page.close()
    print('PASS unavailable storage / photo & progress download / campus switch',flush=True)
    page=browser.new_page(offline=True)
    page.add_init_script("""const previous=HTMLCanvasElement.prototype.getContext
       HTMLCanvasElement.prototype.getContext=function(type,...args){
           if(type==='webgl2')return null
           return previous.call(this,type,...args)
       }""")
    page.goto(URL,wait_until='domcontentloaded')
    page.wait_for_function("document.getElementById('loadStatus').textContent.includes('WebGL 2')",timeout=35000)
    assert page.locator('#loadStatus').is_visible()
    print('PASS missing WebGL 2 / visible recovery instructions',flush=True)
    browser.close()
