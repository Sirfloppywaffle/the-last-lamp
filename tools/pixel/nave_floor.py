"""The Drowned Nave's floor (pixel stair step 8; Criss, 28 Nov 2026: direction D from his photos of Gothic naves; then "pixellab wins in
all aspects" for its pieces, "more weathered ... it is supposed to be the Drowned Nave"):

  python tools/pixel/nave_floor.py <dir> <cistern atlas.png>

(the Cistern's atlas from `pack.py extract src/game.html props.cistern`, for its rift, recoloured). Fetches the PixelLab pieces (PL, by job;
no token needed) into <dir>/pl, then writes into <dir>: tiles.png (the Wang sheet, key k at (k%4*64, k//4*64): the aisle, a checker of
pale and black marble under a sheet of water, sunk a step below the floor, its north wall of stone courses; the floor is left clear for
the slabs), atlas.png and nave.json (the rects for PIX_FLOOR.nave's at, and PIX_AT's row), each as a palette PNG, and a 4x preview of
some pieces. The pieces:
  slab0-7   by hand: the floor, plain dark slate, big flags, a puddle here and there (the pattern lives only in the aisle: Criss found a
            floor patterned on every square "a little too everywhere")
  col       PixelLab: three weathered Gothic clustered piers, 48 by 160, stood on one foot, their tops faded into the dark (pier())
  pew       PixelLab: six waterlogged pews, some mossy
  dais      PixelLab: the lamp's rose window, stone tracery in deep blue and wine, 128 px
  shard     PixelLab: seven scatters of broken stained glass, on the floor between the pews, the glass brightened so it catches the
            light (bright(); as it came, the glass was as dark as the slate and only its lead showed)
  fallen    PixelLab: six broken pieces of fallen windows, a few among the shards, for the shards to have come from (Criss, 28 Nov
            2026: these in place of the pools of coloured light, which "just look weird"; nothing in the aisle)
  book0-1, weed0-1   by hand: a drowned hymnal, weed in the aisle
  rift      the Cistern's rift, recoloured to the Nave's slate
The first round (hand-drawn piers, pews and rose window, and Blender before them) lost to these side by side; see the runbook's step 8.
"""
import sys, os, json, math, random, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from px import Canvas, hexc, ellipse, shade, paint, outline
from pack import quant

T = 64
YY, XX = np.mgrid[0:T, 0:T]
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
def C(h): return np.array(hexc(h), float)
def mix(a, b, t): return a * (1 - t) + b * t
def pnoise(seed, sx, sy=None, n=T):
    """smooth noise that repeats every n pixels (an FFT low-pass), 0..1, so a texture laid tile by tile has no seams"""
    sy = sx if sy is None else sy
    r = np.random.default_rng(seed).standard_normal((n, n))
    fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.fftfreq(n)[None, :]
    v = np.real(np.fft.ifft2(np.fft.fft2(r) * np.exp(-2 * math.pi ** 2 * ((fx * sx) ** 2 + (fy * sy) ** 2))))
    v -= v.min(); return v / v.max()
def ramp_pick(t, ramp):
    """t 0..1 onto a list of colours, Bayer-dithered between neighbours"""
    h, w = t.shape; B = BAYER[np.arange(h)[:, None] % 4, np.arange(w)[None, :] % 4]
    return np.array([C(c) for c in ramp])[np.clip(np.floor(t * (len(ramp) - 1) + B), 0, len(ramp) - 1).astype(int)]
def save(a, p): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(p)

