"""Run every sporting venue through the actual offline build with WebGL."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse, json

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--html',type=Path,default=ROOT/'index.html')
parser.add_argument('--mobile',action='store_true')
parser.add_argument('--channel',default='chrome')
parser.add_argument('--start',type=int,default=0)
args = parser.parse_args()

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=args.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling'])
    viewport = dict(width=812,height=375) if args.mobile else dict(width=1280,height=720)
    p = b.new_page(viewport=viewport,has_touch=args.mobile,is_mobile=args.mobile)
    errors = []
    p.on('pageerror',lambda e:errors.append(str(e.stack)))
    p.on('console',lambda m:errors.append(m.text[:440]) if m.type=='error' else None)
    p.goto(args.html.resolve().as_uri()+'?qa&campus='+str(args.start),wait_until='domcontentloaded')
    p.wait_for_function('window.framesDrawn>2',timeout=60000)
    script = (ROOT/'tests/sports-cases.js').read_text(encoding='utf-8')
    report = []
    for index in range(args.start,8):
        info = p.evaluate(script,index)
        print(info,flush=True)
        report.append(info)
        assert not errors, errors
    if not args.start:
        assert sum(len(r['classes']) for r in report)==36
        assert sum(len(r['singles']) for r in report)==13
        assert sum(len(r['kicks']) for r in report)==25
    out = ROOT/'.qa'
    out.mkdir(exist_ok=True)
    mode = 'mobile' if args.mobile else 'desktop'
    (out/f'sports-{mode}.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
    assert not any(row['overlaps'] for row in report), 'check track obstructions'
    print('PASS',args.channel,mode)
    b.close()
