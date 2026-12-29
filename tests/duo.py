"""Two independent Chromium contexts. LAN verification binds to loopback only.
No STUN query, external signalling, personal photo, room identifier or clipboard is used.
"""
import argparse
from contextlib import contextmanager
from pathlib import Path
import subprocess
import time
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
QA=ROOT/'.qa'
ARGS=['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling',
      '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']

@contextmanager
def room(folder,rtc):
    if rtc:
        yield (folder/'index.html').resolve().as_uri()+'?qa'
        return
    proc=subprocess.Popen([str(folder/'手机试玩.exe'),'--verify-room'],creationflags=subprocess.CREATE_NO_WINDOW)
    prefix=folder/'.qa'/f'duo-{proc.pid}'
    try:
        for _ in range(180):
            if prefix.with_suffix('.png').is_file() and prefix.with_suffix('.png').stat().st_size>500:
                break
            assert proc.poll() is None,'room exited'
            time.sleep(.08)
        url=prefix.with_suffix('.txt').read_text(encoding='utf-8-sig')
        assert url.startswith('http://127.0.0.1:') and url.endswith('?duo=1')
        yield url
    finally:
        prefix.with_suffix('.stop').touch()
        proc.wait(timeout=12)

def act(p,name):
    p.locator('[data-room="'+name+'"]').last.click(timeout=7000)

def shot(p,name):
    p.wait_for_timeout(210)
    p.screenshot(path=str(QA/f'duo-{name}.jpg'),quality=87,scale='css')

def wait(p,test,t=12000):
    p.wait_for_function('()=>{const g=window.dev?.game,d=g?.duo,s=g?.sport;return !!(d&&('+test+'))}',timeout=t)

def js(p,src):
    return p.evaluate('()=>{const g=dev.game,d=g.duo,s=g.sport;'+src+'}')

def status(p):
    return js(p,"return [d.net.kind,d.host,d.net.ready,d.connected,g.panel,d.dialog,d.notice,g.plan.index,d.peer?.r,d.actor?.root.visible,d.net.pc?.connectionState,g.frame,d.match?.active,s?.kind,d.match?.paused]")

def rtc_link(a,b):
    a.keyboard.press('F2')
    shot(a,'invite')
    a.locator('#playerNick').fill('蓝队 A')
    act(a,'create')
    a.locator('#stunChoice').uncheck()
    act(a,'offer')
    a.wait_for_selector('#sendTicket',timeout=15000)
    offer=a.locator('#sendTicket').input_value()
    assert '#buu=BUU2A' in offer
    b.locator('#openFriends').click()
    shot(b,'mobile-invite')
    act(b,'accept')
    b.locator('#playerNick').fill('橙队 B')
    b.locator('#received').fill(offer)
    b.locator('#stunChoice').uncheck()
    act(b,'answer')
    b.wait_for_selector('#sendTicket',timeout=14000)
    answer=b.locator('#sendTicket').input_value()
    assert answer.startswith('BUU2B')
    a.locator('#received').fill(answer)
    act(a,'confirm')

@contextmanager
def play(folder,rtc=False,both_touch=False,webkit=False):
    errors=[]
    QA.mkdir(exist_ok=True)
    with room(folder,rtc) as url,sync_playwright() as pw:
        engine=pw.chromium.launch(channel='chrome',headless=True,args=ARGS)
        players=[]
        other=pw.webkit.launch(headless=True) if webkit else engine
        try:
            for idx in range(2):
                mobile=both_touch or idx==1
                size=(390,844) if both_touch and idx else (640,320) if both_touch else (812,375) if idx else (1280,720)
                ctx=(other if idx else engine).new_context(is_mobile=mobile,has_touch=mobile,viewport={'width':size[0],'height':size[1]},device_scale_factor=1)
                if both_touch:ctx.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
                p=ctx.new_page()
                players.append(p)
                p.set_default_timeout(22000 if webkit else 13000)
                p.on('pageerror',lambda e:errors.append(e.stack[:360]))
                p.on('console',lambda e:errors.append(e.text[:230]) if e.type=='error' and 'favicon' not in e.text else None)
                if not rtc:
                    p.add_init_script("if(location.protocol==='http:')history.replaceState(null,'',location.pathname+'?duo=1&qa')")
                p.goto(url,timeout=60000)
                p.wait_for_function('window.dev?.game?.duo&&window.framesDrawn>=1',timeout=110000 if webkit else 52000)
                if idx==0 and not rtc:
                    wait(p,"d.net.kind==='lan'&&d.host")
            a,b=players
            if rtc:
                rtc_link(a,b)
            for p in players:
                wait(p,"d.connected&&d.gotReady&&d.peer&&d.actor.root.visible&&!g.panel",23000)
            print(('RTC' if rtc else 'LAN'),'connected',status(a),status(b),flush=True)
            assert js(a,'return d.slot===0') and js(b,'return d.slot===1')
            if rtc:assert js(a,"return d.peerName==='橙队 B'") and js(b,"return d.peerName==='蓝队 A'")
            yield a,b
            assert not errors,errors[:2]
        except Exception:
            for i,p in enumerate(players):
                try:
                    print('DEBUG',i,status(p),flush=True)
                    shot(p,'error'+str(i))
                except Exception:pass
            for e in errors[:3]:print('PAGE ERROR',e)
            raise
        finally:
            if other is not engine:other.close()
            engine.close()

