"""The Winch in pixel art (pixel stair step 12, the sixth and last descent; Criss, 2 Dec 2026: C, the prison, "but with the arm/ hand on A
but still the shackles still on it. Ribs from A wouldn't be a bad look as well", and a lantern not "too different from the other ones"):

  python tools/pixel/winch_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/winch.png (PIX_SRC.descents.winch, a palette PNG) and
winch.json (the rects for DSC_PX.winch). The pieces are PixelLab's, the prison scene (SCENE) as the style image:
  one, odd, two  the wall's courses, cut from create_tiles_pro squares (a long block over two short): plain long blocks, marked ones (tally
           marks, claw marks, rust, cracks) and short pairs, 64x32, laid in running bond; jamb, the Cast's corner stones
  rib      three rib bones, their points at the cell's right edge, for the left wall; their warm light taken down to pale bone
  arm      the gaunt shackled arm, reaching left, for the right wall: its hand shut, opening, open (animate_image); its cut end cropped
  fin      the fingers round a bar, for the right wall; win, the barred window; shk, shackles hung on the wall
  purse, pale  the purse, and the drowned man's
  lantern  the Cast's ship's lantern and its flicker (cast_sheet.py), a hook under its foot drawn here; rope, the Cast's cable
Every piece is brought to 160 colours, in lots.
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import solid, lum
from binding_sheet import fewer3
import cast_sheet
from cast_sheet import graded

SCENE = ('69eb3a95-a36e-4efd-8ef7-234ef2a9aef8', 1)   # the prison (Criss's pick), the style image; the arm and ribs follow 504032a1 #3
WALL = '2a8a234d-ab97-421d-9db4-67169e6c050e'
ONE, ODD, TWO = [0, 2, 4, 8, 12, 14, 15], [1, 3, 5, 6, 7, 10, 11], [0, 1, 2, 4, 5, 7, 8, 12]   # squares: plain, marked, short pairs
PL = {'rib': ('9af62dda-e29f-40e9-ad4d-126ae3049fe9', [0, 1, 2]), 'arm': ('5b53604e-9942-4b19-be41-4759eb0839f8', [0, 1, 2, 3, 6]),
      'fin': ('84d2e727-b81e-4783-8d83-4f7c5d44e497', [3]), 'win': ('4a763a3e-79e7-4254-a68e-02a55deca6da', [2]),
      'purse': ('73c9531e-d944-4622-85df-ae27f7d93b70', [10]), 'pale': ('af1b8f7d-2736-49c0-b7ac-a043c28be0bd', [2]),
      'shk': ('1aaeac47-283b-4c71-94a9-a67f2b2c0f54', [9])}
TB = 'https://backblaze.pixellab.ai/file/pixellab-tiles/b8576c86-e591-4d94-a05e-83110a462954/%s/tile_%d.png'

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    for j, I in PL.values():
        for i in I: get(f'https://api.pixellab.ai/mcp/images/{j}/download?index={i}', os.path.join(o, 'pl', f'{j[:8]}_{i}.png'))
    for i in sorted(set(ONE + ODD + TWO)): get(TB % (WALL, i), os.path.join(o, 'pl', f'cell{i}.png'))
    cast_sheet.fetch(o)   # its lantern, jamb and rope
def img(o, k, n=0):
    j, I = PL[k]; return solid(np.asarray(Image.open(os.path.join(o, 'pl', f'{j[:8]}_{I[n]}.png')).convert('RGBA')).copy())

DARK, SAT = 38.0, .7
def courses(o):
    """each square's courses, pulled halfway to the squares' mean first, then graded together"""
    T = {q: np.asarray(Image.open(os.path.join(o, 'pl', f'cell{q}.png')).convert('RGBA')).copy() for q in set(ONE + ODD + TWO)}
    M = {q: lum(t).mean() for q, t in T.items()}; m = np.mean(list(M.values()))
    g = lambda q, a: graded(a, DARK / (m * .5 + M[q] * .5), SAT)
    return [g(q, T[q][:32]) for q in ONE], [g(q, T[q][:32]) for q in ODD], [g(q, T[q][32:]) for q in TWO]

def rib(o, n):
    """112 by 40, the point moved to the right edge, pale bone"""
    a = img(o, 'rib', n); xs = np.nonzero((a[..., 3] > 0).any(0))[0]; a = np.roll(a, 111 - xs[-1], 1); return graded(a, 1.2, .4)

def arm(o, n): return graded(img(o, 'arm', n)[:, 4:150], 1.0, .9)

def lantern(a):
    """48 by 58: the Cast's lantern, a hook of three irons under its foot"""
    c = np.zeros((58, 48, 4), np.uint8); c[:48] = a; dk, ir, li = (14, 12, 11, 255), (74, 66, 58, 255), (126, 114, 98, 255)
    J = ['.oo...', '.oio..', '.oio..', '.oio..', '.oio..', 'o.oio.', 'ioooio', 'oiiiio', '.ooio.', '..oo..']
    for y, r in enumerate(J):
        for x, ch in enumerate(r):
            if ch != '.': c[45 + y, 21 + x] = dk if ch == 'o' else li if x == 2 else ir
    return c

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o); one, odd, two = courses(o)
    pale = img(o, 'pale'); pale[29:, 25:] = 0   # a stray drip
    items = [('one', a) for a in one] + [('odd', a) for a in odd] + [('two', a) for a in two] + [('jamb', graded(cast_sheet.jamb(o), 1.1))]
    items += [('rib', rib(o, n)) for n in range(3)] + [('arm', arm(o, n)) for n in range(5)] + [('fin', img(o, 'fin'))]
    items += [('win', graded(img(o, 'win'), .8)), ('shk', graded(img(o, 'shk'), .45, .6)), ('purse', img(o, 'purse')), ('pale', pale)]
    items += [('lantern', lantern(a)) for a in cast_sheet.lantern(o)] + [('rope', cast_sheet.rope(o))]
    A, at = atlas(items, 512)
    A = fewer3(A, [(at['one'] + at['odd'] + at['two'] + at['jamb'], 44), (at['rib'], 24), (at['arm'] + at['fin'], 30), (at['win'] + at['shk'] + at['rope'], 20),
                   (at['lantern'] + at['purse'], 30), (at['pale'], 10)])
    quant(Image.fromarray(A), 255).save(os.path.join(o, 'winch.png'), optimize=True)
    json.dump({'at': at}, open(os.path.join(o, 'winch.json'), 'w'), separators=(',', ':'))
    print('winch_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
