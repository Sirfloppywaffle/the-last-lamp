"""The Abyssal Heart's three directions, drawn by hand (pixel stair step 10), before any PixelLab generations.
  python heart_dirs.py <out> [1 2 3]  ->  <out>/d1.., each tiles.png, atlas.png, cand.json (for tools/pixel/shots.js)
1 black glass: polished obsidian slabs, a sunken way of rough basalt, obsidian spires along it
2 the abyss: the path is the void itself, stars far below; the floor is shattered glass hanging over it, its edges broken
3 the geode: the floor a druse of dark amethyst, the path banded agate, crystal clusters along it
All three keep the painted Heart's pieces: closed eyes in the floor, fissures that glow, obsidian shards.
"""
import sys, os, json, math, random, numpy as np
from PIL import Image
sys.path.insert(0, r'C:\Users\criss\Documents\the-last-lamp-heart\tools\pixel')
from px import Canvas, hexc, ellipse, capsule, shade, paint, outline, grid
from nave_floor import geom, pnoise, ramp_pick, atlas, C, mix, BAYER, T, XX, YY
from pack import quant

OUT = '#050308'; OUTL = '#1c1428'
GLASS = ['#07050a', '#0d0912', '#140e1b', '#1c1426', '#271c34', '#35274a']
VIO = '#5a2a90'; VIO_G = '#c880ff'; VIO_H = '#4a1880'

def vor(seed, n, wrap=True, w=T):
    """voronoi over a w square: nearest index, d1, d2, and the offset to the nearest point"""
    rng = np.random.default_rng(seed); P = rng.uniform(0, w, (n, 2))
    if wrap: P = np.concatenate([P + [dx * w, dy * w] for dx in (-1, 0, 1) for dy in (-1, 0, 1)]); idx = np.tile(np.arange(n), 9)
    else: idx = np.arange(n)
    px_, py_ = XX + .5, YY + .5
    D = np.hypot(px_[None] - P[:, 0, None, None], py_[None] - P[:, 1, None, None])
    o = np.argsort(D, 0); d1 = np.take_along_axis(D, o[:1], 0)[0]; d2 = np.take_along_axis(D, o[1:2], 0)[0]
    near = o[0]; ox = px_ - P[near, 0]; oy = py_ - P[near, 1]
    return idx[near], d1, d2, ox, oy

