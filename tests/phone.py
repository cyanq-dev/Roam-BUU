"""Verify the opt-in Windows LAN launcher using a loopback-only test, no Wi-Fi sharing."""
from pathlib import Path
from urllib.parse import urlsplit
import subprocess,sys,argparse,socket

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--root',type=Path,default=root)
parser.add_argument('--decode',action='store_true',help='also scan both QR codes with zxing-cpp and Pillow')
base=parser.parse_args()
app=base.root.resolve()/'手机试玩.exe'
qa=app.parent/'.qa'
qr=qa/'loopback-qr.png'
before=qr.stat().st_mtime_ns if qr.is_file() else 0
result=subprocess.run([str(app),'--verify'],cwd=app.parent,creationflags=subprocess.CREATE_NO_WINDOW,timeout=48)
if result.returncode:
    error=qa/'loopback-error.txt'
    raise RuntimeError(error.read_text(encoding='utf-8-sig') if error.exists() else str(result.returncode))
assert qr.stat().st_mtime_ns>before
url=(qa/'loopback-qr.txt').read_text(encoding='utf-8-sig')
parsed=urlsplit(url)
assert parsed.hostname=='127.0.0.1' and parsed.query=='touch=1' and len(parsed.path)>16
with socket.socket() as s:
    s.settimeout(2)
    assert s.connect_ex(('127.0.0.1',parsed.port))!=0,'listener still open after exit'
if base.decode:
    sys.path.insert(0,str(root/'.qa/qr-check'))
    import zxingcpp
    from PIL import Image
    for f in [qr,qa/'loopback-window.png']:
        with Image.open(f) as img:
            decoded=zxingcpp.read_barcode(img)
            assert decoded and decoded.text==url,(f,decoded)
    print('PASS QR image and rendered window both scan')
print('PASS loopback-only transfer, byte equality, invalid paths rejected, shutdown')
