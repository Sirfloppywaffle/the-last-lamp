"""The Binding in pixel art (pixel stair step 12, the third descent; Criss, 1 Dec 2026: A, the rune well, "a rune well that the player
would descend but a creature was found in it so you'd need to capture it to clear the way"):

  python tools/pixel/binding_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/binding.png (PIX_SRC.descents.binding, a palette
PNG) and binding.json (the rects for DSC_PX.binding). The well is seen from above, looking down past the lantern; the game wraps its
wall round the shaft in perspective (bindWell() in src/game.html), so the sheet holds the wall flat, as it would be unrolled:
  wall     the well's stone courses: create_tiles_pro, sixteen squares whose courses line up; the eight plainest, graded together
  rune     a course of carved rune stones that circles the well (create_image_pro, 64 at 16x16; twelve picked), and each rune's
           carving alone (glow), which lights violet as the sigils are drawn
  top      the lantern seen from straight above, its ring and cap, its light at its edges (create_image_pro, from the side-on iron
           lantern drawn first), flickering by animate_image (Criss, 1 Dec 2026: "down the well", so the lantern hangs below you)
  gnasher, watcher, wretch, shrieker, elite: the five creatures a Binding holds, each redrawn seen from above as it comes up the well
           toward you, its face turned up (create_image_pro, its board sprite as the reference and the style; Criss: "face the
           player and looks like they're crawling towards the player"), its crawl, float or climb by animate_image. The Wretch's
           drawing came holding two stones, taken off here; the Gnasher came with its eyes under its mouth, its face upside down
           (Criss: "facing the wrong way"), so it is turned round (TURN), its back to the lantern, crawling up the well ("it matches
           better since it's crawling up the well"); the Watcher's eye went white partway through its loop, so it plays its first
           three frames there and back
Every piece is brought to 160 colours, in lots: the stone, the warm light (the lantern and the lit runes), and each creature its own.
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import solid, lum

SCENE = ('e5a4ad71-2ccd-45f6-84b5-87537dada237', 1)   # the rune well (Criss's pick), the style image
WALL = ('cf04b258-d765-4624-bd8a-f905053baa14', [0, 1, 2, 4, 7, 10, 13, 14])
RUNE = ('3e7f9aec-498c-4aef-85d4-8133bf93fdb2', [0, 2, 4, 6, 9, 13, 23, 26, 30, 34, 41, 46])
TOP = ('b6515e69-4dc9-4594-b167-b413ea3c50d1', [0, 1, 2, 3])        # animate_image of the lantern from above (0 is its drawing, 90e59b50 #19)
CRT = {'gnasher': ('aa95c12b-0542-4195-b05a-958e3ff15955', [0, 1, 2, 3, 4, 5, 6]),    # each animate_image; 0 is the drawing it moved
       'watcher': ('4b6de312-ae00-48d7-ae8a-c620772309ea', [0, 1, 2, 1]),
       'wretch': ('3246b8f7-577f-41ad-995d-312593996d86', [0, 1, 2, 3, 4, 5, 6]),
       'shrieker': ('759703fa-34ed-460d-aa5b-a39ebef758f3', [0, 1, 2, 3, 4, 5, 6]),
       'elite': ('38493a4a-86c9-4738-b7f2-97317eb4650f', [0, 1, 2, 3, 4, 5, 6])}
TURN = {'gnasher'}   # drawn turned half round in the sheet
TB = 'https://backblaze.pixellab.ai/file/pixellab-tiles/b8576c86-e591-4d94-a05e-83110a462954/%s/tile_%d.png'
VIO = np.array([169, 124, 226])   # BIND_VIO, the bands' violet

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    jobs = [(RUNE[0], i) for i in RUNE[1]] + [(TOP[0], i) for i in TOP[1]] + [(j, i) for j, F in CRT.values() for i in sorted(set(F))]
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

def fewer3(A, lots):
    """the sheet to 160 colours by median cut, each lot of rects ([rects], colours) on colours of its own"""
    A = np.clip(A, 0, 255).astype(np.uint8).copy(); op = A[..., 3] > 0
    for rects, k in lots:
        m = np.zeros(A.shape[:2], bool)
        for x, y, w, h in rects: m[y:y + h, x:x + w] = True
        m &= op; px = A[m][:, :3]
        q = Image.fromarray(px[None]).quantize(colors=k, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        A[m, :3] = np.asarray(q.convert('RGB'))[0]
    print('  colours', len(np.unique(A[op][:, :3], axis=0)))
    return A

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    wall, rune, glow = stones(o)
    items = [('wall', a) for a in wall] + [('rune', a) for a in rune] + [('glow', a) for a in glow] + [('top', solid(img(o, TOP[0], i))) for i in TOP[1]]
    for k, (j, F) in CRT.items(): items += [(k, np.rot90(solid(img(o, j, i)), 2) if k in TURN else solid(img(o, j, i))) for i in F]
    A, at = atlas(items, 512)
    A = fewer3(A, [(at['wall'] + at['rune'], 48), (at['top'] + at['glow'], 20)] + [(at[k], 18) for k in CRT])
    quant(Image.fromarray(A), 255).save(os.path.join(o, 'binding.png'), optimize=True)
    json.dump({'at': at}, open(os.path.join(o, 'binding.json'), 'w'), separators=(',', ':'))
    print('binding_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
