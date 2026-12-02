"""The Cast in pixel art (pixel stair step 12, the fourth descent; Criss, 1 Dec 2026: B, the belfry, a drowned bell tower, green bells with
a ring under each):

  python tools/pixel/cast_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/cast.png (PIX_SRC.descents.cast, a palette PNG) and
cast.json (the rects for DSC_PX.cast). Every piece is PixelLab's, the chosen scene (SCENE) as the style image:
  one, two the tower's stone courses, 64x32 strips: one long block, or two short (create_tiles_pro drew sixteen squares of two courses
           each, every square's joints at its own edges, so whole squares lined up into a grid; cut into their courses, the game lays
           them in running bond), greyed and graded to the shaft's darkness
  jamb     the corner stones of the shaft's sides, four blocks, each spread to 32 rows so they meet the wall's courses, the lit edge
           to the right (the left side's); beam and post, the bell frame's oak; frag, rotten rope ends and weed hung from the beams
  bell     five bells, one a ring, on their crown loops (the game turns them as they swing); brk, the bracket each hangs from (its
           plate at the right, for the right wall)
  ring     the iron ring under a bell, and the same ring lit gold (its light and dark laid on a gold ramp)
  lantern  the ship's lantern and its flicker (animate_image; the still drawing's body, only the glass from the frames)
  rope     the cable, the straight rows of a rope end; wt, the lead weight
Every piece is brought to 160 colours, in lots: stone, wood and rope, the bells, the iron, the warm light.
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import solid, lum
from binding_sheet import fewer3

SCENE = ('d0aa47bd-451f-4808-8d75-e9403df9e1e7', 0)   # the belfry (Criss's pick), the style image
WALL = 'be071ecb-1a5e-4dff-83c7-2a65bc1bec55'
ONE = [(0, 1), (1, 0), (2, 1), (4, 1), (6, 0), (7, 1), (9, 1), (10, 0), (12, 0), (13, 1)]   # (square, its course): one long block
TWO = [(0, 0), (1, 1), (5, 0), (7, 0), (13, 0), (14, 0)]                                     # two short
PL = {'beam': ('afa2f477-ad27-46e0-aa66-4e8a06aa0d15', [0, 1]), 'post': ('0794efb2-9d5e-4186-a2b3-470802bc112f', [0]),
      'jamb': ('daffbb2b-c476-47b1-9bf0-2326d5953bd1', [1]), 'frag': ('375bb059-8c40-489d-bb42-b60a7bb4c781', [0, 3, 13, 14]),
      'bell': ('fab7b525-cf38-44c9-a8e9-1ff4325d729d', [0, 15, 13, 3, 2]), 'brk': ('104855a8-a9db-4161-80ca-ba2c923cbfaa', [16]),
      'ring': ('fc075cfe-0ae2-47c8-84f8-7310f59be145', [12]), 'wt': ('880b34f7-a0b5-4591-862f-9da0826b1880', [17]),
      'lantern': ('729e8a19-492d-4b83-984d-52ee2c174320', [0, 1, 2, 3, 4])}   # animate_image (0 is its drawing, e1dbb76f #11)
TB = 'https://backblaze.pixellab.ai/file/pixellab-tiles/b8576c86-e591-4d94-a05e-83110a462954/%s/tile_%d.png'

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    for j, I in PL.values():
        for i in I: get(f'https://api.pixellab.ai/mcp/images/{j}/download?index={i}', os.path.join(o, 'pl', f'{j[:8]}_{i}.png'))
    for i in sorted({q for q, _ in ONE + TWO}): get(TB % (WALL, i), os.path.join(o, 'pl', f'wall{i}.png'))
def img(o, k, n=0):
    j, I = PL[k]; return solid(np.asarray(Image.open(os.path.join(o, 'pl', f'{j[:8]}_{I[n]}.png')).convert('RGBA')).copy())
def graded(a, k, sat=1.0):
    """brightness times k, sat of its colour kept (0 is grey), alpha kept"""
    a = a.copy(); L = lum(a)[..., None]; a[..., :3] = np.clip((L + (a[..., :3].astype(float) - L) * sat) * k, 0, 255).astype(np.uint8); return a

DARK, SAT = 40.0, .6   # the wall's mean brightness, and how much of its blue it keeps (the scene's slate)
def courses(o):
    """the strips, each pulled halfway to their mean first so no block stands out of the wall, then graded together"""
    T = {q: np.asarray(Image.open(os.path.join(o, 'pl', f'wall{q}.png')).convert('RGBA')).copy() for q, _ in ONE + TWO}
    cut = lambda L: [T[q][c * 32:c * 32 + 32] for q, c in L]
    one, two = cut(ONE), cut(TWO); m = np.mean([lum(t).mean() for t in one + two])
    g = lambda t: graded(t, DARK / (m * .5 + lum(t).mean() * .5), SAT)
    return [g(t) for t in one], [g(t) for t in two]

JOINTS = (0, 26, 54, 80, 106)   # the rows of the jamb's joints
def jamb(o):
    a = img(o, 'jamb'); a[a[..., 3] == 0] = (10, 13, 15, 255)
    return np.vstack([a[np.linspace(JOINTS[b], JOINTS[b + 1] - 1, 32).round().astype(int)] for b in range(4)])

def lantern(o):
    base = img(o, 'lantern'); out = [base]
    for n in range(1, 5):
        f = img(o, 'lantern', n); a = base.copy(); s = (slice(21, 37), slice(18, 31)); m = (f[s][..., 3] > 0) & (base[s][..., 3] > 0)
        b = a[s]; b[m] = f[s][m]; a[s] = b; out.append(a)
    return out

GOLD = np.array([[18, 11, 6], [74, 42, 14], [150, 92, 32], [214, 150, 62], [246, 205, 116], [255, 240, 196]], float)
def gold(r):
    a = r.copy(); m = a[..., 3] > 0; L = lum(a)[m]; t = np.clip(L / np.percentile(L, 98), 0, 1) ** .8 * (len(GOLD) - 1)
    i = np.minimum(t.astype(int), len(GOLD) - 2); f = (t - i)[:, None]
    a[m, :3] = (GOLD[i] * (1 - f) + GOLD[i + 1] * f).astype(np.uint8); return a

def bracket(o):
    """the hook's eye came filled white"""
    a = img(o, 'brk'); a[(a[..., 3] > 0) & (a[..., :3].min(2) > 150)] = 0; return a

