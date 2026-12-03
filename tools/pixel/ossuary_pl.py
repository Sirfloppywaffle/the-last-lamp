"""The Ossuary's props redone with PixelLab (pixel stair, after step 11; Criss, 1 Dec 2026: "B, probably 3rd chandelier"). Step 7
drew them by hand (bones.py, ossuary_floor.py) and the pyramids in Blender, while PixelLab's allowance was spent; this replaces them:

  python tools/pixel/ossuary_pl.py <dir> <cistern atlas.png>

(the Cistern's atlas from `pack.py extract src/game.html props.cistern`, for the rift, recoloured exactly as step 7 did). Fetches the
PixelLab pieces (by job; no token needed) into <dir>/pl and writes <dir>/atlas.png (props.ossuary, a palette PNG) and ossuary.json (the
rects for PIX_FLOOR.ossuary's at). The Wang sheet (tiles.ossuary: the sunken aisle, the walls of skulls) is step 7's, unchanged.
Every piece but the rift is PixelLab's, with the Cistern's four columns as the style image (outline, detail, shading):
  slab     the floor: create_tiles_pro, sixteen squares of small hex tiles drawn on one lattice that joins across their edges. Eight
           squares are built from their cells: each hex takes its pixels from one of the drawn squares (mostly cream and grey, a rust
           one now and then), a hex that crosses a square's edge the same in every square (labelled on a torus, so its two halves are
           one cell), so any square meets any other; then graded down to the floor's darkness
  col      four pyramids of skulls on pedestals (create_image_pro, step 7's hand pyramid as a labelled reference), standing as drawn
  dais     the bone chandelier seen from above, the lamp's dais (the third of four): its lit grate turned to dark iron, since the
           game's lamp stands there and gives the light
  friezeH, friezeV   the skull-and-crossbones borders: one skull and one X from a PixelLab strip (it drew no strip that repeats
           evenly), laid skull, X, three to a square; up the sides the skull stands over its X
  chips    bone on the aisle: three of sixty-four scatters, toned to old bone
  rift     the Cistern's rift recoloured to the Ossuary's stone (step 7's ossuary_props.py), unchanged: rift_floor.py builds the live
           rift from it
"""
import sys, os, json, math, colorsys, random, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas

PL = {'col': ('86335c7a-1c73-42d9-b537-b975e6c89fef', [0, 1, 2, 3]),     # pyramids of skulls
      'dais': ('98c187e2-d0fd-4c2a-a24e-b77133e7f052', [2]),             # the bone chandelier (Criss: the third)
      'fz': ('5513f608-96ec-4b37-b616-934d2317aa83', [16]),              # a strip of skulls and crossed bones, for its parts
      'chip': ('98766e2e-a7d9-466d-a9ed-23ba9b8a6aa8', [3, 8, 11])}      # scattered bone
TILES = ('b8576c86-e591-4d94-a05e-83110a462954/b9eab12a-5cf9-43ad-b492-6771fe8ffeac', range(7))   # create_tiles_pro's hex squares

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    for k, (job, idx) in PL.items():
        for i in idx: get(f'https://api.pixellab.ai/mcp/images/{job}/download?index={i}', os.path.join(o, 'pl', f'{k}{i}.png'))
    for i in TILES[1]: get(f'https://backblaze.pixellab.ai/file/pixellab-tiles/{TILES[0]}/tile_{i}.png', os.path.join(o, 'pl', f'hex{i}.png'))
def pl(o, k, i): return np.asarray(Image.open(os.path.join(o, 'pl', f'{k}{i}.png')).convert('RGBA')).copy()
def solid(a): a = a.copy(); a[..., 3] = np.where(a[..., 3] > 127, 255, 0); a[a[..., 3] == 0] = 0; return a
def lum(a): return a[..., :3].astype(float) @ [.299, .587, .114]

# ---------------- the floor ----------------
def torus_cells(m):
    """the hexes: the non-grout pixels joined (4 ways) on a torus, so a hex cut by a square's edge is one cell; and which cross an edge"""
    lab = np.zeros(m.shape, int); n = 0; H, W = m.shape
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]
        while st:
            p, q = st.pop(); p %= H; q %= W
            if m[p, q] and not lab[p, q]: lab[p, q] = n; st += [(p + 1, q), (p - 1, q), (p, q + 1), (p, q - 1)]
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return lab, n, edge
SRC = [0, 0, 0, 2, 2, 3, 4, 5, 6, 1, 1]   # which drawn square a hex takes its pixels from: 0 cream, 1 grey, 2 both, 3-6 with rust
DARK = 85.4                               # the floor's mean brightness: step 7's hex squares', so the lamp's pool reads as before
def slabs(o, n=8):
    T = [pl(o, 'hex', i)[..., :3].astype(float) for i in TILES[1]]
    G = (lum(T[0]) < 80) | (lum(T[1]) < 80)                         # the grout, as two of the squares draw it
    lab, nc, edge = torus_cells(~G); out = []; k = DARK / np.mean([lum(t).mean() for t in T])   # one factor for all, so edges match
    for v in range(n):
        rng = random.Random(70 + v); a = np.zeros_like(T[0])
        for c in range(1, nc + 1):
            m = lab == c; src = random.Random(c * 7 + 3).choice(SRC) if c in edge else rng.choice(SRC); a[m] = T[src][m]
        a[G] = T[0][G]
        g = lum(a)[..., None]; a = (g + (a - g) * .85) * k
        out.append(np.dstack([np.clip(a, 0, 255), np.full(a.shape[:2], 255)]))
    return out

