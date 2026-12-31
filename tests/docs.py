"""Validate GitHub-facing links offline, including case and heading anchors."""
from pathlib import Path
import re
from urllib.parse import urlsplit, parse_qs, unquote
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
PAGES = 'cyanq-dev.github.io'
GUIDES = ('README.md', 'docs/玩家指南.md', 'docs/开发指南.md', 'docs/树木数据.md', 'docs/验证记录.md',
          'docs/复原依据.md', 'docs/建筑索引.md', 'docs/空间数据.md')


def slug(heading):
    return ''.join(c for c in heading.strip().lower()
                   if c in ' _-' or unicodedata.category(c)[0] in 'LNM').replace(' ', '-')


def verify(source, url):
    u = urlsplit(url)
    if u.scheme and u.hostname != PAGES:
        assert u.scheme == 'https', (source, url)
        return
    path = unquote(u.path)
    if u.hostname == PAGES:
        assert path.startswith('/Roam-BUU/'), url
        path = path[len('/Roam-BUU/'):]
        folder = ROOT
        args = parse_qs(u.query)
        assert not args.keys() - {'grove', 'robot', 'friends', 'honors', 'challenge', 'snow'}, url
        if 'challenge' in args:
            assert args['challenge'][0] in ('chase', 'hide', 'derby', 'spar', 'air', 'lights', 'flag', 'bike'), url
    else:
        assert not u.netloc and not path.startswith('/'), url
        if not path:
            path = source.name
        folder = source.parent
    dest = (folder / path).resolve()
    assert dest.is_relative_to(ROOT), url
    if dest.is_dir():
        dest /= 'index.html'
    assert dest.is_file(), (source.name, url)
    here = ROOT
    for name in dest.relative_to(ROOT).parts:
        assert name in {p.name for p in here.iterdir()}, url
        here /= name
    if u.fragment:
        data = dest.read_text('utf8')
        anchor = unquote(u.fragment)
        if dest.suffix == '.md':
            assert anchor in {slug(x) for x in re.findall(r'^#{1,6} (.+)$', data, re.M)}, url
        else:
            assert '#'+anchor in data, url


if __name__ == '__main__':
    total = 0
    for name in GUIDES:
        path = ROOT/name
        body = path.read_text('utf8')
        assert body.count(chr(96)*3) % 2 == 0, name
        if name != 'docs/验证记录.md':
            assert 'C:\\BUU' not in body and 'C:\\Users\\' not in body, name
        links = re.findall(r'\]\(([^)\s]+)\)', body)
        for link in links:
            verify(path, link)
        print(name, len(links), 'links')
        total += len(links)
    assert total > 220
    print('PASS', total, 'Markdown links, file case and local anchors. External services not contacted.')