# ---------------- the Wang tile: which quarters are floor (up), and where the aisle's wall and edges fall ----------------
BIT = {(0, 0): 8, (1, 0): 4, (0, 1): 2, (1, 1): 1}
def geom(key):
    """every boundary in a tile lies on its middle lines (the squares' edges), so nothing drawn within 32 px of them crosses into the
    next tile and the tiles always meet"""
    up = np.zeros((T, T), bool)
    for (qx, qy), b in BIT.items():
        if key & b: up[qy * 32:(qy + 1) * 32, qx * 32:(qx + 1) * 32] = True
    px_, py_ = XX + .5, YY + .5; dlow = np.full((T, T), 99.0)
    for (qx, qy), b in BIT.items():
        if key & b: continue
        x0, x1, y0, y1 = qx * 32, qx * 32 + 32, qy * 32, qy * 32 + 32
        dlow = np.minimum(dlow, np.hypot(np.maximum(np.maximum(x0 - px_, 0), px_ - x1), np.maximum(np.maximum(y0 - py_, 0), py_ - y1)))
    qx, qy = (XX >= 32).astype(int), (YY >= 32).astype(int)
    isup = lambda ax, ay: np.where(ay == 0, np.where(ax == 0, key & 8, key & 4), np.where(ax == 0, key & 2, key & 1)) > 0
    wall = np.where(~up & (qy == 1) & isup(qx, 0 * qy), YY - 32, 99)           # the floor's face, seen in the aisle below it
    below = np.where(~up & (qy == 0) & isup(qx, 1 + 0 * qy), 31 - YY, 99)      # the aisle's near edge
    side = np.where(~up & isup(1 - qx, qy), np.where(qx == 1, XX - 32, 31 - XX), 99)
    return dict(up=up, dlow=dlow, wall=wall, below=below, side=side)

