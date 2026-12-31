"""Recover crown centres in the game's local x,z axes. See docs/树木数据.md.
No random placement or relocation: a rejected peak stays rejected.
Requires numpy, scipy, shapely. Reading source TIFFs additionally needs
rasterio and pyproj. The game only ships the small derived JS table.
"""
import argparse
import json
import math
from pathlib import Path

import numpy as np
import shapely as shape
from shapely.affinity import rotate
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[1]
DATES = ('20260715', '20260903', '20260923')
TILES = ('1321001032', '1321001033', '1321001211')


def xy(a):
    return a['x'], a['z']


def polygon(a):
    return shape.Polygon(list(map(xy, a['ring']))).buffer(0)


def rect(b):
    x, z = xy(b)
    w, d = b['w'] / 2, b['d'] / 2
    return rotate(shape.box(x-w, z-d, x+w, z+d), -b['angle'], (x, z), use_radians=True)


def masks(p, world, views):
    yard = shape.union_all([polygon(a) for a in p['yards']]).buffer(-1.05)
    exclude = []
    def add(name, group):
        exclude.append((name, shape.union_all(list(group))))

    add('buildings', (polygon(a).buffer(1.65) for a in p['buildings']))
    add('sports', (rect(b).buffer(1.05) for b in p['sports']))
    grass = shape.union_all([polygon(a) for a in p['areas'] if a['type'] == 'grass'])
    add('paving', (polygon(a).difference(grass).buffer(.18) for a in p['areas'] if a['type'] != 'grass'))
    add('roads', (shape.LineString([xy(a['a']), xy(a['b'])]).buffer(a['w']/2+.72) for a in p['roads']))
    paths = [(a, 1.22) for a in p['loops']]
    paths.extend((a['route'], abs(a['offset']) + 1.35) for a in p['lanes'])
    paths.extend((a['points'], 2.35) for a in p['races'])
    add('routes', (shape.LineString(list(map(xy, a))).buffer(r) for a, r in paths if len(a) >= 2))

    clear = []
    for places, radius in [(p['stops'], 3.9), (p['vehicles'], 3.4), (p['extras'], 2.1),
                           (world['doors'], 3.3), (world['seats'], 1.36), (world['targets'], 3.2),
                           ([p['spawn']], 6), ([p.get('wishTree')], 5)]:
        clear.extend(shape.Point(xy(v)).buffer(radius) for v in places if v and 'x' in v)
    clear.extend(shape.Point(xy(v)).buffer(max(3, v['w']/2+.9)) for v in p['gates'])
    add('landmarks', clear)
    add('objects', (rect(b).buffer(1.05) for b in world['blocks']
                    if b['tag'] not in ('tree', 'building', 'urban') and b['bottom'] < 3.2))
    add('existing', (shape.Point(xy(v)).buffer(4.6) for v in world['trees'] if not v.get('canopy')))

    frames = []
    for x, z, yaw, fov, stamp in views:
        reach = 19 if stamp else 13
        width = min(math.radians(fov) * .69, .74)
        frames.append(shape.Polygon([(x, z)]+[
            (x+reach*math.sin(a), z-reach*math.cos(a))
            for a in np.linspace(yaw-width, yaw+width, 12)]).buffer(2.65))
    add('views', frames)
    return yard, exclude


def choose(i, p, world, views, raw, trace):
    h, x, z, vegetation = raw
    assert world['id'] == p['id'] and vegetation.shape == (3, *h.shape)
    yard, exclusions = masks(p, world, views)
    signal = nd.gaussian_filter(h.astype(float), 1.15)
    # A contiguous equal-height plateau contributes a single peak.
    labels, n = nd.label((signal == nd.maximum_filter(signal, 5)) &
                         (signal >= 3.8) & (h >= 5), np.ones((3, 3)))
    peaks = np.asarray(nd.maximum_position(h, labels, np.arange(1, n+1)))
    y, j = peaks.T
    X, Z = xy(p['offset'])
    u = np.round(x[j]-X, 1)
    v = np.round(z[y]-Z, 1)
    trees = shape.points(u+X, v+Z)
    still = shape.contains(yard, trees)
    stats = {'yard': int(sum(still))}
    # At least two clear, green dates. Never substitute a grass pixel for
    # a missing height observation, or assume a precise stem from 10 m NDVI.
    healthy = np.count_nonzero(vegetation[:, y, j] >= .30, axis=0) >= 2
    stats['noRecentGreen'] = int(sum(still & ~healthy))
    still &= healthy
    for layer, geom in exclusions:
        mask = shape.intersects(geom, trees)
        stats[layer] = int(sum(still & mask))
        still &= ~mask
    distance = nd.distance_transform_edt(signal >= 2.45) * float(np.median(np.diff(x)))
    out = []
    for k in sorted(np.flatnonzero(still), key=lambda a: (-signal[y[a], j[a]], v[a], u[a])):
        a, b = float(u[k]), float(v[k])
        height = int(h[y[k], j[k]])
        radius = round(max(1.55, min(4.4, .36*height, distance[y[k], j[k]])), 1)
        if any(math.hypot(a-xx, b-zz) < max(4.6, (r+radius)*.81) for xx, zz, _, r in out):
            continue
        out.append([a, b, height, radius])
    print(p['id'], len(out), stats if trace else '')
    return sorted(out, key=lambda t: (t[1], t[0]))


def quadkey(lon, lat):
    x = int((lon+180)/360*1024)
    y = int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*512)
    return ''.join(str((x >> i & 1)+2*(y >> i & 1)) for i in reversed(range(10)))


