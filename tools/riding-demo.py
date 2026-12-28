"""Export silent game animation directly from the offline Three.js scene."""
from pathlib import Path
import argparse, base64, subprocess
from playwright.sync_api import sync_playwright
import imageio_ffmpeg
root=Path(__file__).resolve().parents[1]
arg=argparse.ArgumentParser()
arg.add_argument('--out',type=Path,default=root/'previews/骑行侧踹演示.mp4')
arg.add_argument('--html',type=Path,default=root/'index.html')
args=arg.parse_args()
fps=30
clips=[('scooter',-1,1,0,1.858,.18),('bicycle',1,0,1,1.472,-.44),
       ('scooter',1,2,4,1.807,2.689),('bicycle',-1,1,2,1.663,-2.88)]
frames=72
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    p=b.new_page(offline=True,viewport={'width':1280,'height':720})
    p.on('pageerror',lambda e:errors.append(e.stack[:400]))
    p.goto(args.html.resolve().as_uri()+'?qa&campus=0')
    p.wait_for_function('window.framesDrawn>6',timeout=85000)
    p.evaluate("""()=>{
       dev.freeze=true
       const {game:g,stage:s}=dev,c=s.camera,h=g.world.people.hosts[0],p=g.player
       const canvas=document.createElement('canvas')
       canvas.width=1280;canvas.height=720
       const cx=canvas.getContext('2d',{alpha:false})
       const box=(x,y,w,h,r,color)=>{cx.fillStyle=color;cx.beginPath();cx.roundRect(x,y,w,h,r);cx.fill()}
       const txt=(x,y,text,size,color,bold=true)=>{cx.font=(bold?'700 ':'500 ')+size+'px "Microsoft YaHei UI",sans-serif';cx.fillStyle=color;cx.fillText(text,x,y)}
       g.summon('bicycle')
       const scooter=g.world.cars.find(v=>v.type==='scooter')
       const bicycle=g.world.cars.find(v=>v.type==='bicycle')
       let v,i,side,angle,start,travel,threshold=19
       s.setQuality(2);g.settings.autoQuality=false
       window.setClip=([type,dir,light,look,yaw,offset],index)=>{
          if(p.ride)g.offVehicle(true)
          g.resetKeys()
          g.setLook(look)
          g.settings.light=light;s.weather(light,true)
          i=index;side=dir;angle=offset
          v=type==='scooter'?scooter:bicycle
          const other=v===scooter?bicycle:scooter
          Object.assign(other,{x:47,z:316,yaw:1.3})
          other.root.position.set(47,.056,316)
          Object.assign(v,{x:59.24,z:313.2,yaw})
          g.space.setVehicles(g.world.cars)
          g.teleport({x:v.x-1.21*Math.cos(yaw),z:v.z-1.21*Math.sin(yaw),yaw})
          g.world.called={x:p.x,z:p.z,v}
          g.vehicle()
          if(p.ride!==v)throw Error('No ride')
          const speed=type==='bicycle'?1.12:.675
          v.speed=speed
          const n=(threshold+8)*2
          travel=speed*n/60+(type==='scooter'?6.72:3.84)*n*(n+1)/7200
          const x=v.x+Math.sin(yaw)*travel+side*Math.cos(yaw)*1.153
          const z=v.z-Math.cos(yaw)*travel+side*Math.sin(yaw)*1.153
          Object.assign(h,{x,z,parking:g.space.vehicles,energy:0,route:null,grace:0,impact:null,
               reaction:null,detour:null,yaw:yaw-side*Math.PI/2})
          p.grounded=true
          g.keys.add('KeyW')
          start=g.t
       }
       window.captureFrame=n=>{
          if(n===threshold)g.key(side<0?'KeyQ':'KeyE')
          if(n===28)g.keys.clear()
          if(n===34)g.keys.add('Space')
          g.update(1/60);g.update(1/60)
          const time=g.t-start
          const focus=.32+Math.min(.31,Math.max(0,time-.83)*.74),theta=v.yaw+angle+.076*(time-.8)
          const x=p.x+side*Math.cos(v.yaw)*focus,z=p.z+side*Math.sin(v.yaw)*focus
          const y=i<2?1.89:1.652
          const d=4.21+.31*(time-.4)
          c.position.set(x-Math.sin(theta)*d,y,z+Math.cos(theta)*d)
          c.rotation.set(-Math.atan2(y-1.01,d),-theta,0,'YXZ')
          c.fov=39;c.updateProjectionMatrix();c.updateMatrixWorld()
          g.draw(1/30)
          cx.drawImage(scene,0,0,1280,720)
          const key=side<0?'Q':'E',t=side<0?'左侧踹':'右侧踹',call=v.type==='bicycle'?'N':'G'
          box(32,28,338,83,12,'#0d1f30ed')
          box(45,41,57,57,9,'#ffcb58')
          cx.textAlign='center';txt(73,80,key,30,'#112132')
          cx.textAlign='left';txt(122,67,v.label+'   ·   '+t,24,'#fff')
          txt(122,92,call+' 叫车     F 骑行     '+(side<0?'左键':'右键')+' / '+key,15,'#b9d5e3',false)
          box(1019,34,229,46,9,'#0d1f30e0')
          txt(1039,65,'联大漫游    /    北四环',19,'#fff5df')
          for(let k=0;k<4;k++){
             const x=32+k*306
             box(x,686,297,5,2,'#ffffff8c')
             if(k<=i)box(x,686,297*(k===i?(n+1)/72:1),5,2,'#ffcb58')
          }
          return canvas.toDataURL('image/jpeg',.938).split(',')[1]
       }
    }""")
    exe=imageio_ffmpeg.get_ffmpeg_exe()
    opt={'creationflags':subprocess.CREATE_NO_WINDOW} if hasattr(subprocess,'CREATE_NO_WINDOW') else {}
    with subprocess.Popen([exe,'-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',str(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(args.out)],stdin=subprocess.PIPE,**opt) as proc:
        for i,clip in enumerate(clips):
            p.evaluate('x=>setClip(...x)',[clip,i])
            for n in range(frames):
                buf=base64.b64decode(p.evaluate('captureFrame',n))
                proc.stdin.write(buf)
                if n in [12,28,34]:
                    (root/'.qa').mkdir(exist_ok=True)
                    (root/'.qa'/('ridemovie-%d-%d.jpg'%(i,n))).write_bytes(buf)
            hits=p.evaluate('dev.game.skills.streak')
            print(clip[0],clip[1],hits,flush=True)
            assert hits==1,clip
        proc.stdin.close()
        assert proc.wait(timeout=60)==0
    b.close()
    assert not errors,errors
    print(args.out,args.out.stat().st_size,flush=True)
