"""The Smothering in pixel art (pixel stair step 12, the fifth descent; Criss, 2 Dec 2026: C, the columbarium, a wall of the dead, a skull
with a candle melted on its crown in each niche):

  python tools/pixel/smother_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/smother.png (PIX_SRC.descents.smother, a palette PNG)
and smother.json (the rects for DSC_PX.smother). Every piece is PixelLab's, the chosen scene (SCENE) as the style image:
  plate, slab, two  the wall's courses, cut from create_tiles_pro squares (each a burial slab over two short blocks): sealed slabs with a
           name plate, slabs without, and the blocks, 64 wide, 34 and 30 tall; greyed and graded to the shaft's darkness
  niche    the arch, its straight sides made sixteen rows longer by repeating them (a skull, its candle and a flame must fit), black
           inside, the sill at its foot
  skull    six skulls, each candle brought to one height by repeating its rows, so every wick stands at the same place over the sill;
           the wicks cut off (the game draws them)
  flame    one candle flame, all the niches' (only its light ranks a wick, so its flicker is the game's lean, never its height)
  lantern  the cage lantern and its flicker (animate_image; the still drawing's body, only the flame from the frames); chain, the Mirror
           Stair's
  smoke    the fumes' front, 102 wide (animate_image), its rims lifted to the fumes' violet; wisp, a snuffed wick's smoke thinning away
Every piece is brought to 160 colours, in lots.
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import solid, lum
from binding_sheet import fewer3
from cast_sheet import graded

SCENE = ('ee479253-a37f-49c9-9258-bacc76bfe910', 2)   # the columbarium (Criss's pick), the style image
WALL = '379f1e40-a011-43c5-99c6-deb4608ae1f7'
PLATE, SLAB, TWO = [0, 1, 2, 3, 5, 7, 8, 9, 14, 15], [10, 11, 13, 12], [1, 2, 3, 5, 7, 8, 10, 12]   # which squares
PL = {'niche': ('0182de69-6c4c-421b-acad-7236a01f95f3', [0]), 'skull': ('811f619e-afa5-4ba8-b7f8-cd05ef5e520a', [1, 6, 11, 13, 17, 21]),
      'flame': ('d18a75ea-9ff8-45d5-88b8-4bd59fab22df', [3]), 'lantern': ('332a8321-f024-4686-ad40-73d963360f5e', [0, 1, 2]),
      'chain': ('dc3fa366-bc43-46b6-a35f-43265d5236da', [3]), 'smoke': ('7e1c73d0-1a7e-49fa-bc2d-8ec00426abe6', [0, 2, 4, 6, 8]),
      'wisp': ('5fdc8777-243c-4eca-81c2-ac38631e912f', [0, 1, 2, 3, 4, 5, 6, 8])}
TB = 'https://backblaze.pixellab.ai/file/pixellab-tiles/b8576c86-e591-4d94-a05e-83110a462954/%s/tile_%d.png'

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    for j, I in PL.values():
        for i in I: get(f'https://api.pixellab.ai/mcp/images/{j}/download?index={i}', os.path.join(o, 'pl', f'{j[:8]}_{i}.png'))
    for i in sorted(set(PLATE + SLAB + TWO)): get(TB % (WALL, i), os.path.join(o, 'pl', f'wall{i}.png'))
def img(o, k, n=0):
    j, I = PL[k]; return solid(np.asarray(Image.open(os.path.join(o, 'pl', f'{j[:8]}_{I[n]}.png')).convert('RGBA')).copy())

DARK, SAT, CUT = 30.0, .6, 34   # the wall's mean brightness, how much of its colour it keeps, and the row its two courses part at
def courses(o):
    """plates, slabs and blocks, each pulled most of the way to the squares' mean (measured beside the plates), graded together"""
    T = {q: np.asarray(Image.open(os.path.join(o, 'pl', f'wall{q}.png')).convert('RGBA')).copy() for q in set(PLATE + SLAB + TWO)}
    M = {q: np.median(lum(t)) for q, t in T.items()}; m = np.mean(list(M.values()))
    g = lambda q, a: graded(a, DARK / (m * .25 + M[q] * .75), SAT)
    def plate(q):
        """the plate itself is pale: kept to a little over the stone, so it never vies with a candle"""
        a = g(q, T[q][:CUT]); L = lum(a); hi = L > DARK * 1.5; a[hi, :3] = (a[hi, :3] * .55).astype(np.uint8); return a
    return [plate(q) for q in PLATE], [g(q, T[q][:CUT]) for q in SLAB], [g(q, T[q][CUT:]) for q in TWO]

def niche(o):
    """48 by 86: the sides' rows 50 to 65 drawn twice, black inside"""
    a = img(o, 'niche')[13:83, 8:56]; a = np.vstack([a[:53], a[37:53], a[53:]]); return a

TALL = 36   # a skull from its candle's top to its teeth
def skull(o, n):
    """48 by 48: the candle's top on row 11, its middle between columns 23 and 24, its foot on row 46"""
    a = img(o, 'skull', n); w = (a[..., 3] > 0).sum(1); rows = np.nonzero(w)[0]; t = [r for r in rows if w[r] >= 6][0]; b = rows[-1]
    body = a[t:b + 1]; more = TALL - len(body); body = np.vstack([body[:3]] + [body[2:3]] * more + [body[3:]]) if more > 0 else body
    c = np.zeros((48, 48, 4), np.uint8); c[47 - len(body):47] = body; return c

def lantern(o):
    base = img(o, 'lantern'); out = [base]
    for n in (1, 2):
        f = img(o, 'lantern', n); a = base.copy(); s = (slice(22, 36), slice(22, 27)); m = f[s][..., 3] > 0; b = a[s]; b[m] = f[s][m]; a[s] = b; out.append(a)
    return out

VIO = np.array([80, 66, 108.])
def smoke(a):
    """the rims lifted toward the fumes' violet, by how bright they are; rows 6 to 50, without the bank's low left end (its mirror beside it would leave a deep notch, and the flames must go under evenly)"""
    a = a[6:50, 26:].copy(); m = a[..., 3] > 0; L = lum(a)[m]; t = np.clip((L - 8) / 62, 0, 1)[:, None] ** 1.1
    a[m, :3] = np.clip(np.array([5, 5, 8]) * (1 - t) + VIO * t, 0, 255).astype(np.uint8); return a

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o); plate, slab, two = courses(o)
    items = [('plate', a) for a in plate] + [('slab', a) for a in slab] + [('two', a) for a in two] + [('niche', graded(niche(o), .7))]
    items += [('skull', skull(o, n)) for n in range(6)] + [('flame', img(o, 'flame')[4:30, 8:24])]
    items += [('lantern', a) for a in lantern(o)] + [('chain', img(o, 'chain'))] + [('smoke', smoke(img(o, 'smoke', n))) for n in range(5)]
    items += [('wisp', img(o, 'wisp', n)[6:43, 4:28]) for n in range(8)]
    A, at = atlas(items, 512)
    A = fewer3(A, [(at['plate'] + at['slab'] + at['two'], 48), (at['niche'] + at['chain'], 24), (at['skull'], 36), (at['flame'] + at['lantern'], 26),
                   (at['smoke'], 18), (at['wisp'], 6)])
    quant(Image.fromarray(A), 255).save(os.path.join(o, 'smother.png'), optimize=True)
    json.dump({'at': at}, open(os.path.join(o, 'smother.json'), 'w'), separators=(',', ':'))
    print('smother_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
