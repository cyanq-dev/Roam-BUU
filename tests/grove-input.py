"""Finish a round using real browser controls. Never write a camera transform."""
from pathlib import Path
import argparse
from duo import ARGS, ROOT, sync_playwright


def run(browser, root, mobile, out):
    page = browser.new_page(viewport={'width': 390, 'height': 844} if mobile else
                             {'width': 1600, 'height': 900}, has_touch=mobile,
                             is_mobile=mobile, device_scale_factor=1, offline=True)
    page.set_default_timeout(30000)
    page.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)[:190]))
    cdp = page.context.new_cdp_session(page) if mobile else None

    def js(body, arg=None):
        return page.evaluate('v=>{const {game:g,ui}=dev,s=g.grove;'+body+'}', arg)

    def hit(name):
        page.locator('[data-do="grove:'+name+'"]:visible').first.tap()

    def drag(dx, dy):
        # The portrait browser displays the game after a clockwise quarter turn.
        def send(kind, x, y):
            pts = [] if kind == 'End' else [{'x': 390-y, 'y': x, 'id': 0}]
            cdp.send('Input.dispatchTouchEvent', {'type': 'touch'+kind, 'touchPoints': pts})
        send('Start', 440, 183)
        for i in (1, 2, 3, 4):
            send('Move', 440+dx*i/4, 183+dy*i/4)
        send('End', 0, 0)

    def hold(key, seconds):
        # Step only the movement clock between browser keydown and keyup.
        page.keyboard.down(key)
        js("""for(let t=v;t>1e-7;t-=1/60)g.movement(Math.min(t,1/60))""", seconds)
        page.keyboard.up(key)

    def capture(name):
        if out:
            page.screenshot(path=str(out/(name+'.jpg')), quality=95)

    try:
        page.goto((root/'index.html').resolve().as_uri()+'?qa&grove=1&campus=0', timeout=130000)
        page.wait_for_function("window.dev?.game?.grove?.stage==='intro'", timeout=120000)
        js("g.stage.setQuality(2);g.climate.change('climate',1);g.climate.change('light',1)")
        if mobile:
            hit('start')
        else:
            page.keyboard.press('Enter')
        page.wait_for_function("dev.game.grove.stage==='aim'&&dev.game.active")
        if out:
            page.wait_for_timeout(3300)
        for index in range(3):
            page.wait_for_function(f"dev.game.grove.stage==='aim'&&dev.game.grove.i==={index}")
            js('dev.freeze=true')
            dx, dy, diff = js("""const a=s.aim(),k=.00365*g.settings.sensitivity*.62,
               r=a.ideal.yaw-g.cam.yaw
               return [Math.atan2(Math.sin(r),Math.cos(r))/k,(a.ideal.pitch-g.cam.pitch)/k,a.diff]""")
            if mobile:
                drag(dx*844/1120, dy*844/1120)
            else:
                hold('ArrowRight' if dx > 0 else 'ArrowLeft', abs(dx)/342)
                hold('s' if dy > 0 else 'w', abs(dy)/342)
            assert js('return s.aim().aim'), js("return [s.aim().error,v]", [dx,dy])
            if index:
                assert not js('return s.aim().zoom')
                for _ in range(round(abs(diff)/5)):
                    previous = js('return g.photoFov')
                    if mobile:
                        hit('zoom' if diff > 0 else 'wide')
                    else:
                        page.keyboard.press('e' if diff > 0 else 'q')
                    page.wait_for_function('f=>Math.abs(dev.game.photoFov-f)>4',arg=previous,timeout=2400)
                    assert abs(js('return g.photoFov')-previous)==5
            assert js("return s.aim().ready"), js('return s.aim()')
            js('dev.freeze=false')
            page.wait_for_function("dev.game.grove.steady>=.24")
            capture(('touch' if mobile else 'desktop')+str(index))
            if mobile:
                hit('snap')
            else:
                page.keyboard.press('Space')
            page.wait_for_function(f"dev.game.grove.i==={index+1}")
        page.wait_for_function("dev.game.grove.stage==='result'&&dev.game.grove.card")
        report = js("return [s.score,g.honors.value('grove'),s.frames.map(f=>f.points)]")
        assert report[0] >= 275 and report[1] == 1, report
        if out:
            page.mouse.move(4,4)
            page.wait_for_timeout(380)
            capture('m-card' if mobile else 'd-card')
        assert not errors, errors
        print('PASS', 'rotated finger drag, zoom, shutter' if mobile else 'keys, turn, zoom, shutter', report)
    except Exception:
        print('Browser errors', errors, js('return [s?.i,g.photoFov,s?.aim()?.diff]'), flush=True)
        capture('failure')
        raise
    finally:
        page.close()


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--screens',type=Path)
    args = ap.parse_args()
    if args.screens:
        args.screens.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=ARGS)
        try:
            for touch in (False,True):
                run(browser,args.root,touch,args.screens)
        finally:
            browser.close()
