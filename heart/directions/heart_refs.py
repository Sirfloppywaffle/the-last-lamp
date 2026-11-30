"""Hand references for PixelLab (the Abyss, step 10): python heart_refs.py <out>"""
import sys, os, math, random, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from heart_dirs import *

def plinth_dais(w=128):
    """an island of shattered glass over the void; on it a squat octagonal plinth of polished obsidian, seen from a little above (its top
    face and its front), a ring of violet inlay round its top where the lamp stands; small closed eyes set round the island's rim"""
    cv = Canvas(w, w); c = w / 2; yy, xx = grid(w, w); ang = np.arctan2(yy + .5 - c, xx + .5 - c); r = np.hypot(xx + .5 - c, (yy + .5 - c) * 1.25)
    isl = r < 54 + 3 * np.sin(ang * 9) + 2 * np.sin(ang * 23)
    i, d1, d2, ox, oy = vor(140, 14, wrap=False, w=T)
    big = np.kron(np.stack([d1, d2]), np.ones((1, 2, 2)))[:, :w, :w]
    tone = (np.sin(ang * 3) * .5 + .5) * .5
    cv.put(isl, '#140e1b'); cv.put(isl & (np.cos(ang + 2.3) > .2), '#1c1426'); cv.put(isl & (r > 48), '#0d0912')
    cv.put(isl & ((big[1] - big[0]) < 2), '#020103')
    p = np.pad(isl, 1); cv.put((~isl) & (p[:-2, 1:-1] | p[1:-1, :-2] | p[2:, 1:-1] | p[1:-1, 2:]), '#7a50b0')
    # the plinth: an octagon, top face centred where the lamp's foot falls, its front face below
    tcx, tcy = c, c + 12
    def octo(cx, cy, rx, ry):
        u = np.abs(xx + .5 - cx) / rx; v = np.abs(yy + .5 - cy) / ry
        return (u <= 1) & (v <= 1) & (u + v <= 1.45)
    front = np.zeros((w, w), bool)
    for dy in range(0, 12): front |= octo(tcx, tcy + dy, 30, 20)
    top = octo(tcx, tcy, 30, 20)
    cv.put(front & ~top, '#0b0810'); cv.put(front & ~top & (xx + .5 < tcx - 10), '#1a1424'); cv.put(front & ~top & (np.abs(xx + .5 - tcx) <= 10), '#120e1a')
    for k in (-1, 1):
        cv.put(front & ~top & (np.abs(xx + .5 - (tcx + k * 10)) < .6), '#2c2240')
    cv.put(top, '#1c1426'); cv.put(top & (xx + yy < tcx + tcy - 6), '#271c34'); cv.put(top & (np.abs((xx + .5 - tcx) + (yy + .5 - tcy) * 1.5 + 14) < 2), '#46366a')
    ring = octo(tcx, tcy, 22, 14) & ~octo(tcx, tcy, 19, 12); cv.put(ring, '#5a2a90'); cv.put(octo(tcx, tcy, 19, 12) & ~octo(tcx, tcy, 18, 11), '#2a1446')
    outline(cv, front, OUT)
    # small closed eyes round the island's rim
    for k, a in enumerate([-2.6, -1.7, -.6, .5, 2.4, 3.0]):
        ex, ey = c + math.cos(a) * 46, c + math.sin(a) * 37
        if abs(ex - tcx) < 32 and ey > tcy - 22 and ey < tcy + 34: continue
        u = (xx + .5 - ex) / 8; inu = np.abs(u) < 1
        lid = inu & (yy + .5 > ey - 4 * (1 - u * u)) & (yy + .5 < ey + 2 * (1 - u * u))
        cv.put(lid, '#3e284f'); cv.put(lid & (yy + .5 < ey - 1.5 * (1 - u * u)), '#563a6c')
        cv.put(inu & (np.abs(yy + .5 - (ey + 1 * (1 - u * u))) < .6) & (np.abs(u) < .9), '#030205'); outline(cv, lid, OUT)
    return cv.rgba

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True)
    sv = lambda a, n: Image.fromarray(a.astype(np.uint8)).save(os.path.join(o, n))
    sv(np.dstack([shatter(0), np.full((T, T), 255)]), 'ref_slab.png')
    sv(closed_eye(1)[0], 'ref_eye.png')
    sv(fissure(4)[0], 'ref_fissure.png')
    s = shards(8); sv(np.array(Image.fromarray(s).resize((64, 64), Image.NEAREST)), 'ref_shards.png')
    sv(plinth_dais(), 'ref_dais.png')
    e = broken_strip(True); big = np.zeros((32, 64, 4), np.uint8); big[:14] = e
    vd = void(); big[14:, :, :3] = vd[:18]; big[14:, :, 3] = 255; big[:14][big[:14, :, 3] == 0] = np.r_[C('#020104'), 255]
    sv(big, 'ref_edge.png')
    for n in ('ref_dais.png',):
        Image.open(os.path.join(o, n)).resize((512, 512), Image.NEAREST).save(os.path.join(o, 'big_' + n))
