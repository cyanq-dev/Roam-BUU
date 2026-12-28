"""Capture original game renders for the campus selector with Playwright.
Run after npm run build. Use --review to inspect alternates without changing assets."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
# x, y, z, clockwise yaw, downward pitch, vertical field of view, lighting
VIEWS=[
 [(60.58,1.893,313.46,1.79621,-0.080068,47,1),(301,4.16,350,-0.47146,-0.099591,49,1),(302.304,1.64,493.613,-0.17614,-0.23364,48.6888,1)],
 [(79.96,1.56,214.3,-0.0368,-0.193,37,1),(123.82,1.73,122.04,1.566,-0.189,44,1),(106.4,3.21,205.33,-0.124,-0.124,44,1)],
 [(120.817,1.732,135.444,-0.095,-0.273,58,1),(88.09671,2.067,59.154054,-0.052139,0.043,60,1),(90.18,2.12,45.21,-1.556,-0.143,51,1)],
 [(79.756,1.004,30.6172,3.0064,-0.4904,68.3521,1),(90.3089,1.532,94.9573,-2.354,-0.1707,54.4093,1),(65.45,1.83,180.465,-0.05,-0.092,51,1)],
 [(130.2865,1.6357,462.519,-0.00691,-0.268,48.31,1),(107,12,268,-0.950547,0.1443,57,1),(131.46,2.54,169.54,-1.113,-0.141,43,2)],
 [(62.14,1.82,55.23,1.561,-0.39,58,1),(99.792,7.428,136.544,-0.93691,0.09111,59.5,1),(65.50422,2.067,64.09783,3.141593,-0.215,60,1)],
 [(73.84,2.067,274.24,-0.028747,-0.301,60,1),(36.74,1.76,282.172,0.34,-0.233,58,1),(74,11.26,110,0.863888,0.116379,54,1)],
 [(93.64,39.695,149.151,-.819,.704,60,1),(112.66,1.72,268.75,0.013,-0.149,44,1),(99,3.56,49,-0.944053,-0.021223,53,1)]
]
PICKS=[0,0,0,1,0,1,0,0]
def take():
 review='--review' in sys.argv
 target=ROOT/'.qa' if review else ROOT/'assets'
 target.mkdir(exist_ok=True)
 with sync_playwright() as play:
  browser=play.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--use-angle=d3d11'])
  page=browser.new_page(viewport={'width':650,'height':508})
  page.on('pageerror',lambda err:print('ERROR',err.stack,flush=True))
  page.on('console',lambda msg:print(msg.text[:200],flush=True) if msg.type=='error' else None)
  page.goto((ROOT/('.qa/work.html' if '--preview' in sys.argv else 'index.html')).as_uri()+'?qa&campus=0')
  page.wait_for_function('window.framesDrawn>2',timeout=45000)
  for i,views in enumerate(VIEWS):
   if i:
    page.evaluate('i=>dev.game.visit(i)',i)
   page.evaluate("""()=>{dev.freeze=true;document.getElementById('notes').hidden=true;dev.game.world.people.tick(0,0,dev.stage.camera,dev.game.player,false)}""")
   for j,v in enumerate(views if review else [views[PICKS[i]]]):
    page.evaluate("""v=>{dev.stage.weather(v[6],true);dev.aim(...v.slice(0,6));dev.game.world.people.tick(0,0,dev.stage.camera,dev.game.player,false)}""",v)
    page.wait_for_timeout(740 if not j else 240)
    name=(f'cover{i}{j}' if review else f'view_{i}')
    page.screenshot(path=str(target/(name+'.jpg')),quality=90)
    print('captured',name,flush=True)
  browser.close()
if __name__=='__main__':take()
