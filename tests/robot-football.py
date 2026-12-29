"""Offline integration: real UI events, both match sizes, pickers, replay and leaving.
Run with the system Python and Playwright. Optional --mobile, --webkit, --shots.
"""

from pathlib import Path
import argparse, json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / ".qa"
out.mkdir(exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument("--html", type=Path, default=root / "index.html")
parser.add_argument("--mobile", action="store_true")
parser.add_argument("--webkit", action="store_true")
parser.add_argument("--shots", action="store_true")
args = parser.parse_args()
mobile = args.mobile or args.webkit
name = "ios" if args.webkit else "phone" if mobile else "pc"
errors = []
checks = []
metrics = {}
with sync_playwright() as pw:
    b = (
        pw.webkit.launch(headless=True)
        if args.webkit
        else pw.chromium.launch(
            channel="chrome", headless=True, args=["--enable-gpu", "--use-angle=d3d11"]
        )
    )
    p = b.new_page(
        viewport=dict(width=844, height=390) if mobile else dict(width=1440, height=810),
        has_touch=mobile,
        is_mobile=mobile,
        device_scale_factor=1.5 if mobile else 1,
        offline=True,
    )
    p.set_default_timeout(14000)
    p.on("pageerror", lambda x: errors.append(x.stack[:470]))
    p.on("console", lambda msg: errors.append(msg.text[:380]) if msg.type == "error" else None)
    p.on(
        "request",
        lambda req: (
            errors.append(req.url[:95])
            if req.url.startswith(("https:", "http:", "wss:", "ws:"))
            else None
        ),
    )
    # Some webviews do not allow programmatic fullscreen. Exercise that fallback.
    p.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")

    def js(body):
        return p.evaluate(
            """()=>{ const {game:g,stage,ui:u}=dev, r=g.room,s=r?.match,m=s?.sim,v=r?.g.match,
            draw=()=>{g.syncPlayer(0);g.updateCamera(.05);g.draw(.016);if(g.active)u.tick()},
            step=n=>{for(let i=0;i<n&&g.active;i++)g.update(1/60);draw()};"""
            + body
            + "}"
        )

    def verify(title, test):
        if not js("return !!(" + test + ")"):
            result = js(
                "return [g.panel,s?.size,m?.phase,m?.control,m?.owner,m?.time,g.context()?.text,g.player.y]"
            )
            raise AssertionError((title, result, errors[:2]))
        checks.append(title)

    def snap(n, always=False):
        if args.shots or always:
            p.screenshot(path=str(out / ("robots-" + name + "-" + n + ".jpg")), quality=94, scale="css")

    def tap(selector):
        el = p.locator(selector).first
        el.tap() if mobile else el.click()

    def act(what):
        tap('[data-do="robot:' + what + '"]')

    def key(code):
        if mobile:
            tap('#touchActions [data-pad="' + code + '"]')
        else:
            p.keyboard.press(code)

    def tick(n=1):
        js(f"step({n})")

    def fits(sel):
        verify(
            "screen " + sel,
            """[...document.querySelectorAll('"""
            + sel
            + """')].filter(t=>t.offsetWidth>0).every(t=>{
            const b=t.getBoundingClientRect();return b.top>=-1&&b.bottom<=innerHeight+1&&b.left>=-1&&b.right<=innerWidth+1})""",
        )

    def change_size(w, h):
        p.set_viewport_size({"width": w, "height": h})
        p.wait_for_timeout(320)
        js("draw()")

    try:
        p.goto(
            args.html.resolve().as_uri() + "?qa&campus=" + ("5" if args.webkit else "0"),
            wait_until="domcontentloaded",
            timeout=150000,
        )
        p.wait_for_function("window.framesDrawn>5", timeout=140000)
        p.wait_for_selector("#loader.done", state="attached")
        if mobile:
            tap("#sportsOpen")
        else:
            p.keyboard.press("o")
        fits(".robotTravel, .sportsClose, .sportsTabs button")
        act("travel")
        p.wait_for_selector(".botDuel", timeout=110000)
        verify(
            "travel to Gongti",
            'g.plan.index===5&&r.door.area==="hall6"&&r.g.seats.length===0&&!r.g.blocks.some(b=>["chair","table"].includes(b.tag))',
        )
        verify(
            "walkable entrance", 'g.space.free(g.player,.31)&&g.context()?.station?.kind==="robotKick"'
        )
        verify(
            "two workbenches and two technicians",
            '["workbench","technician","booster"].every(tag=>r.g.blocks.filter(b=>b.tag===tag).length===2)',
        )
        verify("official rigs", 'r.g.demonstrators.map(a=>a.bones.length).join()==="23,32"')
        p.wait_for_function('[...document.querySelectorAll(".botTeam img")].every(t=>t.naturalWidth>0)')
        js("dev.freeze=true")
        snap("setup")
        if mobile:
            for size in [(640, 360), (568, 320), (667, 375), (390, 844), (844, 390)]:
                change_size(*size)
                fits(".botDesk button")
                snap("setup-" + str(size[0]))
        act("homeT2")
        act("awayK1")
        act("size5")
        act("duration180")
        fits(".botDesk button")
        verify(
            "lineup changes",
            'g.robotOptions.size===5&&g.robotOptions.home==="T2"&&g.robotOptions.away==="K1"&&g.robotOptions.duration===180',
        )
        act("start")
        verify(
            "5v5",
            'v.roster.length===10&&m.players.length===10&&m.players[0].type==="T2"&&m.players[5].type==="K1"&&!v.cover.visible',
        )
        verify(
            "hero hidden and correct camera",
            "!g.hero.root.visible&&!g.shadow.visible&&stage.camera.position.y>5&&v.field.visible",
        )
        snap("five")
        if mobile:
            verify(
                "game controls",
                'document.querySelectorAll("#touchActions button").length===4&&document.getElementById("quickSkills").hidden',
            )
            fits("#touchActions button, #stick, .botButtons button")
            change_size(390, 844)
        tick(210)
        verify(
            "no early pressure",
            'm.phase==="kickoff"&&m.owner===null&&m.last===null&&m.ball.x===0&&m.ball.z===0&&m.teams[1].every(p=>p.x>p.rad&&Math.hypot(p.x,p.z)-p.rad>=1.5&&!p.vx&&!p.vz)'
        )
        verify("kick-off countdown", 'v.zone.visible&&document.getElementById("botCall").innerText.includes("7 s")')
        fits("#botCall")
        key("KeyQ")
        tick()
        verify("manual switch", "m.control!==1&&!m.players[m.control].keeper")
        # Pick a projected teammate in screen coordinates, including a rotated phone.
        a = js("""const p=m.players[1],v1=stage.camera.position.clone().set(p.x,.76,p.z).project(stage.camera)
        const x=(1+v1.x)*.5,y=(1-v1.y)*.5
        return document.documentElement.classList.contains('turned')?[(1-y)*innerWidth,x*innerHeight]:[x*innerWidth,y*innerHeight]""")
        p.touchscreen.tap(*a) if mobile else p.mouse.click(*a)
        tick()
        verify("tap a teammate", "m.control===1")
        verify("choosing does not take the kick", 'm.phase==="kickoff"&&m.ball.x===0&&m.ball.z===0')
        if mobile:
            change_size(844, 390)
        key("KeyE")
        tick(5)
        verify("ball stays before contact", 'm.phase==="kickoff"&&m.last===null&&v.zone.visible')
        tick(5)
        verify("pass and switch", "m.stats[0].passes===1&&m.control!==1&&m.ball.target===m.control")
        tick(40)
        verify("received by teammate", "m.stats[0].completed===1")
        verify("goal is now legal", '!m.restriction&&!v.zone.visible&&document.getElementById("botCall").hidden')
        act("view") if mobile else p.keyboard.press("v")
        tick(4)
        verify("tracking camera", "s.camera===1&&stage.camera.position.y<7")
        snap("track")
        act("pause") if mobile else p.keyboard.press("Escape")
        verify("pause", 'g.panel==="robotPause"&&!g.active&&!document.pointerLockElement')
        fits(".botDesk button")
        snap("pause")
        act("again")
        key("KeyF")
        tick(11)
        verify("lead pass", 'm.ball.kind==="through"&&m.stats[0].passes===1')
        act("pause")
        act("again")
        tick(84)
        if mobile and not args.webkit:
            session = p.context.new_cdp_session(p)

            def touch(which, *points):
                pts = [
                    dict(id=i + 1, x=x, y=y, radiusX=3, radiusY=3, force=0.8)
                    for i, (x, y) in enumerate(points)
                ]
                session.send("Input.dispatchTouchEvent", {"type": "touch" + which, "touchPoints": pts})

            def center(sel, dx=0):
                rect = p.locator(sel).bounding_box()
                return (rect["x"] + rect["width"] * (0.5 + dx), rect["y"] + rect["height"] * 0.5)

            pad = center("#stick", 0.307)
            ball = center('#touchActions [data-pad="Space"]')
            touch("Start", pad)
            touch("Start", pad, ball)
            tick(23)
            verify("stick aims a stationary kick", "u.touch.x>.8&&m.charge>.3&&m.ball.x===0&&m.last===null")
            snap("charge")
            touch("End")
        elif mobile:
            key("Space")
        else:
            p.keyboard.down("d")
            p.keyboard.down("Space")
            tick(24)
            verify("aim before first kick", "m.charge>.36&&m.ball.x===0&&m.last===null&&m.players[1].vx===0")
            snap("charge")
            p.keyboard.up("Space")
            p.keyboard.up("d")
        tick(15)
        verify("release kick", "m.stats[0].shots===1&&m.charge===null&&m.ball.vx>0")
        snap("shot")
        if not args.webkit:
            act("pause")
            act("again")
            key("KeyE")
            tick(43)
            verify("received", "m.owner===m.control&&m.stats[0].completed===1")
            start_x = js("return m.players[m.control].x")
            if mobile:
                touch("Start", pad)
                touch("Start", pad, ball)
            else:
                p.keyboard.down("d")
                p.keyboard.down("Space")
            tick(10)
            verify("run while charging", f"m.charge>.12&&m.players[m.control].x>{start_x}+.02")
            if mobile:
                touch("End")
            else:
                p.keyboard.up("Space")
                p.keyboard.up("d")
        # Drop the ball just inside each exit plane, then let the normal
        # physics, restart, touch UI and camera handle it.
        for kind,title,x,z,vx,vz,bx,bz in [
            ("kickIn","边线球",-6.81,4.60,0,2,-6.81,4.5),
            ("kickIn","边线球",6.81,4.60,0,2,6.81,4.5),
            ("corner","角球",7.1,3.3,2,0,7,4.5),
            ("goalKick","球门球",-7.1,2.1,-2,0,-6,2),
        ]:
            act("pause")
            act("again")
            key("KeyE")
            tick(12)
            js(f"""m.owner=null;m.last=1;m.restriction=null
               Object.assign(m.ball,{{x:{x},z:{z},vx:{vx},vz:{vz},y:.46,vy:0,kicker:null,target:null}})
               step(72)""")
            verify("placement "+kind, f'm.setPlay?.kind==="{kind}"&&m.ball.x==={bx}&&m.ball.z==={bz}&&m.owner===null')
            verify("distance "+kind, 'm.teams[1].every(p=>Math.hypot(p.x-m.ball.x,p.z-m.ball.z)-p.rad>=1.5)&&v.zone.visible')
            verify("banner "+kind, f'document.getElementById("botCall").innerText.includes("{title}")&&document.getElementById("botCall").innerText.includes("44 s")')
            fits("#botCall")
            snap(kind)
            if mobile and kind in ("kickIn", "corner"):
                change_size(568, 320)
                tick(60)
                # The ball and the taker's torso have to be clear of each
                # button on both sides, including after choosing a receiver.
                key("KeyQ")
                tick(45)
                verify("small screen restart "+str(bx), """(()=>{
                    const p=m.players[m.setPlay.taker],c=stage.camera
                    const panels=[...document.querySelectorAll('#stick,#touchActions button,#botCall,.botScore')]
                    return [[m.ball,.166],[p,.64]].every(([q,h])=>{
                        const v=c.position.clone().set(q.x,h,q.z).project(c)
                        const x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2
                        return x>10&&x<innerWidth-10&&y>10&&y<innerHeight-10&&panels.every(el=>{
                            const r=el.getBoundingClientRect()
                            return x<r.left-8||x>r.right+8||y<r.top-8||y>r.bottom+8
                        })
                    })
                })()""")
                verify("delivery button", 'document.querySelector(\'#touchActions [data-pad="KeyE"] span\').innerText==="发球"')
                snap(kind+"-small-"+("left" if bx<0 else "right"))
                change_size(844, 390)
            act("pause")
            saved=js("return m.wait")
            tick(55)
            assert saved==js("return m.wait")
            act("resume")
            key("KeyE")
            tick(12)
            verify("delivery "+kind, 'm.phase==="live"&&!v.zone.visible&&m.last===0&&m.stats[0].passes===2')
        act("pause")
        act("again")
        tick(599)
        verify("protected until deadline", 'm.phase==="kickoff"&&m.last===null')
        tick(1)
        verify("open after deadline", 'm.phase==="live"&&!m.setPlay&&!v.zone.visible&&m.wait===0')
        act("pause")
        act("pick")
        act("size3")
        act("duration90")
        act("homeK1")
        act("awayK1")
        act("start")
        verify("3v3 same model", 'm.players.length===6&&m.players.every(p=>p.type==="K1")')
        # Let a real match run all the way to the end, no teleports or score editing.
        js("step(60*176)")
        verify(
            "result panel",
            's.done&&m.remaining===0&&g.panel==="robotPause"&&g.catalog.records["gtbl:robots:3:K1:K1:90"]===m.score[0]',
        )
        verify("goal recorded", "s.goalClip?.length>1")
        fits(".botDesk button")
        snap("result")
        before = js("return JSON.stringify(m)")
        act("review")
        tick(40)
        verify(
            "slow motion", '!!s.replay&&v.cover.visible&&stage.camera.position.y<2.5&&m.phase==="done"'
        )
        snap("review")
        tick(570)
        assert before == js("return JSON.stringify(m)")
        verify("review completed", '!s.replay&&g.panel==="robotPause"&&s.done')
        act("again")
        verify("retry resets", 'm.time===0&&m.remaining===90&&m.score.join()==="0,0"')
        act("pause")
        act("pick")
        act("homeT2")
        act("awayT2")
        act("practice")
        verify(
            "real-field penalties",
            'v.roster.length===2&&!s.sim&&v.cover.visible&&v.roster.every(a=>a.type==="T2")',
        )
        key("KeyA")
        tick()
        verify("aim left", "s.k===-1")
        snap("penalty")
        key("KeyD")
        for i in range(5):
            key("Space")
            tick(110)
        verify(
            "penalty record",
            'g.panel==="robotPause"&&s.history.length===5&&s.scored===s.history.filter(Boolean).length',
        )
        act("exit")
        verify(
            "restored room",
            '!s&&v.cover.visible&&!v.field.visible&&g.hero.root.visible&&g.context()?.station?.kind==="robotKick"',
        )
        snap("room")
        for i, x in enumerate([1.55, 3.38]):
            js(f"Object.assign(g.player,{{x:{x},z:4.10}});draw()")
            verify(
                "demo " + str(i),
                f'g.context()?.station?.kind==="robotDemo"&&g.context().station.index==={i}',
            )
            if mobile:
                tap('#touchPrompt [data-pad="KeyE"]')
            else:
                p.keyboard.press("e")
            tick(47)
            verify("plays " + str(i), f"r.g.demonstrators[{i}].demoAt>0")
            snap("demo" + str(i))
        if mobile:
            tap('#touchActions [data-pad="Backspace"]')
        else:
            p.keyboard.press("Backspace")
        verify("back at exterior door", "!r&&g.space.free(g.player,.30)&&g.player.y>.8")
        metrics = js(
            "return {frame:g.frame,points:g.catalog.records,renderer:stage.renderer.info.render}"
        )
        assert not errors, errors[:3]
    except Exception:
        snap("failure", True)
        raise
    finally:
        b.close()
        print(name, len(checks), checks[-2:], errors[:2], flush=True)
        (out / ("robots-" + name + ".json")).write_text(
            json.dumps(dict(checks=checks, errors=errors, metrics=metrics), ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
