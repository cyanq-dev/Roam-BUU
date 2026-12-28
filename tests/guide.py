"""Verify J shortcuts, action prompts and actual entrances entirely offline."""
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
status={'browser':args.channel,'errors':[],'network':[],'failures':[],'places':[],'doors':[]}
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
    pg.set_default_timeout(22000)
    key=pg.keyboard.press
    def cmd(js):
        return pg.evaluate('()=>{const {game:g,ui}=dev,{player:p,plan,space}=g;'+js+'}')
    def val(js):return cmd('return '+js)
    def pic(k):
        if args.quick:return
        pg.wait_for_timeout(230)
        pg.screenshot(path=str(out/('guide_'+k+'.jpg')),quality=93)
    for c in args.only:
        i=int(c)
        if i!=int(args.only[0]):pg.evaluate('i=>dev.game.visit(i)',i)
        key('j')
        count=val('ui.sites.length')
        check(count==[6,3,3,3,3,3,3,6][i],['missing cards',i,count])
        check(val("Array.from(document.querySelectorAll('.siteEntry')).every(v=>v.scrollWidth<=v.clientWidth+1)"),['width',i])
        pic(c)
        key('ArrowRight')
        check(val("ui.visitIndex===1"),['selection',i])
        pg.locator('[data-do=siteNav]').click()
        check(val("g.guide?.type==='place'&&g.line.length>0&&!g.panel"),['first path',i])
        for j in range(count):
            key('j')
            if j%2:key(str(j+1))
            else:pg.locator('.siteEntry').nth(j).click()
            v=val('ui.sites[ui.visitIndex].title')
            check(val('ui.visitIndex')==j,['button',i,v])
            if j%2:key('Enter')
            else:pg.locator('[data-do=siteGo]').click()
            pos=val('[g.panel,g.context()?.type,g.context()?.door?.name,p.x,p.y,p.z,space.free(p,.312)]')
            outdoors=val('ui.sites[ui.visitIndex].outdoor')
            check(not pos[0] and pos[-1] and (pos[1] in ['startWheels','wish','fountain','locker'] if outdoors else pos[1]=='enter'),[i,v,pos])
            status['places'].append([i,v,*pos])
            if not j:pic(c+'_arrive')
        cmd('g.cancelActivity();g.teleport(plan.spawn)')
        n=val('dev.g.doors.length')
        check(n==[10,3,4,4,5,3,3,7][i],['door list',i,n])
        for j in range(n):
            door=cmd('const d=dev.g.doors['+str(j)+'];g.teleport({...d,y:d.floor});const q=g.context();return [d.caption||d.name,q?.type,q?.door===d,p.y,d.floor]')
            check(door[2],['prompt',i,j,door])
            if not door[2]:continue
            key('e')
            if val("!!document.querySelector('.directory')"):key('1')
            inside=val("[g.room?.title||g.room?.door?.name,g.panel,space.free(p,.311),p.y]")
            check(inside[0] and not inside[1] and inside[2],['room',i,j,inside])
            status['doors'].append([i,j,door,inside])
            if inside[0]:
                body=cmd("""const {hero:a,cam:c}=g,view=dev.stage.camera
                    const first=g.fp&&a.root.visible&&!a.head.visible&&a.shadowHead.visible
                    const pitch=c.pitch;c.pitch=1.526;g.syncPlayer(0);g.updateCamera(0)
                    const seen=a.limbs.every(limb=>{
                       const pos=limb.foot.getWorldPosition(view.position.clone()).project(view)
                       return Math.abs(pos.x)<1&&Math.abs(pos.y)<1&&Math.abs(pos.z)<1
                    })
                    c.pitch=pitch;g.updateCamera(0)
                    return [first,seen]""")
                check(all(body),['eye camera and feet',i,j,body])
                key('Backspace')
                check(val("!g.room&&space.free(p,.311)"),['exit',i,j])
            cmd("if(g.panel)ui.close();if(g.room)g.leaveRoom(false)")
        print(i,count,n,'ok',flush=True)

with sync_playwright() as pw:
    b=pw.chromium.launch(channel=args.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    try:
        run(b.new_page(offline=True,viewport={'width':width,'height':height}))
    finally:
        b.close()
        (out/('guide_'+args.channel+'.json')).write_text(json.dumps(status,ensure_ascii=False,indent=2),encoding='utf-8')
        print(len(status['places']),'stops',len(status['doors']),'doors',status['errors'][:2],status['network'][:2])
    assert not status['failures'] and not status['errors'] and not status['network']
