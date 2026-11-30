"""Direction A, refined (Criss, 30 Nov 2026: the swirl under the entrance, not over it; the rifts sized to fit): for each floor, its own
rift split into its rim and its hole; the churn drawn in the hole only, darkening toward the rim so it sinks under it, then the rim laid
back over it. 8 frames of 96 px a floor:  python wound.py <dir with rift_<floor>.png> <out>"""
import sys, os, math, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rift_dirs import R, ramp, hx, W, C, XX, YY
def hole_of(a):
    """the hole: dark pixels joined to the middle (flood fill), its gaps closed"""
    lum = a[..., :3].astype(float) @ [.299, .587, .114]; ys, xs = np.nonzero(a[..., 3] > 0); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    near = np.hypot(XX + .5 - cx, (YY + .5 - cy) * 1.1) < .3 * (xs.max() - xs.min())
    inn = near & (a[..., 3] > 0); thr = min(46, np.percentile(lum[inn], 45) + 6)
    cand = np.where(inn & (np.hypot(XX + .5 - cx, YY + .5 - cy) < 10), lum, 999); sy, sx = np.unravel_index(np.argmin(cand), cand.shape)
    thr = max(thr, min(60, np.median(lum[inn & (np.hypot(XX + .5 - cx, YY + .5 - cy) < 8)]) + 6))   # a hole lit in its middle (the Cistern's violet disc)
    dark = inn & (lum < thr)
    m = np.zeros_like(dark); st = [(sy, sx)]
    while st:
        y, x = st.pop()
        if 0 <= y < W and 0 <= x < W and dark[y, x] and not m[y, x]:
            m[y, x] = True; st += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    for _ in range(2):   # close small gaps (stars, specks in the hole)
        p = np.pad(m, 1); m = m | ((p[:-2, 1:-1] & p[2:, 1:-1]) | (p[1:-1, :-2] & p[1:-1, 2:]))
    return m
def dist_in(m):
    d = np.where(m, 99., 0.)
    for _ in range(12):
        p = np.pad(d, 1, constant_values=0); d = np.minimum(d, np.minimum.reduce([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]]) + 1)
    return d
def frames(fl, rift):
    cols = R[fl]; H = hole_of(rift); D = dist_in(H); out = []
    ys, xs = np.nonzero(H); cx, cy = xs.mean() + .5, ys.mean() + .5; rad = max(6, math.sqrt(H.sum() / math.pi))
    x = XX + .5 - cx; y = (YY + .5 - cy) * 1.15; r = np.hypot(x, y) / rad; th = np.arctan2(y, x)
    for f in range(8):
        ph = f / 8 * 2 * math.pi
        arm = np.sin(th * 3 - r * 5.5 + ph)
        t = .12 + .38 * (arm > .5) * r + .22 * (arm > .85) * r
        t = t * np.clip(D / 5, .15, 1)                         # darker toward the rim: it sinks under it
        a = rift.copy().astype(float)
        c = ramp(np.clip(t, 0, 1), cols[:5]); a[H, :3] = c[H]; a[H, 3] = 255
        a[H & (r < .18), :3] = 0
        rim = (rift[..., 3] > 0) & ~H; a[rim] = rift[rim]        # the rim laid back over it
        for k in range(3):                                      # motes rising out of the hole, over the rim
            p = (f / 8 + k / 3) % 1; mx = int(cx + math.sin(k * 2.3 + 1) * rad * .5 * (.4 + p)); my = int(cy - p * rad * 1.9)
            if 0 <= my < W and 0 <= mx < W: a[my, mx, :3] = hx(cols[5 if p < .5 else 4]); a[my, mx, 3] = 255
        out.append(a)
    return np.concatenate(out, 1)
if __name__ == '__main__':
    d, o = sys.argv[1], sys.argv[2]; os.makedirs(o, exist_ok=True)
    for fl in R:
        rift = np.asarray(Image.open(os.path.join(d, f'rift_{fl}.png')).convert('RGBA')).copy()
        Image.fromarray(np.clip(frames(fl, rift), 0, 255).astype(np.uint8)).save(os.path.join(o, f'W_{fl}.png'))
        lum_span = np.nonzero(rift[..., 3].max(0) > 0)[0]; print(fl, 'hole px', hole_of(rift).sum(), 'span', lum_span.max() - lum_span.min() + 1)