def source_grid(site, base):
    """Read only the plot plus a margin from CHMv2. Cell centres, not corners."""
    import rasterio
    from rasterio.windows import Window
    lon, lat = site['ref']
    x0, z0, width, depth = site['size']
    mx = 111320*math.cos(math.radians(lat))
    key = quadkey(lon, lat)
    if key not in TILES:
        raise ValueError(f'Unexpected CHM tile: {key}')
    with rasterio.open(base/f'{key}.tif') as src:
        if src.crs.to_epsg() != 3857 or src.width != 32768 or src.height != 32768:
            raise ValueError(src.name)
        a = src.transform
        def pixel(x, z):
            east = math.radians(lon+x/mx)*6378137
            north = math.asinh(math.tan(math.radians(lat-z/111035)))*6378137
            return int((east-a.c)/a.a), int((north-a.f)/a.e)

        l, t = pixel(-x0-6, -z0-6)
        r, b = pixel(width-x0+6, depth-z0+6)
        if not (0 <= l <= r < src.width and 0 <= t <= b < src.height):
            raise ValueError('Campus outside tile')
        h = src.read(1, window=Window(l, t, r-l+1, b-t+1))
        x = (np.degrees((a.c+(np.arange(l, r+1)+.5)*a.a)/6378137)-lon)*mx+x0
        z = (lat-np.degrees(np.arctan(np.sinh((a.f+(np.arange(t, b+1)+.5)*a.e)/6378137))))*111035+z0
        return h, x, z, np.meshgrid(lon+(x-x0)/mx, lat-(z-z0)/111035)


def sample_band(file, east, north, classes=False):
    import rasterio
    from rasterio.windows import Window
    with rasterio.open(file) as src:
        if src.crs.to_epsg() != 32650 or src.transform.a != (20 if classes else 10):
            raise ValueError(src.name)
        x, y = (~src.transform)*(east, north)
        l, t = int(x.min())-3, int(y.min())-3
        r, b = int(x.max())+4, int(y.max())+4
        if l < 0 or t < 0 or r > src.width or b > src.height:
            raise ValueError('Campus outside scene')
        v = src.read(1, window=Window(l, t, r-l, b-t))
        if not v.any():
            raise ValueError(f'No observations in {src.name}')
        return nd.map_coordinates(v.astype('float32'), [y-t-.5, x-l-.5], order=0 if classes else 1)


def prepare(folder, base):
    # Sentinel L2A COG samples in this collection already have the BOA offset applied.
    from pyproj import Transformer
    tr = Transformer.from_crs(4326, 32650, always_xy=True)
    source = (ROOT/'src/survey-osm.js').read_text('utf8')
    sites = json.loads(source.split('export default ', 1)[1].strip().rstrip(';'))
    for i, site in enumerate(sites):
        h, x, z, coords = source_grid(site, base)
        east, north = tr.transform(*coords)
        readings = []
        for date in DATES:
            scene = base/f'S2B_50TMK_{date}_0_L2A'
            red = sample_band(scene/'B04.tif', east, north)
            nir = sample_band(scene/'B08.tif', east, north)
            scl = sample_band(scene/'SCL.tif', east, north, True)
            clear = np.isin(scl, [4, 5]) & (red > 0) & (nir > 0)
            readings.append(np.where(clear, (nir-red)/np.maximum(nir+red, 1), np.nan))
        np.savez_compressed(folder/f'{i}.npz', h=h, x=x, z=z)
        np.savez_compressed(folder/f'nd{i}.npz', nd=np.stack(readings))


def load_grid(folder, i):
    with np.load(folder/f'{i}.npz') as g, np.load(folder/f'nd{i}.npz') as green:
        return g['h'], g['x'], g['z'], green['nd']


def build():
    parser = argparse.ArgumentParser()
    parser.add_argument('data', type=Path, help='Working folder with grids and site snapshots')
    parser.add_argument('output', type=Path, help='Output .js or .json file')
    parser.add_argument('--trace', action='store_true')
    parser.add_argument('--tiffs', type=Path, help='Prepare grids from the local source COGs')
    args = parser.parse_args()
    def read(name):
        return json.loads((args.data/(name+'.json')).read_text('utf8'))
    plans, worlds, cameras = [read(f) for f in ('plans', 'world', 'frames')]
    assert len(plans) == len(worlds) == len(cameras) == 8
    if args.tiffs:
        prepare(args.data, args.tiffs)
    pts = [choose(i, p, worlds[i], cameras[i], load_grid(args.data, i), args.trace) for i, p in enumerate(plans)]
    print('total', sum(map(len, pts)))
    if args.output.suffix == '.js':
        assert all(pts)
        data = ['// CHMv2 · Meta and WRI (2026), CC BY 4.0. Contains modified Copernicus Sentinel data (2026).',
                '// Derived crown peaks [east, south, height, crown radius] in metres. See docs/树木数据.md.',
                'export default {']
        for p, rows in zip(plans, pts):
            data.append(' '+p['id']+':[')
            for j in range(0, len(rows), 5):
                data.append('  '+json.dumps(rows[j:j+5], separators=(',', ':'))[1:-1]+',')
            data.append(' ],')
        data.append('}')
        args.output.write_bytes(('\n'.join(data)+'\n').encode())
    else:
        args.output.write_text(json.dumps(pts), encoding='utf8')


if __name__ == '__main__':
    build()
