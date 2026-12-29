"""Export silent game animation directly from the offline Three.js scene."""
from pathlib import Path
import argparse, base64, subprocess
from playwright.sync_api import sync_playwright
import imageio_ffmpeg
root=Path(__file__).resolve().parents[1]
arg=argparse.ArgumentParser()
arg.add_argument('--out',type=Path,default=root/'previews/近身招式演示.mp4')
arg.add_argument('--html',type=Path,default=root/'index.html')
args=arg.parse_args()
fps=30
clips=[
 ('11','左右直拳',1.104,0,1.273,0,1,1.36),
 ('2','正踢',1.297,-1.03,.251,3,2,1.17),
 ('3','回旋踢',1.248,.104,1.327,0,1,1.62),
 ('4','飞踢',1.99,.095,1.34,1,1,1.71),
 ('5','上勾拳',.921,1.23,-.047,2,0,1.42),
 ('6','横肘',.882,.255,-1.189,4,0,1.19),
 ('7','扫堂腿',1.247,.034,1.22,3,1,1.59),
 ('8','飞膝',1.225,1.092,-.164,5,1,1.48),
 ('9','翻滚闪避',6.18,-.235,1.1,0,1,1.41),
 ('113','左右直拳 + 回旋踢',1.12,0,None,0,1,3.25)]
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
       let title,keys,angle,length,index,start,home
       const box=(x,y,w,h,r,color)=>{cx.fillStyle=color;cx.beginPath();cx.roundRect(x,y,w,h,r);cx.fill()}
       const txt=(x,y,text,size,color,bold=true)=>{cx.font=(bold?'700 ':'500 ')+size+'px "Microsoft YaHei UI",sans-serif';cx.fillStyle=color;cx.fillText(text,x,y)}
       window.setClip=([seq,name,d,yaw,view,look,light,duration],i)=>{
          g.setLook(look);s.weather(light,true)
          Object.assign(h,{...h.home,grace:0,impact:null,route:null,parking:null,reaction:null})
          g.teleport({x:h.x-d*Math.sin(yaw),z:h.z+d*Math.cos(yaw),yaw})
          g.cam.pitch=.075
          for(let k=0;k<42;k++)g.update(1/60)
          keys=seq;title=name;angle=view;length=duration;index=i;start=g.t
          home={x:p.x,z:p.z}
       }
       window.captureFrame=i=>{
          if(i===5)for(const n of keys)g.key('Digit'+n)
          for(let j=0;j<2;j++)g.update(1/60)
          const time=g.t-start
          if(angle!=null){
             const roll=keys==='9'
             const x=roll?p.x:(p.x+h.x)*.5,z=roll?p.z:(p.z+h.z)*.5
             const focus=roll?.889:keys==='7'?.824:keys==='4'||keys==='8'?1.106:1.015
             const r=(roll?3.632:3.727)+.189*time+.384*Math.max(0,Math.hypot(x-p.x,z-p.z)-.688)
             const y=keys==='7'?1.13:1.449,theta=angle+.143*(time-.45)
             c.position.set(x-Math.sin(theta)*r,y,z+Math.cos(theta)*r)
             c.rotation.set(-Math.atan2(y-focus,r),-theta,0,'YXZ')
             c.fov=40;c.updateProjectionMatrix();c.updateMatrixWorld()
          }
          g.draw(1/30)
          cx.drawImage(scene,0,0,1280,720)
          const label=keys==='11'?'1 × 2':keys==='113'?'1 → 1 → 3':keys
          const width=keys==='113'?147:keys==='11'?93:53
          box(34,32,width+(keys==='113'?291:181),74,13,'#102638ed')
          box(45,43,width,52,9,'#ffcb58')
          cx.textAlign='center'
          txt(45+width/2,78,label,26,'#13253a')
          cx.textAlign='left'
          txt(63+width,79,title,27,'white')
          box(1016,38,229,47,9,'#102638e0')
          txt(1035,69,'联大漫游    /    北四环',19,'#fff5df')
          if(keys==='113'&&g.skills.streak){
             box(1070,612,167,61,10,'#132c40e9')
             txt(1101,654,g.skills.streak+' 连击',32,'#ffcb58')
          }
          for(let k=0;k<10;k++){
             const x=36+k*121
             box(x,690,116,5,2,'#ffffff8c')
             if(k<=index)box(x,690,116*(k===index?Math.min(1,time/length):1),5,2,'#ffc34d')
          }
          return canvas.toDataURL('image/jpeg',.938).split(',')[1]
       }
    }""")
    exe=imageio_ffmpeg.get_ffmpeg_exe()
    opt={'creationflags':subprocess.CREATE_NO_WINDOW} if hasattr(subprocess,'CREATE_NO_WINDOW') else {}
    with subprocess.Popen([exe,'-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',str(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(args.out)],stdin=subprocess.PIPE,**opt) as proc:
        for i,clip in enumerate(clips):
            p.evaluate('x=>setClip(...x)',[clip,i])
            for n in range(round(clip[-1]*fps)):
                proc.stdin.write(base64.b64decode(p.evaluate('captureFrame',n)))
            hits=p.evaluate('dev.game.skills.streak')
            print(clip[1],hits,flush=True)
            assert hits==(0 if clip[0]=='9' else len(clip[0])),(clip,hits)
        proc.stdin.close()
        assert proc.wait(timeout=60)==0
    b.close()
    assert not errors,errors
    print(args.out,args.out.stat().st_size,flush=True)
