"""The Veinwalker's sheet (Criss, 3 Dec 2026: look 1): PixelLab's walk of it (create_image_pro, then animate_image from that, eight frames,
the last pinned to the first), shrunk to 64 px with pallbearer_sheet.py's shrink():

  python tools/pixel/veinwalker_sheet.py <dir>

Fetches the frames (by job; no token needed) into <dir>/vw, and writes <dir>/veinwalker.png (a palette PNG, 64 px frames in a row). Its one
eye, the bright violet in its chest, is set to a colour of its own (EYE), 3 x 3, so the dark keeps it; the splinters behind
its back too small to survive the shrink are left out; every pixel far from the creatures' palette moves onto it.
"""
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import style
from pack import quant
from pallbearer_sheet import shrink
JOB, N, FS, EYE = '7a0fa5de-56e2-4e0c-9050-6dd2bdfa2cad', 8, 64, '#a13cf6'
def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'vw'), exist_ok=True)
    for i in range(1, N + 1):
        f = os.path.join(o, 'vw', f'{i}.png')
        if not os.path.exists(f): open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{JOB}/download?index={i}', headers={'User-Agent': 'pixel-fetch'})).read())
def main_part(a):
    """the body alone: the largest joined piece (the splinters drift too small to keep)"""
    m = a[..., 3] > 127; seen = np.zeros_like(m); best = None; H, W = m.shape
    for y, x in zip(*np.where(m)):
        if seen[y, x]: continue
        st, pts = [(y, x)], []; seen[y, x] = True
        while st:
            cy, cx = st.pop(); pts.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; st.append((ny, nx))
        if best is None or len(pts) > len(best): best = pts
    out = np.zeros_like(a); ys, xs = zip(*best); out[ys, xs] = a[ys, xs]; return out
if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    big = [main_part(np.asarray(Image.open(os.path.join(o, 'vw', f'{i}.png')).convert('RGBA')).copy()) for i in range(1, N + 1)]
    u = np.any([b[..., 3] > 127 for b in big], 0); ys, xs = np.where(u); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    side = max(x1 - x0, y1 - y0) * FS / 62; bx = (x0 + x1) / 2 - side / 2; by = y1 - side + side / FS
    P = np.array([style.unhex(h) for h in style.load()['creatures']['colors']]); PL = style.lab(P); e = np.array(style.unhex(EYE)); out = []
    for b in big:
        s = shrink(b, (bx, by, side), FS); m = s[..., 3] > 0
        X = style.lab(s[m][:, :3]); D = np.sqrt(((X[:, None] - PL[None]) ** 2).sum(-1)); px = s[m][:, :3].copy(); far = D.min(1) > style.FAR; px[far] = P[D.argmin(1)[far]]; s[m, :3] = px
        # the eye: the bright violet in the upper chest of the 144 px frame, its middle marked 3 x 3 in the small one
        r, g, bl = [b[..., i].astype(int) for i in range(3)]; yy, xx = np.mgrid[0:b.shape[0], 0:b.shape[1]]
        v = (b[..., 3] > 0) & (bl > 150) & (bl > g + 70) & (r > 70) & (yy > 40) & (yy < 59)
        cy, cx = np.array(np.where(v)).mean(1); ex, ey = int((cx - bx) / side * FS), int((cy - by) / side * FS)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if s[ey + dy, ex + dx, 3]: s[ey + dy, ex + dx, :3] = e
        out.append(s)
    full = np.concatenate(out, 1).astype(np.uint8); op = full[..., 3] > 0; isE = op & (full[..., :3] == e).all(-1); rest = op & ~isE
    full[rest, :3] = np.asarray(Image.fromarray(full[rest][:, :3].reshape(1, -1, 3)).quantize(110, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')).reshape(-1, 3)
    q = quant(Image.fromarray(full), 255); q.save(os.path.join(o, 'veinwalker.png'), optimize=True)
    print('veinwalker:', q.size, 'eye px a frame', int(isE.sum()) // N, 'box', round(bx, 1), round(by, 1), round(side, 1))
