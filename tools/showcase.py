"""Capture real game frames for the offline package. Uses a fresh browser profile."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "previews"
OUT.mkdir(exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument("--channel", default="chrome")
parser.add_argument("--width", type=int, default=1920)
parser.add_argument("--html", type=Path, default=ROOT/"index.html")
parser.add_argument("--new-only", action="store_true")
parser.add_argument("--skills-only", action="store_true")
parser.add_argument("--frames-only", action="store_true")
parser.add_argument("--field-only", action="store_true")
parser.add_argument("--out", type=Path, default=OUT)
args = parser.parse_args()
OUT = args.out.resolve()
OUT.mkdir(exist_ok=True,parents=True)


def capture(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(e.stack))
    page.on("console", lambda msg: errors.append(msg.text[:500]) if msg.type == "error" else None)
    page.goto(args.html.resolve().as_uri() + "?qa&campus=0")
    page.wait_for_function("window.framesDrawn > 4", timeout=65000)
    page.wait_for_timeout(640)

    def run(code):
        return page.evaluate("()=>{const {game:g,stage:s,p,ui}=dev;" + code + "}")

    def take(title, wait=320):
        page.wait_for_timeout(wait)
        assert not errors, errors
        page.screenshot(path=str(OUT / (title + ".jpg")), quality=93)
        print(title, flush=True)

    def setup(light=1):
        run("""
          dev.freeze=true
          if(g.panel)ui.close()
          g.cancelActivity()
          document.getElementById('notes').hidden=true
          g.cam.first=false;g.noHud=false
          g.teleport(p.spawn)
          g.settings.light=%d
          s.weather(g.settings.light,true)
          ui.close()
        """ % light)

    def play(code, ticks=3):
        run(code + """
          for(let k=0;k<%d;k++)g.update(1/60)
          g.draw(.019);ui.tick()
        """ % ticks)

    def lens(name, index, light=1):
        setup(light)
        run("""
          g.teleport(p.stops[%d])
          g.photo()
          g.draw(.016)
          document.getElementById('hud').hidden=true
        """ % index)
        take(name, 180)

    def angle(name, position, light=1):
        setup(light)
        run("dev.aim(" + position + ");g.world.people.tick(0,g.t,s.camera,g.player,false);g.draw(.016)")
        take(name, 190)

    def elevation(name, lot, light=1):
        setup(light)
        run("""
          ui.open('map')
          ui.map.selectBuilding(p.buildings[%d])
          ui.handle('elevation')
          g.draw(.016)
          document.getElementById('hud').hidden=true
          if (!g.postcard?.buildingTitle) throw Error('No preset')
        """ % lot)
        take(name, 220)

    # Capture the shipped HD option. Positions are staged for illustrating
    # controls. The gestures, item meshes and impacts run through game logic.
    run("s.setQuality(2);g.settings.autoQuality=false;g.settings.quality=2;g.draw(.02)")
    def new_frames():
        setup()
        play("""
           g.goRoom(dev.g.doors.find(d=>d.kind==='cafe'))
           g.noHud=true;g.cam.pitch=1.48;g.player.phase=0
        """)
        take("59-室内第一人称")
        play("g.life.tray={kind:'drink',name:'咖啡',toGo:true};g.cam.pitch=.278",13)
        take("60-手持饮品")
        play("g.life.tray=null;g.life.start('read');g.changeView();g.cam.pitch=.733",83)
        take("61-第一人称阅读")
        setup()
        play("""
           g.teleport({x:56,z:315.9,yaw:1.53});g.summon();g.vehicle();g.changeView()
           g.cam.pitch=.377;g.noHud=true
        """,17)
        take("62-骑行视角")
        setup()
        play("""
           for(const car of g.world.cars)Object.assign(car,car.home)
           const v=g.world.cars.find(o=>o.type==='car')
           g.space.setVehicles(g.world.cars)
           g.teleport(g.parkingSpot(v));g.vehicle()
           const l=g.world.people.list.find(q=>q.route&&!q.runner)
           Object.assign(l,{x:58.7,z:310.7,yaw:-Math.PI/2,impact:null,grace:0})
           l.reaction={yaw:l.yaw,kind:'wave',start:g.t-1.7}
           g.player.ride.speed=10;g.keys.add('KeyW')
           g.noHud=true;window.cast=l
        """,38)
        play("g.keys.clear();g.keys.add('Space')",20)
        run("""
           if(cast.impact?.stage!=='air')throw Error('no launch')
           dev.aim(63.69,1.81,317.18,-.276,-.012,50)
        """)
        take("63-载具碰撞")
        setup()
        run("ui.open('settings')")
        box=page.locator('[data-do="quality:3"]').bounding_box()
        page.mouse.move(box['x']+box['width']*.76,box['y']+box['height']*.54)
        take("64-暂停与鼠标")
        run("ui.close()")

    def skills():
        setup()
        run("g.key('KeyK');g.key('ArrowRight');g.key('ArrowRight')")
        page.mouse.move(36,43)
        take("65-近身招式")
        run("ui.close()")
        # Take game captures at the real interaction point, with the existing
        # mission NPC. Side views use a free camera after the key animation.
        for name,keys,distance,ticks,yaw,angle,high,range_,look,light in [
            ("66-左右直拳","11",1.169,33,1.184,None,0,0,0,1),
            ("67-回旋踢","113",1.125,76,0,None,0,0,0,1),
            ("68-飞踢","4",1.99,24,0,1.326,1.173,3.76,1,1),
            ("69-上勾拳","5",.928,16,1.223,-.106,1.026,3.419,2,2),
            ("70-横肘","6",.883,11,.26,-1.294,1.388,3.156,4,0),
            ("71-扫堂腿","7",1.197,31,.073,1.349,.923,3.281,3,1),
            ("72-飞膝","8",1.225,22,1.092,-.174,1.394,3.59,5,1),
            ("73-正踢","2",1.218,16,-1.13,.327,1.15,3.653,0,2),
            ("74-翻滚闪避","9",6.189,21,-.235,1.262,.831,2.523,0,1),
        ]:
            setup(light)
            run("""g.setLook(%d)
               const v=window.actor=g.world.people.hosts[0],yaw=%f
               Object.assign(v,{...v.home,grace:0,impact:null,reaction:null,route:null,parking:null})
               g.teleport({x:v.x-%f*Math.sin(yaw),z:v.z+%f*Math.cos(yaw),yaw})
               g.cam.first=%s;g.noHud=%s
               g.cam.pitch=g.cam.first?.121:.081
               for(let i=0;i<42;i++)g.update(1/60)
               for(const k of '%s')g.key('Digit'+k)
            """ % (look,yaw,distance,distance,str(keys=='11').lower(),str(angle is not None).lower(),keys))
            play("",ticks)
            if not run("return g.skills.current?.m.key===9||!!g.skills.current?.hit.has(actor)"):
                raise RuntimeError(name+' contact timing')
            if angle is not None:
                run("""const angle=%f,r=%f,y=%f,c=s.camera,here=g.player
                   const mid=g.skills.current.m.key===9?here:{x:(here.x+actor.x)/2,z:(here.z+actor.z)/2}
                   const focus=g.skills.current.m.key===9?.602:g.skills.current.m.key===7?.886:
                      g.skills.current.m.air?1.168:1.011
                   c.position.set(mid.x-Math.sin(angle)*r,y,mid.z+Math.cos(angle)*r)
                   c.rotation.set(-Math.atan2(y-focus,r),-angle,0,'YXZ')
                   c.fov=40;c.updateProjectionMatrix();c.updateMatrixWorld()
                   g.draw(.016);ui.tick()
                """ % (angle,range_,high))
            take(name,185)
        setup()
        run("g.setLook(0)")

    if args.skills_only:
        skills()
        return
    if args.new_only:
        new_frames()
        return

    take("01-青春广场")
    setup()
    run("ui.open('campus')")
    take("02-八校区")
    run("ui.open('map');ui.map.select(p.stops[5])")
    take("03-校园地图")
    lens("04-海棠广场", 3)
    lens("05-知行楼", 2)
    setup()
    play("g.startRace(0);g.keys.add('KeyW');g.keys.add('ShiftLeft');", 255)
    take("06-蓝色跑道")
    setup(3)
    play("g.teleport(p.spawn);", 56)
    take("07-夜游联大")
    setup()
    play("g.goRoom(dev.g.doors.find(d=>d.kind==='class'));g.nextRoom(g.room.g.stations.find(s=>s.kind==='classroom'));")
    take("08-教学楼教室")
    setup()
    play("g.goRoom(dev.g.doors.find(d=>d.kind==='library'));g.key('KeyF');ui.handle('roomChoice:3');")
    take("09-人文馆阅览室")
    setup()
    play("g.teleport({x:298,z:376,yaw:0});g.summon();g.vehicle();g.keys.add('KeyW');", 94)
    take("10-电动车")
    setup()
    play("""
       const v=g.world.cars.find(c=>c.type==='car')
       Object.assign(v,{x:78,z:234.49,yaw:Math.PI*.5+.011})
       g.space.setVehicles(g.world.cars)
       g.teleport(g.parkingSpot(v));g.vehicle()
       g.keys.add('KeyW')
    """, 106)
    take("11-怡慧街驾驶")
    play("g.changeView();g.keys.clear();", 16)
    take("12-驾驶座")
    setup()
    play("g.startHoops();")
    take("13-五点投篮")
    setup(0)
    play("g.practice();")
    take("14-自由射门")
    angle("15-北院航拍", "248,82,254,.601,.664,54")
    angle("23-南院航拍", "264,184,572,-.036,.684,60")
    lens("24-南门与实验楼", 7)
    lens("25-体育中心", 5)
    lens("26-人文馆西立面", 1)
    elevation("27-办公楼", 22)
    elevation("28-博雅书院", 25)
    elevation("29-北广场", 31)
    elevation("30-校医院", 30)
    lens("31-南院食堂", 8)
    lens("32-理工与艺术馆", 11)
    lens("33-教学楼前", 4)
    setup()
    run("ui.open('map');ui.map.selectBuilding(p.buildings[25])")
    take("34-建筑目录")
    setup()
    run("ui.open('missions')")
    take("35-校园活动")
    setup()
    play("g.photo(true);", 48)
    take("58-校园自拍")
    new_frames()
    skills()
    for index, name, spot, light in [
        (1, "16-学院路", 4, 1), (2, "17-外馆斜街", 0, 1),
        (3, "18-红领巾桥", 2, 1), (4, "19-垡头", 0, 1),
        (5, "20-工体北路", 3, 1), (6, "21-蒲黄榆", 0, 1),
        (7, "22-北苑", 4, 1)
    ]:
        page.evaluate("i=>dev.game.visit(i)", index)
        page.wait_for_timeout(740)
        lens(name, spot, light)
    elevation("55-操场西看台", 14)
    lens("56-北苑北教学区", 5)
    lens("57-北苑综合楼", 2)
    assert not errors, errors


def field_images():
    # Captured directly in the offline play-through. Keep the original JPEG bytes.
    for stem, name in [
        ("wcIn", "36-从游咖啡厅"),
        ("cupScore", "37-风味配对"),
        ("atLens", "38-人文馆中庭"),
        ("atStudy", "39-自习间"),
        ("theatre", "40-文理剧场"),
        ("act0", "41-舞台排练"),
        ("wgLunch", "42-第十五食堂"),
        ("onTree", "43-挂心愿卡"),
        ("studio", "44-商务学院教室"),
        ("maker", "45-创格空间"),
        ("stampFinished", "46-徽章压制"),
        ("robotGame", "47-机器人点球"),
        ("phDots", "48-六点练习"),
        ("ph210", "49-蒲黄榆教室"),
        ("byTravel", "50-送行李"),
        ("byOrder", "51-第五食堂"),
        ("byQuiz", "52-报告厅问答"),
        ("byWheels0", "53-北苑健身"),
        ("byTea", "54-北苑茶饮"),
    ]:
        file = ROOT / ".qa" / ("site_" + stem + ".jpg")
        if not file.is_file():
            raise RuntimeError("Run python tests/field.py --size 1440x810 before generating the full gallery")
        (OUT / (name + ".jpg")).write_bytes(file.read_bytes())


if __name__ == "__main__":
    if not args.frames_only and not args.new_only and not args.skills_only: field_images()
    if args.field_only: raise SystemExit
    with sync_playwright() as driver:
        browser = driver.chromium.launch(channel=args.channel, headless=True,
                                         args=["--enable-gpu", "--use-angle=d3d11"])
        page = browser.new_page(offline=True, viewport={"width": args.width, "height": args.width * 9 // 16})
        capture(page)
        browser.close()
