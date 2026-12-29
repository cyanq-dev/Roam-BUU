"""Capture the four in-engine game cards with a staged camera, offline."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--html', type=Path, default=root/'index.html')
parser.add_argument('--out', type=Path, default=root/'.qa')
args = parser.parse_args()
args.out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-gpu','--use-angle=d3d11'])
    page = browser.new_page(viewport={'width':940, 'height':384}, offline=True)
    page.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    page.goto(args.html.resolve().as_uri()+'?qa&campus=0',timeout=140000)
    page.wait_for_function('window.framesDrawn>4',timeout=80000)
    page.wait_for_selector('#loader.done',state='attached')
    page.evaluate("""()=>{
      dev.freeze=true
      const {game:g,ui:u,stage}=dev
      stage.setQuality(2)
      const key=(k)=>{g.keys.add(k);g.key(k)}
      const step=n=>{for(let i=0;i<n;i++)g.update(1/60)}
      const at=(o,yaw,right,y,fwd)=>({x:o.x+Math.cos(yaw)*right+Math.sin(yaw)*fwd,
        y:o.y+y,z:o.z+Math.sin(yaw)*right-Math.cos(yaw)*fwd})
      const camera=(eye,look,fov)=>{
         const c=stage.camera
         c.position.set(eye.x,eye.y,eye.z);c.lookAt(look.x,look.y,look.z)
         c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
      }
      window.card=kind=>{
         g.startSport({kind})
         g.setLight(kind==='air'?0:1)
         g.ui.notes.replaceChildren()
         step(157)
         const s=g.sport,p=g.player
         if(kind==='spar'){
            key('KeyD');step(22);key('Digit2');step(16)
            for(const label of s.labels)label.visible=false
            camera(at(p,0,.39,1.22,-3.68),at(p,0,-.8,1.04,0),37)
         }else if(kind==='flag'){
            key('KeyW');key('ShiftLeft');step(68)
            for(const a of s.runners)a.mark.visible=false
            s.flag(s.holder,p.yaw-1.22,g.t)
            camera(at(p,p.yaw,-5.79,1.37,4.13),at(p,p.yaw,.12,1.21,3.43),33)
         }else if(kind==='lights'){
            key('KeyW');key('ShiftLeft');step(43)
            s.mark.visible=false
            camera(at(p,p.yaw,2.16,1.65,-3.34),at(p,p.yaw,-2.4,.84,1.52),31)
         }else{
            key('KeyW');step(118)
            for(const r of s.gates)r.label.visible=false
            const a=s.air,q=a.at()
            camera(at(q,q.yaw,1.2,1.54,-3.6),at(q,q.yaw,-3.52,-1.22,2.27),39)
         }
         document.getElementById('hud').hidden=true
         g.draw(.016);g.pins.visible=false
         stage.draw(.016,stage.camera.position)
      }
    }""")
    for name in ('flag','spar','air','lights'):
        page.evaluate('(name)=>card(name)',name)
        page.wait_for_function("()=>document.querySelector('#hud').hidden")
        page.screenshot(path=str(args.out/('action-'+name+'.jpg')),quality=93,scale='css')
    browser.close()