def smoke(a,b):
    shot(a,'field')
    shot(b,'mobile-field')
    js(a,"window.z0=g.player.z;window.x0=g.player.x;window.leak=false;const send=d.net.send.bind(d.net);d.net.send=(x,f)=>{if(JSON.stringify(x).includes('data:image'))window.leak=true;return send(x,f)}")
    a.keyboard.down('w')
    wait(a,"Math.hypot(g.player.x-window.x0,g.player.z-window.z0)>1")
    a.keyboard.up('w')
    a.wait_for_timeout(500)
    x,z=js(a,'return [g.player.x,g.player.z]')
    wait(b,f'Math.hypot(d.peer.x-({x}),d.peer.z-({z}))<.5')
    js(a,"g.dress({...g.style,shirt:8,bag:2,eyes:7,bicycle:{kit:3,paint:6,stripe:2}},'');g.summon('bicycle');g.key('KeyF')")
    wait(b,"d.peerStyle.shirt===8&&d.peerStyle.eyes===7&&d.actor.v?.type==='bicycle'")
    assert not js(a,'return window.leak')
    print('move / custom identity / ride visible',flush=True)
    b.locator('#partnerHUD').click()
    shot(b,'roster')
    act(b,'play')
    shot(b,'mobile-games')
    act(b,'game:air')
    act(a,'decline')
    wait(b,"d.dialog==='connected'&&!d.pending")
    act(b,'travel')
    act(b,'trip:1')
    act(a,'yes')
    for p in (a,b):wait(p,"g.plan.index===1&&!d.session&&!g.panel&&d.peer.r==='1'&&d.actor.root.visible",50000)
    print('invitation decline / travel passed',flush=True)
    a.keyboard.press('F2')
    act(a,'play')
    shot(a,'games')
    act(a,'game:air')
    act(b,'yes')
    for p in (a,b):wait(p,"d.playing&&s.kind==='air'")
    a.keyboard.press('Escape')
    wait(b,"d.match.paused")
    x=js(b,'return s.clock')
    b.wait_for_timeout(350)
    assert js(b,'return s.clock')==x
    act(a,'resume')
    wait(b,"!d.match.paused")
    js(a,"s.air.metres=6;s.air.side=4")
    wait(b,"s.second?.node.visible")
    shot(b,'air')
    js(a,"s.air.passed=10;s.air.score=900")
    js(b,"s.air.passed=10;s.air.score=400")
    for p in (a,b):wait(p,"d.dialog==='result'&&d.result.winner===0")
    shot(b,'result')
    act(b,'again')
    act(a,'yes')
    wait(b,'d.playing')
    b.locator('#partnerHUD').click()
    act(b,'leaveGame')
    for p in (a,b):wait(p,'!s&&!d.match&&d.connected&&g.active')
    print('shared pause / drone / results / replay / exit passed',flush=True)

def disconnect(a,b):
    a.keyboard.press('F2')
    act(a,'leave')
    for p in (a,b):wait(p,'!d.connected&&!d.actor&&!d.match&&!s&&g.active')
    print('clean return to solo passed',flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=ROOT)
    parser.add_argument('--rtc',action='store_true')
    args=parser.parse_args()
    with play(args.root.resolve(),args.rtc) as (a,b):
        smoke(a,b)
        disconnect(a,b)
