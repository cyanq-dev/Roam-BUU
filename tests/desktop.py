"""Run only the packaged hidden WebView2 verification mode with an isolated test profile."""
from pathlib import Path
import argparse, json, subprocess, sys
import hashlib
from struct import unpack
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--root',type=Path,default=root)
args=parser.parse_args()
base=args.root.resolve()
app=base/'联大漫游.exe'
report=base/'.qa/window-check.json'
native=base/'desktop/runtime'
for f in [app,base/'index.html',native/'LICENSE.txt',native/'NOTICE.txt',native/'WebView2Loader.dll',native/'Microsoft.Web.WebView2.Core.dll',native/'Microsoft.Web.WebView2.WinForms.dll']:
    assert f.is_file() and not f.is_symlink() and f.stat().st_size>0,f
pe=app.read_bytes()
start=unpack('<L',pe[60:64])[0]
assert pe[:2]==b'MZ' and pe[start:start+6]==b'PE\0\0d\x86'
if sys.platform!='win32':
    raise SystemExit('Desktop integration test needs Windows x64 with WebView2')
before=report.stat().st_mtime_ns if report.exists() else 0
opt=subprocess.STARTUPINFO()
opt.dwFlags|=subprocess.STARTF_USESHOWWINDOW
opt.wShowWindow=subprocess.SW_HIDE
result=subprocess.run([str(app),'--verify'],cwd=base,startupinfo=opt,timeout=150)
if result.returncode:
    path=report.with_name('window-error.txt')
    raise RuntimeError(path.read_text(encoding='utf-8-sig') if path.exists() else str(result.returncode))
assert report.stat().st_mtime_ns>before
d=json.loads(report.read_text(encoding='utf-8-sig'))
assert d['full'] and d['local'] and d['campus']=='北四环' and d['frames']>45 and min(d['canvas'])>0,d
assert report.with_suffix('.jpg').stat().st_size>3000
assert d['honors']>=8,d
assert d['skills']==list(range(1,10)) and (report.parent/'window-skills.jpg').stat().st_size>3000
print('PASS desktop app, movement, screen mode, settings cursor, 9 skills, 3-hit combo, F1, honours card, grove viewfinder, snowball hit and return, view, separate QA cache')
print(d)
print(hashlib.sha256(pe).hexdigest())
