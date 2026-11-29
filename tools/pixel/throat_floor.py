"""The Throat's floor (pixel stair step 9; Criss, 29 Nov 2026: direction 1, the Gullet, "but i do also really like the ribs sticking out
in the ribcage. maybe instead of ribs we convert them into teeth/fangs"):

  python tools/pixel/throat_floor.py <dir>

Fetches the PixelLab pieces (PL, by job; no token needed) into <dir>/pl, then writes into <dir>: tiles.png (the Wang sheet, key k at
(k%4*64, k//4*64): the gullet, wet dark-red flesh sunk below the floor, the floor's swollen lip seen in it below its north edge; the floor
is left clear for the slabs), atlas.png and throat.json (the rects for PIX_FLOOR.throat's at, and PIX_AT's row), each as a palette PNG.
The pieces:
  slab      PixelLab: eight pads of wet flesh ridged like the roof of a mouth, a deep crease round each, darkened to the stair's dark
  col       PixelLab: six great fangs rising out of swollen gums, three curving each way (a corner picks one by its own number), lining
            the gullet as the Nave's piers line its aisle
  dais      PixelLab: the lamp stands in a mouth, a mound of gum ringed with teeth round a pale pad (moved so the pad is the lamp's foot)
  rift      PixelLab: a puckered wound in the floor
  clus      PixelLab: small clusters of teeth come up through the floor
  polyp     PixelLab: swollen blisters of flesh
  teethH/V  by hand: the gullet's lips lined with teeth, a strip along every side of the floor that meets it (mirrored by the game to
            face the gullet, edges.flip)
  vein/veinG  by hand: veins meandering across the floor, and their glow, the same pixels bright, which pulses in the dark (pixGlow)
  mucus, loose  by hand: strands of mucus and loose teeth in the gullet
PixelLab's calls were create_image_pro with the Cistern's four columns as the style image (outline, detail, shading) and the hand drawing
of each piece (direction 1, and the great fangs) as a labelled reference; the directions and their script are on claude/shots-throat.
"""
import sys, os, json, math, random, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from px import Canvas, ellipse, capsule, shade, paint, outline, grid
from nave_floor import geom, pnoise, ramp_pick, atlas, C, T, XX
from pack import quant

TOOTH = ['#5a4a36', '#8c7b5e', '#b9a684', '#ddd0ae', '#f2ead2']; OUT = '#120709'; OUTL = '#2c1a18'

# ---------------- the Wang sheet: the gullet ----------------
GUL = ['#160506', '#230809', '#320c0e', '#451214', '#5a191a']
def gullet_tex():
    """soft wet lumps, low in contrast: the sheet repeats a tile along every run, so nothing in it may catch the eye"""
    n = pnoise(101, 5); n2 = pnoise(102, 2.4); h = n * .8 + n2 * .2
    gy, gx = np.gradient(h); l = np.clip(.5 - (gx + gy * 1.3) * 18, 0, 1)
    a = ramp_pick(np.clip(.18 + .45 * l + .35 * (n - .5), 0, 1), GUL)
    a[(l > .78) & (pnoise(104, 1.0) > .82)] = C('#7c2e2a')
    return a
