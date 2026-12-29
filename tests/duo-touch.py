"""Two touch players using the Windows LAN helper. No game hooks for controls."""
from argparse import ArgumentParser
from pathlib import Path
from duo import ROOT,play,shot,wait,js

def tap(p,selector):
    p.locator(selector).first.tap()

def action(p,id):
    tap(p,'[data-room="'+id+'"]')

def pad(p,key):
    tap(p,'#touchActions [data-pad="'+key+'"]')

def run(a,b):
    tap(b,'#openFit')
    tap(b,'[data-fit="tab:2"]')
    tap(b,'[data-fit="preset:1"]')
    tap(b,'[data-fit="shirt:8"]')
    tap(b,'[data-fit="tab:3"]')
    tap(b,'[data-fit="kit:2"]')
    tap(b,'[data-fit="paint:8"]')
    tap(b,'[data-fit="save"]')
    wait(a,"d.actor.style.shirt===8&&d.actor.style.bicycle.kit===2")
    tap(a,'#openFriends')
    action(a,'play')
    action(a,'game:track:bicycle')
    shot(b,'vertical-invite')
    action(b,'yes')
    for p in (a,b):
        wait(p,"d.playing&&s?.sim.elapsed>0",48000)
        assert p.locator('#touchActions [data-pad="KeyR"]').count()==0
        assert p.locator('#touchActions [data-pad="Escape"]').text_content()=='暂停'
    pad(b,'KeyQ')
    wait(a,"s.sim.battle.riders[0].taken===1")
    wait(b,"s.sim.battle.riders[0].hits===1")
    shot(b,'vertical-race')
    pad(a,'Escape')
    wait(b,"d.match.remotePause&&!g.active")
    shot(b,'vertical-pause')
    action(a,'resume')
    wait(b,'g.active')
    b.set_viewport_size({'width':844,'height':390})
    wait(b,"g.active&&innerWidth===844")
    pad(b,'Escape')
    action(b,'leaveGame')
    for p in (a,b):wait(p,"!d.match&&!s&&g.active")
    tap(b,'#openFriends')
    action(b,'travel')
    action(b,'trip:2')
    action(a,'yes')
    for p in (a,b):wait(p,"!d.opening&&g.plan.index===2&&d.actor?.root.visible&&g.active",60000)
    tap(b,'#partnerHUD')
    action(b,'leave')
    for p in (a,b):wait(p,"!d.connected&&!d.actor&&g.active")
    print('two touch clients, wardrobe / portrait rotation / bicycle kick / pause / travel / leave passed',flush=True)

if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--webkit',action='store_true')
    args=ap.parse_args()
    with play(args.root.resolve(),both_touch=True,webkit=args.webkit) as pair:run(*pair)
