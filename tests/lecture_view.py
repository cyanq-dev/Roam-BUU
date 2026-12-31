"""7A classroom transitions and the live courtyard window (offline)."""
from pathlib import Path
import argparse
from duo import ROOT, ARGS, sync_playwright

def run(browser,root,phone,out,every):
    w,h=(844,390) if phone else (1440,810)
    context=browser.new_context(viewport={'width':w,'height':h},offline=True,
        device_scale_factor=1,is_mobile=phone,has_touch=phone)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:500]))
    page.on('console',lambda c:errors.append(c.text[:750]) if c.type=='error' or 'GL_INVALID' in c.text else None)
    page.set_default_timeout(28000)
    def js(code):
        return page.evaluate('()=>{const {game:g,ui,p,stage}=dev,r=g.room,v=r?.g.classView;'+code+'}')
    def snap(name):
        if not out:return
        page.screenshot(path=str(out/(name+'.jpg')),quality=94,type='jpeg',timeout=40000)
    def look(name,yaw=-1.57,weather=1,x=0,z=0):
        report=js(f"""
        Object.assign(g.player,{{x:{x},z:{z},yaw:{yaw},y:.061}})
        g.cam.yaw={yaw};g.cam.pitch=-.08;g.noHud=true;g.ui.notes.replaceChildren()
        g.climate.change('climate',{weather})
        g.update(.025);g.t+=.22;g.draw(.03);g.ui.tick()
        return [v?.renders,v?.frame.y,stage.shared.frost.value,g.world.g.group.visible,g.room.g.group.visible,
                g.space.free(g.player,.29),v?.cam.position.toArray()]
        """)
        print(name,report,flush=True)
        assert report[2:6]==[0,False,True,True],report
        assert not errors,errors[:2]
        snap(name)
        return report
    try:
        page.goto((root/'index.html').resolve().as_uri()+'?qa&campus=0',timeout=170000)
        page.wait_for_function("window.dev?.game?.frame>4||document.querySelector('#loader .error')",timeout=150000)
        page.wait_for_function("Number(getComputedStyle(document.getElementById('loader')).opacity)<.05")
        js("""dev.freeze=true
          g.climate.change('light',0)
          g.goRoom(g.world.g.doors.find(d=>d.roomPlan==='07A'&&d.side==='south'))
          g.update(.03);g.draw(.04)""")
        assert js('return r.floor')==1
        if every:
            checked=set()
            live=0
            for level,expected in enumerate([6,14,13,15,15],1):
                result=js(f"""
                  if(r.floor!=={level})g.changeFloor({level},r.g.stations.find(q=>q.kind==='stairs'))
                  const numbers=g.room.g.stations.filter(q=>q.kind==='classroom').map(q=>q.number)
                  const results=[]
                  for(const n of numbers){{
                    const door=g.room.g.stations.find(q=>q.kind==='classroom'&&q.number===n)
                    g.nextRoom(door)
                    const space=g.space, S=g.room.g.stations, view=g.room.g.classView
                    const open=space.free(g.player,.32)
                    const writes=S.filter(q=>q.kind==='write')
                    const curtain=S.find(q=>q.kind==='windowDrape')
                    const clear=q=>space.free(q,.29)
                    const ok=writes.length===2&&writes.every(clear)&&clear(curtain)
                    const xy=view&&view.frame
                    const course=xy?Math.sign(Math.cos(xy.angle)):0
                    const aligned=door.opening?course===door.opening.side:!view
                    const live=!!view
                    let disposed=0
                    if(view)view.rt.addEventListener('dispose',()=>disposed++)
                    g.leaveRoom()
                    const back=g.room.floor==={level}&&g.space.free(g.player,.29)&&disposed===Number(live)
                    results.push([n,open,ok,aligned,back,live])
                  }}
                  return results""")
                assert len(result)==expected,result
                for n,open_,ok,aligned,back,view in result:
                    assert open_ and ok and aligned and back and n not in checked,(n,open_,ok,aligned,back)
                    checked.add(n)
                    live+=int(view)
            print('walkthrough',len(checked),'live',live,'diffuse',len(checked)-live)
            assert len(checked)==63 and live==58
        for n in [1016,2026,2024,2011,3028,4017,5019,5032]:
            level=n//1000
            result=js(f"""
              if(r.floor!=={level})g.changeFloor({level},r.g.stations.find(q=>q.kind==='stairs'))
              const door=g.room.g.stations.find(q=>q.number==={n})
              if(!door)return null
              g.nextRoom(door)
              g.noHud=true;g.update(.016);g.draw(.04);g.ui.tick()
              return [g.room.parent?.number,g.space.free(g.player,.29),g.room.g.stations.map(q=>q.kind)]""")
            assert result and result[0]==n and result[1],result
            assert 'windowDrape' in result[2] and 'write' in result[2] and 'quiz' in result[2]
            if n==2026:snap('entrance')
            res=look(str(n))
            if n!=5032:
                assert res[0]>0 and res[1]>0,res
                if n==5019:
                    coverage=js("""const w=v.rt.width,h=v.rt.height,buf=new Uint8Array(w*h*4)
                    stage.renderer.readRenderTargetPixels(v.rt,0,0,w,h,buf)
                    let black=0
                    for(let i=0;i<buf.length;i+=4)if(buf[i]+buf[i+1]+buf[i+2]<3)black++
                    return [black/(w*h),v.cam.far>=stage.dome.geometry.parameters.radius]""")
                    assert coverage[0]<.007 and coverage[1],coverage
                if n==2026:
                    look('angle',-1.16,1,0,1.29)
                    # The left aisle is clear of the row of desks in 2026.
                    aisle=js('return -r.g.plan.bounds.w*.5+.35')
                    look('sash',-1.18,1,aisle,1.38)
                    look('rear',-.94,1,.52,2.92)
                    second=look('winter',-1.53,4,0,.4)
                    assert second[0]>res[0] and second[-1]!=res[-1]
                    assert js("return dev.g.materials.bloom.map!==stage.canopies.get('bloom')")
                    assert js("""const a=r.g.stations.find(q=>q.kind==='windowDrape')
                    Object.assign(g.player,{x:a.x,z:a.z})
                    return g.space.free(g.player,.29)&&g.context()?.station===a""")
                    page.keyboard.press('e')
                    js("for(let i=0;i<14;i++){g.t+=.08;g.draw(.08)}")
                    assert js("return v.closed&&r.g.drapeLight.value===0")
                    closed=js("return v.renders")
                    js("g.t+=.5;g.draw(.03)")
                    assert js("return v.renders") == closed
                    snap('curtain')
                    page.keyboard.press('e')
                    js("for(let i=0;i<14;i++){g.t+=.08;g.draw(.08)}")
                    assert js("return !v.closed&&v.renders>0&&r.g.drapeLight.value===1")
                    look('desk',0,1,0,2.53)
                    js("g.noHud=false;g.ui.tick()")
                    for action,panel in [('quiz','lesson'),('write','board')]:
                        result=js(f"""const a=r.g.stations.find(q=>q.kind==='{action}')
                        Object.assign(g.player,{{x:a.x,z:a.z+.1}})
                        g.action();return g.panel""")
                        assert result==panel,(action,result)
                        if action=='quiz':
                            assert page.locator('.lessonCard .answers button').count()==3
                            page.locator('.lessonCard .answers button').first.click()
                            assert page.locator('.answers .good').count()==1
                        js("ui.close()")
            else:assert res[0] is None
            js("""g.noHud=false;g.ui.tick();dev.disposedViews=0
                  if(v)v.rt.addEventListener('dispose',()=>dev.disposedViews++)""")
            page.keyboard.press('Backspace')
            assert js('return dev.disposedViews')==int(n!=5032)
            assert js('return r.floor')==level
            assert js('return g.space.free(g.player,.29)')
        page.keyboard.press('Backspace')
        js("g.update(.03);g.draw(.02);g.ui.tick()")
        assert js('return !r&&g.world.g.group.visible&&g.world.moving.visible')
        # The user guide describes the prompts, not just the room loader.
        # Set initial standing points, then use real key or touch events.
        def interact(label):
            text=js("g.noHud=false;g.ui.tick();return g.context()?.text")
            assert label in (text or ''),(label,text)
            if phone:page.locator('#touchPrompt [data-pad=KeyE]').first.tap()
            else:page.keyboard.press('e')
        def station(condition):
            assert js("""const q=r.g.stations.find(q=>CONDITION)
                const place=g.space.place(q,.36)
                Object.assign(g.player,{x:place.x,z:place.z,y:g.space.floor(place.x,place.z)})
                g.update(.02);g.draw(.02)
                return g.context()?.station===q&&g.space.free(g.player,.29)
            """.replace('CONDITION',condition)),condition
        js("""const southDoor=g.world.g.doors.find(d=>d.roomPlan==='07A'&&d.side==='south')
          g.teleport(southDoor);g.update(.02);g.draw(.02)""")
        interact('7A')
        assert js('return r?.floor')==1
        station("q.kind==='stairs'&&q.key==='m'")
        interact('选择楼层')
        assert page.locator('.levelList button').count()==5
        if phone:page.locator('[data-do="floor:2"]').tap()
        else:page.keyboard.press('2')
        assert js('return r.floor')==2
        station("q.kind==='classroom'&&q.number===2026")
        interact('2026')
        assert js('return r.parent.number')==2026
        station("q.kind==='windowDrape'")
        interact('拉上窗帘')
        assert js("for(let i=0;i<15;i++){g.t+=.08;g.draw(.08)}return v.closed")
        interact('拉开窗帘')
        assert js("for(let i=0;i<15;i++){g.t+=.08;g.draw(.08)}return !v.closed")
        if phone:page.locator('#touchActions [data-pad=Backspace]').tap()
        else:page.keyboard.press('Backspace')
        assert js('return r.floor')==2
        print('PASS 7A south door, stair menu, floor 2, room 2026, curtains, back to hall',
              'touch' if phone else 'keyboard',flush=True)
        assert not errors,errors[:3]
        print('PASS',w,h,'north/south/return, live winter, west fallback, curtains, quiz and board')
    except Exception:
        print('errors',errors[:3])
        try:
            print(js("return [g.panel,r?.floor,r?.parent,g.context()?.label,g.player.x,g.player.z]"))
            snap('failure')
        except Exception:pass
        raise
    finally:context.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--screens',type=Path)
    ap.add_argument('--every',action='store_true',help='walk into all 63 classrooms')
    ap.add_argument('--mobile',action='store_true')
    args=ap.parse_args()
    if args.screens:args.screens.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=ARGS)
        try:run(b,args.root,args.mobile,args.screens,args.every)
        finally:b.close()
