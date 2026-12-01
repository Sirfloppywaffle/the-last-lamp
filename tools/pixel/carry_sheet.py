"""The Carry in pixel art (pixel stair step 12, the first descent; Criss, 1 Dec 2026: B, the drowned stair):

  python tools/pixel/carry_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/carry.png (PIX_SRC.descents.carry, a palette PNG)
and carry.json (the rects for DSC_PX.carry). Every piece is PixelLab's, with its drowned-stair scene (direction B, job SCENE) as the
style image:
  wall     the walls' tops, wet sea-stained brick: create_tiles_pro, sixteen squares on one lattice; eight built brick by brick from
           the three that keep it (plain, barnacled, cracked), a brick across a square's edge the same in all eight (labelled on a torus,
           as ossuary_pl.py does the hexes), so any square meets any
  step     the stair's treads, slick teal stone: the five drawn squares that keep the lattice (their steps meet), three of them mirrored
  sl0-sl2  three sleepers (create_image_pro, the scene's sleeper as a labelled reference): two hooded pilgrims, one with its skull bare,
           each waking (Criss: "head lifts, eyes open"): its awake pose drawn with the sleeper as reference, then animate_image from the
           one to the other, the last frame pinned. Seven frames each, asleep to awake; the skull's middle frames sparked, so it keeps
           0, 1 and its awake pose. Where its eyes are in each frame: placed on the awake pose by hand (EYES), followed back through the
           frames by where its head is (shift(): the head's best match to the awake one)
  alcove   the arched alcove each sleeper sits in
  lantern  a dark lantern hung from a pale hand (Criss, 1 Dec 2026: "why not a lantern?", with a shutter, two hands not three): its
           flame flickering (animate_image, frames 0-4), then its shutter sliding shut (frames 5-9, made here: the shut lantern drawn by
           PixelLab with the open one as reference, its closed lens wiped across the open one's from the left)
The tiles are graded down to the stair's darkness (the lantern lights them in the game); every piece is brought to 160 colours.
"""
import sys, os, json, random, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import torus_cells, solid, lum

SCENE = '3ac32b10-4c2b-4dd0-8809-e428a3a43f98'   # direction B, the drowned stair (index 1 the style image)
WAKE = [('4f3327c0-f57f-48a7-8dbe-64e91a5be731', [0, 1, 2, 3, 4, 5, 6]),   # each sleeper asleep (frame 0, its first PixelLab drawing) to awake
        ('a089af11-dcc7-47f9-a761-321ee8f6bf4a', [0, 1, 6]),
        ('ad02e340-e134-4c53-8110-ea8e24b91bfc', [0, 1, 2, 3, 4, 5, 6])]
EYES = [[(58.5, 24.5), (64.5, 24.5)], [(65.5, 26.5), (71.5, 26.5)], [(56.5, 24.5), (62.5, 24.5)]]   # on each awake pose, art pixels
PL = {'alcove': [('180b2c0b-bfab-4f70-a426-8a41c238b414', 2)],
      'flicker': [('478c0b2d-8948-4e8d-8720-c1b76a558edc', i) for i in range(5)],
      'shut': [('ffaec326-93af-4ee8-a001-34ab4f892df3', 1)]}
for j, fr in WAKE: PL.setdefault('wake', []).extend((j, f) for f in fr)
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

def shift(a, b):
    """how far frame a's head sits from b's (the awake pose): the (dx, dy) that best lays a's head on b's"""
    A = a[:48, 32:88].astype(float); best = (1e18, 0, 0)
    for dy in range(-10, 11):
        for dx in range(-8, 9):
            B = np.roll(np.roll(b, dy, 0), dx, 1)[:48, 32:88].astype(float); d = np.abs(A - B).sum()
            if d < best[0]: best = (d, dx, dy)
    return best[1], best[2]
def sleepers(o):
    """each sleeper's frames and, in each, where its eyes are"""
    out, eyes = [], []
    for v, (j, fr) in enumerate(WAKE):
        F = [solid(img(o, j, f)) for f in fr]; E = []
        for a in F:
            dx, dy = shift(a, F[-1]); E.append([[round(x - dx, 1), round(y - dy, 1)] for x, y in EYES[v]])
        out.append(F); eyes.append(E)
    return out, eyes
def lantern(o):
    """the flame's five frames, then the shutter closing in five: the shut lantern's lens wiped over the open one's from the left"""
    F = [solid(img(o, j, i)) for j, i in PL['flicker']]; shut = solid(img(o, *PL['shut'][0])); op = F[0]
    r, g, b = [op[..., i].astype(int) for i in range(3)]; lens = (op[..., 3] > 0) & (r > 150) & (r > b + 60)
    ys, xs = np.nonzero(lens); x0, x1, y0, y1 = xs.min() - 2, xs.max() + 3, ys.min() - 2, ys.max() + 3
    W = []
    for t in range(1, 6):
        a = shut.copy(); cut = x0 + (x1 - x0) * t / 5
        for x in range(x0, x1):
            if x >= cut: a[y0:y1, x] = np.where(shut[y0:y1, x, 3:] > 0, op[y0:y1, x], shut[y0:y1, x])
        W.append(a)
    return F + W, [round((xs.min() + xs.max() + 1) / 2, 1), round((ys.min() + ys.max() + 1) / 2, 1)]

def fewer(A, at, n=160, warm=32):
    """the sheet to n colours (the style's most), by median cut over its opaque pixels: the lantern's frames on warm colours of their own,
    the rest on the others (cut together, the teal stair and sleepers took every colour and the flame came out cream)"""
    A = np.clip(A, 0, 255).astype(np.uint8).copy(); L = np.zeros(A.shape[:2], bool)
    for x, y, w, h in at['lantern']: L[y:y + h, x:x + w] = True
    err = []
    for m, k in ((L & (A[..., 3] > 0), warm), (~L & (A[..., 3] > 0), n - warm)):
        px = A[m][:, :3]; q = Image.fromarray(px[None]).quantize(colors=k, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        A[m, :3] = np.asarray(q.convert('RGB'))[0]; err.append(np.abs(A[m][:, :3].astype(int) - px).mean())
    op = A[..., 3] > 0; print('  colours', len(np.unique(A[op][:, :3], axis=0)), 'error %.2f / %.2f' % tuple(err))
    return A

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    items = [('wall', s) for s in squares(o, 'wall')] + [('step', s) for s in squares(o, 'step')]
    SL, eyes = sleepers(o); LF, lens = lantern(o)
    for v, F in enumerate(SL): items += [('sl%d' % v, a) for a in F]
    items += [('alcove', solid(img(o, *PL['alcove'][0])))] + [('lantern', a) for a in LF]
    A, at = atlas(items)
    quant(Image.fromarray(fewer(A, at)), 255).save(os.path.join(o, 'carry.png'), optimize=True)
    json.dump({'at': at, 'eyes': eyes, 'lens': lens}, open(os.path.join(o, 'carry.json'), 'w'), separators=(',', ':'))
    print('carry_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
