"""The Throat's three directions, drawn by hand (pixel stair step 9), before any PixelLab generations.
  python throat_dirs.py <out>   ->  <out>/d1, d2, d3, each tiles.png, atlas.png, cand.json (for tools/pixel/shots.js)
1 the gullet: cartilage plates, a wet red gullet lined with teeth, veins
2 the ribcage: raw muscle, the gullet, great ribs rising along it
3 the swallowed stair: the stair's own slate, flesh creeping over it from the gullet, veins across the stone
"""
import sys, os, json, math, random, numpy as np
from PIL import Image
sys.path.insert(0, r'C:\Users\criss\Documents\the-last-lamp\tools\pixel')
from px import Canvas, hexc, ellipse, capsule, shade, paint, outline, grid
from nave_floor import geom, pnoise, ramp_pick, atlas, C, mix, BAYER, T, XX, YY
from pack import quant

def save(a, p): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(p)
def relief(n):
    """light on a height field from the top left"""
    gy, gx = np.gradient(n); l = -(gx * 1.0 + gy * 1.3) * 40
    return np.clip(.5 + l, 0, 1)
BONE = ['#4e4232', '#7d6d55', '#a8977a', '#cdbd9d', '#ece0c3']; TOOTH = ['#5a4a36', '#8c7b5e', '#b9a684', '#ddd0ae', '#f2ead2']
OUT = '#120709'; OUTL = '#2c1a18'

# ---------------- the gullet (the path): wet red flesh, lumpy, glinting ----------------
GUL = ['#160506', '#230809', '#320c0e', '#451214', '#5a191a', '#70221f']
def gullet_tex():
    """soft wet lumps, low in contrast: the Wang sheet repeats a tile along every run, so nothing in it may catch the eye"""
    n = pnoise(101, 5); n2 = pnoise(102, 2.4); h = n * .8 + n2 * .2
    gy, gx = np.gradient(h); l = np.clip(.5 - (gx + gy * 1.3) * 18, 0, 1)
    t = np.clip(.18 + .45 * l + .35 * (n - .5), 0, 1)
    a = ramp_pick(t, GUL[:5])
    g = (l > .78) & (pnoise(104, 1.0) > .82); a[g] = C('#7c2e2a')
    return a
