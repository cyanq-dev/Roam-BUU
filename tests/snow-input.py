"""Keyboard and multi-touch hoop-to-hoop play with no camera or score writes."""
import argparse
from pathlib import Path
from duo import ROOT, ARGS, sync_playwright


def play(b,root,mobile):
    viewport={'width':390,'height':844} if mobile else {'width':1440,'height':810}
    ctx=b.new_context(viewport=viewport,has_touch=mobile,is_mobile=mobile,offline=True,device_scale_factor=1)
    p=ctx.new_page()
    p.set_default_timeout(40000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:340]))
    p.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    touch=ctx.new_cdp_session(p) if mobile else None
    def js(code,v=None):
        return p.evaluate("v=>{const g=dev.game,s=g.snowRange,r=s.play;"+code+"}",v)
    def press(key,pixels):
        if abs(pixels)<.1:return
        p.keyboard.down(key)
        js("for(let t=Math.abs(v)/342;t>0;t-=1/60)g.movement(Math.min(1/60,t))",pixels)
        p.keyboard.up(key)
    def fingers(dx,dy):
        def send(kind,pts):
            touch.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':pts})
        def point(i):
            return {'x':390-(180+dy*i/4),'y':426+dx*i/4,'id':0}
        send('Start',[point(0)])
        for i in [1,2,3,4]:
            send('Move',[point(i)])
        assert js('return g.ui.touch.view.size===1')
        # Fire with a second finger while the aiming finger is still down.
        rect=p.locator('.snowThrow').bounding_box()
        send('Start',[point(4),{'x':rect['x']+rect['width']*.5,'y':rect['y']+rect['height']*.5,'id':1}])
        assert js("return !!r.flight"),'multi-touch shot suppressed'
        send('End',[])
        assert js('return g.ui.touch.view.size===0')
    try:
        p.goto((root/'index.html').as_uri()+'?qa&snow=1&campus=0',timeout=135000)
        p.wait_for_function("window.dev?.game?.snowRange?.stage==='intro'",timeout=130000)
        if mobile:p.locator('[data-do="snow:start"]').tap()
        else:p.keyboard.press('Enter')
        p.wait_for_function("dev.game.snowRange.stage==='play'&&dev.game.active")
        js("dev.freeze=true")
        # Only the game clock is stepped. All aiming and shooting enter via
        # the real browser controls, including ten shots on moving lanes.
        for i in range(15):
            dx,dy=js("""const q=r.position(r.gold,r.clock+.48)
              const a=Math.atan2(q.x,q.d)-s.field.angle-g.cam.yaw
              const k=.00365*g.settings.sensitivity*.62
              return [Math.atan2(Math.sin(a),Math.cos(a))/k,
                (Math.atan2(1.62-q.y,Math.hypot(q.d,q.x))-g.cam.pitch)/k]""")
            if mobile:fingers(dx*844/1120,dy*844/1120)
            else:
                press('ArrowRight' if dx>=0 else 'ArrowLeft',dx)
                press('ArrowDown' if dy>=0 else 'ArrowUp',dy)
                if i%2:p.keyboard.press('Space')
                else:p.mouse.click(720,405)
            assert js("return !!r.flight&&r.shots===v",i+1),i
            js("""for(let j=0;j<122&&!r.over&&!r.ready;j++)s.update(1/60)""")
            report=js("return [r.shots,r.hits,r.stage,r.score,r.bestRun,r.goldHits,r.over]")
            assert report[0]==i+1 and report[1]==i+1,(i,report,dx,dy)
        assert report[-1] and report[2]==2 and report[4:6]==[15,15],report
        assert js("return g.panel==='snow'&&s.stage==='result'&&r.score===s.best")
        if mobile:p.locator('[data-do="snow:exit"]').first.tap()
        else:p.keyboard.press('Escape')
        assert p.evaluate("!dev.game.snowRange&&dev.game.active")
        assert not errors,errors
        print('PASS','two simultaneous touches in rotated portrait' if mobile else 'keys + mouse + Space',report,flush=True)
    finally:ctx.close()


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    args=ap.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=ARGS)
        try:
            for mobile in [True,False]:play(browser,args.root.resolve(),mobile)
        finally:browser.close()
