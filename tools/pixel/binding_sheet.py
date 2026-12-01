"""The Binding in pixel art (pixel stair step 12, the third descent; Criss, 1 Dec 2026: A, the rune well, "a rune well that the player
would descend but a creature was found in it so you'd need to capture it to clear the way"):

  python tools/pixel/binding_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/binding.png (PIX_SRC.descents.binding, a palette
PNG) and binding.json (the rects for DSC_PX.binding). The well is seen from above, looking down past the lantern; the game wraps its
wall round the shaft in perspective (bindWell() in index.html), so the sheet holds the wall flat, as it would be unrolled:
  wall     the well's stone courses: create_tiles_pro, sixteen squares whose courses line up; the eight plainest, graded together
  rune     a course of carved rune stones that circles the well (create_image_pro, 64 at 16x16; twelve picked), and each rune's
           carving alone (glow), which lights violet as the sigils are drawn
  lantern  an iron lantern (create_image_pro, Criss's look as the style), its candle's flicker by animate_image (frames 1-4)
  chain    the Mirror Stair's chain, the same PixelLab piece at half its size (its links as fine as the lantern's ironwork)
Every piece is brought to 160 colours, the lantern on warm colours of its own so its flame keeps its orange.
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import solid, lum
from mirror_sheet import fewer

SCENE = ('e5a4ad71-2ccd-45f6-84b5-87537dada237', 1)   # the rune well (Criss's pick), the style image
WALL = ('cf04b258-d765-4624-bd8a-f905053baa14', [0, 1, 2, 4, 7, 10, 13, 14])
RUNE = ('3e7f9aec-498c-4aef-85d4-8133bf93fdb2', [0, 2, 4, 6, 9, 13, 23, 26, 30, 34, 41, 46])
LANTERN = ('b4f1ae22-571a-493e-92d1-a88b6734af05', 2)
FLICKER = ('f73dbde2-abcf-4b3e-b094-c34269df484d', [1, 2, 3, 4])   # animate_image from the lantern (0 is the input)
CHAIN = ('dc3fa366-bc43-46b6-a35f-43265d5236da', 3)                  # the Mirror Stair's chain
TB = 'https://backblaze.pixellab.ai/file/pixellab-tiles/b8576c86-e591-4d94-a05e-83110a462954/%s/tile_%d.png'
VIO = np.array([169, 124, 226])   # BIND_VIO, the bands' violet

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    jobs = [(RUNE[0], i) for i in RUNE[1]] + [LANTERN, CHAIN] + [(FLICKER[0], i) for i in FLICKER[1]]
    for j, i in jobs: get(f'https://api.pixellab.ai/mcp/images/{j}/download?index={i}', os.path.join(o, 'pl', f'{j[:8]}_{i}.png'))
    for i in WALL[1]: get(TB % (WALL[0], i), os.path.join(o, 'pl', f'wall{i}.png'))
def img(o, j, i): return np.asarray(Image.open(os.path.join(o, 'pl', f'{j[:8]}_{i}.png')).convert('RGBA')).copy()

BRIGHT = 78.0   # the wall's mean brightness where the lantern is nearest; the game darkens it with depth
def stones(o):
    """the wall squares and the rune stones, graded by one factor (so the courses meet), and each rune's carving alone, violet"""
    W = [np.asarray(Image.open(os.path.join(o, 'pl', f'wall{i}.png')).convert('RGB')).astype(float) for i in WALL[1]]
    R = [img(o, RUNE[0], i)[..., :3].astype(float) for i in RUNE[1]]
    k = BRIGHT / np.mean([lum(t).mean() for t in W])
    op = lambda t: np.dstack([np.clip(t * k, 0, 255), np.full(t.shape[:2], 255)])
    glow = []
    for r in R:
        L = lum(r); cut = np.zeros(L.shape, bool); cut[2:14, 2:14] = L[2:14, 2:14] < np.median(L[2:14, 2:14]) * .62
        g = np.zeros((16, 16, 4)); g[cut, :3] = VIO; g[cut, 3] = 255; glow.append(g)
    return [op(t) for t in W], [op(r) for r in R], glow

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    wall, rune, glow = stones(o)
    lan = [solid(img(o, *LANTERN))] + [solid(img(o, FLICKER[0], i)) for i in FLICKER[1]]
    items = [('wall', a) for a in wall] + [('rune', a) for a in rune] + [('glow', a) for a in glow]
    ch = Image.fromarray(img(o, *CHAIN)); ch = solid(np.asarray(ch.resize((ch.width // 2, ch.height // 2), Image.LANCZOS)).copy())
    items += [('lantern', a) for a in lan] + [('chain', ch)]
    A, at = atlas(items, 256)
    quant(Image.fromarray(fewer(A, at['lantern'] + at['glow'])), 255).save(os.path.join(o, 'binding.png'), optimize=True)
    json.dump({'at': at}, open(os.path.join(o, 'binding.json'), 'w'), separators=(',', ':'))
    print('binding_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