def wang(kerb, kerb_lit, kerb_dark, lip=('#5e2a28', '#7a3a35', '#45201f', '#2a1213')):
    A = gullet_tex(); S = np.zeros((256, 256, 4), np.uint8)
    for k in range(16):
        g = geom(k); c = A.copy()
        c *= 1 - (np.clip(1 - np.minimum(g['side'], g['below'] * 2) / 7, 0, 1) * .6)[..., None]
        dy = g['wall']; m = dy < 9                                                # the floor's swollen lip, seen in the gullet below it
        lipc = np.array([C(lip[0]), C(lip[1]), C(lip[2]), C(lip[3])])
        band = np.clip((dy * 4) // 9, 0, 3); lc = lipc[[1, 0, 2, 3]][band]
        wob = (np.sin(XX * .7) + np.sin(XX * .23 + 2)) > 1.2; lc[wob & (dy == 2)] = C('#a05048')
        c[m] = lc[m]; c[(dy >= 9) & (dy < 13)] *= .55
        im = np.zeros((T, T, 4)); lo = ~g['up']; im[lo, :3] = c[lo]; im[lo, 3] = 255
        e = g['dlow']; cope = g['up'] & (e < 3)
        im[cope, :3] = C(kerb); im[cope & (e >= 1) & (e < 2), :3] = C(kerb_lit); im[cope & (e < 1), :3] = C(kerb_dark); im[cope, 3] = 255
        S[k // 4 * 64:k // 4 * 64 + 64, k % 4 * 64:k % 4 * 64 + 64] = np.clip(im, 0, 255).astype(np.uint8)
    return S

# ---------------- floors ----------------
def palate(v):
    """1: the roof of a mouth: swollen pads of pale wet flesh, each ridged across like a palate, deep creases between"""
    rng = random.Random(v * 7 + 1)
    qx = np.maximum(np.abs(XX + .5 - 32) - 22, 0); qy = np.maximum(np.abs(YY + .5 - 32) - 22, 0)
    d = 32 - 22 - np.hypot(qx, qy) + np.minimum(0, np.maximum(np.abs(XX + .5 - 32), np.abs(YY + .5 - 32)) - 22) * 0
    d = np.where((qx > 0) | (qy > 0), 10 - np.hypot(qx, qy), np.minimum(np.minimum(XX + .5, 63.5 - XX), np.minimum(YY + .5, 63.5 - YY)))
    dome = np.sqrt(np.clip(d / 9, 0, 1))
    side = np.where((XX < 10) | (YY < 10), .18, 0) - np.where((XX > 53) | (YY > 53), .22, 0)
    t = .25 + .4 * dome + side * (1 - dome) + .22 * (pnoise(120 + v, 4) - .5)
    for r in range(rng.randint(3, 4)):                                           # the ridges across the pad
        y0 = 10 + r * 13 + rng.uniform(-2, 2); amp = rng.uniform(1.5, 3.5); ph = rng.uniform(0, 6); fq = rng.uniform(1.5, 2.5)
        yy = y0 + amp * np.sin(XX / 64 * fq * math.pi + ph); ins = (XX > 6 + rng.uniform(0, 6)) & (XX < 58 - rng.uniform(0, 6))
        t = np.where(ins & (np.abs(YY - yy) < 1.6), t + .3, t); t = np.where(ins & (YY - yy >= 1.6) & (YY - yy < 3.4), t - .3, t)
    a = ramp_pick(np.clip(t, 0, 1), ['#2a1314', '#3a1c1d', '#4c2627', '#5e3131', '#723d3b', '#86504a'])
    a[d < 1.5] = C('#0e0405')
    if rng.random() < .4: b = pnoise(140 + v, 5) > .74; a[b] = mix(a[b], C('#3a1030'), .4)   # a bruise
    g = (t > .78) & (pnoise(150 + v, 1) > .75); a[g] = C('#b07068')                           # wet
    return a
def plate(v):
    """1: a plate of cartilage, pale grey-pink, bevelled, a faint ring or two across it as in a windpipe"""
    rng = random.Random(v * 7 + 1)
    d = np.minimum(np.minimum(XX, 63 - XX), np.minimum(YY, 63 - YY)).astype(float)
    n = pnoise(120 + v, 4); t = np.clip(.3 + .35 * n + .2 * pnoise(130 + v, 10), 0, 1)
    a = ramp_pick(t, ['#2e2224', '#3a2b2c', '#463435', '#523e3d'])
    for r in range(rng.randint(1, 2)):                                           # rings across the plate
        y0 = rng.uniform(14, 50); amp = rng.uniform(1, 3); ph = rng.uniform(0, 6)
        yy = y0 + amp * np.sin(XX / 64 * 2 * math.pi + ph); m = np.abs(YY - yy) < 1.2
        a[m] = mix(a[m], C('#5e4846'), .7); a[np.abs(YY - yy - 1.6) < .7] *= .75
    a[d < 1] = C('#0e0506'); a[(d >= 1) & (d < 2) & ((XX < 3) | (YY < 3))] = C('#6a5552')
    a[(d >= 1) & (d < 3) & ((XX > 60) | (YY > 60))] *= .6
    if rng.random() < .45:                                                       # a bruise
        b = pnoise(140 + v, 5) > .72; a[b] = mix(a[b], C('#4a1c26'), .45)
    return a
def muscle(v):
    """2: raw muscle, its fibres running on across the squares (one field that repeats every square, so they meet), a sheen of
    silvery fascia and a blood spot here and there by the square's own number"""
    rng = random.Random(200 + v); w = pnoise(201, 3)                              # the same warp for all: the fibres join
    ph = 2 * math.pi * (3 * XX + 2 * YY) / 64 * 2 + w * 4
    fib = .5 + .5 * np.sin(ph); t = .15 + .45 * fib + .25 * (pnoise(202, 6) - .5) + .12 * (pnoise(210 + v, 8) - .5)
    a = ramp_pick(np.clip(t, 0, 1), ['#120607', '#1b090b', '#261015', '#32161b', '#3f1d22', '#4e2629'])
    s_ = (pnoise(220 + v, 4) > .72) & (fib > .7); a[s_] = mix(a[s_], C('#8a8090'), .5)
    if rng.random() < .5: b = pnoise(230 + v, 3) > .8; a[b] = C('#14040a')
    return a
def slate(v):
    """3: the stair's own slate, as above, flesh creeping over it from its joints"""
    rng = random.Random(v * 13 + 5)
    a = ramp_pick(.25 + .45 * pnoise(300 + v, 3), ['#171314', '#1d1819', '#241e1f', '#2b2425'])
    if v % 2: a[(YY == 0) | (XX == 0) | ((XX == 32) & (YY > 0))] = C('#090606'); jo = (XX == 32)
    else: a[(YY == 0) | (XX == 0)] = C('#090606'); jo = np.zeros_like(XX, bool)
    hi = (YY == 1) | (XX == 1); a[hi] = mix(a[hi], C('#5d5354'), .25)
    # flesh: grows from the joints (the square's edges), more on some slabs than others
    dj = np.minimum(np.minimum(XX, 63 - XX), np.minimum(YY, 63 - YY)).astype(float)
    if v % 2: dj = np.minimum(dj, np.abs(XX - 32))
    amt = 0
    f = dj < amt * (.45 + .9 * pnoise(310 + v, 3.5))
    if amt:
        dd = np.where(f, 0, 99.)
        a[f] = ramp_pick(np.clip(.25 + .6 * pnoise(320 + v, 2.5), 0, 1), ['#2a0b0c', '#3c1113', '#521a1a', '#682321'])[f]
        p = np.pad(f, 1); rim = (~f) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
        a[rim] = C('#120506')
        inner = f & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]); a[inner] = C('#8a3a32')
        gl = f & (pnoise(330 + v, 1.5) > .78); a[gl] = C('#b0605a')
    return a

