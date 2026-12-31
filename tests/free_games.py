"""Play single-player matches via visible UI, including rotated mobile and eight campuses."""
from pathlib import Path
import argparse
from duo import ROOT,ARGS,sync_playwright

def run(engine,folder,size,all_sites=False):
    mobile=size!=(1366,768)
    p=engine.new_page(viewport={'width':size[0],'height':size[1]},has_touch=mobile,is_mobile=mobile,offline=True)
    errs=[]
    p.on('pageerror',lambda e:errs.append(e.stack[:430]))
    p.on('console',lambda e:errs.append(e.text[:310]) if e.type=='error' else None)
    p.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    p.goto((folder/'index.html').resolve().as_uri()+'?qa=1&campus=0',timeout=80000)
    p.wait_for_function("window.framesDrawn>3",timeout=105000)
    def step(code):
        return p.evaluate('()=>{const g=dev.game,s=g.sport,w=g.world,p=g.player;'+code+'}')
    def action(selector):
        btn=p.locator(selector).first
        if mobile:btn.tap(timeout=7800)
        else:btn.click(timeout=7800)
    def choose(a):action('[data-do="'+a+'"]')
    def key(k):
        if mobile:action('#touchActions [data-pad="'+k+'"]')
        else:p.keyboard.press(k)
    def shot(k):
        p.wait_for_timeout(150)
        p.screenshot(path=str(ROOT/'.qa'/('free-'+k+'-'+str(size[0])+'.jpg')),quality=89)
    def menu(k):
        if mobile:
            action('#challengeOpen')
            if k==0:shot('tasks')
            choose('freeGames')
        else:
            p.keyboard.press('F4')
        p.wait_for_selector('#freeDesk')
        if mobile:choose('freePick:'+['chase','hide','derby'][k])
        else:p.keyboard.press(str(k+1))
        if k==0:
            p.wait_for_function("Array.from(document.querySelectorAll('#freeDesk nav img')).filter(im=>im.complete && im.naturalWidth>0).length===3",timeout=4000)
            shot('menu')
            print('Menu',size,step("const e=document.querySelector('#freeDesk');return [e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]"))
        assert step("const e=document.querySelector('#freeDesk');return e.scrollWidth<=e.clientWidth+2")
        if mobile:choose('freeStart')
        else:p.keyboard.press('Enter')
    try:
        for n,kind in enumerate(['chase','hide','derby']):
            snapshot="""return [p.x,p.z,w.cars.map(v=>[v.x,v.z,v.wear]),w.moving.children.length,
              w.roadCars.cars.filter(v=>v.waiting).map(v=>[v.waiting,v.root.visible,!!v.driver?.a.root.parent,!!v.driver?.shadow.parent]),
              w.pitches.map(v=>[v.model.id,v.shadow.id,v.model.parent===w.moving,v.shadow.parent===w.moving]),
              w.moving.children.some(v=>v.name.startsWith('sports-'))]"""
            before=step(snapshot)
            menu(n)
            assert step('return s.kind')==kind
            step('s.clock=.6;g.update(.02);g.ui.tick();g.draw(0)')
            if kind=='chase':
                key('KeyQ')
                assert step('return s.next>0')
                key('KeyE')
                assert step('return !p.ride')
                key('KeyE')
                assert step("return p.ride?.type==='scooter'")
                shot('chase')
            elif kind=='hide':
                for i in [1,2,3]:
                    key('KeyE')
                    assert step('return s.form')==i
                key('Space')
                assert step('return !!s.decoy&&!g.hero.root.visible')
                shot('hide')
                step("g.keys.add('KeyA');g.update(.03);g.resetKeys()")
                assert step('return !s.form')
            else:
                key('KeyE')
                assert step('return s.mine.shield>0')
                shot('derby')
            if mobile:action('.actionTools button:first-child')
            else:p.keyboard.press('F4')
            assert step("return g.panel==='freeGames'")
            choose('freeStart')
            assert step("return g.active&&!!s")
            if kind!='derby':
                step("s.clock=s.challenge.time+(s.hide?12:0)-.002;g.update(.016);s.interlude=.002;g.update(.016);g.ui.tick()")
                assert step("return s.round===1&&s.seeker&&s.clock<0")
                if kind=='hide':
                    assert step("return !s.body.model.root.visible")
                    step("s.clock=12.3;g.update(.02);g.ui.tick()")
                    key('Space')
                    assert step('return s.next>0')
                    shot('scan')
                step('s.clock=s.challenge.time+(s.hide?12:0)-.002;g.update(.016);s.interlude=.002;g.update(.016)')
            else:
                step('s.clock=74.999;g.update(.016);s.finishWait=.001;g.update(.016)')
            assert step("return g.panel==='dialog'&&!s")
            choose('ok')
            assert step('return s?.kind')==kind
            if mobile:action('.actionTools button:last-child')
            else:p.keyboard.press('Escape')
            assert step("return !s&&!p.ride&&g.active")
            after=step(snapshot)
            assert after==before,(kind,after,before)
            assert not errs,errs[:4]
            print('PASS',size,kind,'inputs, pause, restart, double round, restored map and cars',flush=True)
        if all_sites:
            for campus in range(8):
                if campus:p.evaluate('async n=>await dev.game.visit(n)',campus)
                out=step("""const result=[]
                   for(const k of ['chase','hide','derby']){
                       const n=w.moving.children.length
                       g.startSport({kind:k})
                       const v=g.sport
                       v.clock=.15
                       for(let i=0;i<233;i++)v.update(1/60,{x:0,forward:0})
                       if(k==='chase'&&!v.interlude&&v.round===0)throw Error('AI did not catch a stationary rider')
                       if(k==='hide'&&v.props.length<10)throw Error('prop count')
                       if(k==='derby'&&(v.vehicles.length!==4||v.vehicles.some(c=>!Number.isFinite(c.speed))))throw Error('cars')
                       g.cancelActivity()
                       if(w.moving.children.length!==n||g.player.ride)throw Error('abandoned round geometry')
                       result.push(k)
                   }
                   return result""")
                print('PASS site',campus,out,flush=True)
        assert not errs,errs[:4]
    except Exception:
        print('errors',errs[:3],step('return [g.panel,s?.kind,s?.clock,s?.round,s?.interlude]'))
        shot('debug')
        raise
    finally:
        p.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--mobile',action='store_true')
    ap.add_argument('--all',action='store_true')
    ap.add_argument('--webkit',action='store_true')
    opt=ap.parse_args()
    with sync_playwright() as pw:
        b=pw.webkit.launch() if opt.webkit else pw.chromium.launch(channel='chrome',args=ARGS)
        try:
            for size in ([(844,390),(390,844),(568,320)] if opt.mobile else [(1366,768)]):
                run(b,opt.root,size,opt.all and size in [(844,390),(1366,768)])
        finally:
            b.close()
