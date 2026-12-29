from playwright.sync_api import sync_playwright
import pathlib,sys,os,time
root=pathlib.Path(__file__).resolve().parents[1]
(root/'.qa').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling'])
 page=b.new_page(viewport={'width':1440,'height':900})
 page.on('console',lambda msg:print(msg.type,msg.text[:1800]) if msg.type!='warning' or 'THREE' in msg.text else None)
 page.on('pageerror',lambda err: print('ERROR',err.stack))
 t=time.perf_counter()
 page.goto((root/'index.html').as_uri()+'?campus='+os.environ.get('SCHOOL','0')+'&qa',wait_until='domcontentloaded')
 page.wait_for_function('window.framesDrawn>3',timeout=35000)
 print('load',time.perf_counter()-t)
 for spec in sys.argv[1:] or ['first']:
   key,_,args=spec.partition(':')
   if args: page.evaluate('()=>dev.aim('+args+')')
   page.wait_for_timeout(510)
   page.screenshot(path=str(root/'.qa'/(key+'.jpg')),quality=93)
   print(key,page.evaluate('''()=>[framesDrawn,dev.stage.renderer.info.render.calls,dev.stage.renderer.info.memory]'''))
 b.close()
