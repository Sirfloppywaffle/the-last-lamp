"""The Drowned Nave's floor (pixel stair step 8; Criss, 28 Nov 2026: direction D from his photos of Gothic naves, glazing 1), drawn by
hand, with no PixelLab generations:

  python tools/pixel/nave_floor.py <dir> <cistern atlas.png>

(the Cistern's atlas from `pack.py extract index.html props.cistern`, for its rift, recoloured). Writes into <dir>: tiles.png (the Wang
sheet, key k at (k%4*64, k//4*64): the aisle, a checker of pale and black marble under a sheet of water, sunk a step below the floor,
its north wall of stone courses; the floor is left clear for the slabs), atlas.png and nave.json (the rects for PIX_FLOOR.nave's at, and
PIX_AT's row), each as a palette PNG, and a 4x preview of every piece. The pieces:
  slab0-7   the floor: plain dark slate, big flags, a puddle here and there (the pattern lives only in the aisle: Criss found a floor
            patterned on every square "a little too everywhere")
  pier0-2   a Gothic clustered pier, 48 by 160, drawn a pixel at a time as the Cistern's columns were made: a plinth of stone courses,
            five shafts with grooves and an annulet, a capital of curling leaves under an abacus, a tide line, moss climbing from the
            water, and the top fading into the dark in dither (Criss: Blender's pier was losing the pixel look)
  pew0-2    a pew by hand: two whole, one snapped with a plank fallen
  dais      the lamp's rose window: stone tracery drawn at 4x and brought down a block at a time (24 foiled roundels, twelve lancets
            with leading and a transom, trefoils, a ring of gold petals, a carved boss), glazed in deep blue and wine
  light0-2  pools of coloured light from windows that are not there, on the aisle's water
  book0-1, weed0-1   a drowned hymnal, weed in the aisle
  rift      the Cistern's rift, recoloured to the Nave's slate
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

# ---------------- the pier, a pixel at a time ----------------
PS = ['#0b0e12', '#12171d', '#1a2028', '#232b34', '#2d3640', '#38434f', '#47535f', '#5b6874', '#74818c']
MOSS = ['#18221b', '#223024', '#2e3d2d']
def pier(seed):
    W, H = 48, 160; rng = random.Random(seed); nr = np.random.default_rng(seed)
    idx = np.full((H, W), -1); Y, X = np.mgrid[0:H, 0:W]
    def cyl(y0, y1, x0, x1, lo, hi):
        """a shaft lit from the left: crisp bands, dithered only where a band changes"""
        w = x1 - x0 + 1
        for x in range(x0, x1 + 1):
            t = (x - x0 + .5) / w; v = lo + (hi - lo) * max(0, min(1, math.cos((t - .3) * math.pi * .95) * (1 - .35 * t)))
            for y in range(y0, y1 + 1): idx[y, x] = int(round(v + ((BAYER[y % 4, x % 4] - .5) * .9 if abs(v - round(v)) > .38 else 0)))
    for y in range(128, 155):                       # the plinth: an octagon's three front faces under a lit top
        for x in range(5, 43):
            if y < 133:
                if abs(x - 24) <= 18 - (133 - y) * .2: idx[y, x] = 7 if y == 128 else 6
                continue
            idx[y, x] = 5 if x < 12 else 4 if x < 36 else 2
    for y in (141, 148): idx[y, 5:43] = 1
    idx[133:155, 12] = 1; idx[133:155, 36] = 1
    for y0, y1 in ((134, 140), (142, 147), (149, 154)):
        for x in range(12 + (0 if y0 % 2 else 7), 36, 13): idx[y0:y1 + 1, x] = 1
    idx[133, 6:42] = np.maximum(idx[133, 6:42], 6)
    for y in range(118, 128):                       # the base's roll moulding
        hw = 15 if y >= 122 else 13
        for x in range(24 - hw, 24 + hw + 1):
            t = (x - (24 - hw)) / (2 * hw)
            idx[y, x] = (6 if t < .6 else 4) if y in (118, 122) else 1 if y in (121, 127) else 5 - int(t * 3.2)
    shafts = [(12, 15, 3, 6), (16, 20, 3, 7), (21, 27, 3, 8), (28, 32, 2, 6), (33, 36, 1, 4)]
    for x0, x1, lo, hi in shafts: cyl(52, 117, x0, x1, lo, hi)
    for x0, x1, lo, hi in shafts[1:]: idx[52:118, x0] = np.minimum(idx[52:118, x0], 1)
    for ya in (84, 85, 86):                         # an annulet
        for x in range(11, 38): idx[ya, x] = (7 if ya == 84 else 5 if ya == 85 else 1) - (2 if (x - 11) / 27 > .7 else 0)
    for y in range(40, 52):                         # the capital's bell
        hw = 12 + (52 - y) * .5
        for x in range(int(24 - hw), int(24 + hw) + 1): idx[y, x] = 2 + int(4 * (1 - (x - (24 - hw)) / (2 * hw)) * (1 - (y - 40) / 18))
    LEAF = ['..aab.', '.abbbc', 'abbccd', 'bccdd.', '.cdd..']   # crockets: leaves curling out and down, lit top left
    for k in range(5):
        cx = 7 + k * 7 + rng.randint(-1, 0); cy = 40 + (k % 2); L = LEAF if k < 3 else [r[::-1] for r in LEAF]
        for dy, row in enumerate(L):
            for dx, ch in enumerate(row):
                if ch != '.': idx[cy + dy, cx + dx] = {'a': 7, 'b': 6, 'c': 4, 'd': 2}[ch] - (1 if k >= 3 else 0)
    for y in range(35, 40):                         # the abacus
        for x in range(7, 42): t = (x - 7) / 34; idx[y, x] = 7 if y == 35 else ((6 if t < .25 else 5 if t < .75 else 3) if y < 39 else 1)
    cyl(0, 34, 16, 32, 2, 6); idx[0:35, 21] = np.minimum(idx[0:35, 21], 2); idx[0:35, 27] = np.minimum(idx[0:35, 27], 2)
    solid = idx >= 0
    for _ in range(5):                              # cracks
        x, y = rng.randint(13, 35), rng.randint(56, 150)
        for s in range(rng.randint(5, 12)):
            if 0 <= y < H and 0 <= x < W and solid[y, x]: idx[y, x] = 0
            y += 1; x += rng.choice((-1, 0, 0, 1))
    tide = 108; wet = solid & (Y > tide); idx[wet] = np.maximum(0, idx[wet] - 1); idx[solid & (Y == tide) & (X % 3 != 0)] = 7
    img = np.zeros((H, W, 4), np.uint8); SC = np.array([C(c) for c in PS]).astype(np.uint8)
    img[solid, :3] = SC[np.clip(idx[solid], 0, len(PS) - 1)]; img[solid, 3] = 255
    r = nr.standard_normal((H, W))
    for _ in range(2): r = sum(np.roll(np.roll(r, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9
    mz = (r - r.min()) / (r.max() - r.min()); grow = np.clip((Y - 104) / 50, 0, 1) * .55 + (idx == 1) * .12
    moss = solid & (mz + grow > 1.06)               # moss climbs from the water and keeps to the joints
    img[moss, :3] = C(MOSS[1]); img[moss & (mz + grow > 1.16), :3] = C(MOSS[2])
    img[moss & ~np.roll(moss, 1, 0), :3] = C(MOSS[2]); img[moss & ~np.roll(moss, -1, 0), :3] = C(MOSS[0])
    p = np.pad(solid, 1); img[~solid & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])] = (6, 8, 10, 255)
    for y in range(46):                             # the top fades into the dark, darker and then dithered away
        k = y / 46; img[y, :, :3] = (img[y, :, :3] * (.35 + .65 * k)).astype(np.uint8)
        keep = BAYER[y % 4, np.arange(W) % 4] < k * 1.25; img[y, ~keep, 3] = 0; img[y, keep & (img[y, :, 3] > 0), 3] = (120, 165, 210, 255)[min(3, int(k * 4))]
    return img

# ---------------- the pews, a pixel at a time ----------------
WD = ['#0c0805', '#140e09', '#1e150e', '#2a1d13', '#38281a', '#483422', '#5c432c', '#735738']
def pew(seed, broken=False):
    W, H = 64, 40; rng = random.Random(seed); idx = np.full((H, W), -1)
    x0, x1 = 3, 60; xr = 36 if broken else x1
    def fill(y0, y1, a0, a1, v): idx[y0:y1 + 1, a0:a1 + 1] = v
    fill(6, 7, x0 + 3, xr - 3, 6); fill(8, 8, x0 + 3, xr - 3, 3); fill(9, 18, x0 + 3, xr - 3, 4)     # the back: rail, board
    for px_ in range(x0 + 6, xr - 6, 8):                                                              # its sunk panels
        fill(10, 17, px_, px_ + 5, 2); idx[17, px_:px_ + 6] = 3; idx[10:18, px_] = 1; idx[10, px_:px_ + 6] = 1
    fill(19, 26, x0 + 3, xr - 3, 5); fill(19, 19, x0 + 3, xr - 3, 7); fill(20, 20, x0 + 3, xr - 3, 6); fill(27, 28, x0 + 3, xr - 3, 2)
    for _ in range(9):                                                                                # grain
        y = rng.choice([11, 13, 15, 21, 22, 23, 24, 25]); a = rng.randint(x0 + 4, xr - 12)
        for x in range(a, min(xr - 3, a + rng.randint(5, 16))):
            if idx[y, x] in (4, 5): idx[y, x] -= 1
    fill(29, 35, x0 + 3, xr - 3, 0); fill(32, 32, x0 + 3, xr - 3, 2)                                 # the dark under it, a foot rail
    for ex, v in [(x0, 5)] + ([] if broken else [(x1 - 3, 3)]):                                       # bench ends with poppy heads
        fill(4, 36, ex, ex + 3, v); idx[4:37, ex] = v + 1 if ex == x0 else v - 1; idx[22:33, ex + 1:ex + 3] = v - 2
        for dy, row in enumerate(['.ab.', 'abbc', 'bbcc', '.cc.']):
            for dx, ch in enumerate(row):
                if ch != '.': idx[dy, ex + dx] = {'a': 7, 'b': 6, 'c': 4}[ch] - (0 if ex == x0 else 1)
    if broken:                                                                                        # snapped, a plank fallen
        for y in range(6, 29):
            for x in range(xr - 3, xr + 2):
                if idx[y, x] >= 0 and rng.random() < .55 + (x - xr + 3) * .1: idx[y, x] = -1
            if rng.random() < .3: idx[y, xr - 3 - rng.randint(0, 2)] = -1
        for k in range(16): idx[30 + k // 4, 40 + k] = 6 if k < 12 else 5; idx[31 + k // 4, 40 + k] = 3
    img = np.zeros((H, W, 4), np.uint8); m = idx >= 0; WC = np.array([C(c) for c in WD]).astype(np.uint8)
    img[m, :3] = WC[idx[m]]; img[m, 3] = 255
    p = np.pad(m, 1); ring = ~m & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]); img[ring] = (6, 5, 4, 255)
    img[~m & ~ring & np.roll(np.roll(m | ring, 2, 0), 2, 1)] = (0, 0, 0, 90)                          # its shadow
    return img

# ---------------- the rose window ----------------
STONE = ['#11151b', '#1a2028', '#252c36', '#323b46', '#424c58', '#56616d']
GLAZE = {1: '#3a1720', 2: '#1e2c58', 3: '#4a1a26', 4: '#16223f', 5: '#6a4c1e'}   # deep blue and wine, gold petals (glazing 1)
def rose(W=112, K4=4):
    N = W * K4; yy, xx = np.mgrid[0:N, 0:N] / K4; u = xx - W / 2 + .125; v = yy - W / 2 + .125
    R = np.hypot(u, v); A = np.arctan2(v, u); TAU = 2 * math.pi
    cls = np.full((N, N), -1); disc = R < 54.5; cls[disc] = 0                 # -1 nothing, 0 stone, 1-5 glass, 99 lead
    k24 = np.floor((A + math.pi) / TAU * 24); c24 = (k24 + .5) / 24 * TAU - math.pi
    cls[(np.hypot(u - 46.5 * np.cos(c24), v - 46.5 * np.sin(c24)) < 3.6) & disc] = 1           # 24 foiled roundels
    for f in range(4):
        fa = f * math.pi / 2 + c24
        cls[(np.hypot(u - (46.5 * np.cos(c24) + 2.2 * np.cos(fa)), v - (46.5 * np.sin(c24) + 2.2 * np.sin(fa))) < 1.7) & disc] = 1
    a12 = (A + math.pi) / TAU * 12; f12 = a12 % 1 - .5; k12 = np.floor(a12)
    half = np.abs(f12) * TAU / 12 * R; top = 39.5 - (half / 5.2) ** 2 * 5                     # twelve lancets, pointed heads
    lan = (R > 21) & (R < top) & (half < 5.4); cls[lan] = 2 + (k12[lan].astype(int) % 2)
    cls[lan & ((np.hypot(half, R - 35.5) < 1.6) | (np.hypot(half - 2.6, R - 33) < 1.1) | (np.hypot(half + 2.6, R - 33) < 1.1))] = 0
    cls[lan & (np.abs(R - 29) < .7)] = 0                                                         # the transom
    cth = np.floor(a12 + .5) / 12 * TAU - math.pi
    cls[(np.hypot(u - 40.5 * np.cos(cth), v - 40.5 * np.sin(cth)) < 2.3) & (R < 43.5)] = 4      # trefoils between the heads
    cls[(R > 12.5) & (R < 19.5) & (np.abs(f12) < .36) & (np.hypot(np.abs(f12) * TAU / 12 * R, R - 16) < 3.6)] = 5   # gold petals
    cls[lan & (cls >= 2) & (cls <= 3) & ((half < .45) | (np.abs(R - 24.5) < .4) | (np.abs(R - 33.5) < .4))] = 99  # leading
    blk = cls.reshape(W, K4, W, K4).swapaxes(1, 2).reshape(W, W, K4 * K4); out = np.full((W, W), -1)
    for y in range(W):
        for x in range(W):
            b = blk[y, x]
            if (b >= 0).sum() >= 8: vals, cnt = np.unique(b[b >= 0], return_counts=True); out[y, x] = vals[np.argmax(cnt)]
    cv = Canvas(W, W); Y1, X1 = np.mgrid[0:W, 0:W]; uu, vv = X1 + .5 - W / 2, Y1 + .5 - W / 2; RR = np.hypot(uu, vv)
    paint(cv, shade(out == 0, STONE, flat=1.6), STONE)
    for k in range(1, 6):
        m = out == k; g = np.clip(1 - (X1 + Y1) / (2 * W), 0, 1); gr = np.clip((RR - 20) / 26, 0, 1)
        col = C(GLAZE[k]) * (.55 + .4 * g[..., None] + .35 * gr[..., None])
        cv.rgba[m, :3] = np.clip(col[m], 0, 255).astype(np.uint8); cv.rgba[m, 3] = 255
        sp = m & ((X1 - Y1) % 9 == 0) & (X1 + Y1 < W * .9); cv.rgba[sp, :3] = np.clip(cv.rgba[sp, :3].astype(int) + 45, 0, 255)
    cv.put(out == 99, '#0b0c0e')
    boss = RR < 12.5; paint(cv, shade(boss, STONE[1:], flat=4), STONE[1:])                       # the carved boss
    ro = boss & (np.abs(((np.arctan2(vv, uu) + math.pi) / TAU * 8) % 1 - .5) > .38) & (RR > 4) & (RR < 11)
    cv.rgba[ro, :3] = (cv.rgba[ro, :3] * .55).astype(np.uint8); cv.put(boss & (np.abs(RR - 12) < .7), '#0c0f13')
    for k in range(32):                                                                          # ball-flowers round the rim
        a = k / 32 * TAU; bm = (X1 + .5 - W / 2 - 52.3 * math.cos(a)) ** 2 + (Y1 + .5 - W / 2 - 52.3 * math.sin(a)) ** 2 < 2.2
        paint(cv, shade(bm, STONE[2:], flat=1.2), STONE[2:])
    cv.rgba[..., :3] = (mix(cv.rgba[..., :3].astype(float), C('#0a1a20'), .16) * .92).astype(np.uint8)
    outline(cv, cv.opaque(), '#050608', '#262e38'); return cv.rgba

# ---------------- small props ----------------
def light_pool(seed):
    """a pool of coloured light from a window above: a skewed lattice of quarries in red, blue and gold, fading out in dither"""
    a = np.zeros((T, T, 4)); u = (XX - 32) + (YY - 32) * .35; w_ = YY - 32
    inside = (np.abs(u) < 24 + 3 * pnoise(seed, 3)) & (np.abs(w_) < 28)
    fall = np.clip(1 - np.maximum(np.abs(u) / 22, np.abs(w_) / 26) ** 2, 0, 1)
    cell = ((u + 40) // 8).astype(int) * 7 + ((w_ + 40) // 8).astype(int) * 3
    pal = [C('#a3242c'), C('#2a4fb0'), C('#c48a2a'), C('#2a7a4c'), C('#a3242c'), C('#2a4fb0')]
    for ci in np.unique(cell[inside]): a[inside & (cell == ci), :3] = pal[(ci * 5 + seed) % len(pal)]
    lead = inside & (((u + 40) % 8 < 1) | ((w_ + 40) % 8 < 1)); a[lead, :3] = 0
    a[..., 3] = np.where(inside & ~lead & (BAYER[YY % 4, XX % 4] < fall * 1.4), np.where(fall > .5, 110, 70), 0)
    return a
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
    o, cis = sys.argv[1], sys.argv[2]; os.makedirs(o, exist_ok=True)
    S = tiles()
    items = [('slab', np.dstack([slab(v), np.full((T, T), 255)])) for v in range(8)]
    items += [('col', pier(s)) for s in range(3)] + [('pew', pew(0)), ('pew', pew(1)), ('pew', pew(2, True))]
    items += [('dais', rose()), ('rift', rift(cis))] + [('light', light_pool(s)) for s in (1, 2, 3)]
    items += [('book', hymnal(s)) for s in (9, 10)] + [('weed', weed(s)) for s in (4, 5)]
    A, at = atlas(items)
    quant(Image.fromarray(S), 96).save(os.path.join(o, 'tiles.png'), optimize=True)
    quant(Image.fromarray(A), 256).save(os.path.join(o, 'atlas.png'), optimize=True)
    for k, a in items[:1] + items[8:9] + items[11:12] + items[14:15]:
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((a.shape[1] * 4, a.shape[0] * 4), Image.NEAREST).save(os.path.join(o, f'{k}_x4.png'))
    json.dump({'at': at, 'wang': [[k % 4 * 64, k // 4 * 64] for k in range(16)]}, open(os.path.join(o, 'nave.json'), 'w'))
    print('nave_floor:', {k: len(v) for k, v in at.items()}, 'atlas', A.shape[1], 'x', A.shape[0])
