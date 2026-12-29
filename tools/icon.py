"""Compile the game's own title-bar vector mark to a Windows multi-size icon."""
import re, base64, struct
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mark=re.search(r'<link rel="icon" href="([^"]+)"', (root/'src/shell.html').read_text(encoding='utf-8'))[1]
sizes=[16,24,32,48,64,128,256]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    page=b.new_page(offline=True)
    pngs=[base64.b64decode(x) for x in page.evaluate("""async ([src,sizes])=>{
      const img=new Image();img.src=src;await img.decode()
      return sizes.map(n=>{
        const c=document.createElement('canvas');c.width=c.height=n
        c.getContext('2d').drawImage(img,0,0,n,n)
        return c.toDataURL().split(',')[1]
      })
    }""",[mark,sizes])]
    b.close()
table=bytearray(struct.pack('<HHH',0,1,len(sizes)))
offset=6+16*len(sizes)
for n,raw in zip(sizes,pngs):
    table+=struct.pack('<BBBBHHII',n%256,n%256,0,0,1,32,len(raw),offset)
    offset+=len(raw)
(root/'desktop/campus.ico').write_bytes(table+b''.join(pngs))
