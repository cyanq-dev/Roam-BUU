"""Exercise privacy, shared campus/room navigation and interrupted sessions.
Generated pixels and loopback only. No internet, user saves or external addresses.
"""
from argparse import ArgumentParser
from pathlib import Path
from duo import ROOT,play,act,js,shot,wait,disconnect
from studio import pick,check_photo

def privacy(a,b):
    for p in (a,b):
        js(p,"""const send=d.net.send.bind(d.net);window.leak=false;window.styles=0
            d.net.send=(o,f)=>{
               const text=JSON.stringify(o)
               if(/data:image|base64|test-pattern|portrait|localPortrait|roam-buu-face/i.test(text))window.leak=true
               if(o.t==='identity')window.styles++
               return send(o,f)
            }""")
    a.locator('#openFit').click()
    pick(a,'tab:2');pick(a,'shirt:11')
    check_photo(a)
    wait(b,'d.peerStyle?.shirt===11&&!d.actor.avatar.head.getObjectByName("localPortrait")')
    js(a,"""d.rename('测试 1');d.rename('测试 2');d.rename('青鸟 <A>');
             for(let i=4;i<=6;i++)g.dress({...g.style,shirt:i},g.portrait)""")
    wait(b,"d.peerName==='青鸟 A'&&d.peerStyle.shirt===6")
    b.locator('#openFriends').tap()
    act(b,'rename')
    b.locator('#playerNick').fill('搭档 B')
    act(b,'saveName');act(b,'back')
    wait(a,"d.peerName==='搭档 B'")
    assert js(a,"return window.styles>=6&&!window.leak&&g.portrait.length>100")
    assert js(b,"return !window.leak&&!g.portrait&&!d.actor.avatar.head.getObjectByName('localPortrait')")
    print('rapid outfit / nickname / local-only photo passed',flush=True)

def third_seat(p):
    assert js(p,"""return new Promise(resolve=>{
       const s=new WebSocket(d.net.ws.url)
       const timer=setTimeout(()=>{s.close();resolve('timeout')},4000)
       s.onmessage=e=>{clearTimeout(timer);s.close();resolve(e.data)}
    })""")=='#FULL'
    wait(p,'d.connected&&d.actor.root.visible')
    print('third seat refused without interrupting the game',flush=True)

def gather(a,b):
    js(b,"const door=g.world.g.doors.find(t=>t.roomPlan==='07A');g.teleport({...door,y:door.floor})")
    wait(a,"Math.hypot(g.player.x-d.peer.x,g.player.z-d.peer.z)>7")
    a.keyboard.press('F2');act(a,'guide')
    wait(a,"g.guide||g.activeStop")
    a.keyboard.press('F2');act(a,'meet')
    wait(a,"!g.panel&&d.peer&&Math.hypot(g.player.x-d.peer.x,g.player.z-d.peer.z)<4")
    js(a,"g.nav(null)")
    js(b,"""const door=g.world.g.doors.find(t=>t.roomPlan==='07A')
             g.teleport({...door,y:door.floor});g.enterSpace(door)
             g.changeFloor(2,{key:'m'})
             g.nextRoom(g.room.g.stations.find(x=>x.kind==='classroom'))""")
    wait(a,"d.peer?.door?.[2]===2&&d.peer.door[3]>0&&!d.actor.root.visible")
    assert not js(a,'return !!g.room')
    a.keyboard.press('F2');act(a,'meet')
    wait(a,"g.room?.parent?.level===2&&d.actor.root.visible")
    wait(b,"d.actor.root.visible")
    assert js(a,"return g.room.parent.number===d.peer.door[3]")
    js(a,'g.leaveRoom(true,true)')
    wait(b,"d.peer.r==='0'&&!d.actor.root.visible")
    b.locator('#partnerHUD').tap();act(b,'meet')
    wait(b,"!g.room&&d.actor.root.visible")
    print('building / classroom / outdoor rendezvous passed',flush=True)

def tour(a,b):
    for i in [1,2,3,4,5,6,7,0]:
        p,q=(a,b) if i%2 else (b,a)
        js(p,"d.propose({kind:'travel',campus:"+str(i)+"})")
        act(q,'yes')
        for v in (a,b):
            wait(v,f"d.connected&&!d.opening&&!g.busy&&!g.panel&&g.plan.index==={i}&&d.peer.r==='{i}'&&d.actor.root.visible",58000)
        if i==5:
            js(a,"""const door=g.world.g.doors.find(t=>t.directory==='robot')
               g.teleport({...door,y:door.floor});g.ui.directory(door);g.ui.handle('roomChoice:2')""")
            wait(b,"d.peer?.door?.[1]===2&&!d.actor.root.visible")
            b.locator('#partnerHUD').tap();act(b,'meet')
            wait(b,"g.room?.g.match&&d.actor.root.visible")
            wait(a,"d.actor.root.visible")
            shot(b,'lab-duo')
            print('sixth-floor training lab passed',flush=True)
        print('campus',i,'passed',flush=True)
    for p in (a,b):assert not js(p,"return window.leak")

def reconnect(a,b):
    js(b,"d.propose({kind:'spar'})")
    act(a,'yes')
    for p in (a,b):wait(p,"d.playing&&s?.kind==='spar'")
    b.keyboard.press('F2')
    wait(a,"d.match.remotePause&&document.querySelector('#partnerHUD').classList.contains('partnerWaiting')")
    js(b,'window.closedSocket=d.net.ws;d.net.ws.close()')
    for p in (a,b):wait(p,'d.connected&&!d.net.returning&&d.actor.root.visible&&!d.match&&!s&&g.active',25000)
    assert js(b,"return d.net.ws!==window.closedSocket&&!d.host&&!window.leak")
    assert js(a,"return d.host&&!window.leak")
    # Explicit quit must still release the slot so either person can open the new room.
    js(b,'d.stop(true)')
    for p in (a,b):wait(p,'!d.connected&&!d.actor&&!d.match&&!s&&g.active')
    for p in (b,a):
        js(p,"d.open('lan');d.net.lan()")
        if p is b:wait(p,"d.net.kind==='lan'&&d.host")
    for p in (a,b):wait(p,"d.connected&&d.actor.root.visible&&d.gotReady&&!d.match&&!g.panel")
    assert js(a,"return !d.host&&g.portrait.length>100&&!window.leak")
    assert js(b,"return d.host&&d.peerStyle.shirt===6&&!window.leak&&!d.actor.avatar.head.getObjectByName('localPortrait')")
    disconnect(b,a)
    print('interrupted while paused / automatic resume / explicit exit / reversed seats passed',flush=True)

if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--rtc',action='store_true')
    args=ap.parse_args()
    with play(args.root.resolve(),args.rtc) as (a,b):
        if not args.rtc:third_seat(a)
        privacy(a,b)
        gather(a,b)
        tour(a,b)
        if args.rtc:disconnect(a,b)
        else:reconnect(a,b)