def rope(o):
    a = img(o, 'frag', 1); m = a[..., 3] > 0; xs = np.nonzero(m[:28].any(0))[0]; return a[:24, xs[0]:xs[-1] + 1]

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o); one, two = courses(o)
    items = [('one', a) for a in one] + [('two', a) for a in two] + [('jamb', graded(jamb(o), 1.1))]
    items += [('beam', img(o, 'beam', n)) for n in (0, 1)] + [('post', graded(img(o, 'post'), .8, .8))] + [('frag', img(o, 'frag', n)) for n in range(4)]
    items += [('bell', graded(img(o, 'bell', n), .88)) for n in range(5)] + [('brk', bracket(o)), ('ring', img(o, 'ring')), ('ring', gold(img(o, 'ring')))]
    items += [('lantern', a) for a in lantern(o)] + [('rope', rope(o)), ('wt', img(o, 'wt'))]
    A, at = atlas(items, 512)
    A = fewer3(A, [(at['one'] + at['two'] + at['jamb'], 36), (at['beam'] + at['post'] + at['frag'] + at['rope'], 36), (at['bell'], 48),
                   (at['brk'] + at['ring'][:1] + at['wt'], 18), (at['lantern'] + at['ring'][1:], 22)])
    quant(Image.fromarray(A), 255).save(os.path.join(o, 'cast.png'), optimize=True)
    json.dump({'at': at}, open(os.path.join(o, 'cast.json'), 'w'), separators=(',', ':'))
    print('cast_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
