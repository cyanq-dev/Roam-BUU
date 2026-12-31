"""Exercise the packaged offline screenshot viewer and its launch link."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

WORK=Path(__file__).resolve().parents[1]
ROOT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else WORK
(WORK/'.qa').mkdir(exist_ok=True)
with sync_playwright() as pl:
    b=pl.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    p=b.new_page(offline=True,viewport={'width':1440,'height':900})
    errors=[]
    p.on('pageerror',lambda err:errors.append(err.stack))
    p.on('console',lambda msg:errors.append(msg.text[:300]) if msg.type=='error' else None)
    p.on('request',lambda req:errors.append(req.url[:130]) if req.url.startswith(('https:','http:','wss:')) else None)
    p.goto((ROOT/'previews'/'index.html').as_uri())
    dims=p.eval_on_selector_all('.frame img',"""items=>Promise.all(items.map(async im=>{
        im.loading='eager';await im.decode();return [im.naturalWidth,im.naturalHeight]
    }))""")
    assert len(dims)==114 and all(d[0]>=1280 and abs(d[0]/d[1]-16/9)<.01 for d in dims)
    p.screenshot(path=str(WORK/'.qa'/'gallery.jpg'),quality=90)
    for i,size in enumerate([114,19,10,7,5,22,10,9,6,10,5,5,6]):
        p.locator('#tabs button').nth(i).click()
        assert p.locator('.frame').count()==size
    p.locator('.frame').last.click()
    assert '7A教室窗景' in p.locator('#caption').text_content()
    p.keyboard.press('ArrowRight')
    assert '雪球投靶' in p.locator('#caption').text_content()
    p.keyboard.press('Escape')
    p.goto((ROOT/'previews'/'index.html').as_uri()+'#snow')
    p.reload()
    assert p.locator('.frame').count()==6
    assert p.locator('.frame img').first.get_attribute('src')=='109-雪球投靶.jpg'
    p.locator('a[href="../index.html?snow=1"]').click()
    p.wait_for_selector('.snowSheet [data-do="snow:start"]',timeout=100000)
    assert p.evaluate("!window.dev")
    p.locator('.snowSheet [data-do="snow:start"]').click()
    p.wait_for_selector('#snowHUD:not([hidden])')
    p.keyboard.press('Space')
    p.wait_for_function("Number(document.getElementById('icePoints').textContent)>0",timeout=35000)
    p.keyboard.press('Escape')
    p.wait_for_selector('.snowSheet [data-do="snow:exit"]')
    p.locator('.snowSheet [data-do="snow:exit"]').click()
    p.wait_for_function("!document.getElementById('snowHUD')")
    p.goto((ROOT/'previews'/'index.html').as_uri()+'#grove')
    p.locator('.frame').last.click()
    assert '垡头树影' in p.locator('#caption').text_content()
    p.keyboard.press('Escape')
    p.goto((ROOT/'previews'/'index.html').as_uri()+'#grove')
    p.reload()
    assert p.locator('.frame').count()==5
    assert p.locator('.frame img').first.get_attribute('src')=='104-树影寻拍.jpg'
    assert p.locator('a[href="../index.html?grove=1"]').count()==1
    p.locator('#tabs button').nth(10).click()
    p.locator('.frame').last.click()
    assert '手机荣誉墙' in p.locator('#caption').text_content()
    p.keyboard.press('Escape')
    p.goto((ROOT/'previews'/'index.html').as_uri()+'#honors')
    p.reload()
    assert p.locator('.frame').count()==5
    assert p.locator('.frame').nth(1).locator('img').get_attribute('src')=='100-五档称号.jpg'
    p.locator('#tabs button').nth(9).click()
    p.locator('.frame').last.click()
    assert '雪夜漫游' in p.locator('#caption').text_content()
    p.keyboard.press('Escape')
    p.goto((ROOT/'previews'/'index.html').as_uri()+'#life')
    p.reload()
    assert p.locator('.frame').count()==10
    p.locator('#tabs button').nth(8).click()
    p.locator('.frame').last.click()
    assert '载具涂装' in p.locator('#caption').text_content()
    p.keyboard.press('Escape')
    p.locator('#tabs button').nth(7).click()
    p.locator('.frame').last.click()
    assert '进球回放' in p.locator('#caption').text_content()
    p.keyboard.press('Escape')
    p.goto((ROOT/'previews'/'index.html').as_uri()+'#robots')
    p.reload()
    assert p.locator('.frame').count()==9
    p.locator('#tabs button').nth(2).click()
    p.locator('.frame').first.click()
    p.keyboard.press('ArrowLeft')
    assert '北苑' in p.locator('#caption').text_content()
    p.keyboard.press('ArrowRight')
    assert '学院路' in p.locator('#caption').text_content()
    p.keyboard.press('Escape')
    assert not p.locator('dialog').is_visible()
    p.locator('header a').click()
    p.wait_for_function("document.querySelector('#loader.done') && !document.querySelector('#hud').hidden",timeout=65000)
    assert p.url==(ROOT/'index.html').as_uri()
    assert p.evaluate("!window.dev")
    p.keyboard.press('Tab')
    p.locator('.portal').nth(7).click()
    p.wait_for_function("document.querySelector('#campusLabel')?.innerText.includes('北苑')",timeout=45000)
    p.goto((ROOT/'index.html').as_uri()+'?honors=1',timeout=90000)
    p.wait_for_selector('#honorHall .honorItem',timeout=95000)
    assert p.locator('.honorItem').count()==33
    assert not errors,errors
    b.close()
    print('PASS',len(dims),'offline renders, filters, keyboard viewer, plain game and campus switch')
