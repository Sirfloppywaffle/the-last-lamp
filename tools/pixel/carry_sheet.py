"""The Carry in pixel art (pixel stair step 12, the first descent; Criss, 1 Dec 2026: B, the drowned stair):

  python tools/pixel/carry_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/carry.png (PIX_SRC.descents.carry, a palette PNG)
and carry.json (the rects for DSC_PX.carry). Every piece is PixelLab's, with its drowned-stair scene (direction B, job SCENE) as the
style image:
  wall     the walls' tops, wet sea-stained brick: create_tiles_pro, sixteen squares on one lattice; eight built brick by brick from
           the three that keep it (plain, barnacled, cracked), a brick across a square's edge the same in all eight (labelled on a torus,
           as ossuary_pl.py does the hexes), so any square meets any
  step     the stair's treads, slick teal stone: the five drawn squares that keep the lattice (their steps meet), three of them mirrored
  sleeper  three sleepers (create_image_pro, the scene's sleeper as a labelled reference): two hooded pilgrims, one with its skull bare
  alcove   the arched alcove each sleeper sits in
  hand     the fist round the candle's foot; cup, the hand that cups the flame (the left one; the right is it mirrored)
The tiles are graded down to the stair's darkness (the flame lights them in the game); every piece is brought to 160 colours.
"""
import sys, os, json, random, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import torus_cells, solid, lum

SCENE = '3ac32b10-4c2b-4dd0-8809-e428a3a43f98'   # direction B, the drowned stair (index 1 the style image)
PL = {'sl': [('6320a9e6-f271-42a4-85e6-04b6f926ba6e', 0), ('68ab9742-f486-468a-a403-9a42b9d1a6e4', 0), ('6320a9e6-f271-42a4-85e6-04b6f926ba6e', 3)],
      'alcove': [('180b2c0b-bfab-4f70-a426-8a41c238b414', 2)],
      'hand': [('7f4ea6ec-e243-44c0-a925-d65d8c6b0e57', 2)],
      'cup': [('54c7cec9-6163-4486-a395-1b4742798a40', 16)]}
TILES = {'wall': ('21e10920-89c2-44f1-8a45-8e1b21780aeb', [0, 1, 3]), 'step': ('7978cce0-7ffa-4d36-8e3a-f13deffc78f2', [0, 3, 5, 7, 12])}
TB = 'https://backblaze.pixellab.ai/file/pixellab-tiles/b8576c86-e591-4d94-a05e-83110a462954/%s/tile_%d.png'

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    for k, js in PL.items():
        for j, i in js: get(f'https://api.pixellab.ai/mcp/images/{j}/download?index={i}', os.path.join(o, 'pl', f'{j[:8]}_{i}.png'))
    for k, (tid, idx) in TILES.items():
        for i in idx: get(TB % (tid, i), os.path.join(o, 'pl', f'{k}{i}.png'))
def img(o, j, i): return np.asarray(Image.open(os.path.join(o, 'pl', f'{j[:8]}_{i}.png')).convert('RGBA')).copy()

DARK = {'wall': 46.0, 'step': 40.0}   # each set's mean brightness: the stair as dark as the painted one, lit only by the flame
def squares(o, k, n=8):
    """n squares of one tile set, built cell by cell (a brick, a step's slab) from the drawn squares that keep the first's lattice; a cell
    across a square's edge the same in every square, so any square meets any; graded by one factor for all"""
    idx = TILES[k][1]; T = [np.asarray(Image.open(os.path.join(o, 'pl', f'{k}{i}.png')).convert('RGB')).astype(float) for i in idx]
    kf = DARK[k] / np.mean([lum(t).mean() for t in T]); out = []
    if k == 'step':   # a step's slab crosses the whole square, so cells would make every square the same: the drawn squares, and three mirrored
        for t in T + [t[:, ::-1] for t in T[:3]]: out.append(np.dstack([np.clip(t * kf, 0, 255), np.full(t.shape[:2], 255)]))
        return out
    G = lum(T[0]) < 70; lab, nc, edge = torus_cells(~G)
    src = [0, 0, 0] + list(range(1, len(T)))
    for v in range(n):
        rng = random.Random(40 + v); a = np.zeros_like(T[0])
        for c in range(1, nc + 1):
            m = lab == c; s = random.Random(c * 5 + 1).choice(src) if c in edge else rng.choice(src); a[m] = T[s][m]
        a[G] = T[0][G]; out.append(np.dstack([np.clip(a * kf, 0, 255), np.full(a.shape[:2], 255)]))
    return out

def fewer(A, n=160):
    """the sheet to n colours (the style's most), by median cut over its opaque pixels"""
    A = np.clip(A, 0, 255).astype(np.uint8).copy(); m = A[..., 3] > 0; px = A[m][:, :3]
    q = Image.fromarray(px[None]).quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    A[m, :3] = np.asarray(q.convert('RGB'))[0]; print('  colours', len(np.unique(A[m][:, :3], axis=0)), 'error %.2f' % np.abs(A[m][:, :3].astype(int) - px).mean())
    return A

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    items = [('wall', s) for s in squares(o, 'wall')] + [('step', s) for s in squares(o, 'step')]
    items += [('sleeper', solid(img(o, j, i))) for j, i in PL['sl']] + [('alcove', solid(img(o, *PL['alcove'][0])))]
    items += [('hand', solid(img(o, *PL['hand'][0]))), ('cup', solid(img(o, *PL['cup'][0])))]
    A, at = atlas(items)
    quant(Image.fromarray(fewer(A)), 255).save(os.path.join(o, 'carry.png'), optimize=True)
    json.dump({'at': at}, open(os.path.join(o, 'carry.json'), 'w'), separators=(',', ':'))
    print('carry_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
