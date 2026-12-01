"""The Weir in pixel art (pixel stair step 11; Criss, 30 Nov 2026: B5, a rusted iron double gate between stone posts, "not leaning",
"placed to block in both directions it can face", and across a sideways way "not ... just flat on the ground"):

  python tools/pixel/weir.py <dir>

Fetches PixelLab's gate (create_image_pro, job WEIR, the Cistern's columns as the style image) and builds from its own pixels the two ways
it stands, since PixelLab drew every straight-on and end-on try in three-quarters, its posts at different depths (they read as leaning):
  front  across a way that runs up or down: a vertical shear so both posts stand on one level line, the doors straight between them
  end    across a way that runs left or right, seen end-on: the near post on the way's front wall, the far post behind it with its top on
         the back wall, the gate's iron edge standing between them
both made squat (the shafts and doors shortened), so the end-on gate keeps between that way's walls as the front one keeps between the
kerbs, and does not rise into the way beyond (Criss)
each whole, gone dark (out of light? a Weir needs none: dark is the ward's own state, t.dark), and smashed by a Behemoth (posts only, the
doors' wreck at their feet). Writes <dir>/weir.png: six 64 x 128 cells (front, front dark, front smashed, end, end dark, end smashed), each
standing on its bottom row, and weir.json (where the base line falls in a cell)
"""
import sys, os, json, numpy as np
from PIL import Image
WEIR = ('98c51e7a-571b-4c97-b5c2-8059e429a0f4', 5)
W, H = 64, 128

def fetch(o):
    import urllib.request
    f = os.path.join(o, 'gate.png')
    if not os.path.exists(f):
        open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{WEIR[0]}/download?index={WEIR[1]}', headers={'User-Agent': 'pixel-fetch'})).read())
    a = np.asarray(Image.open(f).convert('RGBA')).copy(); a[..., 3] = np.where(a[..., 3] > 127, 255, 0); a[a[..., 3] == 0] = 0; return a

def level(a):
    """the right post stands 7 px higher than the left (three-quarters): each column moved down by its share of that, the posts whole"""
    out = np.zeros((a.shape[0] + 8, a.shape[1], 4), np.uint8)
    for x in range(a.shape[1]):
        d = int(round(np.clip((x - 19) / (46 - 19), 0, 1) * 7)); out[d:d + a.shape[0], x] = a[:, x]
    return out

def squat(a, y0=28, y1=43):
    """rows y0..y1 taken out, the posts' shafts and the doors' upper row of panels (rail to rail), so the gate stands low (Criss: across a sideways way it must keep
    between that way's walls, as the front one keeps between the kerbs, not rise into the way beyond)"""
    return np.concatenate([a[:y0], a[y1:]], 0)

def cell(img, base):
    """img stood in a W x H cell, its lowest opaque row on row `base`"""
    c = np.zeros((H, W, 4), np.uint8); ys = np.nonzero(img[..., 3].max(1) > 0)[0]; bot = ys.max(); h, w = img.shape[:2]
    y0 = base - bot; x0 = (W - w) // 2
    sy0, dy0 = max(0, -y0), max(0, y0); hh = min(h - sy0, H - dy0); c[dy0:dy0 + hh, x0:x0 + w] = img[sy0:sy0 + hh]; return c

def over(dst, src):
    m = src[..., 3] > 0; dst[m] = src[m]; return dst

def parts(f):
    """the levelled gate's left post, right post and doors (by columns; the posts' own columns, the doors between)"""
    L = f.copy(); L[:, 22:] = 0; R = f.copy(); R[:, :43] = 0; D = f.copy(); D[:, :19] = 0; D[:, 47:] = 0
    return L, R, D

def dark(a, k=.5):
    a = a.copy(); a[..., :3] = (a[..., :3] * k).astype(np.uint8); return a

def depth_of(L, base):
    """how far behind the near post the far one stands: as far as keeps its top on the way's back wall (64 px up), so the whole gate
    stays between the walls"""
    ys = np.nonzero(L[..., 3].max(1) > 0)[0]; return 64 - (ys.max() - ys.min() + 1)

def end_on(L, R, D, base):
    """seen end-on: the near post (the left one) on the way's front wall; the far one (the right) behind it, its top on the back wall;
    between them the gate's edge: its stile, a dark iron bar with the doors' rust down its face, bar-ends showing, a rail along its top"""
    dp = depth_of(L, base); far = cell(R[:, 40:64], base - dp); near = cell(L[:, 0:24], base)
    c = np.zeros((H, W, 4), np.uint8); over(c, far)
    xs = np.nonzero(near[..., 3].max(0) > 0)[0]; mid = int((xs.min() + xs.max()) / 2)
    ny = np.nonzero(near[..., 3].max(1) > 0)[0].min(); fy = base - dp
    dys = np.nonzero(D[..., 3].max(1) > 0)[0]; top = fy - (dys.max() - dys.min())
    for y in range(min(ny + 4, H - 1), top, -1):                     # the doors' edge: a rusted iron stile, five pixels across
        c[y, mid - 3:mid + 3] = (20, 12, 9, 255); c[y, mid - 2:mid + 1] = (74, 40, 20, 255); c[y, mid - 1] = (124, 70, 34, 255)
        if (y - top) % 7 == 3: c[y, mid - 4:mid + 4] = (20, 12, 9, 255); c[y, mid - 3:mid + 3] = (98, 56, 28, 255)   # a bar's end
    c[top - 1:top + 2, mid - 4:mid + 4] = (20, 12, 9, 255); c[top, mid - 3:mid + 3] = (110, 62, 30, 255)          # the top rail
    return over(c, near)

def smashed(L, R, D, base, end):
    """the doors torn off by a Behemoth: the posts only, the doors' wreck (a dark, flattened sliver of them) at their feet"""
    if end:
        far = cell(R[:, 40:64], base - depth_of(L, base)); near = cell(L[:, 0:24], base); c = np.zeros((H, W, 4), np.uint8); over(c, far)
    else:
        c = cell(np.maximum(L, R), base)
    ys, xs = np.nonzero(D[..., 3] > 0); wreck = D[ys.min():ys.max() + 1:3, xs.min():xs.max() + 1]
    wreck = dark(wreck, .7); w = cell(wreck, base); w = np.roll(w, 6 if end else 0, 1); over(c, w)
    if end: over(c, near)
    return c

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); g = fetch(o); f = squat(level(g)); L, R, D = parts(f); base = H - 4
    front = cell(f, base); end = end_on(L, R, D, base)
    cells = [front, dark(front), smashed(L, R, D, base, False), end, dark(end), smashed(L, R, D, base, True)]
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pack import quant
    quant(Image.fromarray(np.concatenate(cells, 1)), 120).save(os.path.join(o, 'weir.png'), optimize=True)   # the pieces keep to 160 colours
    json.dump({'cell': [W, H], 'base': base, 'frames': ['front', 'frontDark', 'frontSmashed', 'end', 'endDark', 'endSmashed']}, open(os.path.join(o, 'weir.json'), 'w'))
    print('weir: 6 cells of', W, 'x', H, 'base', base)