# ---------------- the pieces ----------------
def cool_centre(a, r=17):
    """the lit grate in the dais's middle turned to dark iron: the game's lamp stands there and gives its own light"""
    a = a.copy(); h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]; R = np.hypot(xx + .5 - w / 2, yy + .5 - h / 2)
    warm = (R < r) & (a[..., 3] > 0) & (a[..., 0].astype(int) > a[..., 2].astype(int) + 30); v = np.clip(lum(a) * .45, 14, 80)
    for i, k in enumerate((1.0, .97, .92)): a[..., i] = np.where(warm, (v * k).astype(np.uint8), a[..., i])
    return a
def frieze(o):
    """skull, X, three to a square (period 21, the 64th column clear), from the strip's own first skull (columns 4-14) and X (15-25);
    up the sides each skull stands over its X, turned a quarter"""
    a = solid(pl(o, 'fz', 16))[9:23]; sk = a[:, 4:15]; x = a[:, 15:26]
    def put(d, s, x0, y0=0):
        m = s[..., 3] > 0; d[y0:y0 + s.shape[0], x0:x0 + s.shape[1]][m] = s[m]
    H = np.zeros((14, 64, 4), np.uint8); V = np.zeros((64, 14, 4), np.uint8); xr = np.rot90(x)
    for k in range(3): put(H, x, k * 21 + 10); put(H, sk, k * 21); put(V, xr, 0, k * 21 + 10); put(V, sk, 1, k * 21)
    return H, V
BONE7 = ['#1f1913', '#3a2f24', '#62533f', '#8d7c62', '#b4a283', '#cdbd9c', '#e2d6b8']   # ossuary_props.py's old bone
def toned(a, ramp=BONE7):
    """by its brightness onto old bone (PixelLab drew the chips a bright yellow, and some with grey dust)"""
    a = a.copy(); op = a[..., 3] > 0; L = lum(a); lo, hi = np.percentile(L[op], 2), np.percentile(L[op], 99.5)
    idx = np.clip(((np.clip((L - lo) / max(1e-6, hi - lo), 0, 1)) * (len(ramp) - 1) + .5).astype(int), 0, len(ramp) - 1)
    for i, c in enumerate(ramp): a[op & (idx == i), :3] = [int(c[j:j + 2], 16) for j in (1, 3, 5)]
    return a
WARM = ['#130f0b', '#1c1812', '#26201a', '#2c261e', '#362e24', '#3d3529', '#433b2d', '#544a38', '#5d533f', '#625742', '#695e48', '#756851', '#7f725a', '#9a8b6c']
def rift(cis):
    """step 7's rift: the Cistern's, by brightness onto WARM, its violet kept (ossuary_props.py --cistern-atlas, rift_r)"""
    r = np.asarray(Image.open(cis).convert('RGBA').crop((96, 128, 192, 224))).astype(float); op = r[..., 3] > 0; L = lum(r)
    keep = np.zeros(op.shape, bool)
    for y, x in zip(*np.nonzero(op)):
        hh, ss, _ = colorsys.rgb_to_hsv(*(r[y, x, :3] / 255)); keep[y, x] = ss > .18 and 230 < hh * 360 < 330
    lo, hi = np.percentile(L[op], 2), np.percentile(L[op], 99.5); t = np.clip((L - lo) / (hi - lo), 0, 1)
    idx = np.clip((t * (len(WARM) - 1) + .5).astype(int), 0, len(WARM) - 1); out = r.copy()
    for i, c in enumerate(WARM): out[op & (idx == i) & ~keep, :3] = [int(c[j:j + 2], 16) for j in (1, 3, 5)]
    return out.astype(np.uint8)

def fewer(A, keep, n=160):
    """the atlas down to n colours (the style's most for a floor's art), the rift (keep, its rect) exact: the rest by median cut to what
    the rift leaves, over its opaque pixels only"""
    A = np.clip(A, 0, 255).astype(np.uint8).copy(); x, y, w, h = keep; R = A[y:y + h, x:x + w].copy()
    nr = len(np.unique(R[R[..., 3] > 0][:, :3], axis=0)); m = A[..., 3] > 0; m[y:y + h, x:x + w] = False
    px = A[m][:, :3]; q = Image.fromarray(px[None]).quantize(colors=n - nr, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    A[m, :3] = np.asarray(q.convert('RGB'))[0]; A[y:y + h, x:x + w] = R
    print('  colours', len(np.unique(A[A[..., 3] > 0][:, :3], axis=0)), 'error %.2f' % np.abs(A[m][:, :3].astype(int) - px).mean())
    return A

if __name__ == '__main__':
    o, cis = sys.argv[1], sys.argv[2]; os.makedirs(o, exist_ok=True); fetch(o)
    H, V = frieze(o)
    items = [('slab', s) for s in slabs(o)] + [('col', solid(pl(o, 'col', i))) for i in PL['col'][1]]
    items += [('dais', cool_centre(solid(pl(o, 'dais', 2)))), ('rift', rift(cis)), ('friezeH', H), ('friezeV', V)]
    items += [('chips', toned(solid(pl(o, 'chip', i)))) for i in PL['chip'][1]]
    A, at = atlas(items)
    quant(Image.fromarray(fewer(A, at['rift'][0])), 255).save(os.path.join(o, 'atlas.png'), optimize=True)
    json.dump({'at': at}, open(os.path.join(o, 'ossuary.json'), 'w'), separators=(',', ':'))
    print('ossuary_pl:', {k: len(v) for k, v in at.items()}, 'atlas', A.shape[1], 'x', A.shape[0])