# ---------------- the path's Wang sheet ----------------
def wang(tex, wallf, kerb, kerb_lit, kerb_dark, wall_h=10):
    A = tex(); S = np.zeros((256, 256, 4), np.uint8)
    for k in range(16):
        g = geom(k); c = A.copy().astype(float)
        c *= 1 - (np.clip(1 - np.minimum(g['side'], g['below'] * 2) / 7, 0, 1) * .5)[..., None]
        dy = g['wall']; m = dy < wall_h
        if m.any(): wc = wallf(dy); c[m] = wc[m]
        im = np.zeros((T, T, 4)); lo = ~g['up']; im[lo, :3] = c[lo]; im[lo, 3] = 255
        e = g['dlow']; cope = g['up'] & (e < 3)
        im[cope, :3] = C(kerb); im[cope & (e >= 1) & (e < 2), :3] = C(kerb_lit); im[cope & (e < 1), :3] = C(kerb_dark); im[cope, 3] = 255
        S[k // 4 * 64:k // 4 * 64 + 64, k % 4 * 64:k % 4 * 64 + 64] = np.clip(im, 0, 255).astype(np.uint8)
    return S

def basalt():
    """1: rough black basalt rubble, matte beside the glass, a glint of glass grit here and there"""
    i, d1, d2, ox, oy = vor(11, 26)
    tone = np.random.default_rng(12).uniform(.15, .6, 26)[i]
    l = np.clip(.5 - (ox + oy * 1.2) / 14, 0, 1)
    t = np.clip(tone * .7 + l * .35 + .15 * (pnoise(13, 8) - .5), 0, 1)
    a = ramp_pick(t, ['#060508', '#0b090e', '#110e15', '#18141d', '#211b28'])
    a[(d2 - d1) < 1.1] = C('#030204')
    g = (pnoise(14, 1.0) > .86) & (l > .6); a[g] = C('#3c3052')
    return a
def glass_wall(dy):
    """1: the glass floor's sheer face, seen in the sunken way below its edge: dark, a streak of light running down it"""
    a = ramp_pick(np.clip(.65 - dy / 12 + .1 * (pnoise(15, 2, 12) - .5), 0, 1), GLASS[:5]).astype(float)
    st = (np.sin(XX * .9) + np.sin(XX * .31 + 1)) > 1.5; a[st & (dy < 6)] = C('#3e2e58')
    a[dy < 1] = C('#5a4680'); a[(dy >= 8)] *= .5
    return a
def void():
    """2: the abyss under the floor: black, a faint violet haze, stars far down"""
    n = pnoise(21, 6); n2 = pnoise(22, 2)
    t = np.clip((n - .55) * 1.6 + (n2 - .5) * .3, 0, 1)
    a = ramp_pick(t * .8, ['#020104', '#06030c', '#0c0618', '#140a26'])
    rng = np.random.default_rng(23)
    for _ in range(9):
        x, y = rng.integers(0, 64, 2); a[y, x] = C(rng.choice(['#4a4068', '#6a5c90', '#9a8cc8']))
    x, y = rng.integers(4, 60, 2); a[y, x] = C('#e8e0ff'); a[y, x - 1] = a[y, x + 1] = a[y - 1, x] = a[y + 1, x] = C('#5a4c80')
    return a
def broken_wall(dy):
    """2: the broken edge of the floor's glass, dropping away into the dark"""
    a = ramp_pick(np.clip(.55 - dy / 10, 0, 1), GLASS[:4]).astype(float)
    a[dy < 1] = C('#7a50b0'); a[(dy >= 1) & (dy < 2)] = C('#3a2458')
    fade = np.clip(dy / 10, 0, 1)[..., None]; a = a * (1 - fade) + C('#020104') * fade
    return a
def agate():
    """3: the path a band of polished agate, its bands wandering, one pale line through them"""
    n = pnoise(31, 9); b = (n * 4) % 1
    lv = np.array([C(x) for x in ['#0c0a12', '#131019', '#1a1622', '#211c2c']])[np.clip((b * 4).astype(int), 0, 3)]
    a = lv.astype(float); a[np.abs(b - .5) < .035] = C('#46405c'); a[np.abs(b - .02) < .02] = C('#06050a')
    return a
def rind_wall(dy):
    """3: the geode's rind, a white chalcedony band, then the dark crystal under it"""
    a = np.zeros((T, T, 3)); a[:] = C('#14101c')
    a[dy < 2] = C('#a8a0bc'); a[(dy >= 2) & (dy < 4)] = C('#6a6480'); a[(dy >= 4) & (dy < 6)] = C('#2c2638')
    return a

# ---------------- the floor ----------------
def obsidian(v):
    """1: a slab of polished black glass: a sheen across it, the ripples of its fracture, a faint vein inside, a bevelled edge"""
    rng = random.Random(v * 7 + 3)
    c0 = rng.uniform(30, 100); sheen = np.exp(-((XX + YY - c0) / 8.0) ** 2) * .45 + np.exp(-((XX + YY - c0 - 16) / 3.0) ** 2) * .25
    px_, py_ = rng.uniform(0, 64), rng.uniform(0, 64); r = np.hypot(XX - px_, YY - py_)
    rip = ((np.sin(r * .7) > .85) & (r < 34)) * .18
    t = np.clip(.18 + .14 * (pnoise(40 + v, 6) - .5) + sheen + rip, 0, 1)
    a = ramp_pick(t, GLASS)
    if v % 3 == 0:                                                             # a vein of violet inside the glass
        x, y, ang = 0.0, rng.uniform(10, 54), rng.uniform(-.5, .5)
        for s in range(80):
            xi, yi = int(x), int(y)
            if 0 <= xi < 64 and 0 <= yi < 64: a[yi, xi] = C('#2e1846')
            x += math.cos(ang) * .8; y += math.sin(ang) * .8; ang += rng.uniform(-.25, .25)
    if v % 4 == 3:                                                             # a crack
        x, y, ang = rng.uniform(8, 56), 2.0, math.pi / 2 + rng.uniform(-.4, .4)
        for s in range(rng.randint(20, 40)):
            xi, yi = int(x), int(y)
            if 1 < xi < 63 and 1 < yi < 63: a[yi, xi] = C('#020103'); a[yi, xi + 1] = C('#3e2e58')
            x += math.cos(ang); y += math.sin(ang); ang += rng.uniform(-.5, .5)
    d = np.minimum(np.minimum(XX, 63 - XX), np.minimum(YY, 63 - YY))
    a[d < 1] = C('#020103'); a[(d == 1) & ((XX == 1) | (YY == 1))] = C('#4e3e6c'); a[(d >= 1) & (d < 3) & ((XX > 60) | (YY > 60))] *= .55
    return a
def shatter(v):
    """2: glass broken where it lies: plates split by cracks, each catching the light its own way, violet deep in some cracks"""
    rng = random.Random(v * 11 + 5); n = rng.randint(5, 8)
    i, d1, d2, ox, oy = vor(50 + v, n, wrap=False)
    ang = np.random.default_rng(60 + v).uniform(0, 6.3, n); tone = np.random.default_rng(61 + v).uniform(.05, .3, n)
    s = np.cos(ang[i]) * (XX - 32) / 64 + np.sin(ang[i]) * (YY - 32) / 64
    t = np.clip(tone[i] + .25 * np.clip(s + .2, 0, 1) + .08 * (pnoise(70 + v, 8) - .5), 0, 1)
    a = ramp_pick(t, GLASS)
    cr = (d2 - d1) < 1.2; a[cr] = C('#020103')
    deep = cr & (pnoise(80 + v, 3) > .62); a[deep] = C('#3a1c60')
    lit = ((d2 - d1) >= 1.2) & ((d2 - d1) < 2.2) & (ox + oy < 0); a[lit] = mix(a[lit], C('#5a4878'), .5)
    return a
def druse(v):
    """3: dark amethyst crystals packed tight, each point a little pyramid lit from the top left, some catching the lamp"""
    i, d1, d2, ox, oy = vor(90, 16)
    lv = np.random.default_rng(91).uniform(0, .25, 16)[i]
    face = -(ox + oy * 1.2) / (d1 + 1)
    t = np.clip(.15 + lv + .3 * face * np.clip(1 - d1 / 14, 0, 1), 0, 1)
    if v % 2: t = np.clip(t + .12 * (pnoise(100 + v, 3) - .5), 0, 1)
    a = ramp_pick(t, ['#08050c', '#100a18', '#181024', '#221632', '#2e1d44', '#3e2758', '#563678'])
    a[(d2 - d1) < .9] = C('#050308')
    tip = d1 < 1.2; a[tip & (lv > .18)] = C('#9a78d0')
    return a

# ---------------- props ----------------
def closed_eye(seed, w=64):
    """a closed eye in the floor: an almond of swollen lid, pointed at its corners, the seam a curve across its lower third with lashes
    splayed down from it, a crease above; and its glow (light leaking through the seam)"""
    rng = random.Random(seed); cv = Canvas(w, w); c = w / 2; yy, xx = grid(w, w)
    hw = 22 + rng.uniform(-2, 2); u = (xx + .5 - c) / hw; inu = np.abs(u) < 1
    sock = ellipse(w, w, c, c + 1, hw + 5, 15); cv.put(sock, '#0a0610'); cv.put(sock & (yy + .5 > c + 6), '#2a1c38'); cv.put(sock & (yy + .5 > c + 10), '#3a2a4c')
    top = c - 11 * (1 - u * u); bot = c + 5 * (1 - u * u); seam_y = c + 2.5 * (1 - u * u)
    lid = inu & (yy + .5 > top) & (yy + .5 < bot)
    up = lid & (yy + .5 < seam_y); lo = lid & (yy + .5 >= seam_y)
    L = ['#120a1a', '#1e1228', '#2c1a3a', '#3e284f', '#563a6c', '#6e4e88']
    paint(cv, shade(up, L, flat=5), L); paint(cv, shade(lo, L[:4], flat=3), L[:4])
    outline(cv, lid, OUT)
    crease = inu & (np.abs(yy + .5 - (c - 12.5 * (1 - u * u))) < .6) & (np.abs(u) < .8); cv.put(crease, '#1a1024')
    seam = inu & (np.abs(yy + .5 - seam_y) < .7) & (np.abs(u) < .96); cv.put(seam, '#030205')
    cv.put(np.roll(seam, -1, 0) & up, '#7a5a9a')
    for k in range(13):
        uu = -.9 + k * .15; x = c + uu * hw; y0 = c + 2.5 * (1 - uu * uu) + 1; ang = math.pi / 2 - uu * 1.1
        for s_ in range(9): ang += .04 * np.sign(uu); cv.px(int(round(x + math.cos(ang) * s_)), int(round(y0 + math.sin(ang) * s_)), '#050308')
    gl = Canvas(w, w); gl.put(np.roll(seam, -1, 0) | np.roll(seam, 1, 0), VIO_H); gl.put(seam, VIO_G)
    return cv.rgba, gl.rgba
def fissure(seed, w=64):
    """a fissure across the floor: a black crack with violet light deep in it; and its glow"""
    rng = random.Random(seed); m = np.zeros((w, w), bool); core = np.zeros((w, w), bool)
    x, y = 2.0, rng.uniform(18, 46); ang = rng.uniform(-.4, .4); pts = []
    while x < w - 2:
        pts.append((x, y)); x += 1; y += math.tan(ang); ang = max(-.9, min(.9, ang + rng.uniform(-.35, .35)))
        if rng.random() < .03: ang = -ang
    for j, (x, y) in enumerate(pts):
        wd = 1.6 * math.sin(math.pi * j / len(pts)) + .3; xi = int(x)
        for yy in range(int(y - wd), int(y + wd) + 1):
            if 0 <= yy < w: m[yy, xi] = True
        if 0 <= int(y) < w and wd > .9: core[int(y), xi] = True
    cv = Canvas(w, w); cv.put(m, '#020103'); cv.put(core, VIO)
    p = np.pad(m, 1); rim = (~m) & p[2:, 1:-1]; cv.put(rim, '#3e2e58')
    gl = Canvas(w, w); halo = np.zeros_like(m)
    for dy in (-2, -1, 1, 2):
        for dx in (-1, 0, 1): halo |= np.roll(np.roll(core, dy, 0), dx, 1)
    gl.put(halo & ~core, VIO_H); gl.put(m & ~core, '#7a30c0'); gl.put(core, VIO_G)
    return cv.rgba, gl.rgba
def shards(seed, w=32):
    """a few small blades of obsidian standing up out of the floor (the painted Heart's third prop)"""
    rng = random.Random(seed); cv = Canvas(w, w); yy, xx = grid(w, w)
    for k in range(rng.randint(2, 4)):
        bx = 16 + rng.uniform(-8, 8); by = 26 + rng.uniform(-3, 2); h = rng.uniform(8, 16); bw = rng.uniform(2.2, 3.6); lean = rng.uniform(-.25, .25)
        f = np.clip((by - yy - .5) / h, 0, 1); cx = bx + lean * (by - yy - .5)
        m = (yy + .5 <= by) & (yy + .5 >= by - h) & (np.abs(xx + .5 - cx) <= bw * (1 - f) + .3)
        left = m & (xx + .5 < cx); cv.put(m, '#120c1c'); cv.put(left, '#2e2244'); cv.put(left & (np.abs(xx + .5 - cx) < 1), '#6a5490')
        outline(cv, m, OUT)
    return cv.rgba
def spire(seed, side, kind):
    """1: an obsidian spire standing by the way, two or three blades of glass, a sharp lit edge on each, its tip lost in the dark.
    3: a cluster of amethyst prisms, hexagonal, their points pale"""
    W, H = 48, 128; cv = Canvas(W, H); rng = random.Random(seed); yy, xx = grid(W, H)
    if kind == 1:
        blades = [(24 + side * 2, 118, 104, 12, side * .06), (13, 120, rng.uniform(54, 72), 8, -.12), (35, 120, rng.uniform(44, 64), 8, .14)]
        R = ['#08060c', '#120c1c', '#1e1630', '#2e2244', '#46366a']
    else:
        blades = [(24, 118, 100, 7, side * .05), (13, 121, rng.uniform(46, 66), 5.5, -.2), (35, 121, rng.uniform(36, 56), 5, .22), (20, 122, 30, 4, -.08)]
        R = ['#120a1c', '#22143a', '#38205a', '#523080', '#7a52b0']
    base = ellipse(W, H, 24, 120, 18, 6); cv.put(base, '#0a0710'); outline(cv, base, OUT)
    for bx, by, h, bw, lean in blades:
        f = np.clip((by - yy - .5) / h, 0, 1); cx = bx + lean * (by - yy - .5)
        tipf = 1 - f if kind == 1 else np.where(f < .8, 1, (1 - f) / .2)
        m = (yy + .5 <= by) & (yy + .5 >= by - h) & (np.abs(xx + .5 - cx) <= bw * tipf + .3)
        if not m.any(): continue
        lf = m & (xx + .5 < cx - bw * .25); mid = m & (np.abs(xx + .5 - cx) <= bw * .25); rt = m & ~lf & ~mid
        cv.put(rt, R[0]); cv.put(lf, R[2]); cv.put(mid, R[3]); cv.put(mid & (np.abs(xx + .5 - cx) < .6), R[4])
        if kind == 3: cv.put(m & (f > .78), '#a888d8'); cv.put(m & (f > .78) & (xx + .5 < cx), '#d0c0f0')
        outline(cv, m, OUT)
    a = cv.rgba.copy(); top = np.nonzero(a[..., 3].max(1) > 0)[0].min(); fade = 30
    for y in range(top, top + fade):
        k = (y - top) / fade; row = a[y]; row[:, :3] = (row[:, :3] * (.3 + .7 * k)).astype(np.uint8)
        keep = BAYER[y % 4, np.arange(W) % 4] < k * 1.25; row[~keep, 3] = 0
    return a
def broken_strip(horiz=True):
    """2: the floor's glass broken off along the abyss, drawn for the void above it (mirrored for below): jagged teeth of glass
    hanging over the dark, a violet rim of light along the break"""
    L, W = 64, 14; cv = Canvas(L, W); yy, xx = grid(L, W); rng = random.Random(4)
    edge = np.zeros(L); x = 0
    while x < L:
        wdt = rng.randint(4, 9); h = rng.uniform(3, 10)
        for i in range(wdt):
            if x + i < L: edge[x + i] = 2 + h * (1 - abs(i - wdt / 2) / (wdt / 2))
        x += wdt
    m = yy + .5 < edge[None, :]
    cv.put(m, '#120c1c'); cv.put(m & (yy < 2), '#1c1426')
    p = np.pad(m, 1); rim = m & ~p[2:, 1:-1]; cv.put(rim, '#7a50b0')
    a = cv.rgba
    return a if horiz else np.ascontiguousarray(np.transpose(a, (1, 0, 2)))
def dais(d, w=112):
    cv = Canvas(w, w); c = w / 2; yy, xx = grid(w, w); ang = np.arctan2(yy + .5 - c, xx + .5 - c); r = np.hypot(xx + .5 - c, (yy + .5 - c) * 1.25)
    if d == 1:
        """a star of obsidian facets round the lamp, violet in its joints"""
        m = r < 48 + 6 * np.cos(ang * 8)
        wedge = ((ang + math.pi) / (2 * math.pi) * 16).astype(int)
        lit = np.cos(ang + math.pi * .75) * .5 + .5
        t = np.clip(.15 + .45 * lit * (wedge % 2) + .1 * (1 - r / 50), 0, 1)
        cv.put(m, '#000000'); idx = np.clip((t * 5).astype(int), 0, 5)
        for k_, col in enumerate(GLASS): cv.put(m & (idx == k_), col)
        cv.put(m & (np.abs(((ang + math.pi) / (2 * math.pi) * 16) % 1) < .06), '#3a1c60')
        cv.put(r < 16, '#050308'); cv.put((r >= 16) & (r < 18), '#5a2a90')
        outline(cv, m, OUT)
    elif d == 2:
        """an island of glass over the void, a great closed eye in it under the lamp"""
        m = r < 46 + 3 * np.sin(ang * 9) + 2 * np.sin(ang * 23)
        i, d1, d2, ox, oy = vor(120, 9, wrap=False, w=T)
        cv.put(m, '#140e1b'); cv.put(m & (np.cos(ang + 2.3) > .3), '#1c1426')
        cv.put(m & (r > 40), '#0d0912'); p = np.pad(m, 1); cv.put((~m) & (p[:-2, 1:-1] | p[1:-1, :-2]), '#7a50b0')
        u = (xx + .5 - c) / 34; lid = (np.abs(u) < 1) & (np.abs(yy + .5 - c) < 14 * (1 - u * u) ** .7)
        L = ['#140c1c', '#22142e', '#321e42', '#46305a', '#5e4476']; paint(cv, shade(lid, L, flat=6), L); outline(cv, lid, OUT)
        seam = (np.abs(yy + .5 - (c + 3 * (1 - u * u))) < .8) & (np.abs(u) < .92); cv.put(seam, '#050308'); cv.put(np.roll(seam, -1, 0) & lid & ~seam, '#8a60c0')
        for k in range(11):
            x = c - 26 + k * 5.2; y0 = c + 3 * (1 - ((x - c) / 34) ** 2) + 1
            for s in range(4): cv.px(int(x + (k - 5) * .35 * s), int(y0 + s), '#07040a')
    else:
        """a geode broken open: the rind, rings of agate, crystals packed in its heart"""
        m = r < 48 + 2 * np.sin(ang * 7)
        bands = [(48, '#2c2638'), (45, '#a8a0bc'), (42, '#6a6480'), (38, '#24203a'), (34, '#3a3456'), (31, '#1a1628'), (28, '#5a5478')]
        for rr, col in bands: cv.put(r < rr + 2 * np.sin(ang * 7), col)
        cr = r < 26
        dd = np.hypot(((xx * 7) % 9) - 4, ((yy * 7) % 9) - 4)
        cv.put(cr, '#221632'); cv.put(cr & (np.cos(ang * 9 + r * .4) > .3), '#3e2758'); cv.put(cr & (np.cos(ang * 9 + r * .4) > .85), '#7a55a8')
        cv.put(r < 9, '#100a18'); outline(cv, m, OUT)
    return cv.rgba
def rift(w=96):
    """a split in the floor open on the violet dark below, stars in it"""
    cv = Canvas(w, w); c = w / 2; yy, xx = grid(w, w); ang = np.arctan2(yy + .5 - c, xx + .5 - c); r = np.hypot((xx + .5 - c) * .8, (yy + .5 - c) * 1.3)
    rag = 30 + 7 * np.sin(ang * 5 + 1) + 4 * np.sin(ang * 11)
    m = r < rag; cv.put(m, '#06030c'); cv.put(m & (r < rag - 6), '#0c0618'); cv.put(m & (r < rag - 14), '#1a0a34')
    rng = np.random.default_rng(130)
    for _ in range(22):
        x, y = rng.integers(0, w, 2)
        if m[y, x]: cv.px(int(x), int(y), rng.choice(['#6a5c90', '#9a8cc8', '#e8e0ff']))
    p = np.pad(m, 1); rim = (~m) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]); cv.put(rim, '#8a5cc8')
    rim2 = np.pad(rim, 1); cv.put((~m) & ~rim & (rim2[:-2, 1:-1] | rim2[2:, 1:-1]), '#2e1846')
    return cv.rgba

