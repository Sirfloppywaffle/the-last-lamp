"""The Mirror Stair in pixel art (pixel stair step 12, the second descent; Criss, 1 Dec 2026: the mine shaft, C, "but with water damage",
the drained one: "fully waterlogged wouldn't make much sense since we're lighting candles"):

  python tools/pixel/mirror_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/mirror.png (PIX_SRC.descents.mirror, a palette PNG)
and mirror.json (the rects for DSC_PX.mirror). Every piece is PixelLab's, the chosen scene (SCENE) as the style image:
  plank    the back wall's lagging, waterlogged planks: create_tiles_pro, sixteen squares whose plank rows line up; the eight plainest,
           graded to the shaft's darkness (their rows meet square to square, as the Carry's steps do)
  post     an upright of the cribbing, stacked down each wall; beam, a crossbeam, its plated ends and a middle that repeats
  sconce   the iron bracket and its candle (create_image_pro, lit), the flame's flicker (animate_image, frames 1-5 with the drawing as 1),
           the candle unlit (frame 0: the flame taken off, a black wick left) and burnt out (frame 6: the wax gone dark)
  lantern  the miner's lantern on its ring; chain, a length of chain that repeats top to bottom
  mirror   a mirror seen near edge-on, turned in 32 steps over half a turn (an oval looks the same turned by a half): each turned at
           eight times the size without smoothing and brought back down by sampling, so it stays in whole art pixels
Every piece is brought to 160 colours, the warm ones (the lantern and the candles) cut apart so the flames keep their orange.
"""
import sys, os, json, math, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import solid, lum

SCENE = ('d5dadc64-165a-465f-870c-46bcf0b28116', 3)   # the drained mine shaft (Criss's pick), the style image
PL = {'post': ('70bde6ac-f5d4-4c75-a00f-98f8aa7062a0', 2), 'beam': ('31a7955c-02d7-4cc9-9d84-9d7eba70c9c2', 2),
      'lit': ('1fcc015d-3403-4df8-ad42-e6b96ef805bc', 4), 'lantern': ('f70f8a0c-cbf2-4ec3-b155-fb3f06eceb23', 5),
      'chain': ('dc3fa366-bc43-46b6-a35f-43265d5236da', 3), 'mirror': ('dc004e20-93e5-4171-9e74-8019d371a315', 2)}
FLICKER = ('f4dcdd51-a7c5-489c-aede-65ef1a7d1c27', [1, 2, 3, 4])   # animate_image from the lit sconce (0 is the input)
PLANKS = ('c96ea4fd-8aa8-43f8-af38-9fc68d3922cd', [0, 1, 3, 4, 7, 8, 13, 14])
TB = 'https://backblaze.pixellab.ai/file/pixellab-tiles/b8576c86-e591-4d94-a05e-83110a462954/%s/tile_%d.png'
TURNS = 32

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    for j, i in list(PL.values()) + [(FLICKER[0], i) for i in FLICKER[1]]:
        get(f'https://api.pixellab.ai/mcp/images/{j}/download?index={i}', os.path.join(o, 'pl', f'{j[:8]}_{i}.png'))
    for i in PLANKS[1]: get(TB % (PLANKS[0], i), os.path.join(o, 'pl', f'plank{i}.png'))
def img(o, j, i): return solid(np.asarray(Image.open(os.path.join(o, 'pl', f'{j[:8]}_{i}.png')).convert('RGBA')).copy())

DARK = 44.0   # the planks' mean brightness: the shaft as dark as the painted one, lit by the lantern, the beams and the candles
def planks(o):
    T = [np.asarray(Image.open(os.path.join(o, 'pl', f'plank{i}.png')).convert('RGB')).astype(float) for i in PLANKS[1]]
    k = DARK / np.mean([lum(t).mean() for t in T])
    return [np.dstack([np.clip(t * k, 0, 255), np.full(t.shape[:2], 255)]) for t in T]
