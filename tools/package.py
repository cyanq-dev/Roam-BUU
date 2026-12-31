"""Produce a local game/source archive from an explicit list of project files."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
import argparse

ROOT=Path(__file__).resolve().parents[1]
DEFAULT=ROOT/'联大漫游-2.2校园树影版-全端与源码.zip'
PLAYER=ROOT/'联大漫游-2.2校园树影版-Windows与手机试玩.zip'
WEB=ROOT/'联大漫游-2.2校园树影版-手机与电脑网页.zip'


def contents(player=False,web=False):
    files=[ROOT / s for s in ('index.html','全屏启动.cmd','联大漫游.exe','快速开始.txt',
                              'docs/第三方许可.txt','docs/空间数据.md','docs/树木数据.md','docs/复原依据.md','docs/建筑索引.md',
                              'desktop/runtime/Microsoft.Web.WebView2.Core.dll',
                              'desktop/runtime/Microsoft.Web.WebView2.WinForms.dll',
                              'desktop/runtime/WebView2Loader.dll','desktop/runtime/LICENSE.txt','desktop/runtime/NOTICE.txt')]
    if web:
        files=[p for p in files if p.name!='联大漫游.exe' and 'desktop' not in p.relative_to(ROOT).parts]
    else:
        files.extend([ROOT/'手机试玩.exe',ROOT/'desktop/phone/LICENSE.txt'])
    if player or web:
        assert all(p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(ROOT) for p in files)
        return files
    files.extend(ROOT / s for s in ('join.html','.gitattributes','assets/invite-textures.json','tools/prepare-lod.ps1',
                              'README.md','package.json','package-lock.json','.gitignore',
                              'desktop/Campus.cs','desktop/build.ps1','desktop/app.manifest','desktop/campus.ico',
                              'desktop/Phone.cs','desktop/PlayWindow.cs','desktop/RoomBridge.cs','desktop/RemoteRoom.cs','desktop/build-phone.ps1','desktop/phone/QRCoder.dll',
                              'docs/验证记录.md','docs/玩家指南.md','docs/开发指南.md','previews/index.html','previews/近身招式演示.mp4','previews/骑行侧踹演示.mp4',
                              'previews/校园运动实机.mp4','previews/机器人足球实机.mp4','previews/开放挑战实机.mp4'))
    files.extend(ROOT/'play'/f'core-{i}.txt' for i in range(6))
    patterns={'src':('*.js','*.css','*.html'), 'assets':('*.jpg','*.hdr','booster.json','lineup-*.webp'),
              'tools':('*.mjs','*.py'), 'tests':('*.py','*.mjs','*.js'),
              'previews':('*.jpg',)}
    for folder,ext in patterns.items():
        for pattern in ext:
            files.extend((ROOT/folder).glob(pattern))
    assert len(list((ROOT/'assets').glob('view_*.jpg')))==8
    assert {p.stem for p in (ROOT/'assets').glob('action-*.jpg')}=={'action-'+k for k in ('flag','spar','air','lights','chase','hide','derby')}
    assert len(list((ROOT/'previews').glob('*.jpg')))==108
    assert all(p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(ROOT) for p in files)
    return sorted(files,key=lambda p:p.as_posix())


def package(out,player=False,web=False):
    targets={'联大漫游/'+p.relative_to(ROOT).as_posix():p for p in contents(player,web)}
    with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=7) as z:
        for name,source in targets.items():
            z.write(source,name)
    with ZipFile(out) as z:
        assert z.testzip() is None
        assert set(z.namelist())==set(targets)
        for name,source in targets.items():
            assert z.read(name)==source.read_bytes(),name
    for p in (ROOT/'index.html',out):
        print(p.name,round(p.stat().st_size/1048576,2),'MiB',sha256(p.read_bytes()).hexdigest())
    print('Verified',len(targets),'files')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--out',type=Path)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--player',action='store_true')
    mode.add_argument('--web',action='store_true')
    args=parser.parse_args()
    if args.out is None:args.out=WEB if args.web else PLAYER if args.player else DEFAULT
    if args.out.suffix.lower()!='.zip':
        parser.error('Output must be a ZIP file')
    package(args.out,args.player,args.web)
