"""Playwright regression on the actual campus and car meshes.
Generate reproducible clear approaches using the same surveyed scene in Node.
"""
import json
import argparse
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from duo import ROOT, QA, ARGS

PROBES="""
import {layout} from './tests/layout.mjs'
import {carBody,firstContact} from './src/car-body.js'
import {drive} from './src/physics.js'
const {p,space}=layout(0),driver=p.vehicles.find(v=>v.type==='car')
space.setVehicles(p.vehicles,driver)
const cases={}
const probe=(b,x,z,yaw,length=11)=>{
  const v={x:x-length*Math.sin(yaw),z:z+length*Math.cos(yaw),yaw,speed:120/3.6,steer:0,type:'car'}
  if(firstContact(space,carBody(v)))return false
  const start={...v}
  for(let i=0;i<26;i++){
    drive(v,1,0,false,1/60,space)
    if(!v.contact)continue
    if(v.contact.tag!==b.tag||v.contact.angle<.97||i<5)break
    cases[b.tag]={start,end:{x:v.x,z:v.z},steps:i+1}
    return true
  }
}
for(const b of [...space.blocks,...space.vehicles]){
   if(cases[b.tag])continue
   if(b.tag==='building'&&b.ring){
      for(const e of b.edges){
         if(e.w<5)continue
         if(probe(b,e.x,e.z,e.angle)||probe(b,e.x,e.z,e.angle+Math.PI))break
      }
   }else if(b.tag==='tree'){
      for(let j=0;j<12;j++)if(probe(b,b.x,b.z,j*Math.PI/6))break
   }else if(b.tag==='vehicle'&&b.v.type==='car'){
      for(let j=0;j<4;j++)if(probe(b,b.x,b.z,b.v.yaw+j*Math.PI/2))break
   }
}
const B=p.bounds
outer:for(const s of p.sports){
   for(const yaw of [-(s.angle||0),Math.PI/2-(s.angle||0)]){
      const v={x:s.x-39*Math.sin(yaw),z:s.z+39*Math.cos(yaw),yaw}
      if(Array.from({length:79},(_,i)=>i).every(i=>!firstContact(space,carBody({...v,x:v.x+i*Math.sin(yaw),z:v.z-i*Math.cos(yaw)})))){
         cases.open=v;break outer
      }
   }
}
console.log(JSON.stringify(cases))
"""
def run(html, pictures):
    probes=json.loads(subprocess.check_output(['node','--input-type=module','-e',PROBES],cwd=ROOT))
    assert set(probes)=={'building','tree','vehicle','open'},list(probes)
    with sync_playwright() as pw:
        br=pw.chromium.launch(channel='chrome',headless=True,args=ARGS)
        page=br.new_page(viewport={'width':1280,'height':720},offline=True)
        page.set_default_timeout(60000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(e.name))
        page.goto(html.as_uri()+'?qa&campus=0',wait_until='domcontentloaded')
        page.wait_for_function('window.dev?.game.active&&dev.game.frame>4')
        page.evaluate("""()=>{
          const g=dev.game
          g.teleport(g.parkingSpot(g.world.cars.find(v=>v.type==='car')))
        }""")
        page.keyboard.press('f')
        page.wait_for_function("dev.game.player.ride?.type==='car'")
        page.evaluate('dev.freeze=true')
        for kind,name in [('open','120'),('building','建筑'),('tree','树干'),('vehicle','车辆')]:
            page.keyboard.down('w')
            result=page.evaluate("""([kind,q])=>{
              const g=dev.game,v=g.player.ride
              Object.assign(v,{speed:0,steer:0,contact:null,crash:null},q.start||q)
              g.t+=1;g.cam.yaw=v.yaw;g.cam.pitch=.15
              let peak=0
              for(let i=0;i<(q.steps||246);i++){
                  g.t+=1/60;g.movement(1/60)
                  peak=Math.max(peak,v.speed*3.6)
              }
              g.syncPlayer(.02);g.updateCamera(.1);g.draw(.02);g.ui.tick()
              const d=q.end?Math.hypot(v.x-q.end.x,v.z-q.end.z):0
              return {speed:v.speed*3.6,peak,d,impact:v.crash?.kind,
                      message:document.getElementById('speed').innerText,carVisible:v.root.visible}
            }""",[kind,probes[kind]])
            page.keyboard.up('w')
            print(kind,result)
            assert result['carVisible'] and name in result['message'] and result['d']<.025
            assert abs(result['peak']-120)<.001
            if kind!='open':
                assert result['speed']==0 and result['impact']==name
            if pictures:
                page.screenshot(path=str(QA/('drive-'+kind+'.jpg')),quality=87)
            if kind!='open':
                page.keyboard.down('s')
                assert page.evaluate("()=>{const g=dev.game;g.movement(.02);return g.player.ride.speed<0}")
                page.keyboard.up('s')
        assert not errors, errors
        br.close()
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--pictures',action='store_true')
    opt=ap.parse_args()
    run(opt.root.resolve()/'index.html',opt.pictures)
