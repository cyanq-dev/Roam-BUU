"""Run all four open-world activities on each campus, optionally ride all tracks."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--html',type=Path,default=root/'index.html')
parser.add_argument('--channel',default='chrome')
parser.add_argument('--mobile',action='store_true')
parser.add_argument('--rides',action='store_true')
parser.add_argument('--start',type=int,default=0)
opt=parser.parse_args()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling'])
    dims=(844,390) if opt.mobile else (1280,720)
    p=b.new_page(viewport=dict(zip(['width','height'],dims)),offline=True,is_mobile=opt.mobile,has_touch=opt.mobile)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.on('console',lambda m:errors.append(m.text[:400]) if m.type=='error' else None)
    p.goto(opt.html.resolve().as_uri()+'?qa&campus='+str(opt.start),timeout=150000)
    p.wait_for_function('window.framesDrawn>4',timeout=120000)
    script=(root/'tests/challenge-cases.js').read_text(encoding='utf-8')
    rows=[]
    try:
        for i in range(opt.start,8):
            row=p.evaluate(script,dict(index=i,rides=opt.rides))
            print(row,flush=True)
            rows.append(row)
        total=lambda k:sum(r[k] for r in rows)
        assert total('stars')==12*(8-opt.start) and total('shards')==5*(8-opt.start)
        assert not total('heroClips') and not total('rivalClips')
        if opt.rides and not opt.start:assert total('rides')==36 and total('wins')==36
        assert not errors,errors
        print('PASS',total('stars'),'stars',total('shards'),'shards',total('wins'),'bike wins')
    finally:
        if errors:print(errors)
        b.close()
