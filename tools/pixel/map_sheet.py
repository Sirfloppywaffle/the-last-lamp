"""The map in pixel art (Criss, 2 Dec 2026: "i do want to do a full rework of the map as well. Seems too plain now"; then C, the chart: an old
inked map whose unreached floors lie under blots):

  python tools/pixel/map_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/map.png (PIX_SRC.descents.map, a palette PNG) and
map.json (the rects for DSC_PX.map):
  chart    the parchment on its table, 384 by 688 (create_image_pro, from the look Criss picked): a stair down the left, the five floors
           inked down the right; the colour steps PixelLab left of the look's own lamplight are smoothed out of the bare parchment
  blot     the five blots, one a floor, each the size of its drawing and a little over: PixelLab's four spilled blots laid over one
           another till the drawing is covered, all one ink
  seal     the wax on a floor you have cleared
Every piece is brought to 160 colours.
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import solid, lum
from binding_sheet import fewer3

SCENE = ('ccfc24bf-9002-489d-bb45-0541aa3cf61f', 0)   # the look Criss picked
PL = {'chart': ('b6a8b713-ce0f-4e53-990b-0700ab95d40f', [0]), 'blot': ('1f44fdb6-103b-4782-85c7-9c030e92f3e0', [0, 1, 2, 3]), 'seal': ('ce23cadb-b9be-4b1f-b1fb-04af17ee27ac', [32])}
FLOORS = [(78, 52, 306, 170), (136, 172, 254, 270), (112, 280, 294, 394), (134, 402, 254, 501), (118, 508, 308, 626)]   # each drawing's box on the chart

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    for j, I in PL.values():
        for i in I: get(f'https://api.pixellab.ai/mcp/images/{j}/download?index={i}', os.path.join(o, 'pl', f'{j[:8]}_{i}.png'))
def img(o, k, n=0): j, I = PL[k]; return np.asarray(Image.open(os.path.join(o, 'pl', f'{j[:8]}_{I[n]}.png')).convert('RGBA')).copy()

def chart(o):
    """the bare patches the lamplight left (pale, hardly any grain) brought back to the parchment's own brown, a little grain laid in"""
    a = img(o, 'chart').astype(float); L = lum(a); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    warm = (x > 130) & (x < 356) & (y > 165) & (y < 400) & (L > 84); base = np.array([116, 92, 64.])
    g = np.random.default_rng(7).normal(0, 4, a.shape[:2])
    k = np.clip(np.minimum(np.minimum(x - 130, 400 - y), y - 165) / 60, 0, 1)[..., None] * np.clip(1 - np.abs(x - 300) / 190, 0, 1)[..., None] ** .5 * .75
    a[..., :3] = np.where(warm[..., None], a[..., :3] * (1 - k) + (base + g[..., None]) * k, a[..., :3])
    return np.clip(a, 0, 255).astype(np.uint8)

def blot(o, n):
    x0, y0, x1, y1 = FLOORS[n]; w, h = x1 - x0 + 44, y1 - y0 + 28; m = np.zeros((h, w), bool); r = np.random.default_rng(11 + n)
    B = [solid(img(o, 'blot', q))[..., 3] > 0 for q in range(4)]
    def stamp(b, cx, cy):
        bh, bw = b.shape
        for yy in range(bh):
            ty = int(cy) - bh // 2 + yy
            if 0 <= ty < h:
                tx0 = int(cx) - bw // 2; s0, s1 = max(0, -tx0), min(bw, w - tx0)
                if s1 > s0: m[ty, tx0 + s0:tx0 + s1] |= b[yy, s0:s1]
    nx = max(2, round(w / 52)); ny = max(2, round(h / 52))
    for j in range(ny):
        for i in range(nx):
            b = B[r.integers(4)]; b = b[:, ::-1] if r.random() < .5 else b; b = b[::-1] if r.random() < .5 else b
            stamp(b, w / 2 + (i - (nx - 1) / 2) * (w - 92) / max(1, nx - 1) * .98 + r.integers(-5, 6), h / 2 + (j - (ny - 1) / 2) * (h - 74) / max(1, ny - 1) * .98 + r.integers(-4, 5))
    yy, xx = np.mgrid[0:h, 0:w]; e = ((xx - w / 2) / (w / 2 - 22)) ** 2 + ((yy - h / 2) / (h / 2 - 13)) ** 2 + .10 * np.sin(np.arctan2(yy - h / 2, xx - w / 2) * 9 + n) + .07 * np.sin(np.arctan2(yy - h / 2, xx - w / 2) * 17 + n * 2)
    m |= e < 1.0
    c = np.zeros((h, w, 4), np.uint8); c[m] = (13, 10, 10, 255); sp = m & (r.random((h, w)) < .012); c[sp, :3] = (30, 24, 22); return c

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    items = [('chart', chart(o))] + [('blot', blot(o, n)) for n in range(5)] + [('seal', solid(img(o, 'seal')))]
    A, at = atlas(items, 640)
    A = fewer3(A, [(at['chart'], 128), (at['blot'], 4), (at['seal'], 20)])
    quant(Image.fromarray(A), 255).save(os.path.join(o, 'map.png'), optimize=True)
    json.dump({'at': at, 'floors': FLOORS}, open(os.path.join(o, 'map.json'), 'w'), separators=(',', ':'))
    print('map_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
