"""Campus routines, defensive reactions, weather preferences and vehicle handling."""
from pathlib import Path
import argparse
from duo import ROOT, ARGS, sync_playwright

def run(folder,mobile):
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=ARGS)
        size=(844,390) if mobile else (1366,768)
        p=b.new_page(offline=True,has_touch=mobile,is_mobile=mobile,viewport=dict(zip(('width','height'),size)))
        errs=[]
        p.on('pageerror',lambda err:errs.append(err.stack[:300]))
        p.on('console',lambda err:errs.append(err.text[:360]) if err.type=='error' else None)
        p.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
        def js(s):
            return p.evaluate('()=>{const g=dev.game,p=g.player,w=g.world,c=g.climate,r=w.crowd,ui=g.ui,t=w.p.sports.find(k=>k.kind==="track");'+s+'}')
        def choose(s):
            v=p.locator('[data-do="'+s+'"]').first
            if mobile:v.tap(timeout=5200)
            else:v.click(timeout=5200)
        def shot(a):
            p.screenshot(path=str(ROOT/'.qa'/('life-'+a+'-'+str(size[0])+'.jpg')),quality=90)
        def wait():
            p.wait_for_function('window.framesDrawn>4',timeout=90000)
        def check(a):
            if not js("return !!("+a+")"):
                raise AssertionError([a,js("""const l=window.npc,v=p.ride;return [g.t,c.minute,c.mode,g.panel,g.fp,l?.react,l?.impact?.stage,
                  g.skills.current?.m.id,r.recoil,v?.speed,v?.slip,w.skids.mesh?.count,document.querySelector('#speed').innerText]""")])
        try:
            p.goto((folder/'index.html').resolve().as_uri()+'?qa&campus=0',timeout=70000)
            wait()
            for k in [1,2,3,4]:
                js("ui.open('settings')")
                choose('climate:'+str(k))
                if k==3:choose('time:3')
                if k==4:choose('time:0')
                choose('close')
                p.wait_for_timeout(500)
                check('c.state.mode==='+str(k)+'&&c.grip>.64')
                if k>2:shot('weather'+str(k))
            js("c.change('cycle',1);c.tick(8.7);c.change('cycle',0)")
            check('g.settings.fixedMinute===758&&c.time==="12:38"')
            p.reload(timeout=70000);wait()
            check('!c.cycling&&c.minute===758&&c.mode===4&&c.snow===1')
            print('PASS precipitation, time and saved choices')
            js("""dev.freeze=true
              window.advance=(n,draw=true)=>{
                for(let i=0;i<n;i++)g.update(1/60)
                if(draw){g.draw(.016);ui.tick()}
              }
              c.change('climate',1)
              advance(243)
            """)
            print('Routes',js('return w.people.list.filter(l=>l.excursion).map(l=>l.excursion.activity)'))
            check('w.people.list.some(l=>l.excursion?.activity==="去吃饭"&&l.energy>0)')
            if not mobile:
                js("""window.setup=(mode)=>{
                  window.npc=w.people.list.find(n=>n.host==null&&n.personality===mode&&!n.runner&&!n.excursion)
                  Object.assign(npc,{x:t.x,z:t.z,grace:0,impact:null,reaction:null,route:null,react:null,yaw:Math.PI})
                  g.teleport({x:t.x,z:t.z+1.12,yaw:0})
                  advance(2)
                }""")
                for mode in (0,1,2,2):
                    dodge=js("return !!dev.counterSeen") and mode==2
                    js('setup('+str(mode)+')')
                    p.keyboard.press('1')
                    js("advance(12)")
                    check('npc.impact?.skill==="punch"&&npc.react')
                    js("advance(35)")
                    if mode==0:
                        check('npc.react.mode==="flee"&&t.z-npc.z>1')
                    elif mode==1:
                        check('npc.react.mode==="guard"&&!npc.impact')
                        p.keyboard.press('1');js("advance(12)")
                        check('!npc.impact&&npc.react.mode==="guard"')
                    else:
                        check('r.warning===npc&&npc.react.mode==="answer"')
                        js("dev.beforeRecoil=p.z")
                        if not dodge:shot('warning')
                        if dodge:p.keyboard.press('9')
                        js("advance(40);dev.counterSeen=true")
                        if dodge:check('!r.recoil')
                        else:check('r.recoil>0&&p.z>dev.beforeRecoil+.01')
                    js('advance(167,false);npc.x=t.x+18;npc.z=t.z+20')
                print('PASS reaction to actual player input, retreat, guard, counter, dodge')
            js("""let v=w.cars.find(v=>v.type==='car')
                Object.assign(v,{x:t.x,z:t.z+9,yaw:0})
                g.mount(v);advance(3);v.speed=18;ui.notes.replaceChildren()
            """)
            if mobile:
                pad=p.locator('#touchActions [data-pad=ShiftLeft]')
                assert pad.is_visible() and '漂移' in pad.inner_text()
                touch=p.context.new_cdp_session(p)
                def point(locator,id,x=.5,y=.5):
                    r=locator.bounding_box()
                    return dict(id=id,x=r['x']+r['width']*x,y=r['y']+r['height']*y)
                fingers=[point(p.locator('#stick'),1,.80,.345),point(pad,2)]
                touch.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=fingers))
                check("g.keys.has('ShiftLeft')&&ui.touch.x>.75&&ui.touch.forward>0&&!ui.touch.fast")
            else:
                p.keyboard.down('Shift');p.keyboard.down('w');p.keyboard.down('d')
            js("advance(34)")
            check('Math.abs(p.ride.slip)>.21&&w.skids.mesh.count>6&&document.querySelector("#speed").textContent.includes("漂移")')
            shot('slide')
            if mobile:touch.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
            else:
                p.keyboard.up('d');p.keyboard.up('w');p.keyboard.up('Shift')
            check("!g.keys.has('ShiftLeft')")
            p.keyboard.press('v');js("advance(3)")
            check('g.fp&&document.querySelector("#speed").hidden')
            shot('slide-cabin')
            js("""p.ride.speed=0;advance(26);g.t+=7.1;advance(1)""")
            check('!w.skids.mesh.visible&&Math.abs(p.ride.slip)<.05')
            print('PASS steering, drift input, tracks, cockpit view, fade')
            assert not errs,errs[:4]
        finally:
            if errs:print(errs[:4])
            b.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--mobile',action='store_true')
    args=ap.parse_args()
    run(args.root,args.mobile)
