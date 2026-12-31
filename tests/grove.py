"""Local-only regression of the tree photo challenge in a fresh browser profile."""
from pathlib import Path
import argparse
from duo import ROOT, ARGS, sync_playwright

def run(browser, root, mobile=False, all_sites=False, out=None, tiny=False):
    view = ((320, 568) if tiny else (390,844)) if mobile else (1366,768)
    context = browser.new_context(viewport=dict(zip(('width','height'),view)),device_scale_factor=1,
        has_touch=mobile,is_mobile=mobile,offline=True,accept_downloads=True)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:250]))
    page.on('request',lambda req:errors.append(req.url[:70]) if req.url.startswith(('http:', 'https:', 'wss:', 'ws:')) else None)
    page.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    page.set_default_timeout(24000)
    def js(code):
        return page.evaluate("()=>{const {game:g,ui,p}=dev,s=g.grove;"+code+"}")
    def capture(title):
        if out:
            page.screenshot(path=str(out/(title+'.jpg')),type='jpeg',quality=94,timeout=40000)
    def wait(expr,timeout=21000):
        page.wait_for_function("()=>{const {game:g}=dev,s=g.grove;return "+expr+"}",timeout=timeout)
    def hit(button):
        node=page.locator('[data-do="grove:'+button+'"]:visible').first
        if mobile:node.tap()
        else:node.click()
    try:
        page.goto((root/'index.html').resolve().as_uri()+'?qa&grove=1&campus=0',timeout=150000)
        page.wait_for_function("window.dev?.game?.panel==='grove'||document.querySelector('#loader .error')",timeout=135000)
        page.wait_for_function("Number(getComputedStyle(document.getElementById('loader')).opacity)<.05")
        capture('intro')
        print('ready',js('return [g.panel,s?.stage,s?.places?.length]'),flush=True)
        before=js('return [g.player.x,g.player.z,g.honors.value("grove"),g.honors.value("photos"),Object.keys(g.catalog.stamps).length]')
        assert before[2:]==[0,0,0]
        for campus in range(8 if all_sites else 1):
            if campus:
                page.evaluate("async i=>{await dev.game.visit(i);dev.ui.handle('grove')}",campus)
                wait("s?.stage==='intro'")
            assert js("return s.places.length>=3&&s.places[0].name.length>0")
            if mobile:hit('start')
            else:page.keyboard.press('Enter')
            wait("s?.stage==='aim'&&g.active")
            if campus==0:
                capture('aim')
                if mobile:
                    hit('zoom')
                    hit('wide')
                    hit('snap')
                else:
                    page.keyboard.press('e')
                    page.keyboard.press('q')
                    page.keyboard.press('Space')
                assert js("return !s.frames.length&&s.stage==='aim'&&!s.aim().ready")
            for j in range(3):
                wait(f"s?.stage==='aim'&&s.i==={j}")
                assert js("""const t=s.aim().ideal;g.cam.yaw=t.yaw;g.cam.pitch=t.pitch;g.photoFov=t.fov;return s.aim().ready""")
                wait("s.steady>=.24")
                assert js("""const a=document.getElementById('groveBox').getBoundingClientRect(),b=document.getElementById('groveLeaf').getBoundingClientRect();
                    return Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)<1""")
                if campus==0:capture('focus'+str(j))
                if mobile:hit('snap')
                else:page.keyboard.press('Space')
                wait(f"s.i==={j+1}")
            wait("g.panel==='grove'&&s.stage==='result'&&s.card")
            r=js("return [p.id,s.score,g.catalog.records[p.id+':grove:best'],g.honors.value('grove')]")
            print('round',r,'errors',errors[:2],flush=True)
            assert r[1]==300 and 300<=r[2]<=375 and r[3]==campus+1,r
            if campus==0:
                capture('card')
                hit('keep')
                wait('s?.saved')
                assert js("return s.saved.blob.type==='image/jpeg'&&s.saved.blob.size>16000&&g.album.rows.length===1")
                hit('start')
                wait("s.stage==='aim'")
                js("s.left=.00001")
                wait("g.panel==='grove'&&s.stage==='result'")
                assert js("return !s.card&&g.honors.value('grove')===1&&!document.getElementById('grovePrint')")
                capture('timeout')
            hit('exit')
            wait("!g.inPhoto&&!s&&!g.panel")
            assert js("return !document.getElementById('groveHUD')&&!g.honors.value('photos')&&Object.keys(g.catalog.stamps).length===0")
            if not campus:assert js("return [g.player.x,g.player.z]")==before[:2]
        assert js("""const b=JSON.parse(g.book.backup());return b.honors.counts.grove===g.honors.value('grove')
            &&b.records[p.id+':grove:best']===g.catalog.records[p.id+':grove:best']&&!b.images&&!b.album""")
        page.keyboard.press('p')
        wait("g.inPhoto&&!s")
        if mobile:page.locator('#positionBtn [data-do="grove"]').tap()
        else:page.keyboard.press('j')
        wait("s?.stage==='intro'&&g.panel==='grove'")
        page.keyboard.press('Escape')
        wait("!g.inPhoto&&!s&&!g.panel")
        page.keyboard.press('j')
        wait("g.panel==='missions'")
        button=page.locator('#panels [data-do=grove]')
        if mobile:button.tap()
        else:button.click()
        wait("s?.stage==='intro'&&g.panel==='grove'")
        hit('exit')
        assert not errors,errors[:4]
        print('PASS photo timing, mobile input' if mobile else 'PASS photo timing, keyboard input',
              'and album, retry, timeout, camera and mission menu, no network access')
    except Exception:
        print('ERRORS',errors[:5],flush=True)
        try:
            print(page.evaluate("()=>[window.dev?.game.panel,window.dev?.game.grove?.stage,document.body.innerText.slice(-320)]"))
            capture('failure')
        except Exception:pass
        raise
    finally:context.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--screens',type=Path)
    ap.add_argument('--mobile',action='store_true')
    ap.add_argument('--tiny',action='store_true')
    ap.add_argument('--webkit',action='store_true')
    ap.add_argument('--all',action='store_true')
    args=ap.parse_args()
    if args.screens:args.screens.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.webkit.launch() if args.webkit else pw.chromium.launch(channel='chrome',args=ARGS)
        try:run(browser,args.root,args.mobile,args.all,args.screens,args.tiny)
        finally:browser.close()