def tiles(kerb='#4c2627', kerb_lit='#723d3b', kerb_dark='#0e0405', lip=('#5e2a28', '#7a3a35', '#45201f', '#2a1213')):
    A = gullet_tex(); S = np.zeros((256, 256, 4), np.uint8); lipc = np.array([C(c) for c in lip])
    for k in range(16):
        g = geom(k); c = A.copy()
        c *= 1 - (np.clip(1 - np.minimum(g['side'], g['below'] * 2) / 7, 0, 1) * .6)[..., None]
        dy = g['wall']; m = dy < 9                                                # the floor's swollen lip, seen in the gullet below it
        lc = lipc[[1, 0, 2, 3]][np.clip((dy * 4) // 9, 0, 3)]
        lc[((np.sin(XX * .7) + np.sin(XX * .23 + 2)) > 1.2) & (dy == 2)] = C('#a05048')
        c[m] = lc[m]; c[(dy >= 9) & (dy < 13)] *= .55
        im = np.zeros((T, T, 4)); lo = ~g['up']; im[lo, :3] = c[lo]; im[lo, 3] = 255
        e = g['dlow']; cope = g['up'] & (e < 3)                                  # the floor's kerb round the gullet
        im[cope, :3] = C(kerb); im[cope & (e >= 1) & (e < 2), :3] = C(kerb_lit); im[cope & (e < 1), :3] = C(kerb_dark); im[cope, 3] = 255
        S[k // 4 * 64:k // 4 * 64 + 64, k % 4 * 64:k % 4 * 64 + 64] = np.clip(im, 0, 255).astype(np.uint8)
    return S

# ---------------- by hand ----------------
def vein(seed, w=64):
    """one long trunk meandering across the square from edge to edge, a tributary or two joining it (a knot with legs reads as a
    spider); the vein (dark, swollen, lit on its top-left side) and its glow, the same pixels bright"""
    rng = random.Random(seed); m = np.zeros((w, w), float)
    def walk(x, y, ang, L, wd, sub):
        for s in range(int(L)):
            xi, yi = int(round(x)), int(round(y)); r = int(math.ceil(wd))
            for dx in range(-r, r + 1):
                for dy in range(-r, r + 1):
                    if 0 <= xi + dx < w and 0 <= yi + dy < w and dx * dx + dy * dy <= wd * wd + .3: m[yi + dy, xi + dx] = max(m[yi + dy, xi + dx], 1 + wd)
            x += math.cos(ang); y += math.sin(ang); ang += math.sin(s * .21 + seed) * .16 + rng.uniform(-.12, .12)
            if sub and rng.random() < .045: walk(x, y, ang + rng.choice([-1, 1]) * rng.uniform(.7, 1.2), rng.uniform(8, 16), .5, False)
    walk(1, rng.uniform(14, 50), rng.uniform(-.5, .5), 70, 1.3, True)
    v = m > 0; cv = Canvas(w, w)
    cv.put(v, '#2c0a10'); cv.put(m > 1.9, '#43101a')
    p = np.pad(v, 1); cv.put(v & ~p[:-2, 1:-1] & (m > 1.4), '#6a1a26')
    outline(cv, v, '#0c0405')
    gl = Canvas(w, w); gl.put(v, '#5a0c0c'); gl.put(m > 1.9, '#c81e18')
    return cv.rgba, gl.rgba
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
    """the gullet's lip lined with teeth, drawn for the gullet above it (the game mirrors it for one below, edges.flip): a band of gum
    along the square's edge and fangs of every size leaning out over the gullet"""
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

# ---------------- PixelLab ----------------
PL = {
    'col': ('39bc88da-a397-4d0b-bab7-7b82ff973534', [0, 2, 3]),          # great fangs curving right (the second came back a ram's horn)
    'coll': ('4a8b70ea-ca7d-4691-a675-34172a1a0d38', [0, 1, 3]),         # and left, the last split at its tip (Criss: all one way "looks too uniformed")
    'slab': ('1e7f4810-2b45-4a97-be37-c1335f34ec32', [0, 1, 3, 5, 8, 9, 13, 14]),
    'dais': ('4fa80889-135e-46c0-a337-877d60048e6c', [0]),
    'rift': ('48fc1452-c26c-40e9-9a80-828e4790a9f3', [3]),
    'clus': ('15a6dc10-a77e-4524-aa0d-c583ed01aab6', [6, 8, 12, 16]),    # asked for no ground: the first batch came on discs
    'polyp': ('a41d3103-17f8-4937-8e6e-8840b3f43e01', [3, 12, 21, 22]),
}
def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    for k, (job, idx) in PL.items():
        for i in idx:
            f = os.path.join(o, 'pl', f'{k}{i}.png')
            if not os.path.exists(f): urllib.request.urlretrieve(f'https://api.pixellab.ai/mcp/images/{job}/download?index={i}', f)
def pl(o, k, i): return np.asarray(Image.open(os.path.join(o, 'pl', f'{k}{i}.png')).convert('RGBA')).copy()
def dim(a, k):
    """darker, its alpha whole (the style guide: no half-clear pixels)"""
    out = a.copy(); out[..., :3] = (out[..., :3] * k).astype(np.uint8); out[..., 3] = np.where(out[..., 3] > 127, 255, 0); return out
def shift(a, dx, dy):
    out = np.zeros_like(a); H, W = a.shape[:2]
    out[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = a[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)]; return out
def slab(a):
    """a pad, its corners outside the rounded pad (the generator's white background) filled with the crease's dark, then darkened to the
    stair's dark (as it came it was 0.42 bright; floors keep to 0.40 at most and sit near 0.2)"""
    a = a.copy(); yy, xx = np.mgrid[0:64, 0:64]; cor = (np.minimum(xx, 63 - xx) < 9) & (np.minimum(yy, 63 - yy) < 9)
    bg = cor & (a[..., :3].min(-1) > 200); a[bg, :3] = C('#0e0405'); return dim(a, .55)
FOOT = 126
def fang(a):
    """a great fang stood on the same foot as the others (its lowest pixel on row FOOT, so PIX_FLOOR's ay holds for all), a little dimmed"""
    bot = np.nonzero(a[..., 3].max(1) > 0)[0].max(); return dim(shift(a, 0, FOOT - bot), .9)

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    S = tiles()
    items = [('slab', slab(pl(o, 'slab', i))) for i in PL['slab'][1]]
    items += [('col', fang(pl(o, 'col', i))) for i in PL['col'][1]] + [('col', fang(pl(o, 'coll', i))) for i in PL['coll'][1]]
    items += [('dais', dim(shift(pl(o, 'dais', 0), 0, 12), .9)), ('rift', dim(pl(o, 'rift', 3), .9))]
    vs = [vein(s) for s in (1, 2, 3, 4)]
    items += [('vein', v[0]) for v in vs] + [('veinG', v[1]) for v in vs]
    items += [('clus', dim(pl(o, 'clus', i), .9)) for i in PL['clus'][1]] + [('polyp', dim(pl(o, 'polyp', i), .8)) for i in PL['polyp'][1]]
    items += [('teethH', teeth_strip(True)), ('teethV', teeth_strip(False))]
    items += [('mucus', mucus(s)) for s in (10, 11)] + [('loose', loose(s)) for s in (12, 13)]
    A, at = atlas(items)
    quant(Image.fromarray(S), 96).save(os.path.join(o, 'tiles.png'), optimize=True)
    quant(Image.fromarray(A), 256).save(os.path.join(o, 'atlas.png'), optimize=True)
    json.dump({'at': at, 'wang': [[k % 4 * 64, k // 4 * 64] for k in range(16)]}, open(os.path.join(o, 'throat.json'), 'w'))
    print('throat_floor:', {k: len(v) for k, v in at.items()}, 'atlas', A.shape[1], 'x', A.shape[0])