# ---------------- props ----------------
def vein(seed, w=64):
    """a vein: one long trunk meandering across the square from edge to edge, a tributary or two joining it (not a knot with legs,
    which reads as a spider); the vein itself (dark, swollen, lit on its top-left side) and its glow, the same pixels bright"""
    rng = random.Random(seed); m = np.zeros((w, w), float)
    def walk(x, y, ang, L, wd, sub):
        for s in range(int(L)):
            xi, yi = int(round(x)), int(round(y))
            r = int(math.ceil(wd))
            for dx in range(-r, r + 1):
                for dy in range(-r, r + 1):
                    if 0 <= xi + dx < w and 0 <= yi + dy < w and dx * dx + dy * dy <= wd * wd + .3: m[yi + dy, xi + dx] = max(m[yi + dy, xi + dx], 1 + wd)
            x += math.cos(ang); y += math.sin(ang); ang += math.sin(s * .21 + seed) * .16 + rng.uniform(-.12, .12)
            if sub and rng.random() < .045: walk(x, y, ang + rng.choice([-1, 1]) * rng.uniform(.7, 1.2), rng.uniform(8, 16), .5, False)
    a0 = rng.uniform(-.5, .5); walk(1, rng.uniform(14, 50), a0, 70, 1.3, True)
    v = m > 0; cv = Canvas(w, w)
    cv.put(v, '#2c0a10'); cv.put(m > 1.9, '#43101a')
    p = np.pad(v, 1); lit = v & ~p[:-2, 1:-1]; cv.put(lit & (m > 1.4), '#6a1a26')
    outline(cv, v, '#0c0405')
    gl = Canvas(w, w); gl.put(v, '#5a0c0c'); gl.put(m > 1.9, '#c81e18')
    return cv.rgba, gl.rgba