def graded(a, k=.8):
    a = a.copy(); a[..., :3] = np.clip(a[..., :3] * k, 0, 255).astype(np.uint8); return a

def sconce(o):
    """the bracket unlit, lit (five flickering frames), burnt out: its flame the bright warm pixels above the candle's top (row 11)"""
    lit = [img(o, *PL['lit'])] + [img(o, FLICKER[0], i) for i in FLICKER[1]]
    a = lit[0]; r, g, b = [a[..., i].astype(int) for i in range(3)]; yy, xx = np.mgrid[0:48, 0:48]
    flame = (a[..., 3] > 0) & (yy <= 10) & (xx >= 15) & (xx <= 25) & (r > 140) & (r > b + 40)
    un = a.copy(); un[flame] = 0; un[9:11, 20, :] = (20, 17, 14, 255)
    wax = (un[..., 3] > 0) & (yy >= 11) & (yy <= 24) & (xx >= 14) & (xx <= 25) & (r > 120) & (r > b + 20)
    dk = un.copy(); v = lum(dk)[wax] * .22; dk[wax, 0] = v + 6; dk[wax, 1] = v + 6; dk[wax, 2] = v + 8
    return [un] + lit + [dk]

def turns(m, n=TURNS, cell=48):
    """the mirror turned in n steps over half a turn, at 8x without smoothing, then sampled back down: whole art pixels"""
    S = 8; big = Image.fromarray(m).resize((m.shape[1] * S, m.shape[0] * S), Image.NEAREST); out = []
    for i in range(n):
        r = big.rotate(-math.degrees(i * math.pi / n), resample=Image.NEAREST, expand=True)
        a = np.asarray(r)[S // 2::S, S // 2::S]; c = np.zeros((cell, cell, 4), np.uint8); h, w = a.shape[:2]
        y0, x0 = (cell - h) // 2, (cell - w) // 2; c[max(0, y0):max(0, y0) + min(h, cell), max(0, x0):max(0, x0) + min(w, cell)] = a[max(0, -y0):max(0, -y0) + min(h, cell), max(0, -x0):max(0, -x0) + min(w, cell)]
        c[c[..., 3] < 128] = 0; c[c[..., 3] > 0, 3] = 255; out.append(c)
    return out

def fewer(A, warm_rects, n=160, warm=40):
    """the sheet to n colours (the style's most) by median cut, the warm pieces (lantern, candles) on warm colours of their own"""
    A = np.clip(A, 0, 255).astype(np.uint8).copy(); Wm = np.zeros(A.shape[:2], bool)
    for x, y, w, h in warm_rects: Wm[y:y + h, x:x + w] = True
    err = []
    for m, k in ((Wm & (A[..., 3] > 0), warm), (~Wm & (A[..., 3] > 0), n - warm)):
        px = A[m][:, :3]; q = Image.fromarray(px[None]).quantize(colors=k, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        A[m, :3] = np.asarray(q.convert('RGB'))[0]; err.append(np.abs(A[m][:, :3].astype(int) - px).mean())
    op = A[..., 3] > 0; print('  colours', len(np.unique(A[op][:, :3], axis=0)), 'error %.2f / %.2f' % tuple(err))
    return A

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    items = [('plank', p) for p in planks(o)] + [('post', graded(img(o, *PL['post']))), ('beam', graded(img(o, *PL['beam'])))]
    items += [('sconce', a) for a in sconce(o)] + [('lantern', img(o, *PL['lantern'])), ('chain', graded(img(o, *PL['chain'])))]
    items += [('mirror', a) for a in turns(img(o, *PL['mirror']))]
    A, at = atlas(items)
    quant(Image.fromarray(fewer(A, at['sconce'] + at['lantern'])), 255).save(os.path.join(o, 'mirror.png'), optimize=True)
    json.dump({'at': at}, open(os.path.join(o, 'mirror.json'), 'w'), separators=(',', ':'))
    print('mirror_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
