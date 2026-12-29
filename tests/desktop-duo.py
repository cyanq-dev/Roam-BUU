"""Use the real embedded WebView2 host and a touch Chromium client over loopback."""
import argparse
from pathlib import Path
import subprocess
import time
import sys
from urllib.parse import urlsplit
import socket
from playwright.sync_api import sync_playwright
from duo import ROOT,ARGS

def verify(folder,decode):
    exe=folder/'联大漫游.exe'
    proc=subprocess.Popen([str(exe),'--verify-room','--window'],cwd=folder,creationflags=subprocess.CREATE_NO_WINDOW)
    prefix=folder/'.qa'/f'native-{proc.pid}'
    try:
        for _ in range(950):
            if prefix.with_suffix('.txt').is_file() and prefix.with_suffix('.txt').stat().st_size>20:break
            assert proc.poll() is None,'desktop host exited while starting'
            time.sleep(.1)
        url=prefix.with_suffix('.txt').read_text(encoding='utf-8-sig')
        assert url.startswith('http://127.0.0.1:') and url.endswith('?duo=1')
        if decode:
            sys.path.insert(0,str(ROOT/'.qa/qr-check'))
            import zxingcpp
            from PIL import Image
            with Image.open(prefix.with_suffix('.png')) as image:
                code=zxingcpp.read_barcode(image)
                assert code and code.text==url,'native QR failed to decode'
            print('native Windows room QR decoded',flush=True)
        with sync_playwright() as pw:
            b=pw.chromium.launch(channel='chrome',headless=True,args=ARGS)
            p=b.new_page(viewport={'width':812,'height':375},has_touch=True,is_mobile=True)
            p.set_default_timeout(37000)
            errors=[]
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.goto(url,timeout=60000)
            p.locator('[data-room=yes]').tap()
            p.wait_for_selector('.board-spar')
            p.wait_for_function("document.querySelector('#actionCount')?.hidden")
            p.keyboard.down('d')
            p.wait_for_timeout(1360)
            p.keyboard.up('d')
            for _ in range(12):
                btn=p.locator('#touchActions [data-pad=Digit1]')
                if not btn.is_visible():break
                btn.tap()
                p.wait_for_timeout(370)
            p.wait_for_selector('.board-spar',state='hidden')
            p.locator('#partnerHUD').tap()
            p.locator('[data-room=leave]').tap()
            p.wait_for_selector('#partnerHUD',state='hidden')
            assert not errors,errors[:2]
            assert proc.wait(timeout=22)==0 and prefix.with_suffix('.ok').read_text()=='paired'
            b.close()
        with socket.socket() as s:
            s.settimeout(2)
            assert s.connect_ex(('127.0.0.1',urlsplit(url).port))!=0
        print('WebView2 native host + touch guest, invitation, spar, shutdown passed')
    finally:
        if proc.poll() is None:
            proc.terminate()
            proc.wait(timeout=12)

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--decode',action='store_true')
    a=ap.parse_args()
    verify(a.root.resolve(),a.decode)
