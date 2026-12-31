"""Exercise the winter activity offline, in a temporary browser profile."""
import argparse
from pathlib import Path
from duo import ROOT, ARGS, sync_playwright

def run(browser, root, mobile=False, all_sites=False, out=None, tiny=False):
    view=((320,568) if tiny else (390,844)) if mobile else (1440,810)
    context=browser.new_context(viewport=dict(zip(('width','height'),view)),device_scale_factor=1,
        has_touch=mobile,is_mobile=mobile,offline=True)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:420]))
    page.on('request',lambda r:errors.append(r.url[:75]) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
    page.on('console',lambda c:errors.append(c.text[:500]) if c.type=='error' or 'GL_INVALID' in c.text else None)
    page.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    page.set_default_timeout(30000)
    init="const {game:g,ui,p,stage,space}=dev,s=g.snowRange,r=s?.play;"
    def js(code):
        return page.evaluate("()=>{"+init+code+"}")
    def wait(expr):
        page.wait_for_function("()=>{"+init+"return "+expr+"}")
    def shot(name):
        if out:page.screenshot(path=str(out/(name+'.jpg')),type='jpeg',quality=94,timeout=48000)
    def click(action):
        b=page.locator('[data-do="'+action+'"]:visible').first
        if mobile:b.tap()
        else:b.click()
    try:
        page.goto((root/'index.html').resolve().as_uri()+'?qa&snow=1&campus=0',timeout=175000)
        page.wait_for_function("window.dev||document.querySelector('#loader .error')",timeout=140000)
        wait("g.panel==='snow'&&s.stage==='intro'&&Number(getComputedStyle(document.getElementById('loader')).opacity)<.05")
        shot('intro')
        for i in range(8 if all_sites else 1):
            if i:
                page.evaluate("async i=>{await dev.game.visit(i);dev.ui.handle('snow')}",i)
                wait("s?.stage==='intro'&&!g.panelDirty")
            before=js('return [g.player.x,g.player.z,g.climate.mode,g.settings.climate,g.cam.first]')
            assert js("return g.climate.snow===1&&stage.shared.frost.value===1&&s.art.boards.length===3")
            if mobile:click('snow:start')
            else:page.keyboard.press('Enter')
            wait("s.stage==='play'&&r.ready&&g.active")
            if i==0:
                shot('aim')
                assert js("return !ui.notes.textContent.includes('鼠标跟随已开启')")
                assert js("""return ['.snowBoard','.snowTime','.snowPause','.snowSupply','.snowThrow'].every(k=>{
                    const el=document.querySelector(k),a=el.getBoundingClientRect()
                    return a.top>=0&&a.left>=0&&a.right<=innerWidth+.5&&a.bottom<=innerHeight+.5
                })""")
            if mobile:click('snow:throw')
            else:page.keyboard.press('Space')
            wait('r.shots>=1&&!r.flight')
            assert js('return [r.shots,r.hits,r.score,r.goldHits,r.perfect]')==[1,1,100,1,1]
            if not i:
                shot('hit')
                if mobile:click('snow:pause')
                else:page.keyboard.press('Escape')
                wait("g.panel==='snow'&&s.stage==='pause'")
                stopped=js('return r.clock')
                page.wait_for_timeout(260)
                assert js('return r.clock')==stopped
                click('snow:resume')
                wait("g.active&&s.stage==='play'&&r.ready")
                if mobile:
                    # The portrait fallback rotates the play root by 90 degrees.
                    box=page.locator('#scene').bounding_box()
                    page.touchscreen.tap(box['width']*.5,box['height']*.35)
                    assert js('return r.shots')==1
                else:
                    page.keyboard.down('ArrowLeft')
                    wait('Math.abs(g.cam.yaw+s.field.angle)>.18')
                    page.keyboard.up('ArrowLeft')
                assert js("""s.update(.01);dev.freeze=true
                  for(let n=1;n<15;n++){
                     for(let j=0;j<19&&!r.ready;j++)s.update(.1)
                     const idx=r.gold,spot=r.position(idx,r.clock+.48)
                     g.cam.yaw=Math.atan2(spot.x,spot.d)-s.field.angle
                     g.cam.pitch=Math.atan2(1.62-spot.y,Math.hypot(spot.x,spot.d))
                     s.snap()
                     if(!r.flight)return false
                     s.update(.605)
                  }
                  s.update(1.1)
                  dev.freeze=false
                  return r.hits>=12&&r.stage===2&&r.shots===15&&r.over&&r.score>1000""")
            else:js('s.update(46)')
            wait("s.stage==='result'&&g.panel==='snow'")
            score=js("return [p.id,r.hits,r.score,g.catalog.records[s.keyName]]")
            assert score[2]==score[3] and score[2]>=100
            if not i:
                shot('result')
                click('snow:start')
                wait("r.score===0&&r.ready&&g.active")
                js('s.update(45.1)')
                wait("s.stage==='result'")
                assert js('return g.catalog.records[s.keyName]')==score[2]
            click('snow:exit')
            wait("g.active&&!s&&!g.inPhoto&&!g.lensGame&&stage.shared.frost.value===g.climate.snow")
            assert js("return !document.getElementById('snowHUD')&&!stage.scene.getObjectByName('winter-range')")
            after=js('return [g.player.x,g.player.z,g.climate.mode,g.settings.climate,g.cam.first]')
            assert before==after,(before,after)
            print('snow',score,flush=True)
        page.keyboard.press('j')
        wait("g.panel==='missions'")
        click('snow')
        wait("s?.stage==='intro'")
        click('snow:exit')
        wait("g.active&&!s")
        js("g.climate.change('climate',4)")
        wait("stage.shared.frost.value===1")
        assert js("return ['green','bloom','pink'].every(k=>dev.g.materials[k].map!==stage.canopies.get(k))&&dev.g.materials.pine.map===stage.canopies.get('pine')&&!dev.g.petalMesh?.visible")
        js("g.climate.change('climate',1)")
        wait("stage.shared.frost.value===0")
        assert js("return ['green','bloom','pink','pine'].every(k=>dev.g.materials[k].map===stage.canopies.get(k))")
        assert not errors,errors[:3]
        print('PASS',view,'start, shot, pause, finish, replay, exit, weather and assets')
    except Exception:
        print('errors',errors[:3])
        try:
            print(js('return [g.panel,s?.stage,g.active,r?.shots,r?.score,r?.hits,document.body.innerText.slice(-250)]'))
            shot('failure')
        except Exception:pass
        raise
    finally:context.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--screens',type=Path)
    for flag in ('mobile','tiny','webkit','all'):ap.add_argument('--'+flag,action='store_true')
    args=ap.parse_args()
    if args.screens:args.screens.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.webkit.launch() if args.webkit else pw.chromium.launch(channel='chrome',args=ARGS)
        try:run(browser,args.root,args.mobile,args.all,args.screens,args.tiny)
        finally:browser.close()
