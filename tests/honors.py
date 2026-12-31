"""Offline, disposable-profile honours regression for the shipping build."""
import argparse
from pathlib import Path
from duo import ROOT, ARGS, sync_playwright

def run(browser,root,mobile=False,webkit=False):
    w,h=(390,844) if mobile else (1366,768)
    context=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,
                                is_mobile=mobile,has_touch=mobile,offline=True,accept_downloads=True)
    page=context.new_page()
    page.set_default_timeout(10500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:230]))
    page.on('request',lambda r:errors.append(r.url[:64]) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
    page.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    page.goto((root/'index.html').resolve().as_uri()+'?qa&campus=0',timeout=85000)
    ready="window.dev?.game?.active&&window.framesDrawn>3"
    page.wait_for_function(ready,timeout=130000)
    def js(expr):
        return page.evaluate('()=>{const {game:g,ui}=dev,a=g.honors,w=g.world,p=g.player,b=g.book;'+expr+'}')
    def hit(sel):
        target=page.locator(sel).first
        if mobile:target.tap()
        else:target.click()
    def act(name):hit('[data-do="award:'+name+'"]')
    def enter():
        if not mobile:page.keyboard.press('F1')
        elif page.locator('#openHonors').is_visible():hit('#openHonors')
        else:
            hit('#touchMore')
            hit('[data-do="hand:F1"]')
        page.wait_for_selector('#honorHall')
    def swipe_list():
        session=context.new_cdp_session(page)
        box=page.locator('#honorList').bounding_box()
        turned=js("return document.documentElement.classList.contains('turned')")
        def touch(kind,t):
            u,v=(.18+.64*t,.25) if turned else (.25,.82-.64*t)
            points=[] if kind=='End' else [{'id':0,'x':box['x']+u*box['width'],'y':box['y']+v*box['height']}]
            session.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':points})
        try:
            touch('Start',0)
            for i in range(1,10):
                touch('Move',i/9)
                page.wait_for_timeout(24)
            page.wait_for_timeout(125)
            touch('End',1)
            page.wait_for_timeout(270)
            assert js("return document.getElementById('honorList').scrollTop>54&&ui.hall.overlay.hidden"),(box,turned)
            act('tab-0')
            assert js("return document.getElementById('honorList').scrollTop===0")
        finally:
            session.detach()
    def check():
        assert js("""return g.panel==='honors'&&document.querySelectorAll('#honorList .honorItem').length===33
          &&document.querySelectorAll('.todayTask').length===3&&document.querySelectorAll('.honorTabs button').length===7
          &&[...document.querySelectorAll('.hallBody,.todayBox,.medalProfile,.honorTabs,.hallTop')].every(x=>x.scrollWidth<=x.clientWidth+1&&x.scrollHeight<=x.clientHeight+1)""")
    try:
        assert js("return a.medals===1&&a.value('sites')===1&&a.value('launch')===0")
        enter()
        check()
        if mobile and not webkit:swipe_list()
        act('item-launch')
        assert page.locator('[data-do="award:wear"]').is_disabled()
        assert page.locator('.honorRanks strong').all_text_contents()==['1','5','20','50','100']
        act('pin')
        if not mobile:
            page.keyboard.press('Tab')
            assert js("return document.activeElement.dataset.do==='award:pin'")
            page.keyboard.press('Escape')
            assert js("return document.activeElement.dataset.honor==='launch'")
            for size in (7,7,6,6,7):
                page.keyboard.press('ArrowRight')
                assert page.locator('.honorItem').count()==size
            page.keyboard.press('0')
        else:act('back')
        act('only')
        assert page.locator('.honorItem').count()==1
        act('only')
        act('close')
        assert js("return a.pin==='launch'&&document.getElementById('objective').classList.contains('honorTrack')")
        # Freeze only the clock. Actual driving, pedestrians, HUD and save paths still run.
        report=js("""dev.freeze=true
          const v=w.cars.find(c=>c.type==='car'&&!c.away),l=w.people.list.find(o=>!o.host&&!o.runner&&!o.impact&&!o.home)
          Object.assign(v,{x:g.plan.spawn.x,z:g.plan.spawn.z,yaw:0})
          g.mount(v)
          Object.assign(l,{x:v.x,z:v.z-2.355,impact:null,grace:0,energy:1})
          v.speed=11
          for(let i=0;i<7;i++)g.update(1/60)
          ui.tick()
          return [a.value('launch'),l.impact?.stage,!!v.contact,document.getElementById('honorNotice').textContent]""")
        assert report[0:2]==[1,'air'] and '起飞体验官' in report[3],report
        assert js("""g.offVehicle(true)
          for(let i=0;i<182;i++)g.update(1/60)
          g.reset();ui.tick()
          return a.value('launch')===1&&a.value('take')===0""")
        enter()
        act('item-launch')
        act('wear')
        assert js("return a.worn==='launch'")
        act('back')
        act('card')
        page.wait_for_selector('.honorPoster img')
        assert js("""const img=document.querySelector('.honorPoster img'),a1=document.querySelector('.honorPoster a')
            return img.naturalWidth===1440&&img.naturalHeight===840&&a1.href===img.src&&img.src.startsWith('data:image/png;base64,')""")
        if not mobile:
            with page.expect_download() as dl:hit('.honorPoster a')
            assert dl.value.suggested_filename.endswith('.png')
            assert dl.value.path().read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
        act('back')
        act('passport')
        assert js("return g.panel==='passport'&&!!document.querySelector('.passTools')")
        hit('#panels [data-do="honors"]')
        act('close')
        assert page.locator('.wornTitle').inner_text()=='起飞体验官'
        print('PASS real car contact, grounded recovery, award, focus, tracking, title and PNG',flush=True)
        # Use test-only aggregate counters, leaving the album, room and personal settings untouched.
        stats=js("""g.book.data.wish={text:'TEST_PRIVATE',color:0}
            a.add('launch',199)
            const packet=b.backup(),out=JSON.parse(packet)
            if(out.honors.counts.launch!==200||/worn|pin"|TEST_PRIVATE|settings|recent|positions|room/.test(packet))throw Error('non-progress data')
            if(b.merge(packet)!==0||b.merge(packet)!==0)throw Error('non-idempotent merge')
            return [a.medals,a.value('launch')]""")
        assert stats[1]==200 and stats[0]>=6
        page.reload(timeout=85000)
        page.wait_for_function(ready,timeout=130000)
        assert js("return a.value('launch')===200&&a.worn==='launch'&&a.pin==='launch'&&a.notices.length===0")
        assert page.locator('.wornTitle').inner_text()=='联大航空队长'
        enter()
        assert '2★' in page.locator('.profileContent').inner_text()
        act('item-launch')
        assert '100 人次' in page.locator('.honorTarget').inner_text()
        act('go')
        assert js("return g.panel==='map'&&Number.isInteger(ui.map.sel.parked)")
        js('ui.close()')
        enter()
        act('pinDay')
        act('close')
        assert js("return a.pin==='today'&&document.querySelector('#objective').textContent.includes(a.goals[0].label)")
        for i in range(3):
            js("""const t=a.goals[a.next]
                if(t.finish)a.round(t.id==='race'?'track':t.id)
                else if(t.id==='photos')a.add(t.id)
                else if(['air','lights','baskets'].includes(t.id))a.round(t.id==='baskets'?'hoops':t.id,{points:t.limit})
                else for(let k=0;k<t.limit;k++)a.metres(t.id,1)
                ui.tick()""")
        assert js("return a.value('days')===1&&a.complete&&a.progress===3")
        if mobile:
            for width,height in [(844,390),(740,360),(705,390),(568,320),(640,280)]:
                page.set_viewport_size({'width':width,'height':height})
                page.wait_for_function("""([w,h])=>{const r=document.documentElement.style
                  return r.getPropertyValue('--game-w')===w+'px'&&r.getPropertyValue('--game-h')===h+'px'}""",
                                       arg=[width,height])
                # Include landscape phone cutouts without relying on a particular font width.
                for inset in (47,0):
                    assert js("""const rect=id=>document.getElementById(id).getBoundingClientRect()
                      const style=document.querySelector('#playRoot').style
                      for(const s of ['--sl','--sr']){
                        if(INSET)style.setProperty(s, 'INSETpx')
                        else style.removeProperty(s)
                      }
                      return rect('location').right+4<=rect('toolbar').left&&
                             rect('mapbtn').right+4<=rect('toolbar').left&&
                             rect('toolbar').right<=innerWidth-INSET&&rect('toolbar').width>100
                    """.replace('INSET',str(inset))),(width,height,inset)
                enter()
                check()
                if width==844 and not webkit:swipe_list()
                act('item-launch')
                assert js("""const box=document.querySelector('.honorDialog'),foot=box.querySelector('.honorFoot')
                  return foot.getBoundingClientRect().bottom<=box.getBoundingClientRect().bottom+1"""),(width,height)
                act('back')
                act('close')
        if not mobile:
            verify_routes(page)
        assert not errors,errors[:3]
        print('PASS save/reload, two stars, private passport merge, daily completion, car locator, compact/turned controls',flush=True)
    finally:
        context.close()

def verify_routes(page):
    # Work through every actual shortcut. Never create a public room.
    page.evaluate("""()=>{dev.game.honors.select('pin','');dev.game.reset()}""")
    outcome=page.evaluate("""()=>{
        const {game:g,ui}=dev,h=ui.hall,out={}
        const click=name=>{
           const target=document.querySelector('#honorHall [data-do="award:'+name+'"]')
           if(!target)throw Error('missing '+name)
           target.click()
        }
        const all=['logger','plant','grove','launch','drive','drift','repair','take','sites','walk','stamps','jobs','shards','stars',
          'race','bikeWin','goals','badminton','chase','hide','derby','spar','flag','strikes','days','air','lights','pillion','duo','photos','ride','baskets']
        for(const id of all){
           h.open();click('item-'+id);click('go')
           let where=g.panel||'roam'
           if(g.panel==='sports')where=ui.eventPick.kind+(id==='bikeWin'?':'+ui.eventPick.mode+':'+ui.eventPick.difficulty:'')
           if(g.panel==='freeGames')where=ui.freePick
           if(g.panel==='challenges'&&id!=='stars')where=ui.kindPicked
           if(g.panel==='map'){
              const s=ui.map.sel
              if(Number.isInteger(s?.parked))where='car'
              else if(s?.pickup!=null)where='driver'
              else if(g.plan.stops.includes(s)&&!g.catalog.stamps[s.id])where='stamp'
           }
           if(g.hoops){where='hoops';g.stopHoops()}
           if(g.inPhoto){where=g.grove?'grove':'photo';g.stopPhoto()}
           if(id==='shards'&&g.guide?.type==='shard'){where='shard';g.cancelActivity()}
           if(id==='ride'&&g.world.called?.v?.type==='bicycle')where='summoned'
           out[id]=where
           if(g.panel)ui.close()
        }
        return out
    }""")
    expected=dict(logger='car',plant='honors',grove='grove',launch='car',drive='car',drift='car',repair='car',take='driver',sites='campus',
        walk='roam',stamps='stamp',jobs='missions',shards='shard',stars='challenges',race='track',
        bikeWin='track:bicycle:duel',goals='shootout',badminton='badminton',chase='chase',hide='hide',
        derby='derby',spar='spar',flag='flag',strikes='skills',days='honors',air='air',lights='lights',
        pillion='friends',duo='friends',photos='photo',ride='summoned',baskets='hoops')
    assert outcome==expected,{k:(v,outcome.get(k)) for k,v in expected.items() if outcome.get(k)!=v}
    page.evaluate("""()=>{dev.ui.hall.open();dev.ui.hall.act('item-robot');dev.ui.hall.act('go')}""")
    page.wait_for_function("dev.game.plan.index===5&&dev.game.panel==='robotSetup'&&dev.game.room?.g.match",timeout=60000)
    print('PASS all 33 shortcuts including actual travel to Gongti 6F',flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--mobile',action='store_true')
    ap.add_argument('--webkit',action='store_true')
    opt=ap.parse_args()
    with sync_playwright() as pw:
        browser=pw.webkit.launch() if opt.webkit else pw.chromium.launch(channel='chrome',args=ARGS)
        try:run(browser,opt.root,opt.mobile,opt.webkit)
        finally:browser.close()
