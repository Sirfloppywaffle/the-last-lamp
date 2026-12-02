"""The rifts alive (pixel stair step 11; Criss, 30 Nov 2026: direction A, the wound, "make sure ... they fit underneath the entrance and
not above it", and each rift sized to fit the path):

  python tools/pixel/rift_floor.py <dir> [src/game.html]

For each floor, its own rift from its atlas in src/game.html (PIX_FLOOR[deco].at.rift) is split into its rim and its hole (the dark joined to
its middle). In the hole the dark churns, arms of the floor's own colour turning down into it, darker toward the rim so it sinks under
it; the rim is laid back over it; a few motes of the floor's colour rise out. Eight frames of 96 px in the floor's own colours (each picked
from its set in art/palette.json, frozen in FROZEN), under them the eight frames of the burst when something climbs out (a PixelLab effect, recoloured
to the floor), and under those the churn alone, its hole only (drawn over the dark, so a rift shows there while its rim lies under what is
built): <dir>/rift_<deco>.png (768 x 288) for PIX_SRC.rifts. And the same churn alone, red and brighter, for a rift a
Herald or a boss is about to climb out of, laid over it (its colours from the creatures' set; light, as an effect is):
<dir>/red_<deco>.png for PIX_SRC.fx. and prints the size each floor's rift should be drawn (riftW, in squares) so its rim spans the same width on every floor.
"""
import sys, os, re, io, json, math, base64, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant

DECOS = ['cistern', 'ossuary', 'nave', 'throat', 'heart']
RAMP = {'cistern': ['#06100f', '#0c2224', '#15383a', '#2a5a5c', '#5a9a98', '#a8dcd4'],
        'ossuary': ['#0e0a06', '#21180f', '#3a2c1c', '#6a5438', '#b09a74', '#e8dcc0'],
        'nave': ['#060a12', '#0e1828', '#1a2c48', '#2e4c78', '#6a90c0', '#c0d8f0'],
        'throat': ['#100304', '#260709', '#460d10', '#7a1a1a', '#c04a3a', '#f0a080'],
        'heart': ['#08040e', '#160a26', '#2a1446', '#4a2478', '#8a5cc8', '#e0c8ff']}
