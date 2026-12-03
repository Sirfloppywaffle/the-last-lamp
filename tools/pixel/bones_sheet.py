"""The Knucklebones table in pixel art (pixel stair, before step 13; Criss, 2 Dec 2026: "A but with the scenery of C. Also make sure the dice
is still easily readable to the player. And if we could make the Hooded Thing look even more" decrepit "and ominous"; then figure 3 of four):

  python tools/pixel/bones_sheet.py <dir>

Fetches PixelLab's pieces (by job; no token needed) into <dir>/pl and writes <dir>/bones.png (PIX_SRC.descents.bones, a palette PNG) and
bones.json (the rects for DSC_PX.bones). The pieces are PixelLab's, the many-armed look (SCENE) as the style image:
  room     the catacomb and the slab, 288 by 222: thirty-two rows of dark wall laid over its top (the figure is taller than the wall it
           was drawn with), its bottom row of skulls cut; the six columns carved into the slab here, where the game sets its bones
  fig      the Hooded Thing, and the same a breath lower; its body cut at the table's edge, so only its hands lie on the slab
The dice are not here: the game draws each as a real cube, as it stands or tumbles (bonesCube() in src/game.html; Criss, 2 Dec 2026: "I want
the dice to actually be cubes and not that flat one").
Every piece is brought to 160 colours, in lots.
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import quant
from nave_floor import atlas
from ossuary_pl import solid, lum
from binding_sheet import fewer3

SCENE = ('09ea73ec-bd2d-4fc6-87b3-58b172f18aa9', 3)   # the many-armed look, whose room Criss wanted
PL = {'room': ('67f1036c-1805-4c17-950d-7d10c833478c', 0), 'fig': ('b4f7cad3-bcca-48ce-a923-db491cd34117', 2)}

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda url, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'pixel-fetch'})).read())
    for j, i in PL.values(): get(f'https://api.pixellab.ai/mcp/images/{j}/download?index={i}', os.path.join(o, 'pl', f'{j[:8]}_{i}.png'))
def img(o, k): j, i = PL[k]; return np.asarray(Image.open(os.path.join(o, 'pl', f'{j[:8]}_{i}.png')).convert('RGBA')).copy()

TOP, W, H = 32, 288, 222            # rows of wall added above the room; the sheet's room
CX, MID, GAP, PITCH, COL = 144, 160, 6, 14.5, 34   # the boards: the middle, half the gap between them, a row, a column (DSC_PX.bones)
def room(o):
    a = img(o, 'room')[..., :3].astype(float); r = np.zeros((H, W, 3))
    r[TOP:] = a[:H - TOP]
    up = a[:TOP][::-1]; r[:TOP] = up * np.linspace(0, .5, TOP)[:, None, None]; r[TOP:TOP + 40] *= np.linspace(.5, 1, 40)[:, None, None]
    """the columns, carved: a hollow with its top and left edge in shadow and its bottom and right edge catching the light"""
    for c in (-1, 0, 1):
        for s in (0, 1):
            x0, x1 = CX + c * COL - 13, CX + c * COL + 13
            y0, y1 = (int(MID - GAP - 3 * PITCH), MID - GAP + 1) if s else (MID + GAP - 1, int(MID + GAP + 3 * PITCH) + 1)
            r[y0:y1, x0:x1] *= .52; r[y0, x0:x1] *= .5; r[y0:y1, x0] *= .5; r[y1 - 1, x0:x1] *= 2.3; r[y0:y1, x1 - 1] *= 2.1
            for q in (1, 2): r[int(y0 + 1 + q * PITCH), x0 + 2:x1 - 2] *= .8
    return np.dstack([np.clip(r, 0, 255), np.full((H, W), 255)]).astype(np.uint8)

def fig(o):
    a = solid(img(o, 'fig')); a[111:, 40:118] = 0
    b = a.copy(); b[1:96] = a[:95]; b[0] = 0
    return [a, b]

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    items = [('room', room(o))] + [('fig', a) for a in fig(o)]
    A, at = atlas(items, 512)
    A = fewer3(A, [(at['room'], 92), (at['fig'], 56)])
    quant(Image.fromarray(A), 255).save(os.path.join(o, 'bones.png'), optimize=True)
    json.dump({'at': at}, open(os.path.join(o, 'bones.json'), 'w'), separators=(',', ':'))
    print('bones_sheet:', {k: len(v) for k, v in at.items()}, 'sheet', A.shape[1], 'x', A.shape[0])
