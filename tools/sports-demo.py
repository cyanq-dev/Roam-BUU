"""Record a silent, fixed-step tour of the touch UI from the offline build."""
import argparse,base64,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
import imageio_ffmpeg
root=Path(__file__).resolve().parents[1]
ap=argparse.ArgumentParser()
ap.add_argument('--html',type=Path,default=root/'index.html')
ap.add_argument('--out',type=Path,default=root/'previews/校园运动实机.mp4')
args=ap.parse_args()
fps=24
clips=[('walk',1.9),('menu',1.54),('foot',5.3),('bicycle',2.75),('scooter',2.5),
       ('car',4.4),('finish',2.95),('shootout',3.5),('badminton',8.21)]
args.out.parent.mkdir(exist_ok=True)
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling'])
    p=b.new_page(is_mobile=True,has_touch=True,viewport={'width':848,'height':392},device_scale_factor=1.5,offline=True)
    p.on('pageerror',lambda e:errors.append(e.stack[:430]))
    p.on('console',lambda m:errors.append(m.text[:280]) if m.type=='error' else None)
    p.goto(args.html.resolve().as_uri()+'?qa&campus=0')
    p.wait_for_function('window.framesDrawn>3',timeout=90000)
    p.evaluate("""()=>{
       dev.freeze=true
       const {game:g,ui,stage:s}=dev
       s.setQuality(2)
       const pad=ui.touch
       function axes(x,f){
          pad.forward=f;pad.x=x
          const radius=pad.pad.clientWidth*.325
          pad.knob.style.transform='translate('+x*radius+'px,'+(-f*radius)+'px)'
          pad.pad.classList.toggle('held',!!(x||f))
       }
       function key(code,down) {
          const b=document.querySelector('#touchActions [data-pad="'+code+'"]')
          b?.classList.toggle('pressed',down)
          if(down&&!g.keys.has(code)){g.keys.add(code);g.key(code)}
          if(!down&&g.keys.has(code))g.keyUp(code)
       }
       function raceControls(){
          const sim=g.sport.sim
          const next=sim.pads[sim.split]
          const x=next?Math.max(-1,Math.min(1,(next.side-sim.side)*3)):0
          axes(x,1)
          key('ShiftLeft',sim.elapsed>.32)
       }
       window.enterClip=name=>{
          g.resetKeys()
          if(g.panel)ui.close()
          if(name==='menu'){ui.sports();return}
          if(name==='walk'){ui.notes.replaceChildren();return}
          if(name==='finish'){
             let safety=1500
             while(g.sport&&g.sport.sim.metres<g.sport.course.length-41&&safety--){raceControls();g.update(1/60)}
             return
          }
          if(name==='shootout'||name==='badminton'){
             g.startSport({kind:name})
             if(name==='shootout')g.sport.series.aim(.42,.82)
          }else{
             g.startSport({kind:'track',mode:name})
             g.sport.sim.elapsed=name==='foot'?-1.12:0
          }
          g.draw(0);ui.tick()
       }
       window.stepMatch=([name,i])=>{
          const t=i/24
          const a=g.sport
          if(g.panel)return
          if(name==='walk'){
             axes(0,.97)
             g.rotate(.53,0)
          }else if(name==='shootout'){
             if(i===0)window.kicked=false
             if(t<.8)axes(-.89,.49)
             else axes(0,0)
             if(t>.76&&t<1.42&&!window.kicked)key('Space',true)
             if(t>=1.42){key('Space',false);window.kicked=true}
          }else if(name==='badminton'){
             const m=a.match
             for(const code of ['Space','KeyQ','KeyE'])key(code,false)
             if(t>.49&&m.server===1&&m.phase==='serve')key('Space',true)
             else if(m.canHit)key(m.rally<5?'Space':'KeyQ',true)
          }else if(a)raceControls()
          for(let j=0;j<3;j++)g.update(1/72)
          g.draw(1/24);ui.tick()
       }
    }""")
    client=p.context.new_cdp_session(p)
    def frame():
        result=client.send('Page.captureScreenshot',{'format':'jpeg','quality':93,'fromSurface':True})
        return base64.b64decode(result['data'])
    options={'creationflags':subprocess.CREATE_NO_WINDOW} if hasattr(subprocess,'CREATE_NO_WINDOW') else {}
    cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',str(fps),
         '-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(args.out)]
    capture=root/'.qa'
    capture.mkdir(exist_ok=True)
    total=0
    with subprocess.Popen(cmd,stdin=subprocess.PIPE,**options) as proc:
        for name,secs in clips:
            p.evaluate('enterClip',name)
            p.wait_for_timeout(385)
            for i in range(round(fps*secs)):
                if name!='menu' or i==0:
                    p.evaluate('stepMatch',[name,i])
                    data=frame()
                proc.stdin.write(data)
                total+=1
                if i==round(secs*fps*.65) or i==round(fps*secs)-3:
                    (capture/('demo-'+name+('-last' if i>secs*fps*.8 else '')+'.jpg')).write_bytes(data)
            print(name,total,p.evaluate('()=>[dev.game.panel,dev.game.sport?.series?.history,dev.game.sport?.match?.best]'),flush=True)
            assert not errors,errors
        proc.stdin.close()
        assert proc.wait(timeout=55)==0
    print('Frames',total,total/fps,'seconds',args.out.stat().st_size)
    b.close()
