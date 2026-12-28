"""Check the building directory against the live world, local URLs and camera targets."""
import argparse,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'.qa'
out.mkdir(exist_ok=True)
parser=argparse.ArgumentParser()
parser.add_argument('--channel',default='chrome')
parser.add_argument('--size',default='1366x768')
parser.add_argument('--html',type=Path,default=root/'index.html')
parser.add_argument('--only',default='01234567')
parser.add_argument('--quick',action='store_true')
args=parser.parse_args()
width,height=map(int,args.size.split('x'))
status={'browser':args.channel,'errors':[],'network':[],'failures':[],'sites':[],'camera':[]}
def check(ok,data):
    if not ok:
        print('FAIL',data,flush=True)
        status['failures'].append(data)
def run(pg):
    pg.on('pageerror',lambda e:status['errors'].append(e.stack[:760]))
    pg.on('console',lambda msg:status['errors'].append(msg.text[:460]) if msg.type=='error' else None)
    pg.on('request',lambda req:status['network'].append(req.url[:140]) if req.url.startswith(('https:', 'http:', 'ws:', 'wss:')) else None)
    pg.goto(args.html.resolve().as_uri()+'?qa&campus='+args.only[0])
    pg.wait_for_function('window.framesDrawn>5',timeout=70000)
    pg.set_default_timeout(18500)
    key=pg.keyboard.press
    def cmd(js):
        return pg.evaluate('()=>{const {game:g,ui}=dev,{player:p,plan,space}=g;const $=s=>document.querySelector(s);'+js+'}')
    def val(js):return cmd('return '+js)
    def pic(k):
        if args.quick:return
        pg.wait_for_timeout(190)
        pg.screenshot(path=str(out/('atlas_'+k+'.jpg')),quality=90)
    for c in args.only:
        i=int(c)
        if i!=int(args.only[0]):pg.evaluate('i=>dev.game.visit(i)',i)
        if not i:
            key('c')
            cmd("Object.assign(g.flying,{x:176,y:65,z:375});g.cam.yaw=0;g.cam.pitch=.92;g.updateCamera(.03);g.draw(.02);ui.tick()")
            check(val("ui.targetBuilding()?.name==='人文馆'&&!$('#aerialSight span').hidden"),'drone sight')
            pic('drone')
            key('i')
            check(val("g.panel==='map'&&ui.map.sel.building?.name==='人文馆'"),'identify room')
            key('m')
            key('c')
            check(val("!g.flying&&!g.panel"),'leave drone')
        key('m')
        pg.locator('[data-do="mapList:1"]').click()
        count=val("document.querySelectorAll('.mapItem').length")
        check(count==[33,12,9,6,14,7,8,15][i],['missing',i,count])
        if not i:
            inp=pg.locator('#buildingSearch')
            inp.focus()
            pg.keyboard.type('03B')
            key('Enter')
            check(val("ui.map.sel.building?.name==='办公楼 B 座'"),'code')
            inp.fill('博雅')
            key('Enter')
            check(val("ui.map.sel.building?.gate04&&$('#card').textContent.includes('花池')"),'name')
            pic('search')
            pg.locator('[data-do=elevation]').click()
            check(val("g.inPhoto&&g.postcard?.buildingTitle==='博雅书院'&&!g.photoSpot()"),'portrait')
            key('v')
            check(val("g.inPhoto&&!g.postcard"),'on foot')
            key('v')
            pg.mouse.wheel(0,40)
            pg.wait_for_timeout(160)
            check(val("!!g.postcard&&g.photoFov<16"),'zoom')
            key('Escape')
            check(val("!g.inPhoto&&!g.panel&&space.free(p,.33)"),'exit')
            key('m')
            pg.locator('[data-do="mapList:1"]').click()
        result=cmd("""
         const data=[]
         for(const node of document.querySelectorAll('.mapItem')){
           node.click()
           const s=ui.map.sel,a=$('#card .actions'),box=$('.locations')
           const bounds=a.getBoundingClientRect(),r=box.getBoundingClientRect()
           const b=s.building,ok=space.free(s,.39)&&g.world.routes.route(plan.spawn,s).length>0
           const visible=bounds.bottom<=r.bottom+1&&bounds.bottom<=innerHeight-4&&a.scrollWidth<=a.clientWidth+1&&node.scrollWidth<=node.clientWidth+1
           g.teleport(s)
           const enter=!s.entry||g.context()?.type==='enter'
           data.push([plan.buildings.indexOf(b),s.name,!!s.lens,ok,visible,enter,s.entry,Number(s.x.toFixed(1)),Number(s.z.toFixed(1))])
         }
         return data
        """)
        for row in result:
            check(all(row[3:6]),[i,row])
            status['sites'].append([i,*row])
        first=True
        for row in result:
            j,name,lens=row[:3]
            if not lens:continue
            cmd("if(!g.panel)ui.open('map');$('[data-do=\"building:%d\"]').click()"%j)
            if first:pic('list'+c)
            if first or not args.quick:
                cmd("$('[data-do=elevation]').click();g.draw(.016);ui.tick()")
                check(val("g.inPhoto&&!!g.postcard?.buildingTitle&&!g.photoSpot()&&space.free(p,.33)"),[i,name,'frame'])
                status['camera'].append([i,j,name])
                pic(c+'_'+str(j))
                key('Escape')
            first=False
        cmd("if(g.panel)ui.close();if(g.inPhoto)g.stopPhoto()")
        print(i,count,'sites',flush=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=args.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    try:run(b.new_page(offline=True,viewport={'width':width,'height':height}))
    finally:
        b.close()
        (out/('atlas_'+args.channel+'.json')).write_text(json.dumps(status,ensure_ascii=False,indent=2),encoding='utf-8')
        print(len(status['sites']),'sites',len(status['camera']),'cameras',status['errors'][:2],status['network'][:2])
    assert not status['failures'] and not status['errors'] and not status['network']
