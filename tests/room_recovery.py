"""Recover the same two browser seats through the Windows game bridge.
The URLs and the transient in-memory tickets never enter logs or saves.
"""
from pathlib import Path
from argparse import ArgumentParser
from duo import ROOT, play, wait, js

def retry(a,b):
    for p in (a,b):
        wait(p,"d.net.ready&&d.net.resumePass?.length===32",18000)
        assert js(p,"return !JSON.stringify(localStorage).includes(d.net.resumePass)&&!location.href.includes(d.net.resumePass)")
        js(p,"""window.netEvents=[]
            const old=d.net.notify
            d.net.notify=(name,data)=>{
                if(['interrupted','restored','end'].includes(name))netEvents.push(name)
                old(name,data)
            }
            d.wins=[2,1]""")
    for i,p in enumerate([b,a]):
        js(p,"""window.prev=d.net.ws;d.net.ws.close()""")
        for t in (a,b):
            wait(t,"netEvents.filter(q=>q==='restored').length==="+str(i+1)+"&&d.connected&&d.actor?.root.visible&&g.active",25000)
            assert js(t,"return netEvents.slice(-2).join(',')==='interrupted,restored'&&d.wins.join(',')==='2,1'&&!!d.net.resumePass")
        assert js(p,'return d.net.ws!==window.prev&&d.net.ws.readyState===1')
        assert js(a,'return d.host') and not js(b,'return d.host')
        js(a,"g.climate.change('climate',"+str(i+2)+");d.sendPose(true)")
        wait(b,"g.climate.state.mode==="+str(i+2))
        print('PASS seat',int(js(p,'return d.slot')),'resumed, original roles, wins, weather and movement preserved',flush=True)
    js(a,'d.stop(true)')
    for p in (a,b):
        wait(p,"!d.connected&&!d.net.ready&&!d.net.returning&&!d.net.resumePass")
    print('PASS intentional leave stays disconnected',flush=True)
if __name__=='__main__':
    args=ArgumentParser()
    args.add_argument('--root',type=Path,default=ROOT)
    with play(args.parse_args().root.resolve()) as peers:
        retry(*peers)
