"""Check the hosted invitation entry entirely offline, including a broken transfer."""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
import re
from playwright.sync_api import sync_playwright
from duo import ARGS,ROOT,QA

SITE='https://cyanq-dev.github.io/Roam-BUU/'
TICKET='BUU2L.relay-test-qa.lab.'+'Q'*32

def check(site,webkit=False,pictures=False):
    QA.mkdir(exist_ok=True)
    context_name='webkit' if webkit else 'chrome'
    attempts=Counter()
    errors=[]
    requests=[]
    with sync_playwright() as pw:
        browser=pw.webkit.launch(headless=True) if webkit else pw.chromium.launch(channel='chrome',headless=True,args=ARGS)
        p=browser.new_page(viewport={'width':390,'height':844} if webkit else {'width':1280,'height':720},has_touch=webkit,is_mobile=webkit,service_workers='block')
        p.set_default_timeout(94000)
        if not webkit:
            p.add_init_script("""(()=>{
               const proto=WebGL2RenderingContext.prototype
               const original=proto.getShaderPrecisionFormat
               proto.getShaderPrecisionFormat=function(...args){
                  if(this.canvas?.id==='scene'&&!window.qaLostOnce){
                     window.qaLostOnce=true
                     return null
                  }
                  return original.apply(this,args)
               }
            })()""")
        p.on('pageerror',lambda e:errors.append(e.name))
        p.on('console',lambda m:errors.append('WebGL') if re.search('GL_INVALID|INVALID_OPERATION|GL_OUT_OF_MEMORY',m.text) else None)
        def route(r):
            url=r.request.url
            if 'BUU2' in url or 'BUU2' in str(r.request.headers):
                errors.append('invitation sent to network')
                r.abort()
                return
            if url.startswith('blob:https://cyanq-dev.github.io/') or url.startswith('data:'):
                r.continue_()
                return
            if not url.startswith(SITE):
                errors.append('unexpected request '+urlsplit(url).scheme+' '+r.request.resource_type)
                r.abort()
                return
            name=urlsplit(url[len(SITE):]).path
            requests.append(name)
            attempts[name]+=1
            n=attempts[name]
            if name=='join.html':
                r.fulfill(content_type='text/html; charset=utf-8',body=(site/name).read_bytes())
                return
            if re.fullmatch(r'play/core-[0-5]\.txt',name):
                data=(site/name).read_bytes()
                if name=='play/core-3.txt' and n<=3:
                    # Same byte count, invalid executable data must never run.
                    data=bytes([data[0]^1])+data[1:]
                elif name=='play/core-0.txt' and n==1:
                    data=data[:1000]
                elif name=='play/core-4.txt' and n==1:
                    r.fulfill(status=503,body='unavailable')
                    return
                r.fulfill(content_type='text/plain; charset=utf-8',body=data)
                return
            if re.fullmatch(r'assets/[\w.-]+\.(?:jpg|hdr|webp)',name):
                if webkit and name.endswith('concrete_wall_004_diff_1k.jpg'):
                    r.fulfill(status=503,body='not available')
                else:r.fulfill(path=str(ROOT/name))
                return
            errors.append('unexpected path '+name)
            r.abort()
        p.route('**/*',route)
        p.goto(SITE+'join.html?qa#buu='+TICKET,wait_until='domcontentloaded')
        assert p.evaluate('!location.hash')
        p.wait_for_selector('#joinRetry:visible')
        assert not p.evaluate('!!window.dev')
        assert p.locator('#joinParts .verified').count()==5 and p.locator('#joinCopy').is_visible()
        assert not any(n.startswith('assets/') for n in requests)
        assert attempts['play/core-3.txt']==3
        def shot(kind):
            if pictures:p.screenshot(path=str(QA/('entry-'+context_name+'-'+kind+'.jpg')),quality=87)
        shot('retry')
        print(context_name,'incomplete, corrupt and unavailable blocks caught, correct blocks retained',flush=True)
        p.locator('#joinRetry').click()
        p.wait_for_function("""()=>document.querySelector('[data-room=joinRelay]') ||
           document.querySelector('#loader.failed') || document.querySelector('#joinRetry:not([hidden])')""")
        assert p.locator('[data-room=joinRelay]').is_visible(), (p.locator('#loadStatus').text_content(), errors, attempts)
        assert p.evaluate("!!window.dev?.game?.duo")
        if not webkit:assert p.evaluate("window.qaLostOnce===true")
        assert p.locator('#received').input_value()==TICKET
        assert p.evaluate('!location.hash && !window.buuJoin && !window.EMBEDDED')
        assert [attempts['play/core-%d.txt'%n] for n in range(6)]==[2,1,1,4,2,1]
        assert p.evaluate("!JSON.stringify(localStorage).includes('BUU2') && !JSON.stringify(sessionStorage).includes('BUU2')")
        print('recovery and private invitation restored without a room request',flush=True)
        p.wait_for_function("""mobile=>{
          const m=dev.stage.maps
          return Object.keys(m).length===9 && Object.keys(m).every(k=>m[k].image.width===(
             k==='sunflowers_puresky'?(mobile?1024:2048):mobile&&k==='concrete_wall_004'?256:mobile?512:1024))
        }""",arg=webkit)
        p.locator('[data-room=back]').last.click()
        p.wait_for_function('dev.game.active&&window.framesDrawn>=2')
        p.wait_for_timeout(650)
        shot('campus')
        assert not errors,errors
        print('all expected maps upgraded, fallback retained if unavailable, WebGL OK',flush=True)
        browser.close()

if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--webkit',action='store_true')
    ap.add_argument('--pictures',action='store_true')
    a=ap.parse_args()
    check(a.root.resolve(),a.webkit,a.pictures)
