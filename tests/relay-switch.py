"""Two game pages, a private in-browser replacement for the relay,
and an actual local WebRTC data channel. No public STUN / tunnel requests.
"""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright
from duo import ROOT, ARGS, js, wait, act

BRIDGE=r"""
(()=>{
 const lane=new BroadcastChannel('roam-qa-switch')
 window.qaRTC=0
 const NativeRTC=window.RTCPeerConnection
 window.RTCPeerConnection=class extends NativeRTC {
    constructor(){
       if(window.denyRTC)throw Error('direct path unavailable')
       super({iceServers:[]})
       qaRTC++
    }
 }
 const host=location.search.includes('first')
 window.WebSocket=class{
    constructor(url,protocol){
       if(url!=='wss://relay-test-qa.lab.lhr.life/roam-buu/pair'||!protocol.startsWith('roam.'))throw Error('unexpected endpoint')
       this.readyState=1;this.bufferedAmount=0;this.protocol=protocol
       if(window.faults>0){
          window.faults--
          this.close=()=>{this.readyState=3}
          queueMicrotask(()=>this.onerror?.({}))
          return
       }
       const post=data=>this.onmessage?.({data})
       lane.onmessage=e=>{
          if(e.data==='#B'){
             lane.postMessage('#GO')
             post('#GO')
          }else post(e.data)
       }
       queueMicrotask(()=>{
          post(host?'#A':'#B')
          if(!host)lane.postMessage('#B')
       })
    }
    send(data){if(this.readyState===1)lane.postMessage(data)}
    close(){this.readyState=3;lane.postMessage('#LEFT');lane.close()}
 }
})()
"""
def verify(file):
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=ARGS)
        ctx=browser.new_context(has_touch=True,service_workers='block')
        ctx.add_init_script(BRIDGE)
        pages=[]
        for i in range(2):
            p=ctx.new_page()
            p.set_default_timeout(39000)
            p.set_viewport_size({'width':812,'height':375} if i else {'width':1234,'height':675})
            p.on('pageerror',lambda e:errors.append(e.name))
            url='https://cyanq-dev.github.io/Roam-BUU/?qa&'+('second' if i else 'first')
            p.route('**/*',lambda r:r.fulfill(content_type='text/html; charset=utf-8',body=file.read_bytes()) if r.request.url==url else r.abort())
            p.goto(url+'#buu=BUU2L.relay-test-qa.lab.'+'Q'*32,wait_until='domcontentloaded')
            p.wait_for_selector('[data-room=joinRelay]',timeout=87000)
            assert p.evaluate("!location.hash")
            if i:p.evaluate('window.faults=3')
            act(p,'joinRelay')
            if i:
                wait(p,"d.dialog==='recover'&&!d.net.kind&&faults===0",16000)
                assert p.evaluate("!location.hash&&!JSON.stringify(localStorage).includes('Q'.repeat(32))&&!document.body.innerText.includes('Q'.repeat(32))")
                act(p,'retryRelay')
                print('Two bounded retries, one-tap same room, no invitation stored or displayed')
            wait(p,"d.net.kind==='relay'&&(d.dialog==='wait'||d.connected)",26000)
            pages.append(p)
        a,b=pages
        for p in pages:
            wait(p,'d.connected&&d.actor.root.visible&&d.ping>0',46000)
            p.locator('#partnerHUD').click()
        act(a,'tryDirect')
        wait(b,"d.net.trial.state==='invited'")
        assert not any(p.evaluate('qaRTC') for p in pages)
        act(b,'returnRelay')
        wait(a,"d.net.trial.state==='off'")
        assert not any(p.evaluate('qaRTC') for p in pages)
        print('one-sided request and rejection generated no RTC traffic')
        b.evaluate('window.denyRTC=true')
        act(b,'tryDirect');wait(a,"d.net.trial.state==='invited'")
        act(a,'tryDirect')
        for p in pages:wait(p,"d.connected&&['failed','off'].includes(d.net.trial.state)",26000)
        print('failed negotiation kept the original pair')
        b.evaluate('window.denyRTC=false')
        act(a,'tryDirect');wait(b,"d.net.trial.state==='invited'")
        act(b,'tryDirect')
        for p in pages:
            wait(p,"d.net.trial.active&&d.ping>0&&d.net.trial.path.channel.readyState==='open'",27000)
            act(p,'back')
        js(a,"window.before=performance.now();d.send({t:'say',i:4})")
        wait(b,"d.heard>0")
        print('WebRTC upgrade and instant action delivered')
        js(a,"d.net.trial.path.pc.close()")
        for p in pages:wait(p,"!d.net.trial.active&&d.net.ready&&d.connected&&d.peer",17000)
        js(a,"window.tip=performance.now()")
        js(b,"d.send({t:'say',i:2})")
        wait(a,"d.heard>=window.tip")
        print('forced RTC interruption and live relay fallback passed')
        for p in pages:p.locator('#partnerHUD').click()
        act(a,'tryDirect');wait(b,"d.net.trial.state==='invited'")
        act(b,'tryDirect')
        for p in pages:wait(p,"d.net.trial.active",22000)
        act(b,'returnRelay')
        for p in pages:wait(p,"d.connected&&!d.net.trial.active")
        act(a,'leave')
        for p in pages:wait(p,"!d.connected&&!d.net.trial&&!d.net.ready")
        assert not errors,errors
        print('manual fallback and leave passed')
        browser.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    verify(ap.parse_args().root.resolve()/'index.html')
