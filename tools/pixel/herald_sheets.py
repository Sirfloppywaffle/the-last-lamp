"""The three Heralds' sheets (pixel stair step 11; Criss, 30 Nov 2026: the Last Keeper 7, the Bellfather 4, and for the Tithe-taker a new
design, B3, "the new models don't need to resemble that of the original"; each with a walk, the Bellfather's arm swinging its hammer
into the bell when it tolls, and the Last Keeper's light "corrupted and is now a part of the darkness"):

  python tools/pixel/herald_sheets.py <dir>

Fetches the PixelLab frames (PL, by job; no token needed) into <dir>/pl, and writes <dir>/<herald>.png (128 px frames in a row, a palette
PNG) and heralds.json (each sheet's frame count and the colours the dark keeps on it). The pieces, every one PixelLab: each Herald drawn
by create_image_pro (the Keeper Below's sheet as the style image, the painted Herald as a labelled reference; the Tithe-taker from words
alone); a frame of it mid-stride (create_image_pro with itself as the reference: the walk from a standing pose barely stepped); the walk
from that (animate_image, eight frames); and the Bellfather's strike (animate_image from its standing pose, the last frame pinned to a
pose with the hammer on the bell). Cleaned here:
  lastkeeper  the lantern's warm flame turned inside out: its heart black, its rim a sickly pale green (the dark has got into it)
  tithetaker  the speckled white halo the generator drew round its outline taken off
  bellfather  the walk (frames 0-7) and then the strike (8-14: standing, the swing, the hammer on the bell); its eyes, a pale pixel or
              two deep in its hood, set to a colour of their own (EYE_BF) so the dark keeps them
Every pixel far from the creatures' palette (style.py's FAR) moves to its nearest colour in SNAP, that palette as it stood when the sheets
were made, fixed here so the sheets come out the same whatever art/palette.json holds later.
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant

PL = {'lk': ('3d484230-f9b2-43e7-bf4d-2f620f9aedc3', list(range(8))),      # the Last Keeper's walk
      'tt': ('c9e002ae-e893-4687-b12b-70fcb4ccea54', list(range(8))),      # the Tithe-taker's crawl
      'bw': ('59750004-4efb-4fda-8acc-73bc7c1b4110', list(range(8))),      # the Bellfather's walk
      'bs': ('1446f00b-962e-40a1-9d4d-1862e7d7294e', list(range(7)))}      # the Bellfather's strike
SNAP = ['#060408', '#15070b', '#0c0c1e', '#1d0917', '#2c0e20', '#19191c', '#291416', '#191a34', '#2f1246', '#3b1635', '#481222', '#1c2a31', '#3b2524', '#2d2c28', '#342e33', '#303650', '#69192a', '#532e4d', '#682257', '#533835', '#404136', '#542f75', '#3d4245', '#6f3245', '#1e4d4b', '#8d2834', '#604b3d', '#53564d', '#76456d', '#445969', '#71504f', '#704f65', '#9e3a76', '#af3c3d', '#79604d', '#65685c', '#52704b', '#387e73', '#916968', '#bb2df0', '#7b7d6e', '#b66866', '#c35d91', '#967c62', '#62995b', '#939480', '#b18984', '#c09767', '#e98637', '#b79f80', '#d5b0a8', '#86d2bd', '#d9c5a0', '#99d889', '#f1d847', '#e0ddcc']   # the creatures' palette when the sheets were made (see the docstring)

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    for k, (job, idx) in PL.items():
        for i in idx:
            f = os.path.join(o, 'pl', f'{k}{i}.png')
            if not os.path.exists(f): open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{job}/download?index={i}', headers={'User-Agent': 'pixel-fetch'})).read())
def pl(o, k, i): return np.asarray(Image.open(os.path.join(o, 'pl', f'{k}{i}.png')).convert('RGBA')).copy()
def solid(a): a = a.copy(); a[..., 3] = np.where(a[..., 3] > 127, 255, 0); a[a[..., 3] == 0] = 0; return a
def hx(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)])

CORRUPT = ['#0a080e', '#16221c', '#2e5644', '#6aa882', '#c4f0cc']
def corrupt(a):
    """the lantern's flame (its warm pixels, in the lantern's corner of the frame) by its tone onto CORRUPT, inverted: the brightest black"""
    a = a.copy(); r, g, b = [a[..., i].astype(int) for i in range(3)]; yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    warm = (a[..., 3] > 0) & (r > 120) & (r > g) & (g > b + 20) & (xx >= 86) & (yy >= 55)
    if warm.any():
        lum = r * .299 + g * .587 + b * .114; lv = lum[warm]; t = (lv - lv.min()) / max(1e-6, lv.max() - lv.min())
        a[warm, :3] = np.array([hx(c) for c in CORRUPT])[np.clip(((1 - t) * 4.99).astype(int), 0, 4)]
    return a
def dehalo(a):
    """the near-white pixels on the outline's outside (the generator's speckled halo) made clear, twice, so a halo two deep goes too"""
    a = a.copy()
    for _ in range(2):
        al = a[..., 3] > 0; p = np.pad(al, 1); edge = al & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
        lum = a[..., :3].astype(float) @ [.299, .587, .114]; a[edge & (lum > 170)] = 0
    return a
EYE_BF = '#eaf6ff'
def bell_eyes(a):
    """the Bellfather's eyes are a pale pixel or two deep in its hood: set to a colour of their own (EYE_BF), so the dark keeps them"""
    a = a.copy(); lum = a[..., :3].astype(float) @ [.299, .587, .114]; yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    m = (a[..., 3] > 0) & (lum > 185) & (xx >= 92) & (xx <= 118) & (yy >= 36) & (yy <= 62) & (a[..., 2].astype(int) >= a[..., 0].astype(int) - 12)
    a[m, :3] = hx(EYE_BF); return a
