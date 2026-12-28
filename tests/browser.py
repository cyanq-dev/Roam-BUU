"""Regression suite for the built, self-contained HTML using an isolated file:// profile.
Usage: python tests/browser.py [--channel chrome|msedge] [--quick] [--html path]"""
import argparse
import json
from pathlib import Path
from time import perf_counter
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '.qa'
OUT.mkdir(exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument('--channel', default='chrome')
parser.add_argument('--html', type=Path, default=ROOT / 'index.html')
parser.add_argument('--quick', action='store_true')
parser.add_argument('--width', type=int, default=1366)
parser.add_argument('--height', type=int, default=768)
opt = parser.parse_args()
report = {'channel': opt.channel, 'campuses': [], 'failures': [], 'errors': [], 'network': []}
url = opt.html.resolve().as_uri()


def require(value, message):
    if not value:
        report['failures'].append(message)
        print('FAIL', message, flush=True)


def run(page):
    page.set_default_timeout(12000)
    page.on('pageerror', lambda err: report['errors'].append(str(err.stack)))
    page.on('console', lambda msg: report['errors'].append(msg.text[:500]) if msg.type == 'error' else None)
    page.on('request', lambda req: report['network'].append(req.url[:200]) if req.url.startswith(('http:', 'https:', 'wss:')) else None)
    evaluate = page.evaluate
    press = page.keyboard.press
    wait = page.wait_for_function

    def get(expr):
        return evaluate('()=>{const {game:g,stage:s,p,space,ui}=dev;return (' + expr + ')}')

    def play(expr):
        return evaluate('()=>{const {game:g,stage:s,p,space,ui}=dev;' + expr + '}')

    def do(action):
        page.locator('#panels [data-do="'+action+'"]').first.click()

    def shot(name, pause=280):
        if opt.quick:
            return
        page.wait_for_timeout(pause)
        page.screenshot(path=str(OUT/(name+'.jpg')), quality=92)

    def hold(key, condition, timeout=8000):
        page.keyboard.down(key)
        try:
            wait(condition, timeout=timeout)
        finally:
            page.keyboard.up(key)

    def jump(i):
        if not get("g.panel==='campus'"):
            press('Tab')
        do(f'switch:{i}')
        wait('()=>dev.p.index==='+str(i)+' && !dev.game.busy && !dev.game.panel', timeout=40000)
        page.wait_for_timeout(330)

    begin = perf_counter()
    page.goto(url+'?qa&campus=0', wait_until='domcontentloaded')
    wait('window.framesDrawn>3', timeout=55000)
    report['start_seconds'] = round(perf_counter()-begin, 2)
    report['viewport'] = evaluate('[innerWidth,innerHeight]')
    print('start', report['start_seconds'], flush=True)
    require(get('p.index===0&&g.book.local&&g.active'), 'offline startup or storage')
    shot('home')
    f0, t0 = evaluate('[framesDrawn,performance.now()]')
    page.wait_for_timeout(1390)
    f1, t1 = evaluate('[framesDrawn,performance.now()]')
    report['fps'] = round((f1-f0)*1000/(t1-t0), 1)
    report['render'] = get('s.renderer.info.render')
    report['gpu'] = get("""(()=>{const gl=s.renderer.getContext();const info=gl.getExtension('WEBGL_debug_renderer_info');return info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):''})()""")
    press('Tab')
    wait("()=>document.querySelectorAll('.portal img').length===8 && [...document.querySelectorAll('.portal img')].every(img=>img.naturalWidth>0)")
    shot('campus')
    press('ArrowRight')
    require(get('ui.chosen>=0&&ui.chosen<8'), 'keyboard campus selector')
    press('Escape')
    press('p')
    require(get("g.inPhoto&&g.photoSpot()?.name==='青春广场'"), 'photo target')
    press('v')
    require(get('!g.postcard&&g.inPhoto'), 'free composition')
    press('v')
    require(get('!!g.postcard&&g.inPhoto'), 'recommended camera')
    shot('photo')
    press('Space')
    wait("()=>dev.game.panel==='picture' && document.querySelector('.shot').naturalWidth>30")
    require(get('g.count===1&&g.album.saved&&g.album.rows[0].blob.size>15000'), 'persisted nonempty JPEG and stamp')
    shot('picture')
    with page.expect_download() as d:
        do('download')
    require(d.value.suggested_filename.endswith('.jpg'), 'photo download')
    d.value.save_as(str(OUT/'photo_download.jpg'))
    press('Enter')
    press('b')
    page.locator('.picCard').first.wait_for()
    shot('album')
    do('openPic:0')
    press('Escape')
    require(get("g.panel==='album'"), 'album back')
    press('Escape')
    press('m')
    do('select:5')
    shot('map')
    do('zoom:1.35')
    do('center')
    do('nav')
    require(get('g.guide?.id===p.stops[5].id && g.line.length>=2'), 'route and selection')
    shot('guide')
    press('m')
    do('select:5')
    do('go')
    require(get('!g.guide&&g.nearSpot()?.id===p.stops[5].id'), 'fast travel')
    shot('travel')
    press('r')
    press('v')
    require(get('g.fp'), 'first-person view')
    shot('first_person')
    press('v')
    press('c')
    hold('Space', 'dev.game.flying.y>64')
    require(get('g.flying.y>63'), 'drone ascent')
    shot('drone')
    press('p')
    require(get('g.flying && g.inPhoto && !g.photoSpot()'), 'aerial photo mode')
    press('Escape')
    press('c')
    press('u')
    wait("document.getElementById('inGame').hidden")
    press('u')
    press('l')
    require(get("!g.settings.sound"), 'sound toggle')
    press('l')
    press('h')
    shot('settings')
    do('look:2')
    do('quality:0')
    do('mini')
    press('Escape')
    require(get("g.settings.look===2&&s.level===0&&!g.settings.minimap"), 'settings')
    shot('low')
    press('h')
    do('look:0')
    do('mini')
    do('quality:2')
    press('Escape')
    press('t')
    shot('sunset', 2000)
    press('t')
    shot('night', 2300)
    require(get('g.settings.light===3'), 'daylight control')
    play('g.settings.light=1;s.weather(1,true)')
    old_yaw = get('g.cam.yaw')
    page.mouse.move(445, 321)
    page.mouse.move(635, 353, steps=6)
    require(abs(old_yaw-get('g.cam.yaw')) > .15, 'mouse look without buttons')
    press('r')
    hold('w', 'dev.game.player.speed>1.6')
    press('Space')
    wait('dev.game.player.y>.32')
    wait('dev.game.player.grounded')
    press('r')
    press('g')
    require(get("g.nearVehicle()?.type==='scooter'"), 'summon scooter')
    press('f')
    require(get("g.player.ride?.type==='scooter'"), 'board scooter')
    if get('!!g.player.ride'):
        shot('scooter')
        hold('w', 'dev.game.player.speed>2.1')
        hold('Space', 'dev.game.player.speed<.02')
        press('f')
        require(get('!g.player.ride'), 'leave scooter')
    press('m')
    do('findCar')
    require(get("g.world.cars[ui.map.sel.parked].type==='car'"),'find nearest parked car')
    shot('parking')
    do('go')
    require(get("g.nearVehicle()?.type==='car'"), 'arrive by driver door')
    press('f')
    require(get("g.player.ride?.type==='car'"), 'board car')
    if get('!!g.player.ride'):
        hold('w','dev.game.player.speed>2.1')
        page.keyboard.down('a')
        shot('car', 320)
        page.keyboard.up('a')
        hold('Space','dev.game.player.speed<.02')
        press('v')
        wait('dev.game.cabin?.root.visible===true')
        require(get("g.fp&&!g.player.ride.root.visible&&g.cabin.nav.version>0"), 'car cabin and dashboard')
        shot('cabin')
        previous = get('g.cabin.next')
        wait('dev.game.cabin.next>'+str(previous))
        require(get("s.renderer.getRenderTarget()===null"), 'mirror restores main framebuffer')
        press('v')
        wait('!dev.game.cabin.root.visible&&dev.game.player.ride.root.visible')
        press('f')
    press('r')
    press('j')
    shot('jobs')
    do('meet:0')
    shot('host')
    press('e')
    require(get("g.panel==='dialog'"), 'meet and talk')
    if get("g.panel==='dialog'"):
        shot('dialog')
        press('e')
        require(get('g.job?.index===0&&g.guide?.type==="drop"'), 'accept errand')
        play('g.teleport(g.guide)')
        press('e')
        require(get("g.jobDone(0)&&g.panel==='dialog'&&!g.job"), 'deliver errand')
        press('e')
    press('j')
    do('basket')
    require(get("g.hoops?.phase==='ready'&&g.hoops.attempt===1"), 'start basketball')
    shot('basket')
    for i in range(5):
        wait("dev.game.hoops.phase==='ready'", timeout=5500)
        page.keyboard.down('Space')
        wait("dev.game.hoops.power>=dev.game.hoops.setup.goal-.021", timeout=5500)
        page.keyboard.up('Space')
        if i==0:
            shot('throw',760)
        wait("dev.game.hoops.phase==='result'", timeout=7000)
        require(get('g.hoops.results.length')==i+1, 'shot counted once')
    wait("dev.game.panel==='dialog'")
    require(get('g.catalog.records[g.hoopKey]>=1'), 'timed shot scored')
    shot('basketResult')
    press('Enter')
    require(get("g.hoops?.attempt===1"), 'play again')
    press('Escape')
    require(get("!g.hoops && !g.ball.root.visible"), 'basketball exit')
    press('j')
    do('soccer')
    wait("dev.game.context()?.type==='kick'")
    shot('penalty',540)
    press('e')
    shot('shot_on_goal',355)
    wait("dev.game.catalog.records['bsh:goals']===1")
    wait("dev.game.context()?.type==='kick'")
    press('Shift+E')
    wait("dev.game.catalog.records['bsh:goals']===2")
    require(get("g.active&&!g.panel"), 'score with both football shot types and keep roaming')
    press('j')
    do('race:0')
    require(get('g.race?.elapsed<0'), 'race countdown')
    shot('race')
    press('r')
    require(get('g.race?.point===1&&g.race?.elapsed<0'), 'race retry')
    press('j')
    do('cancelAct')
    require(get('!g.race&&!g.guide'), 'cancel race')
    press('r')
    jump(0)
    await_visits = []
    for i in range(8):
        if i:
            jump(i)
        shot(f'initial{i}')
        stats = get('(' + (ROOT/'tests'/'inspect.js').read_text(encoding='utf-8') + ')(dev)')
        report['campuses'].append(stats)
        print(str(i),stats['campus'],stats['targets'],'targets,',stats['rooms'],'rooms,',stats['races'],'times,',stats['warnings'],flush=True)
        require(not stats['warnings'], f'{stats["campus"]} route and content checks {stats["warnings"]}')
        await_visits.append(i)
        if i == 0:
            known = set()
            for j, kind in enumerate(get('dev.g.doors.map(v=>v.room||v.kind||v.type)')):
                if kind in known:
                    continue
                known.add(kind)
                play('g.teleport(dev.g.doors['+str(j)+'])')
                press('e')
                require(get('!!g.room'), f'walk inside {j}')
                if get('!!g.room'):
                    shot('room'+str(j))
                    hold('w','dev.game.player.speed>1.05')
                    press('e')
                    require(get('!g.room&&g.active'), 'walk outside')
        if i == 7:
            play('g.teleport(p.stops[2],{remember:true})')
    require(get('g.catalog.visited.length')==len(await_visits),'all visits tracked')
    page.goto(url+'?qa',wait_until='domcontentloaded')
    wait('window.framesDrawn>3', timeout=50000)
    play('return g.album.opening.then(()=>true)')
    require(get('p.index===7&&g.nearSpot()?.id===p.stops[2].id'), 'last position at resume')
    require(get('g.catalog.visited.length===8&&g.album.rows.length===1&&g.book.count("bsh")===1'), 'persistent album, stamps and progress')
    press('b')
    do('passport')
    require(page.locator('button.passRow').count()==8,'passport rows')
    shot('passport')
    with page.expect_download() as exported:
        do('export')
    payload=exported.value.path().read_bytes()
    decoded=json.loads(payload)
    require(len(decoded['visited'])==8 and len(decoded['stamps'])==1 and len(decoded['jobs'])==10 and len(decoded['records'])>=17, 'complete passport backup')
    def merge(data):
        with page.expect_file_chooser() as chooser:
            do('import')
        chooser.value.set_files({'name':'进度.json','mimeType':'application/json','buffer':data})
    merge(b'{}')
    wait("document.querySelector('.passTools p').textContent.includes('无法读取')")
    merge(payload)
    wait("document.querySelector('.passTools p').textContent.includes('已包含')")
    decoded['stamps']['xyl-1']=1700000000000
    merge(json.dumps(decoded).encode('utf-8'))
    wait("dev.game.book.count('xyl')===1")
    press('Escape')
    require(get("g.panel==='album'"), 'passport back to album')
    press('Escape')
    jump(0)
    require(get('g.jobDone(0)&&g.catalog.records["bsh:race:0"]>0'), 'persistent errands and races')
    require(get('g.catalog.records[g.hoopKey]>=1'), 'basketball record persisted')
    report['return_memory'] = get('s.renderer.info.memory')
    print('back in main campus',report['return_memory'],'fps',report['fps'],flush=True)
    page.goto(url,wait_until='domcontentloaded')
    wait("document.querySelector('#loader.done') && !document.getElementById('hud').hidden", timeout=50000)
    require(evaluate('!window.dev'), 'plain HTML does not expose testing globals')
    press('Tab')
    wait("document.querySelectorAll('.portal').length===8")
    press('Escape')
    require(not report['network'], 'no network requests')
    require(not report['errors'], 'no browser errors')


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel=opt.channel, headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--disable-background-timer-throttling'])
    report['version']=browser.version
    page = browser.new_page(viewport={'width': opt.width, 'height': opt.height}, accept_downloads=True, offline=True)
    try:
        run(page)
    except Exception:
        page.screenshot(path=str(OUT/'error.jpg'))
        print('state',page.evaluate('window.dev && [dev.game.panel,dev.game.busy,dev.game.active,dev.p.index]'))
        raise
    finally:
        (OUT/('report_'+opt.channel+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2), encoding='utf-8')
        if report['errors']:
            print('errors',report['errors'][:6])
        browser.close()
assert not (report['errors'] or report['failures'] or report['network']), report['failures']
print('PASSED',opt.channel,flush=True)