def fangs(seed, w=32):
    """a few teeth come up through the floor, a gum round their roots"""
    rng = random.Random(seed); cv = Canvas(w, w); gum = ellipse(w, w, 16, 24, 11, 5)
    paint(cv, shade(gum, ['#3a1214', '#55201f', '#71302c', '#8c423a']), ['#3a1214', '#55201f', '#71302c', '#8c423a']); outline(cv, gum, OUT)
    yy, xx = grid(w, w)
    for i in range(rng.randint(3, 5)):
        tx = 16 + (i - 2) * 4.2 + rng.uniform(-1, 1); h = rng.uniform(9, 17); tw = rng.uniform(2.2, 3.4); by = 24 + rng.uniform(-1, 2)
        t = (yy + .5 <= by) & (yy + .5 >= by - h) & (np.abs(xx + .5 - tx) <= tw * (by - yy - .5) / h * -1 + tw)
        t &= np.abs(xx + .5 - tx) <= tw * np.clip((yy + .5 - (by - h)) / h, 0, 1) + .3
        paint(cv, shade(t, TOOTH, flat=1.4), TOOTH); outline(cv, t, OUT, OUTL)
    return cv.rgba
def polyp(seed, w=32):
    rng = random.Random(seed); cv = Canvas(w, w); R = ['#3a1012', '#5a1c1c', '#7a2c28', '#9a4038', '#b8605a']
    for k in range(rng.randint(2, 4)):
        r = rng.uniform(3.5, 6.5); m = ellipse(w, w, 16 + rng.uniform(-6, 6), 17 + rng.uniform(-4, 4), r, r * .85)
        paint(cv, shade(m, R, flat=2), R); outline(cv, m, OUT);
    cv.rgba[(cv.rgba[..., :3] == hexc(R[-1])).all(-1) & (cv.rgba[..., 3] > 0) & (np.random.default_rng(seed).random((w, w)) < .3), :3] = hexc('#e0a090')
    return cv.rgba
def mucus(seed, w=32):
    rng = random.Random(seed); cv = Canvas(w, w)
    for k in range(rng.randint(2, 3)):
        x, y = rng.uniform(4, 10), rng.uniform(6, 26); ang = rng.uniform(-.6, .6)
        for s in range(rng.randint(14, 24)):
            cv.px(int(x), int(y), '#c08a80' if s % 5 else '#e8c0b0'); x += math.cos(ang); y += math.sin(ang) * .6; ang += rng.uniform(-.3, .3)
    return cv.rgba
def loose(seed, w=32):
    rng = random.Random(seed); cv = Canvas(w, w)
    for k in range(rng.randint(1, 3)):
        cx, cy = rng.uniform(9, 23), rng.uniform(10, 22); a = rng.uniform(0, 3.1)
        m = capsule(w, w, cx - 3 * math.cos(a), cy - 3 * math.sin(a), cx + 3 * math.cos(a), cy + 3 * math.sin(a), 1.8)
        paint(cv, shade(m, TOOTH, flat=1.2), TOOTH); outline(cv, m, OUT, OUTL)
    return cv.rgba
def teeth_strip(horiz=True):
    """the gullet's lip lined with teeth, drawn for the path above it (the game mirrors it for the path below, edges.flip): a band of
    gum along the square's edge and fangs of every size leaning out over the gullet"""
    L, W = 64, 16; cv = Canvas(L, W); yy, xx = grid(L, W); rng = random.Random(3)
    gum = ellipse(L, W, 32, 14, 34, 4.5); G = ['#3a1214', '#55201f', '#71302c', '#8c423a']
    paint(cv, shade(gum, G, flat=2), G)
    x = 3.0
    while x < 61:
        h = rng.uniform(6, 13); tw = rng.uniform(2.2, 3.4); by = 13
        t = (yy + .5 <= by) & (yy + .5 >= by - h) & (np.abs(xx + .5 - x) <= tw * np.clip((yy + .5 - (by - h)) / h, 0, 1) + .25)
        paint(cv, shade(t, TOOTH, flat=1.3), TOOTH); outline(cv, t, OUT, OUTL); x += tw * 2 + rng.uniform(1.5, 3.5)
    a = cv.rgba
    return a if horiz else np.ascontiguousarray(np.transpose(a, (1, 0, 2)))
