"""Capture a silent playthrough of the open challenges using game inputs."""
import argparse
from pathlib import Path
import base64
import subprocess
from playwright.sync_api import sync_playwright
import imageio_ffmpeg

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--html',type=Path,default=root/'index.html')
parser.add_argument('--out',type=Path,default=root/'previews'/'开放挑战实机.mp4')
parser.add_argument('--check',action='store_true')
args=parser.parse_args()
fps=24
segments=[('hub',54),('rival',94),('counter',108),('flag',137),('spar',119),
          ('air',168),('lights',106),('roam',83),('end',58)]
driver="""()=>{
 const {game:g,ui,stage}=dev
 dev.freeze=true;stage.setQuality(2)
 const tag=document.createElement('div')
 tag.style.cssText='position:fixed;left:30px;top:26px;z-index:79;letter-spacing:.03em;color:#f3faff;border-left:4px solid #66ffde;border-radius:3px 12px 12px 3px;padding:10px 19px 13px;background:linear-gradient(95deg,#071d2eed,#092035cf);font:700 22px/1.4 Microsoft YaHei,sans-serif;pointer-events:none'
 document.body.append(tag)
 const titles={rival:['骑行对抗','高手局 · 留意侧面来袭'],counter:['同侧反击','侧踹命中回复能量'],flag:['校园夺旗','抢到旗再躲开追兵'],spar:['擂台切磋','连招、格挡和反击'],air:['穿环飞行','控制高度与横向位置'],lights:['追光连击','抓住完美吸附时机'],roam:['漫游星片','自由探索，点亮双光轨']}
 const down=(k,on=true)=>{
    if(on&&!g.keys.has(k)){g.keys.add(k);g.key(k)}
    if(!on&&g.keys.has(k)){g.keys.delete(k);g.keyUp(k)}
 }
 const tap=k=>{down(k);down(k,false)}
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function step(id,n){
    for(let i=0;i<n&&g.active;i++){
       const s=g.sport
       if(id==='counter'||id==='rival'){
          down('KeyW')
          if(id==='counter'){
             const a=s.sim.battle.alert
             if(a&&a.ratio<.72)tap(a.side<0?'KeyQ':'KeyE')
             if(s.sim.elapsed>1.56)down('ShiftLeft')
          }
       }else if(id==='spar'){
          const m=s.match,a=m.players[0]
          down('KeyD',m.gap>1.08)
          if(m.elapsed>0&&!a.action&&!a.stun&&!a.queue&&!a.cool&&m.gap<1.52){
             if(m.elapsed<1.8){
                if(m.threat?.time<.23)tap('KeyQ')
                else if(a.perfect)tap('Digit2')
             }else tap(a.last===3?'Digit1':a.last===1?'Digit2':'Digit3')
          }
       }else if(id==='air'){
          const a=s.air,h=a.next.height-a.height,x=a.next.side-a.side
          down('KeyW');down('KeyA',x<-.38);down('KeyD',x>.38)
          down('KeyE',h<-.29);down('Space',h>.29)
       }else{
          down('KeyW');down('ShiftLeft')
          if(id==='lights'&&s.clock>0&&!s.next&&dist(g.player,s.target)<4.2)tap('Space')
          if(id==='flag'){
             if(!s.owner&&s.warn&&!s.next)tap('Space')
             if(s.owner&&!s.grace&&!s.swipe&&dist(g.player,s.holder)<2.06)tap('KeyE')
          }
       }
       g.update(1/120)
    }
 }
 function show(){
    g.syncPlayer(0);g.updateCamera(.015);g.draw(1/24)
    if(g.active)ui.tick()
 }
 window.begin=async id=>{
    if(g.panel)ui.close()
    if(id==='roam'&&g.sport?.kind==='lights'){
       step('lights',4500)
       if(g.panel)ui.close()
    }
    if(g.sport)g.cancelActivity()
    tag.hidden=!titles[id]
    tag.style.top=id==='air'||id==='roam'?'128px':'26px'
    if(titles[id])tag.innerHTML=titles[id][0]+'<div style="font-size:15px;line-height:1.5;color:#bfdfeb;margin-top:3px">'+titles[id][1]+'</div>'
    if(id==='hub'||id==='end'){
       g.key('Digit0')
       if(id==='end')ui.handle('pickAction:lights')
       await document.getElementById('actionCover').decode()
    }else if(id==='roam'){
       // Choose a collision-free approach, without changing unlock data.
       let start=null
       for(const {q} of g.world.street.shards){
          for(let i=0;i<32;i++){
             const a=i*Math.PI/16
             const p={x:q.x-Math.sin(a)*14,z:q.z+Math.cos(a)*14,yaw:a}
             const e={x:q.x+Math.sin(a)*12,z:q.z-Math.cos(a)*12}
             if(g.space.free(p,1)&&g.space.probe(p,e,.54,true)>.999){
               start=p;break
             }
          }
          if(start)break
       }
       if(!start)throw Error('No clear approach')
       g.teleport(start)
    }else if(id==='rival'||id==='counter'){
       g.startSport({kind:'track',mode:'bicycle',difficulty:'expert'})
       step(id,375)
    }else{
       g.startSport({kind:id})
       step(id,355)
    }
    g.ui.notes.replaceChildren()
    show()
 }
 window.advance=([id,i,n])=>{
    if(id==='roam'&&i>=63){
       g.resetKeys()
       for(let j=0;j<5;j++)g.update(1/120)
    }else if(g.active)step(id,5)
    tag.style.opacity=Math.min(1,(i+1)/5,(n-i)/7)
    show()
 }
}"""
tmp=root/'.qa'
tmp.mkdir(exist_ok=True)
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling'])
    p=b.new_page(viewport={'width':1280,'height':720},offline=True)
    p.on('pageerror',lambda e:errors.append(e.stack[:300]))
    p.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
    p.goto(args.html.resolve().as_uri()+'?qa&campus=0',timeout=145000)
    p.wait_for_function('window.dev&&framesDrawn>5',timeout=120000)
    p.wait_for_selector('#loader.done',state='attached')
    p.evaluate(driver)
    client=p.context.new_cdp_session(p)
    cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-f','image2pipe',
         '-vcodec','mjpeg','-framerate',str(fps),'-i','pipe:0','-an','-c:v','libx264',
         '-preset','medium','-crf','23','-maxrate','4400k','-bufsize','7200k',
         '-pix_fmt','yuv420p','-movflags','+faststart',str(args.out)]
    flags=getattr(subprocess,'CREATE_NO_WINDOW',0)
    enc=None if args.check else subprocess.Popen(cmd,stdin=subprocess.PIPE,creationflags=flags)
    total=0
    try:
        for ident,n in segments:
            p.evaluate('begin',ident)
            p.wait_for_timeout(180)
            for i in range(n):
                p.evaluate('advance',[ident,i,n])
                check=i in (int(n*.39),int(n*.72))
                if enc or check:
                    raw=base64.b64decode(client.send('Page.captureScreenshot',{'format':'jpeg','quality':94})['data'])
                    if check:(tmp/('demo-'+ident+'-'+str(i)+'.jpg')).write_bytes(raw)
                    if enc:enc.stdin.write(raw)
                total+=1
            print(ident,total,p.evaluate("document.getElementById('sportHUD').innerText.slice(0,70).replaceAll('\\n',' ')"),flush=True)
            if errors:raise RuntimeError(errors)
    finally:
        if enc:
            enc.stdin.close()
            if enc.wait():raise RuntimeError('Video encoder failed')
        b.close()
    print(total,'frames at',fps,'fps',round(total/fps,2),'seconds')