def build(o, d):
    os.makedirs(o, exist_ok=True)
    if d == 1: S = wang(basalt, glass_wall, '#271c34', '#6a5490', '#030205')
    elif d == 2: S = wang(void, broken_wall, '#1c1426', '#7a50b0', '#030205')
    else: S = wang(agate, rind_wall, '#3a3450', '#c0b8d4', '#08060c', 7)
    flo = {1: obsidian, 2: shatter, 3: druse}[d]
    items = [('slab', np.dstack([flo(v), np.full((T, T), 255)])) for v in range(8)]
    es = [closed_eye(s) for s in (1, 2, 3)]; fs = [fissure(s) for s in (4, 5, 6, 7)]
    items += [('eye', e[0]) for e in es] + [('eyeG', e[1]) for e in es] + [('eyeC', e[0]) for e in es]
    items += [('fis', f[0]) for f in fs] + [('fisG', f[1]) for f in fs]
    items += [('shard', shards(s)) for s in (8, 9, 10)]
    items += [('dais', dais(d)), ('rift', rift())]
    if d == 2: items += [('brkH', broken_strip(True)), ('brkV', broken_strip(False))]
    if d in (1, 3): items += [('col', spire(s, sd, d)) for s, sd in ((20, 1), (21, -1), (22, .5))]
    A, at = atlas(items)
    quant(Image.fromarray(S), 96).save(os.path.join(o, 'tiles.png'), optimize=True)
    quant(Image.fromarray(A), 256).save(os.path.join(o, 'atlas.png'), optimize=True)
    props = [{'k': 'eye', 'p': .03, 'salt': 90, 'jit': .2, 'flat': 1, 'glow': 'eyeG'}, {'k': 'eyeC', 'p': .03, 'salt': 95, 'jit': .2},
             {'k': 'fis', 'p': .07, 'salt': 91, 'rot': 1, 'jit': .1, 'flat': 1, 'glow': 'fisG'},
             {'k': 'shard', 'p': .06 if d != 2 else .04, 'salt': 92, 'jit': .25}]
    row = {'ts': 64, 'tint': [[0, 0, 0, .2], [170, 130, 230, .04]], 'at': at, 'props': props}
    if d == 2: row['edges'] = {'h': 'brkH', 'v': 'brkV', 'inset': [0, 0, 0, 0], 'flip': 1}
    if d in (1, 3): row['cols'] = {'step': 3, 'hug': 1, 'clear': 1.6, 'ay': 122, 'stump': 30, 'refl': 0, 'shA': .4, 'shW': .26, 'shLen': 5}
    json.dump({'deco': 'heart', 'floor': 4, 'tiles': 'tiles.png', 'atlas': 'atlas.png', 'at': [[k % 4 * 64, k // 4 * 64] for k in range(16)], 'row': row},
              open(os.path.join(o, 'cand.json'), 'w'))
    print(o, {k: len(v) for k, v in at.items()}, A.shape)

if __name__ == '__main__':
    out = sys.argv[1]
    for d in [int(a) for a in (sys.argv[2:] or ['1', '2', '3'])]: build(os.path.join(out, f'd{d}'), d)
