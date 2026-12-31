"""Offline Chrome: enter a car, steer without Shift, link opposite turns,
coast, save the campus record, and check a dry road after the snow."""
import argparse
from pathlib import Path
from duo import ROOT, ARGS, sync_playwright

def run(browser,root,images,mobile):
    ctx=browser.new_context(offline=True,is_mobile=mobile,has_touch=mobile,
          viewport=({'width':844,'height':390} if mobile else {'width':1280,'height':720}))
    page=ctx.new_page()
    page.set_default_timeout(80000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:360]))
    page.on('console',lambda msg:errors.append(msg.text[:400]) if msg.type=='error' else None)
    def runjs(source):
        return page.evaluate("""()=>{const {game:g,p,stage}=dev, k=g.world.skids,
         v=g.player.ride, c=k.chain, track=p.sports.find(x=>x.kind==='track'),
         menu=document.getElementById('snowDrift'), key=p.id+':snowDrift';
         """+source+"}")
    def snap(name):
        if images:page.screenshot(path=str(images/(name+'.jpg')),quality=93,type='jpeg')
    def reset(season):
        runjs(f"""g.climate.change('climate',{season});g.climate.change('light',0)
            Object.assign(v,{{x:track.x-11,z:track.z+33,speed:13,yaw:0,slip:0,steer:0,contact:null}})
            g.cam.yaw=0;g.cam.pitch=.21;g.update(1/60)
            c.clear()""")
    def step(count):
        report=runjs(f"""
          for(let i=0;i<{count};i++)g.update(1/60)
          g.draw(.03);g.ui.tick()
          return {{angle:v.slip,speed:v.speed,best:g.catalog.records[key]||0,
            saved:JSON.parse(localStorage.getItem('buu-open-campus-v1')).records[key]||0,
            title:menu.hidden?'':menu.innerText,points:c.points,m:c.mult,result:c.summary,
            smoke:k.powder?.mesh.count||0,trail:k.mesh?.count||0,contact:v.contact?.tag||null}}
          """)
        print(count,report,flush=True)
        assert not errors,errors[:2]
        return report
    try:
        page.goto((root/'index.html').resolve().as_uri()+'?qa&campus=0',timeout=170000)
        page.wait_for_function('window.dev?.game.active&&dev.game.frame>4',timeout=150000)
        runjs("""dev.freeze=true
          g.teleport(g.parkingSpot(g.world.cars.find(v=>v.type==='car')))""")
        page.keyboard.press('f')
        assert runjs("return v?.type==='car'")
        reset(4)
        for a in ['w','d']:page.keyboard.down(a)
        a=step(47)
        snap('corner')
        assert abs(a['angle'])>.21 and a['points']>10 and '雪地漂移' in a['title'],a
        assert a['smoke']>0 and a['trail']>0 and not a['contact']
        assert runjs("""g.ui.toast('TEST','info')
          const note=g.ui.notes.getBoundingClientRect(),bar=menu.getBoundingClientRect()
          g.ui.notes.replaceChildren()
          return note.top>bar.bottom""")
        page.keyboard.up('d')
        page.keyboard.down('a')
        b=step(58)
        snap('chain')
        assert a['angle']*b['angle']<0 and b['points']>a['points'] and b['m']==2,b
        for key in ['w','a']:page.keyboard.up(key)
        d=step(116)
        snap('record')
        assert d['result']['mult']==2 and d['saved']==d['best']>=int(b['points']) and '新纪录' in d['title'],d
        assert abs(d['angle'])<.012 and d['smoke']==0
        assert runjs('return JSON.parse(g.book.backup()).records[key]')==d['best']
        reset(1)
        page.keyboard.down('w')
        page.keyboard.down('d')
        dry=step(47)
        assert abs(dry['angle'])<.08 and not dry['title'] and dry['best']==d['saved'],dry
        assert not dry['points'] and not dry['smoke']
        for key in ['w','d']:page.keyboard.up(key)
        assert not errors,errors
        print('PASS automatic slip, x2 chain, tyre tracks, powder, saved best and dry road')
    finally:ctx.close()

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--root',type=Path,default=ROOT)
    p.add_argument('--screens',type=Path)
    p.add_argument('--mobile',action='store_true')
    args=p.parse_args()
    if args.screens:args.screens.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=ARGS)
        try:run(browser,args.root,args.screens,args.mobile)
        finally:browser.close()