def near(a, snap):
    import style
    Pr = np.array([style.unhex(h) for h in snap]); P = style.lab(Pr); a = a.copy(); m = a[..., 3] > 0
    X = style.lab(a[m][:, :3]); D = np.sqrt(((X[:, None, :] - P[None]) ** 2).sum(-1)); px = a[m][:, :3].copy()
    far = (D.min(1) > style.FAR) & ~(px == hx(EYE_BF)).all(-1); px[far] = Pr[D.argmin(1)[far]]; a[m, :3] = px; return a   # the marked eyes kept
def eyes(img, rule):
    px = np.asarray(img.convert('RGBA')); px = px[px[..., 3] > 0][:, :3].astype(int); out = []
    for r, g, b in np.unique(px, axis=0):
        if rule(r, g, b): out.append('%02x%02x%02x' % (r, g, b))
    return out

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    snap = SNAP
    if snap is None:
        import style; snap = style.load()['creatures']['colors']
    sheets = {'lastkeeper': [corrupt(solid(pl(o, 'lk', i))) for i in range(8)],
              'tithetaker': [dehalo(solid(pl(o, 'tt', i))) for i in range(8)],
              'bellfather': [bell_eyes(solid(pl(o, 'bw', i))) for i in range(8)] + [bell_eyes(solid(pl(o, 'bs', i))) for i in range(7)]}
    rules = {'lastkeeper': lambda r, g, b: (r > 200 and g < 140 and b < 90) or (g > 150 and g > r + 25 and g > b),     # ember eyes; the lantern's sick glow
             'tithetaker': lambda r, g, b: (g > 160 and b > 150 and r < 160 and g - r > 30) or (r > 170 and g < 110 and b < 110),   # the belly of stolen light; its maw
             'bellfather': lambda r, g, b: '%02x%02x%02x' % (r, g, b) == EYE_BF[1:]}                                       # the pale points in its hood
    meta = {}
    for k, fr in sheets.items():
        q = quant(Image.fromarray(near(np.concatenate(fr, 1).astype(np.uint8), snap)), 255); q.save(os.path.join(o, f'{k}.png'), optimize=True)
        meta[k] = {'n': len(fr), 'eye': eyes(q, rules[k])}
    json.dump({'snap': snap, 'sheets': meta}, open(os.path.join(o, 'heralds.json'), 'w'))
    print('herald_sheets:', {k: (v['n'], len(v['eye'])) for k, v in meta.items()})