def creep_strip(horiz=True):
    """3: flesh crept up out of the gullet over the slate's edge, drawn for the path above it (mirrored for below): a tongue of wet
    flesh, ragged where it ends, a dark rim on the stone"""
    L, W = 64, 28; cv = Canvas(L, W); yy, xx = grid(L, W); x = np.arange(L)
    edge = 11 + 5 * np.sin(x * .17 + 1) + 3 * np.sin(x * .43 + 2) + 6 * (pnoise(340, 3)[0] - .5) + 9 * np.maximum(0, np.sin(x * .1 + .5)) ** 4
    m = yy + .5 < edge[None, :]; R = ['#24090a', '#36100f', '#4a1816', '#5e211d', '#72302a']
    paint(cv, shade(m, R, flat=3, bias=.05), R); outline(cv, m, '#0a0303')
    cv.put(m & (yy == 0), '#3c1113')
    g = m & (pnoise(341, 1.3)[:W, :] > .78); cv.put(g, '#b0605a')
    a = cv.rgba
    return a if horiz else np.ascontiguousarray(np.transpose(a, (1, 0, 2)))
def dais(w=112):
    """the lamp on a mound of flesh ringed with teeth: it stands in a mouth"""
    cv = Canvas(w, w); c = w / 2
    lipm = ellipse(w, w, c, c + 4, 50, 38); R = ['#2a0c0e', '#40141a', '#5a1e22', '#74302c', '#8a443a']
    paint(cv, shade(lipm, R, flat=6), R); outline(cv, lipm, OUT)
    inner = ellipse(w, w, c, c + 2, 36, 26); cv.put(inner, '#120405')
    for i in range(26):
        a = i / 26 * 2 * math.pi; tx, ty = c + math.cos(a) * 40, c + 3 + math.sin(a) * 30; ln = 7 if math.sin(a) < 0 else 5
        ex, ey = c + math.cos(a) * (40 - ln), c + 3 + math.sin(a) * (30 - ln * .75)
        m = capsule(w, w, tx, ty, ex, ey, 2.2) & ~ellipse(w, w, c, c + 2, 30, 21)
        paint(cv, shade(m, TOOTH, flat=1.3), TOOTH); outline(cv, m, OUT, OUTL)
    tongue = ellipse(w, w, c, c + 2, 22, 15); paint(cv, shade(tongue, R, flat=5), R)
    cv.put(ellipse(w, w, c, c - 1, 16, 10) & ~ellipse(w, w, c, c + 1, 15, 9), '#9a4a40')
    return cv.rgba
def rift(w=96):
    """a wound in the floor: torn lips round a dark hole, folds drawn in toward it"""
    cv = Canvas(w, w); c = w / 2; yy, xx = grid(w, w); ang = np.arctan2(yy + .5 - c, xx + .5 - c); r = np.hypot(xx + .5 - c, (yy + .5 - c) * 1.15)
    rag = 40 + 4 * np.sin(ang * 7) + 3 * np.sin(ang * 13 + 1); m = r < rag
    R = ['#1e0708', '#30100f', '#481a18', '#622622', '#7c362e']
    paint(cv, shade(m, R, flat=8), R)
    fold = m & (np.abs(np.sin(ang * 11)) < .12) & (r > 22); cv.put(fold, '#160506')
    hole = r < 24 + 3 * np.sin(ang * 5 + 2); band = [(24, '#0a0202'), (16, '#050101'), (9, '#100318')]
    for rr, col in band: cv.put(r < rr + 3 * np.sin(ang * 5 + 2), col)
    p = np.pad(hole, 1); rim = (~hole) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]); cv.put(rim & m, '#9a4a40')
    outline(cv, m, OUT); return cv.rgba
