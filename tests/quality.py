"""Warm switching in an isolated browser; the quality buttons must remain in view."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,time
root=Path(__file__).resolve().parents[1]
out=root/'.qa'
out.mkdir(exist_ok=True)
parser=argparse.ArgumentParser()
parser.add_argument('--channel',default='chrome')
parser.add_argument('--html',type=Path,default=root/'index.html')
args=parser.parse_args()
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=args.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    p=b.new_page(offline=True,viewport={'width':1440,'height':900})
    p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(e.stack[:350]))
    p.on('request',lambda r:errors.append(r.url[:125]) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
    p.goto(args.html.resolve().as_uri()+'?qa')
    p.wait_for_function('window.framesDrawn>10',timeout=80000)
    p.set_default_timeout(12000)
    p.keyboard.press('h')
    delay=[]
    for i,(width,height) in enumerate([(1440,900),(1280,720),(1024,640),(1366,768)]):
        p.set_viewport_size({'width':width,'height':height})
        p.wait_for_timeout(280)
        assert p.evaluate("""()=>{
          const buttons=[...document.querySelectorAll('.prefs .controls button,.prefs .segments button,.prefs .guide .actions button,.prefs [data-do="studio"]')]
          const fits=el=>el.scrollWidth<=el.clientWidth+1
          const keyboard=[...document.querySelectorAll('.helpGrid kbd')]
          return buttons.length>=22 && keyboard.length>30 && keyboard.every(fits) && buttons.every(el=>{
            let r=el.getBoundingClientRect(),c=document.querySelector('#content').getBoundingClientRect()
            return fits(el)&&r.x>=0&&r.right<innerWidth&&r.top>0&&r.bottom<=c.bottom&&r.bottom<=innerHeight&&
              el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
          })
        }"""),(width,height)
        p.screenshot(path=str(out/f'quality_{width}_{args.channel}.jpg'),quality=90)
        for level in ([0,1,2] if not i else [0,2]):
            start=time.monotonic()
            p.locator('[data-do="quality:'+str(level)+'"]').click()
            p.wait_for_function('level=>dev.stage.level===level',arg=level)
            p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
            p.locator('[data-do="mini"]').click()
            t=round(time.monotonic()-start,2);delay.append(t)
            print(width,height,level,t,flush=True)
        if not i:p.locator('[data-do="mini"]').click()
        assert p.evaluate('dev.game.settings.minimap')
    p.keyboard.press('Escape')
    p.wait_for_function('dev.game.active')
    print('PASS',args.channel,'worst switch + two frames + second button',max(delay),'s')
    b.close()
    assert not errors,errors