WARN = ['#120304', '#2e0608', '#580c0e', '#9a1c18', '#e0523e', '#ffb090']   # a Herald or a boss is coming: the churn runs red
EMERGE = '88dc8d00-aa3a-4813-a6a6-ae191a35eb5b/rift-emerge-cistern'   # vfx_workbench: smoke_puff and spark_burst, teal, 8 frames
W = 96; YY, XX = np.mgrid[0:W, 0:W]; SPAN = 1.6   # the rim's width on the board, in squares, on every floor
BAY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
def hx(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def ramp(t, cols):
    idx = np.clip(np.floor(t * (len(cols) - 1) + BAY[YY % 4, XX % 4]), 0, len(cols) - 1).astype(int)
    return np.array([hx(c) for c in cols])[idx]

# the palette each rift was made with (art/palette.json as it stood when they were, #212): a set learned again later (the Ossuary's,
# 1 Dec 2026, for its PixelLab pieces) does not move a rift, so the sheets in src/game.html come out the same
FROZEN = {
    'floor:cistern': ["#050608", "#160527", "#0a1517", "#0e2728", "#1f2522", "#252b30", "#2a3626", "#2f3733", "#343b42", "#3a4449", "#424a50", "#51493a", "#49514f", "#2a555d", "#475537", "#4f575c", "#55614d", "#586268", "#5c655f", "#727165", "#787e80", "#75855b", "#9d9a88", "#a2abaf"],
    'floor:ossuary': ["#060506", "#160527", "#110e0a", "#181410", "#1d1813", "#1e1b15", "#211c17", "#282119", "#2e2820", "#362f25", "#40382b", "#4d4233", "#683d2a", "#4a4843", "#53493a", "#55524d", "#774630", "#635844", "#605c56", "#6d614f", "#7c6f5a", "#a79678", "#ccbb9b", "#ece0c3"],
    'floor:nave': ["#06090b", "#0d1418", "#191e25", "#1c222a", "#331d23", "#28261a", "#222830", "#222a2f", "#303331", "#2d373c", "#2e3844", "#374148", "#354339", "#52412a", "#294774", "#48524f", "#3b5761", "#385b36", "#4c5662", "#586659", "#697480", "#6f807f", "#917b4b", "#c8cbb9"],
    'floor:throat': ["#0f0304", "#220809", "#2a0910", "#320c0e", "#2a1213", "#321919", "#471215", "#4b1a26", "#4a2425", "#4f2a30", "#6f2224", "#583438", "#6e3836", "#694145", "#5b4c34", "#803c38", "#7a5c5c", "#c81e18", "#ae442e", "#8a724c", "#ba7b6e", "#c79d68", "#cda8af", "#d7c083"],
    'floor:heart': ["#03010c", "#08050e", "#1a0930", "#15141c", "#1b1325", "#2a1247", "#281b33", "#2d2538", "#461f6a", "#3f2d50", "#4c1b82", "#5c393a", "#583c6c", "#524d5f", "#6a3f9f", "#874c30", "#765591", "#9440db", "#8a5cc9", "#ae86d1", "#ca7ff8", "#d39e9b", "#c0c4cd", "#e5c2f9"],
    'creatures': ["#060408", "#15070b", "#0c0c1e", "#1d0917", "#2c0e20", "#19191c", "#291416", "#191a34", "#2f1246", "#3b1635", "#481222", "#1c2a31", "#3b2524", "#2d2c28", "#342e33", "#303650", "#69192a", "#532e4d", "#682257", "#533835", "#404136", "#542f75", "#3d4245", "#6f3245", "#1e4d4b", "#8d2834", "#604b3d", "#53564d", "#76456d", "#445969", "#71504f", "#704f65", "#9e3a76", "#af3c3d", "#79604d", "#65685c", "#52704b", "#387e73", "#916968", "#bb2df0", "#7b7d6e", "#b66866", "#c35d91", "#967c62", "#62995b", "#939480", "#b18984", "#c09767", "#e98637", "#b79f80", "#d5b0a8", "#86d2bd", "#d9c5a0", "#99d889", "#f1d847", "#e0ddcc"],
}
def snap_ramp(cols, st):
    """each colour of a ramp moved to its nearest in a set of art/palette.json, so the churn keeps to the floor's own colours"""
    import style; pal = FROZEN[st]; P = style.lab(np.array([style.unhex(h) for h in pal]))
    X = style.lab(np.array([hx(c) for c in cols])); j = np.sqrt(((X[:, None] - P[None]) ** 2).sum(-1)).argmin(1)
    return [pal[i] for i in j]
def snap_far(a, st):
    """the pixels far from a set of art/palette.json (style.py's FAR) moved to its nearest colour; the rest kept (the Heart's rift, cut
    alone from its atlas, has more of its bright violet than the floor's art has on the whole)"""
    import style; pal = FROZEN[st]; Pr = np.array([style.unhex(h) for h in pal]); P = style.lab(Pr)
    a = a.copy(); m = a[..., 3] > 0; X = style.lab(a[m][:, :3]); D = np.sqrt(((X[:, None] - P[None]) ** 2).sum(-1))
    px = a[m][:, :3].copy(); far = D.min(1) > style.FAR; px[far] = Pr[D.argmin(1)[far]]; a[m, :3] = px; return a
def rifts(html):
    """each floor's rift, cut from its atlas in PIX_SRC.props by PIX_FLOOR[deco].at.rift"""
    s = open(html, encoding='utf8').read(); src = json.loads(re.search(r'const PIX_SRC=(\{.*?\});\n', s).group(1))
    a = s.index('const PIX_FLOOR={'); out = {}
    for i, d in enumerate(DECOS):
        st = s.index(d + ':{ts:64', a); en = s.index(DECOS[i + 1] + ':{ts:64', st) if i + 1 < len(DECOS) else s.index('};\n', st)
        x, y, w, h = map(int, re.search(r'rift:\[\[(\d+),(\d+),(\d+),(\d+)\]\]', s[st:en]).groups())
        A = Image.open(io.BytesIO(base64.b64decode(src['props'][d].split(',', 1)[1]))).convert('RGBA')
        out[d] = np.asarray(A.crop((x, y, x + w, y + h))).copy()
    return out

def hole_of(a):
    """the hole: the dark joined to the rift's middle (a flood fill, seeded at its darkest middle pixel), its small gaps closed. The
    threshold follows the rift: the Cistern's hole is lit violet in its middle, the Throat's is barely darker than its lips"""
    lum = a[..., :3].astype(float) @ [.299, .587, .114]; ys, xs = np.nonzero(a[..., 3] > 0); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    inn = (np.hypot(XX + .5 - cx, (YY + .5 - cy) * 1.1) < .3 * (xs.max() - xs.min())) & (a[..., 3] > 0)
    mid = np.hypot(XX + .5 - cx, YY + .5 - cy)
    thr = max(min(46, np.percentile(lum[inn], 45) + 6), min(60, np.median(lum[inn & (mid < 8)]) + 6))
    cand = np.where(inn & (mid < 10), lum, 999); sy, sx = np.unravel_index(np.argmin(cand), cand.shape)
    dark = inn & (lum < thr); m = np.zeros_like(dark); st = [(sy, sx)]
    while st:
        y, x = st.pop()
        if 0 <= y < W and 0 <= x < W and dark[y, x] and not m[y, x]:
            m[y, x] = True; st += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    for _ in range(2):
        p = np.pad(m, 1); m = m | ((p[:-2, 1:-1] & p[2:, 1:-1]) | (p[1:-1, :-2] & p[1:-1, 2:]))
    # and the hole's own dark at its edge that the fill missed (Criss, 30 Nov 2026: "bits of darkness around the bottom right" of the
    # Cistern's): grown a pixel at a time into dark next to it, within the rim
    near = (np.hypot(XX + .5 - cx, (YY + .5 - cy) * 1.1) < .38 * (xs.max() - xs.min())) & (a[..., 3] > 0) & (lum < thr + 30)
    for _ in range(6):
        p = np.pad(m, 1); m = m | ((p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & near)
    return m
def centred(a):
    """the rift moved so its hole's middle is the cell's middle (Criss, 30 Nov 2026: the red ring looked off the entrance), as the ring and
    the burst are centred there"""
    H = hole_of(a); ys, xs = np.nonzero(H); dx, dy = int(round(W / 2 - (xs.mean() + .5))), int(round(W / 2 - (ys.mean() + .5)))
    out = np.zeros_like(a); out[max(0, dy):W + min(0, dy), max(0, dx):W + min(0, dx)] = a[max(0, -dy):W - max(0, dy), max(0, -dx):W - max(0, dx)]
    return out, (dx, dy)
def dist_in(m):
    d = np.where(m, 99., 0.)
    for _ in range(12):
        p = np.pad(d, 1, constant_values=0); d = np.minimum(d, np.minimum.reduce([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]]) + 1)
    return d

def frames(rift, cols, motes, k=1.0, hole_only=False):
    H = hole_of(rift); D = dist_in(H); ys, xs = np.nonzero(H); cx, cy = xs.mean() + .5, ys.mean() + .5; rad = max(6, math.sqrt(H.sum() / math.pi))
    x = XX + .5 - cx; y = (YY + .5 - cy) * 1.15; r = np.hypot(x, y) / rad; th = np.arctan2(y, x); rim = (rift[..., 3] > 0) & ~H; out = []
    for f in range(8):
        arm = np.sin(th * 3 - r * 5.5 + f / 8 * 2 * math.pi)
        t = (.12 + .38 * (arm > .5) * r + .22 * (arm > .85) * r) * np.clip(D / 5, .15, 1) * k
        a = np.zeros((W, W, 4)); c = ramp(np.clip(t, 0, 1), cols[:5]); a[H, :3] = c[H]; a[H, 3] = 255; a[H & (r < .18), :3] = 0
        if not hole_only: a[rim] = rift[rim]
        for k in range(3):
            p = (f / 8 + k / 3) % 1; mx = int(cx + math.sin(k * 2.3 + 1) * rad * .5 * (.4 + p)); my = int(cy - p * rad * 1.9)
            if 0 <= my < W and 0 <= mx < W and (not hole_only or H[my, mx]): a[my, mx, :3] = hx(motes[5 if p < .5 else 4]); a[my, mx, 3] = 255
        out.append(a)
    return np.concatenate(out, 1)

def emerge(o, cols):
    """the burst when something climbs out (PixelLab's effect, made teal for the Cistern), each colour moved by its tone onto the floor's
    own ramp, each frame centred in a 96 px cell, a little above the rift's middle"""
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    for e in ('png', 'json'):
        f = os.path.join(o, 'pl', f'emerge.{e}')
        if not os.path.exists(f): open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://api.pixellab.ai/mcp/pixel-tools/{EMERGE}.{e}', headers={'User-Agent': 'pixel-fetch'})).read())
    im = np.asarray(Image.open(os.path.join(o, 'pl', 'emerge.png')).convert('RGBA')); js = json.load(open(os.path.join(o, 'pl', 'emerge.json')))
    cs = np.unique(im[im[..., 3] > 0][:, :3], axis=0); lum = cs.astype(float) @ [.299, .587, .114]; order = np.argsort(lum)
    to = {tuple(cs[j]): hx(cols[1 + min(4, int(i * 5 / len(cs)))]) for i, j in enumerate(order)}
    out = []
    for fr in js['frames']:
        r = fr['frame']; a = im[r['y']:r['y'] + r['h'], r['x']:r['x'] + r['w']].copy().astype(float); m = a[..., 3] > 127
        for k, v in to.items(): a[(a[..., :3] == k).all(-1) & m, :3] = v
        a[..., 3] = np.where(m, 255, 0); cell = np.zeros((W, W, 4)); y0 = (W - r['h']) // 2 - 8; x0 = (W - r['w']) // 2
        cell[y0:y0 + r['h'], x0:x0 + r['w']] = a; out.append(cell)
    return np.concatenate(out, 1)

if __name__ == '__main__':
    o = sys.argv[1]; html = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'game.html')
    os.makedirs(o, exist_ok=True); size = {}
    for d, rift in rifts(html).items():
        rift, mv = centred(rift); print(' ', d, 'moved', mv)
        cols = snap_ramp(RAMP[d], 'floor:' + d); red = snap_ramp(WARN, 'creatures')
        quant(Image.fromarray(snap_far(np.clip(np.concatenate([frames(rift, cols, cols), emerge(o, cols), frames(rift, cols, cols, 1.0, True)], 0), 0, 255).astype(np.uint8), 'floor:' + d)), 255).save(os.path.join(o, f'rift_{d}.png'), optimize=True)
        quant(Image.fromarray(np.clip(frames(rift, red, red, 1.5, True), 0, 255).astype(np.uint8)), 32).save(os.path.join(o, f'red_{d}.png'), optimize=True)
        xs = np.nonzero(rift[..., 3].max(0) > 0)[0]; size[d] = round(float(min(2, SPAN * W / (xs.max() - xs.min() + 1))), 2)
    json.dump(size, open(os.path.join(o, 'rift.json'), 'w')); print('rift_floor: riftW', size)