def rib(seed, side):
    """2: a great rib rising from the floor and curving over toward the gullet, its top lost in the dark"""
    W, H = 48, 128; cv = Canvas(W, H); rng = random.Random(seed); m = np.zeros((H, W), bool)
    x0, y0 = 24, 122; pts = []
    for i in range(100):
        t = i / 99; x = x0 + side * (12 * t * t); y = y0 - 112 * t; pts.append((x, y, 6.5 - 3 * t))
    yy, xx = grid(W, H)
    for x, y, r in pts: m |= (xx + .5 - x) ** 2 + (yy + .5 - y) ** 2 <= r * r
    root = ellipse(W, H, 24, 122, 12, 5); RT = ['#3a1214', '#55201f', '#71302c']
    paint(cv, shade(root, RT, flat=2), RT); outline(cv, root, OUT)
    paint(cv, shade(m, BONE, flat=2.4), BONE); outline(cv, m, '#120d09', '#2c2219')
    for y in range(20, 118, rng.randint(9, 13)):                                 # the rib's grain
        xs = np.nonzero(m[y])[0]
        if len(xs) > 3: cv.px(int(xs[len(xs) // 2]), y, '#7d6d55')
    a = cv.rgba.copy(); top = np.nonzero(a[..., 3].max(1) > 0)[0].min(); fade = 40
    for y in range(top, top + fade):
        k = (y - top) / fade; row = a[y]; row[:, :3] = (row[:, :3] * (.3 + .7 * k)).astype(np.uint8)
        keep = BAYER[y % 4, np.arange(W) % 4] < k * 1.25; row[~keep, 3] = 0
    return a

def build(o, d):
    os.makedirs(o, exist_ok=True)
    if d == 3: S = wang('#3a3132', '#5d5354', '#090606')
    elif d == 2: S = wang('#3a1414', '#5a2a26', '#0c0304')
    else: S = wang('#4c2627', '#723d3b', '#0e0405')
    flo = {1: palate, 2: muscle, 3: slate}[d]
    items = [('slab', np.dstack([flo(v), np.full((T, T), 255)])) for v in range(8)]
    vs = [vein(s) for s in (1, 2, 3, 4)]
    items += [('vein', v[0]) for v in vs] + [('veinG', v[1]) for v in vs]
    items += [('fang', fangs(s)) for s in (5, 6, 7)] + [('polyp', polyp(s)) for s in (8, 9)]
    items += [('mucus', mucus(s)) for s in (10, 11)] + [('loose', loose(s)) for s in (12, 13)]
    items += [('dais', dais()), ('rift', rift())]
    if d == 1: items += [('teethH', teeth_strip(True)), ('teethV', teeth_strip(False))]
    if d == 3: items += [('creepH', creep_strip(True)), ('creepV', creep_strip(False))]
    if d == 2: items += [('col', rib(s, sd)) for s, sd in ((20, 1), (21, -1), (22, .5))]
    A, at = atlas(items)
    quant(Image.fromarray(S), 96).save(os.path.join(o, 'tiles.png'), optimize=True)
    quant(Image.fromarray(A), 256).save(os.path.join(o, 'atlas.png'), optimize=True)
    props = [{'k': 'vein', 'p': .14 if d != 3 else .2, 'salt': 90, 'rot': 1, 'jit': .1, 'flat': 1, 'glow': 'veinG'},
             {'k': 'fang', 'p': .05, 'salt': 91, 'jit': .2}, {'k': 'polyp', 'p': .05 if d != 3 else .02, 'salt': 92, 'jit': .25},
             {'k': 'mucus', 'p': .12, 'salt': 93, 'path': 1, 'rot': 1, 'jit': .3}, {'k': 'loose', 'p': .04, 'salt': 94, 'path': 1, 'rot': 1, 'jit': .3}]
    row = {'ts': 64, 'tint': [[0, 0, 0, .2], [200, 150, 140, .04]], 'at': at, 'props': props}
    if d == 1: row['edges'] = {'h': 'teethH', 'v': 'teethV', 'inset': [2, 2, 2, 2], 'flip': 1}
    if d == 3: row['edges'] = {'h': 'creepH', 'v': 'creepV', 'inset': [2, 2, 2, 2], 'flip': 1}
    if d == 2: row['cols'] = {'step': 3, 'hug': 1, 'clear': 1.6, 'ay': 122, 'stump': 40, 'refl': 0, 'shA': .4, 'shW': .26, 'shLen': 5}
    json.dump({'deco': 'throat', 'floor': 3, 'tiles': 'tiles.png', 'atlas': 'atlas.png', 'at': [[k % 4 * 64, k // 4 * 64] for k in range(16)], 'row': row},
              open(os.path.join(o, 'cand.json'), 'w'))
    print(o, {k: len(v) for k, v in at.items()}, A.shape)

if __name__ == '__main__':
    out = sys.argv[1]
    for d in (1, 2, 3): build(os.path.join(out, f'd{d}'), d)
