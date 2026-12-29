"""Capture the actual room, official motions, team picker and matches locally.
Only the opening camera moves and labels are staged. Goals use game controls.
"""

import argparse, base64, subprocess
from pathlib import Path
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--html", type=Path, default=root / "index.html")
parser.add_argument("--out", type=Path, default=root / "previews" / "机器人足球实机.mp4")
parser.add_argument("--check", action="store_true", help="Save representative frames only")
parser.add_argument("--gallery", action="store_true", help="Refresh the in-game gallery screenshots")
args = parser.parse_args()
out = root / ".qa"
out.mkdir(exist_ok=True)
fps = 24
gallery = {
    ("field", 43): "75-工体六层球场",
    ("bench", 24): "76-场边调试",
    ("K1", 32): "77-K1关节演示",
    ("T2", 34): "78-T2步法演示",
    ("teams", 0): "79-机器人选队",
    ("five", 55): "80-五人制机器人足球",
    ("three", 57): "81-三人制机器人足球",
    ("replay", 91): "82-进球回放",
    ("penalty", 0): "47-机器人点球",
}
clips = [
    ("field", 86),
    ("bench", 49),
    ("K1", 64),
    ("T2", 68),
    ("teams", 45),
    ("five", 111),
    ("three", 125),
    ("replay", 117),
    ("penalty", 61),
]
errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch(
        channel="chrome",
        headless=True,
        args=["--enable-gpu", "--use-angle=d3d11", "--disable-background-timer-throttling"],
    )
    p = b.new_page(viewport={"width": 1280, "height": 720}, offline=True)
    p.on("pageerror", lambda e: errors.append(e.stack[:300]))
    p.on("console", lambda m: errors.append(m.text[:230]) if m.type == "error" else None)
    p.goto(args.html.resolve().as_uri() + "?qa&robot=1", timeout=140000)
    p.wait_for_function(
        "window.dev && dev.game.panel==='robotSetup'&&document.querySelector('.botTeam img')?.naturalWidth>0",
        timeout=120000,
    )
    p.evaluate("""()=>{
       const {game:g,stage,ui}=dev,room=g.room
       dev.freeze=true
       stage.setQuality(2)
       const cap=document.createElement('div')
       cap.style.cssText='position:fixed;top:35px;left:38px;padding:12px 22px 15px;z-index:60;font:700 24px/1.35 Microsoft YaHei;color:#fff;background:#0a1929e8;border-left:5px solid #8bedd5;border-radius:4px 12px 12px 4px'
       document.body.append(cap)
       const act=id=>ui.handle('robot:'+id)
       const key=(code,on=true)=>{if(on){if(!g.keys.has(code)){g.keys.add(code);g.key(code)}}else g.keyUp(code)}
       const tap=code=>{key(code);key(code,false)}
       const camera=(x,y,z,u,v,w,fov)=>{
           const c=stage.camera
           c.position.set(x,y,z);c.lookAt(u,v,w);c.fov=fov;c.updateProjectionMatrix()
           g.hero.root.visible=false;g.shadow.visible=false;ui.hud.hidden=true
       }
       const play=(type,other,n)=>{
           if(g.room.match)act('pick')
           act('home'+type);act('away'+other);act('size'+n);act('start')
       }
       window.beginClip=id=>{
           const tags={field:'工体北路 · 综合楼六层',bench:'场边调试',K1:'K1　关节演示',T2:'T2　步法演示'}
           cap.hidden=!tags[id]
           const caption=id==='field'?'ROBOCUP　 /　14 × 9 m':id==='bench'?'ROAM BUU　 /　6F':'BOOSTER　 /　公开动作'
           cap.innerHTML='<div style="font:600 13px/1.7 Consolas;color:#8bedd5;letter-spacing:1px;margin-bottom:3px">'+caption+'</div>'+tags[id]
           if(id==='field')act('exit')
           if(id==='K1'||id==='T2')for(const a of room.g.demonstrators)a.demoAt=a.type===id?g.t+.075:g.t-3
           if(id==='teams'){g.updateCamera(.1);g.draw(.04);ui.handle('robot:travel')}
           if(id==='five')play('K1','T2',5)
           if(id==='three')play('T2','K1',3)
           if(id==='replay'){
              if(!room.match.goalClip||room.match.sim.score[0]!==1||room.match.sim.stats[0].completed<2)
                 throw Error('Expected a one-two followed by a legal goal')
              tap('Escape');act('review')
           }
           if(id==='penalty'){
              if(room.match.replay)act('endReview')
              act('pick');act('homeK1');act('awayT2');act('practice')
           }
       }
       window.frameOf=([id,i,n])=>{
           const t=i/(n-1),phi=(1-Math.cos(Math.PI*t))/2
           if(id==='teams')return
           if(!cap.hidden){
              g.t+=1/24
              if(id==='field')camera(-3.09+1.23*phi,1.558+.15*phi,5.047-.3*phi,.059+2.1*phi,1.21,-1.78,63)
              if(id==='bench')camera(-3.17-.33*phi,1.668+.046*phi,7.029,-4.76+.17*phi,1.12,5.81,46)
              if(id==='K1')camera(.158+.17*phi,.78,3.96-.21*phi,1.554,.51,5.52,37)
              if(id==='T2')camera(2.344-.31*phi,1.1,3.121+.17*phi,3.189,.73,5.526,40)
           }else{
              if(id==='five'){
                  if(i===14)tap('KeyQ')
                  if(i===24)tap('KeyQ')
                  if(i===35)tap('KeyE')
                  if(i===62)tap('KeyV')
                  if(i===70)key('KeyD')
                  if(i===80)tap('KeyF')
                  if(i===98)key('KeyD',false)
              }
              if(id==='three'){
                  if(i===6||i===20)tap('KeyE')
                  if(i===18)tap('KeyV')
                  if(i===30){key('KeyD');key('KeyW');key('ShiftLeft')}
                  if(i===51)key('Space')
                  if(i===54)key('KeyW',false)
                  if(i===61)key('Space',false)
                  if(i===67){key('KeyD',false);key('ShiftLeft',false)}
              }
              if(id==='penalty'){
                  if(i===4||i===7||i===10||i===13)tap('KeyD')
                  if(i===16)tap('Space')
              }
              for(let j=0;j<2;j++)g.update(1/48)
              if(g.active)ui.tick()
           }
           g.draw(1/24)
       }
    }""")
    client = p.context.new_cdp_session(p)

    def frame():
        result = client.send(
            "Page.captureScreenshot", {"format": "jpeg", "quality": 94, "fromSurface": True}
        )
        return base64.b64decode(result["data"])

    options = (
        {"creationflags": subprocess.CREATE_NO_WINDOW} if hasattr(subprocess, "CREATE_NO_WINDOW") else {}
    )
    cmd = [
        imageio_ffmpeg.get_ffmpeg_exe(),
        "-loglevel",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-framerate",
        str(fps),
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "24",
        "-maxrate",
        "4500k",
        "-bufsize",
        "7500k",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(args.out),
    ]
    total = 0
    proc = None if args.check else subprocess.Popen(cmd, stdin=subprocess.PIPE, **options)
    try:
        for ident, n in clips:
            p.evaluate("beginClip", ident)
            p.wait_for_timeout(205)
            for i in range(n):
                if ident != "teams" or i == 0:
                    p.evaluate("frameOf", [ident, i, n])
                    art = gallery.get((ident, i))
                    keep = i in [0, n // 2, (n * 4) // 5, n - 1] or bool(art)
                    if keep or proc:
                        raw = frame()
                        if keep:
                            (out / f"clip-{ident}-{i}.jpg").write_bytes(raw)
                        if art and args.gallery:
                            (root / "previews" / f"{art}.jpg").write_bytes(raw)
                if proc:
                    proc.stdin.write(raw)
                total += 1
            print(
                ident,
                total,
                p.evaluate(
                    "()=>[dev.game.panel,dev.game.room.match?.sim?.score,dev.game.room.match?.sim?.stats[0].passes]"
                ),
                flush=True,
            )
            assert not errors, errors
    finally:
        b.close()
        if proc:
            proc.stdin.close()
            assert proc.wait(timeout=90) == 0
    print(total, "frames,", round(total / fps, 2), "s")
