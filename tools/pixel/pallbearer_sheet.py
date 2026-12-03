"""The Pallbearer's sheet (Criss, 3 Dec 2026: look 1): PixelLab's walk of it (create_image_pro, then animate_image from that, eight frames,
the last pinned to the first), shrunk to 64 px:

  python tools/pixel/pallbearer_sheet.py <dir>

Fetches the frames (by job; no token needed) into <dir>/pl, and writes <dir>/pallbearer.png (a palette PNG, 64 px frames in a row) and
pallbearer.json (the colours the dark keeps: its eyes). The coat's shadows are lifted so it reads on the Nave's dark floor, and every pixel
far from the creatures' palette moves onto it. Its two eyes are found by their own light in the hood, kept at least 2 x 2.
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import style
from pack import quant
JOB, N, FS, EYE = '9fd747a2-9070-46f2-ac80-e5d0d14aed5a', 8, 64, '#f0f2e4'
def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    for i in range(1, N + 1):
        f = os.path.join(o, 'pl', f'p{i}.png')
        if not os.path.exists(f): open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{JOB}/download?index={i}', headers={'User-Agent': 'pixel-fetch'})).read())
def shrink(a, box, size):
    """area-average the square box down to size px, keeping whole pixels: colour by coverage, a pixel there when over half covered"""
    x0, y0, side = box; sc = side / size; out = np.zeros((size, size, 4), np.float64); n = 8
    for y in range(size):
        for x in range(size):
            ys = np.clip((y0 + (y + (np.arange(n) + .5) / n) * sc).astype(int), 0, a.shape[0] - 1); xs = np.clip((x0 + (x + (np.arange(n) + .5) / n) * sc).astype(int), 0, a.shape[1] - 1)
            p = a[np.ix_(ys, xs)].astype(float).reshape(-1, 4); al = p[:, 3] > 127
            if al.mean() > .5: out[y, x, :3] = p[al][:, :3].mean(0); out[y, x, 3] = 255
    return out.round().astype(np.uint8)
def lift(a):
    """the near-black coat brightened (a curve on the darks only), so the figure parts from the floor"""
    a = a.copy(); m = a[..., 3] > 0; x = a[m][:, :3] / 255.0; l = x @ np.array([.299, .587, .114]); k = 1 + 2.4 * np.clip(1 - l / .42, 0, 1); a[m, :3] = np.clip(x * k[:, None] * 255, 0, 255); return a
def eyes(a, big):
    """the eyes: the palest pixels in the hood on the 144 px frame, carried into the small one"""
    yy, xx = np.mgrid[0:big.shape[0], 0:big.shape[1]]; l = big[..., :3].astype(float) @ [.299, .587, .114]
    return (big[..., 3] > 0) & (l > 150) & (xx > 96) & (yy > 30) & (yy < 66)
if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    big = [np.asarray(Image.open(os.path.join(o, 'pl', f'p{i}.png')).convert('RGBA')).copy() for i in range(1, N + 1)]
    u = np.any([b[..., 3] > 127 for b in big], 0); ys, xs = np.where(u); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    side = max(x1 - x0, y1 - y0) * FS / 62; bx = (x0 + x1) / 2 - side / 2; by = y1 - side + side / FS   # the feet one pixel off the bottom edge
    pal = style.load()['creatures']['colors']; P = np.array([style.unhex(h) for h in pal]); PL = style.lab(P); out = []
    e = np.array(style.unhex(EYE))
    for b in big:
        s = lift(shrink(b, (bx, by, side), FS)); em = eyes(s, b); m = s[..., 3] > 0
        X = style.lab(s[m][:, :3]); D = np.sqrt(((X[:, None] - PL[None]) ** 2).sum(-1)); px = s[m][:, :3].copy(); far = D.min(1) > style.FAR; px[far] = P[D.argmin(1)[far]]; s[m, :3] = px
        # each eye's pixels: the palest of the eye spots, by where they land in the small frame
        yy, xx = np.where(em); pts = {(int((x - bx) / side * FS), int((y - by) / side * FS)) for x, y in zip(xx, yy)}
        for x, y in pts:
            for dy in (0, 1):
                if 0 <= x < FS and 0 <= y + dy < FS and s[y + dy, x, 3]: s[y + dy, x, :3] = e
        out.append(s)
    # about a hundred colours, as the other creatures' sheets: cut to 110 by median cut, the eyes' own colour kept exactly
    full = np.concatenate(out, 1).astype(np.uint8); op = full[..., 3] > 0; isE = op & (full[..., :3] == e).all(-1)
    rest = op & ~isE; flat = Image.fromarray(full[rest][:, :3].reshape(1, -1, 3)).quantize(110, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    full[rest, :3] = np.asarray(flat).reshape(-1, 3); out = [full]
    q = quant(Image.fromarray(np.concatenate(out, 1).astype(np.uint8)), 255); q.save(os.path.join(o, 'pallbearer.png'), optimize=True)
    json.dump({'n': N, 'eye': [EYE[1:]], 'ext_box': [float(bx), float(by), float(side)], 'feet': float(y1)}, open(os.path.join(o, 'pallbearer.json'), 'w'))
    print('pallbearer:', q.size, 'eyes', EYE, 'box', round(bx, 1), round(by, 1), round(side, 1))
