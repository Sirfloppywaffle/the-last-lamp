"""Three directions for the rifts (pixel stair step 11), drawn by hand, 8 frames of 96 px each, one sheet per floor:
  python rift_dirs.py <out>  ->  <out>/<d>_<floor>.png (8 frames in a row)
A the wound alive: no swirl over the floor's own rift; in its hole the dark churns, arms of the floor's colour turning down into it,
  motes of it rising
B the tear: a rip of cold light standing open over the floor's hole, the same on every floor (one dark under all of them), its lips
  flickering, sparks shed from it
C the well: the hole as a shaft sinking away in rings of the floor's colour, falling inward; pale fingers grip its rim and twitch
"""
import sys, os, math, random, numpy as np
from PIL import Image
R = {'cistern': ['#06100f', '#0c2224', '#15383a', '#2a5a5c', '#5a9a98', '#a8dcd4'],
     'ossuary': ['#0e0a06', '#21180f', '#3a2c1c', '#6a5438', '#b09a74', '#e8dcc0'],
     'nave': ['#060a12', '#0e1828', '#1a2c48', '#2e4c78', '#6a90c0', '#c0d8f0'],
     'throat': ['#100304', '#260709', '#460d10', '#7a1a1a', '#c04a3a', '#f0a080'],
     'heart': ['#08040e', '#160a26', '#2a1446', '#4a2478', '#8a5cc8', '#e0c8ff']}
W = 96; C = W / 2; YY, XX = np.mgrid[0:W, 0:W]
def hx(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
BAY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
def ramp(t, cols):
    B = BAY[YY % 4, XX % 4]; idx = np.clip(np.floor(t * (len(cols) - 1) + B), 0, len(cols) - 1).astype(int)
    return np.array([hx(c) for c in cols])[idx]
def put(a, m, col): a[m, :3] = hx(col) if isinstance(col, str) else col; a[m, 3] = 255

def A(fl, f):
    """the floor's own hole, its dark churning: spiral arms turning down into it"""
    cols = R[fl]; a = np.zeros((W, W, 4)); x = XX + .5 - C; y = (YY + .5 - C) * 1.25; r = np.hypot(x, y); th = np.arctan2(y, x)
    ph = f / 8 * 2 * math.pi
    arm = np.sin(th * 3 - r * .32 + ph * 1.0)
    t = np.clip(.15 + .45 * (arm > .55) * (r / 24) + .2 * (arm > .85) * (r / 24), 0, 1) * (r < 24)
    m = r < 24; c = ramp(t, cols[:5]); a[m, :3] = c[m]; a[m, 3] = 255
    put(a, r < 5, '#000000')
    rng = random.Random(fl)
    for k in range(4):
        p = (f / 8 + k / 4) % 1; mx = C + math.sin(k * 2.3) * 14 * (.4 + p); my = C - 4 - p * 34
        if 0 <= int(my) < W: a[int(my), int(mx), :3] = hx(cols[5 if p < .5 else 4]); a[int(my), int(mx), 3] = 255
    return a

def B(fl, f):
    """a rip of cold light standing open: the same violet-white on every floor"""
    a = np.zeros((W, W, 4)); x = XX + .5 - C; y = YY + .5 - C + 4
    rng = random.Random(f * 7 + 1)
    w = 9 + 1.5 * math.sin(f / 8 * 2 * math.pi)
    half = w * np.clip(1 - (y / 34) ** 2, 0, 1) ** .7
    jag = np.sin(y * .9 + f) * 1.2 + np.sin(y * .37 - f * .7) * 1.0
    inside = (np.abs(x - jag * .5) < half) & (np.abs(y) < 34)
    edge = inside & (np.abs(x - jag * .5) > half - 2.2)
    core = inside & (np.abs(x - jag * .5) < half * .45)
    put(a, inside, '#08030f'); put(a, inside & ~core, '#1a0a30')
    put(a, edge, '#b890ff'); put(a, edge & (np.abs(x - jag * .5) > half - 1), '#f0e4ff')
    for k in range(6):
        p = (f / 8 + k / 6) % 1; sy = (k / 6 - .5) * 50; sx = (1 if k % 2 else -1) * (half.max() * .0 + 8 + p * 18)
        X, Y = int(C + sx), int(C - 4 + sy - p * 10)
        if 0 <= X < W and 0 <= Y < W: put(a, (XX == X) & (YY == Y), '#d8c0ff' if p < .5 else '#7a50c0')
    glow = (~inside) & (np.abs(x - jag * .5) < half + 3) & (np.abs(y) < 36)
    put(a, glow & ((XX + YY + f) % 3 == 0), '#4a2878')
    return a

def Cw(fl, f):
    """the hole as a shaft sinking away, its rings falling inward; pale fingers grip its rim"""
    cols = R[fl]; a = np.zeros((W, W, 4)); x = XX + .5 - C; y = (YY + .5 - C) * 1.3; r = np.hypot(x, y)
    m = r < 26
    ring = ((r / 26) ** .55 * 5 + f / 8) % 1
    t = np.clip((r / 26) ** 1.6 * .55, 0, 1)
    c = ramp(t, cols[:4]); a[m, :3] = c[m]; a[m, 3] = 255
    put(a, m & (ring < .1) & (r > 5), cols[3]); put(a, m & (ring < .1) & (r > 16), cols[4]); put(a, r < 5, '#000000')
    put(a, (r >= 26) & (r < 27.2), cols[4]); put(a, (r >= 27.2) & (r < 28.4), '#050305')
    BONE = ['#4e4232', '#a8977a', '#e0d4b8']
    for k, ang in enumerate([-2.4, -0.7, 0.9, 2.3]):
        tw = math.sin(f / 8 * 2 * math.pi + k * 1.7) * .12
        for j, (L, wd) in enumerate([(12, 1.6), (10, 1.3), (8, 1.2)]):
            a0 = ang + tw + (j - 1) * .16; bx, by = C + math.cos(a0) * 31, C + math.sin(a0) * 31 / 1.3
            for s in range(int(L)):
                px, py = bx + math.cos(a0 + math.pi) * s * .9, by + math.sin(a0 + math.pi) * s * .9 / 1.3 + (s > 5) * (s - 5) * .5
                xi, yi = int(px), int(py)
                if 0 <= xi < W - 1 and 0 <= yi < W - 1:
                    put(a, (XX == xi) & (YY == yi), BONE[2 if s < 3 else 1]); put(a, (XX == xi + 1) & (YY == yi), BONE[0])
    return a

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True)
    for d, fn in (('A', A), ('B', B), ('C', Cw)):
        for fl in R:
            sh = np.concatenate([fn(fl, f) for f in range(8)], 1)
            Image.fromarray(np.clip(sh, 0, 255).astype(np.uint8)).save(os.path.join(o, f'{d}_{fl}.png'))
    print('ok')
