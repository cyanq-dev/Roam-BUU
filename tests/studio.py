"""Exercise the live wardrobe and local-only portrait using generated test pixels."""
from pathlib import Path
from base64 import b64decode
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright
from duo import ARGS,QA,ROOT,js,shot,wait

def pick(p,key):
    p.locator('[data-fit="'+key+'"]').click()

def slider(p,key,n):
    p.locator('[data-slider="'+key+'"]').evaluate("(el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))}",n)

def fixture(p):
    return b64decode(p.evaluate("""()=>{
      const c=document.createElement('canvas')
      c.width=460;c.height=540
      const t=c.getContext('2d')
      t.fillStyle='#dfa978';t.fillRect(0,0,460,540)
      t.fillStyle='#bb6251';t.beginPath();t.arc(230,293,71,.43,Math.PI-.43);t.fill()
      for(const x of [152,308]){
         t.fillStyle='#563f3c';t.beginPath();t.arc(x,208,19,0,2*Math.PI);t.fill()
         t.fillStyle='#ffebe3';t.beginPath();t.arc(x+7,200,6,0,2*Math.PI);t.fill()
         t.fillStyle='#a85559';t.fillRect(x-29,152,60,10)
      }
      return c.toDataURL().split(',')[1]
    }"""))

def check_photo(p):
    pick(p,'tab:4')
    field=p.locator('#studioFile')
    field.set_input_files({'name':'invalid.png','mimeType':'image/png','buffer':b'bad image'})
    p.wait_for_function("document.getElementById('fitAlert').textContent.includes('16 MB')")
    field.set_input_files({'name':'test-pattern.png','mimeType':'image/png','buffer':fixture(p)})
    p.wait_for_selector('#faceCrop')
    for name,k in [('zoom',129),('x',8),('y',-4),('roll',-4)]:
        slider(p,name,k)
    wait(p,"dev.ui.fitting.model?.getObjectByName('localPortrait')?.userData?.ready")
    shot(p,'crop-test')
    pick(p,'save')
    wait(p,"!g.panel&&g.hero.head.getObjectByName('localPortrait')?.userData.ready")
    assert js(p,"return g.portrait.startsWith('data:image/jpeg;base64,')&&g.portrait.length===localStorage.getItem('roam-buu-face-1').length&&!JSON.stringify(g.book.passport()).includes('data:image')")
    assert js(p,"const v=g.hero.head.getObjectByName('localPortrait');return v.geometry.attributes.position.count>1200&&v.material.map.image.getContext('2d').getImageData(150,180,1,1).data[3]>200")
    print('local crop, texture, portrait-free passport passed',flush=True)

def wardrobe(p,mobile=False):
    p.locator('#openFit').click()
    p.wait_for_selector('#fitPreview')
    assert p.locator('[data-slider]').count()==9
    for k,n in [('width',7),('jaw',-6),('gap',5),('brow',-8),('mouth',3),('smile',6)]:
        slider(p,k,n)
    pick(p,'skin:1')
    pick(p,'iris:3')
    shot(p,'face'+('-m' if mobile else ''))
    pick(p,'tab:1')
    pick(p,'cut:3');pick(p,'hair:4');pick(p,'glasses:1');pick(p,'cap:3')
    pick(p,'tab:2');pick(p,'preset:1')
    pick(p,'shirt:11');pick(p,'pants:2');pick(p,'shoe:5')
    shot(p,'dress'+('-m' if mobile else ''))
    pick(p,'tab:3')
    for i,kit in enumerate([3,2,1]):
        pick(p,'ride:'+str(i))
        for j in [0,1,2,3]:pick(p,'kit:'+str(j))
        pick(p,'kit:'+str(kit));pick(p,'wrap:'+str(2-i))
        pick(p,'paint:'+str(7+i))
        shot(p,'car'+str(i)+('-m' if mobile else ''))
    p.locator('.fitShelf summary').click()
    pick(p,'store:0')
    pick(p,'kit:2')
    pick(p,'store:0')
    assert p.locator('[data-fit="store:0"]').text_content()=='确认覆盖'
    pick(p,'load:0')
    pick(p,'tab:0')
    check_photo(p)
    t=js(p,'return g.style')
    assert [t[k] for k in ['skin','iris','shirt','pants','shoe','bag','jaw','gap','brow','smile']]==[1,3,11,2,5,2,-6,5,-8,6]
    assert [t[k]['kit'] for k in ['bicycle','scooter','car']]==[3,2,1]
    p.reload()
    wait(p,"g.active&&g.hero.head.getObjectByName('localPortrait')?.userData.ready",53000)
    assert js(p,'return g.style')==t
    p.keyboard.press('F3')
    pick(p,'reset')
    pick(p,'tab:2')
    pick(p,'shirt:5')
    p.locator('.fitShelf summary').click()
    pick(p,'store:1')
    pick(p,'load:0')
    assert js(p,"const looks=JSON.parse(localStorage.getItem('roam-buu-closet-1'));return looks[0].shirt===11&&looks[1].shirt===5&&!JSON.stringify(looks).includes('data:image')")
    assert p.locator('[data-fit="shirt:11"]').get_attribute('aria-pressed')=='true'
    p.keyboard.press('Escape')
    wait(p,"!g.panel")
    assert js(p,'return g.style')==t
    p.keyboard.press('F3')
    pick(p,'tab:4');pick(p,'remove');pick(p,'save')
    assert js(p,"return !g.portrait&&!g.hero.head.getObjectByName('localPortrait')&&!localStorage.getItem('roam-buu-face-1')")
    for i,mode in enumerate(['bicycle','scooter','car']):
        js(p,"g.startSport({kind:'track',mode:'"+mode+"'})")
        wait(p,"s&&g.player.ride?.type==='"+mode+"'")
        assert js(p,'return JSON.parse(g.player.ride.paint)')==t[mode]
        js(p,"g.cancelActivity()")
    print('saved / cancelled / reloaded / cleared, 12 vehicles applied, touch='+str(mobile),flush=True)

def run(path,mobile):
    QA.mkdir(exist_ok=True)
    errors=[]
    with sync_playwright() as pw:
        engine=pw.chromium.launch(channel='chrome',headless=True,args=ARGS)
        p=engine.new_page(viewport={'width':740 if mobile else 1366,'height':360 if mobile else 768},is_mobile=mobile,has_touch=mobile,offline=True)
        p.set_default_timeout(13000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:errors.append('unexpected outgoing request') if r.url.startswith(('https:','http:')) else None)
        p.goto(path.resolve().as_uri()+'?qa',timeout=58000)
        wait(p,'g.active&&g.frame>4',51000)
        try:wardrobe(p,mobile)
        except Exception:
            print(errors[:3],flush=True)
            shot(p,'studio-error')
            raise
        assert not errors,errors[:3]
        engine.close()

if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--html',type=Path,default=ROOT/'index.html')
    parser.add_argument('--mobile',action='store_true')
    a=parser.parse_args()
    run(a.html,a.mobile)