def aisle_tex():
    """the aisle: a checker of pale and black marble, veined, under a sheet of water with a few long ripples"""
    vein = pnoise(61, 2.2, .9); n2 = pnoise(62, 6)
    cell = ((XX // 16) + (YY // 16)) % 2 == 0
    pale = ramp_pick(np.clip(.25 + .55 * vein + .2 * (n2 - .5), 0, 1), ['#3c4247', '#4a5056', '#596067', '#686f75'])
    blk = ramp_pick(np.clip(.2 + .6 * vein, 0, 1), ['#0b0d10', '#121519', '#191d22'])
    m = np.where(cell[..., None], pale, blk)
    m[(np.abs(pnoise(63, 3, 1.2) - .5) < .02) & cell] = C('#2c3136')
    j = (XX % 16 == 0) | (YY % 16 == 0); m[j] *= .7
    a = mix(m, C('#0a1d23'), .28 + .14 * pnoise(64, 8, 3)[..., None]) * .92
    a[(np.abs(pnoise(65, 9, 1.6) - .62) < .012) & (pnoise(66, 5) > .62)] = C('#3b5761')
    return a

WALL = ['#11161d', '#19202a', '#232b36', '#2e3844']
def tiles():
    A = aisle_tex(); S = np.zeros((256, 256, 4), np.uint8)
    for k in range(16):
        g = geom(k); c = A.copy()
        c *= 1 - (np.clip(1 - np.minimum(g['side'], g['below'] * 2) / 7, 0, 1) * .55)[..., None]   # in the shadow of its sides
        dy = g['wall']; m = dy < 8                                                                   # the step down: two courses
        row = dy // 4; off = (row % 2) * 6; bx = (XX + off) // 12
        h = (np.sin(bx * 12.9898 + row * 78.233 + 3) * 43758.5453) % 1
        st = ramp_pick(np.clip(.75 - dy / 8 * .6 + (h - .5) * .25, 0, 1), WALL)
        st[((XX + off) % 12 == 0) | (dy % 4 == 3)] = C('#070a0d'); st[dy == 0] = C('#69737f'); st[dy == 1] = C('#48525e')
        c[m] = st[m]
        c[(dy >= 8) & (dy < 12)] *= .6                                                               # its shadow on the water
        c[(dy == 8) & (XX % 3 != 0)] = C('#3b5761')
        im = np.zeros((T, T, 4)); lo = ~g['up']; im[lo, :3] = c[lo]; im[lo, 3] = 255
        e = g['dlow']; cope = g['up'] & (e < 3)                                                      # the floor's kerb round the aisle
        im[cope, :3] = C('#48525e'); im[cope & (e >= 1) & (e < 2), :3] = C('#69737f'); im[cope & (e < 1), :3] = C('#080b0f'); im[cope, 3] = 255
        S[k // 4 * 64:k // 4 * 64 + 64, k % 4 * 64:k % 4 * 64 + 64] = np.clip(im, 0, 255).astype(np.uint8)
    return S

def slab(v):
    """plain dark slate, a big flag or two, a little standing water"""
    rng = random.Random(v * 17 + 2)
    a = ramp_pick(.25 + .45 * pnoise(80 + v, 3), ['#181c23', '#1d222a', '#232932', '#2a303a'])
    if v % 2: a[(YY == 0) | (XX == 0) | ((XX == 32) & (YY > 0))] = C('#0a0c10'); a[XX >= 32] *= .93
    else: a[(YY == 0) | (XX == 0)] = C('#0a0c10')
    hi = (YY == 1) | (XX == 1); a[hi] = mix(a[hi], C('#5f6873'), .25)
    if rng.random() < .4:
        pm = pnoise(90 + v, 4) > .7; a[pm] = mix(a[pm], C('#0e2026'), .5); a[pm & (pnoise(95 + v, 1.2) > .8)] = C('#2e4850')
    return a

# ---------------- the pier, the pews and the rose window: PixelLab (Criss, 28 Nov 2026: "pixellab wins in all aspects") ----------------
# create_image_pro, 10 generations a call, with the Cistern's four columns as the style image (outline, detail, shading) and a hand
# drawing of each piece as a labelled reference for its shape; the jobs' results download with no token for as long as PixelLab keeps them
PL = {
    'col': ('84ea7f27-fbe9-4d5d-a839-4d31047c983a', [0, 1, 2]),        # weathered Gothic piers: cracks, vines, moss, a tide line
    'pew': ('504c45f4-759a-4df3-baba-c6a304f9610a', [0, 1, 5, 6, 12, 13]),  # waterlogged pews, some mossy
    'dais': ('26ccbc99-9226-4df2-b380-3e7fe5374572', [0]),               # the rose window, 128 px
    'shard': ('264fb235-4835-4f20-a798-e3f5a316b98a', [0, 2, 7, 15, 16, 20, 24]),   # scattered stained glass, the rose window as style
    'fallen': ('b71fe49d-c40b-488a-b621-14c0c77561b9', [1, 2, 4, 14, 19, 24]),       # broken pieces of fallen windows
}
def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    for k, (job, idx) in PL.items():
        for i in idx:
            f = os.path.join(o, 'pl', f'{k}{i}.png')
            if not os.path.exists(f): urllib.request.urlretrieve(f'https://api.pixellab.ai/mcp/images/{job}/download?index={i}', f)
def pl(o, k, i): return np.asarray(Image.open(os.path.join(o, 'pl', f'{k}{i}.png')).convert('RGBA')).copy()
def pier(a, fade=34, dim=.88):
    """a pier stood on the same foot as every other (its lowest pixel on row 155, so PIX_FLOOR's ay holds for all), dimmed a little to the
    Nave's slate, and its top fading into the dark as the Cistern's columns do: darker, then dithered away, the generator's own bright
    specks there taken out"""
    H, W = a.shape[:2]; bot = np.nonzero(a[..., 3].max(1) > 0)[0].max(); out = np.zeros_like(a); sh = 155 - bot
    out[max(0, sh):H + min(0, sh)] = a[max(0, -sh):H - max(0, sh)]
    out[..., :3] = (out[..., :3] * dim).astype(np.uint8)
    L = .299 * out[..., 0] + .587 * out[..., 1] + .114 * out[..., 2]; top = np.nonzero(out[..., 3].max(1) > 0)[0].min()
    for y in range(top, top + fade):
        k = (y - top) / fade; row = out[y]; row[(L[y] > 120) & (row[:, 3] > 0), 3] = 0
        row[:, :3] = (row[:, :3] * (.35 + .65 * k)).astype(np.uint8)
        keep = BAYER[y % 4, np.arange(W) % 4] < k * 1.25; row[~keep, 3] = 0; row[keep & (row[:, 3] > 0), 3] = (120, 165, 210, 255)[min(3, int(k * 4))]
    return out

# ---------------- small props ----------------
def bright(a, v=1.9, sat=1.25):
    """stained glass that catches the light: the glass (not its lead, the near-black) lifted in value and a little in saturation"""
    import colorsys
    out = a.copy(); L = .299 * a[..., 0] + .587 * a[..., 1] + .114 * a[..., 2]
    for y, x in zip(*np.nonzero((a[..., 3] > 0) & (L > 22))):
        h, s_, v_ = colorsys.rgb_to_hsv(*(a[y, x, :3] / 255)); out[y, x, :3] = np.array(colorsys.hsv_to_rgb(h, min(1, s_ * sat), min(1, v_ * v))) * 255
    return out
def weed(seed):
    rng = random.Random(seed); cv = Canvas(48, 48)
    for k in range(rng.randint(4, 7)):
        x, y = 24 + rng.uniform(-9, 9), 38 + rng.uniform(-3, 4); ang = -math.pi / 2 + rng.uniform(-.5, .5); L = rng.uniform(14, 26)
        for s in range(int(L)):
            cv.px(int(x), int(y), ['#13301f', '#1c4229', '#2a5733', '#3b6c3c'][min(3, s * 4 // int(L))]); cv.px(int(x) + 1, int(y), '#0d2217')
            x += math.cos(ang); y += math.sin(ang); ang += math.sin(s * .6 + k) * .2
    return cv.rgba
def hymnal(seed):
    r = random.Random(seed).uniform(-.5, .5); cv = Canvas(32, 32); yy, xx = np.mgrid[0:32, 0:32]
    uu = (xx - 16) * math.cos(r) + (yy - 16) * math.sin(r); vv = -(xx - 16) * math.sin(r) + (yy - 16) * math.cos(r)
    m = (np.abs(uu) < 8) & (np.abs(vv) < 5.5)
    cv.put(m, '#3a1414'); cv.put(m & (np.abs(uu) < 7) & (np.abs(vv) < 4.5), '#c9bfa3'); cv.put(m & (np.abs(uu) < .8), '#3a1414')
    cv.put(m & (np.abs(uu) < 7) & (np.abs(uu) > 1.5) & (np.abs(vv) < 4) & (np.round(vv) % 2 == 0), '#6c6452')
    outline(cv, m, '#07090c'); return cv.rgba
def rift(cis):
    r = np.asarray(Image.open(cis).convert('RGBA')).astype(float)[128:224, 96:192].copy()
    L = .299 * r[..., 0] + .587 * r[..., 1] + .114 * r[..., 2]; r[..., 0] = L * .7; r[..., 1] = L * .85; r[..., 2] = L * 1.1
    return r

def atlas(items, w=512):
    """shelf-pack [(kind, rgba)], tallest first; returns the atlas and {kind: [rects]} in the items' own order"""
    order = sorted(range(len(items)), key=lambda i: -items[i][1].shape[0]); x = y = sh = 0; pos = {}
    for i in order:
        h_, w_ = items[i][1].shape[:2]
        if x + w_ > w: x = 0; y += sh; sh = 0
        pos[i] = (x, y); x += w_; sh = max(sh, h_)
    A = np.zeros((y + sh, w, 4), np.uint8); at = {}
    for i, (k, a) in enumerate(items):
        h_, w_ = a.shape[:2]; X0, Y0 = pos[i]; A[Y0:Y0 + h_, X0:X0 + w_] = np.clip(a, 0, 255).astype(np.uint8)
        at.setdefault(k, []).append([X0, Y0, w_, h_])
    return A, at

if __name__ == '__main__':
    o, cis = sys.argv[1], sys.argv[2]; os.makedirs(o, exist_ok=True); fetch(o)
    S = tiles()
    items = [('slab', np.dstack([slab(v), np.full((T, T), 255)])) for v in range(8)]
    items += [('col', pier(pl(o, 'col', i))) for i in PL['col'][1]] + [('pew', pl(o, 'pew', i)) for i in PL['pew'][1]]
    items += [('dais', pl(o, 'dais', 0)), ('rift', rift(cis))]
    items += [('shard', bright(pl(o, 'shard', i))) for i in PL['shard'][1]] + [('fallen', bright(pl(o, 'fallen', i))) for i in PL['fallen'][1]]
    items += [('book', hymnal(s)) for s in (9, 10)] + [('weed', weed(s)) for s in (4, 5)]
    A, at = atlas(items)
    quant(Image.fromarray(S), 96).save(os.path.join(o, 'tiles.png'), optimize=True)
    quant(Image.fromarray(A), 256).save(os.path.join(o, 'atlas.png'), optimize=True)
    for k, a in items[:1] + items[8:9] + items[11:12] + items[17:18]:
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((a.shape[1] * 4, a.shape[0] * 4), Image.NEAREST).save(os.path.join(o, f'{k}_x4.png'))
    json.dump({'at': at, 'wang': [[k % 4 * 64, k // 4 * 64] for k in range(16)]}, open(os.path.join(o, 'nave.json'), 'w'))
    print('nave_floor:', {k: len(v) for k, v in at.items()}, 'atlas', A.shape[1], 'x', A.shape[0])
