"""The Abyssal Heart's floor and the Primordial (pixel stair step 10; Criss, 30 Nov 2026: direction 2, the Abyss, "go all out on it ...
use all of pixellabs tools for effects, design, animations", and the lamp no longer "hovering over an eye"):

  python tools/pixel/heart_floor.py <dir>

Fetches the PixelLab pieces (PL by job, VFX by export; no token needed) into <dir>/pl, then writes into <dir>: tiles.png (the Wang sheet,
key k at (k%4*64, k//4*64): the path is the abyss itself, a black void with a faint violet haze far below, the floor's broken glass edge
falling away into it; the floor is left clear for the slabs), atlas.png and heart.json (the rects for PIX_FLOOR.heart's at, PIX_AT's row,
and the colours the dark keeps on the Primordial), and prim.png (the Primordial's sheet, eight 256 px frames), each as a palette PNG.
The pieces:
  slab      PixelLab: eight squares of black obsidian glass shattered where it lies, violet deep in some cracks (two batches: the first
            had warm lamplight baked into every slab, which would repeat a square at a time, so the second asked for none)
  brkH/V    PixelLab: the floor's glass broken off along the void, jagged shards hanging over it with violet on the fresh breaks; laid
            along every side of the floor that meets the path, out over the void (edges.flip, a negative inset)
  eye       PixelLab: a closed eye in the glass, in its socket; eyeA its sheet (animate_image): it opens (pinned to an open eye made
            from the closed one), glances left and right, and shuts again (the game plays it back). The closed frame is laid in the
            floor; render() draws only the frames that move (pixAnim), and their light in the dark
  eyeC      PixelLab: three more closed eyes that never open
  fis/fisG  PixelLab: fissures, violet light deep in each; fisG the same light alone, which pulses in the dark (pixGlow)
  shard     PixelLab: blades of obsidian standing out of the floor (the painted Heart's third prop)
  dais      PixelLab: the lamp stands on a squat octagonal plinth of obsidian on an island of glass over the void, small closed eyes
            set round the island's rim (moved down so the plinth's top is the lamp's foot); daisG the violet ring round its top, glowing
  rift      PixelLab: a hole torn in the glass, a starry void through it
  twk, mote PixelLab VFX (vfx_workbench: twinkles, ember_rise, violet): stars twinkling far down in the void, and motes rising out of
            it, drawn over the path squares each frame and through the dark (pixAnim)
  aura_*    PixelLab VFX (orbit_motes round the Primordial's own sprite, violet): motes circling it, behind and in front (the painted
            Primordial wore a violet glow)
  prim.png  PixelLab: the Primordial redrawn (create_image_pro, 256 px, the Keeper Below's sheet as the style image and the painted
            Primordial as a labelled reference), then its idle (animate_image, eight frames); its great eye flared white in some frames,
            so every frame keeps frame 0's eye
PixelLab's floor calls were create_image_pro with the Cistern's four columns as the style image (outline, detail, shading) and a hand
drawing of each piece (tools/pixel's kit; the directions and their script are on claude/shots-heart) as a labelled reference.
"""
import sys, os, json, math, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nave_floor import geom, atlas, C, T, XX
from pack import quant

PL = {'slaba': ('c9886d85-d1db-4afb-a37b-e3c746d82adb', [3, 11, 15]),
      'slabb': ('d6b319cf-e72d-40ce-a9ce-5a1b8b24f834', [0, 4, 10, 13, 15]),
      'eye': ('88c523e4-67b2-4f0d-8bed-5f93d630ad52', [4, 1, 9, 14]),
      'eopen': ('5649cae4-d445-41fe-ae46-aa5623461005', list(range(9))),
      'elook': ('6d4f6f80-ae3b-418c-b89f-940226e6b214', list(range(1, 8))),
      'fis': ('307aea49-25ce-4c1c-b8b2-d392d1dae7ac', [0, 2, 6, 10, 12]),
      'shard': ('ff6dee64-2bcf-4320-b37f-a77c63c88994', [0, 2, 7, 12]),
      'dais': ('9382ce88-6df4-4293-8e59-6336f25d5378', [1]),
      'edge': ('6d84721d-6d3d-4cd4-a180-8c611b4b9121', [0, 3, 18, 20]),
      'void': ('ac4cdb49-668f-4680-b3f2-9a2a0a35000c', [0]),
      'rift': ('3aa594ab-0808-47fe-986b-44d9ad5af188', [0]),
      'prim': ('a08f406d-17f3-4e97-bc9b-57c6f4589554', list(range(8)))}
AURA = '041fe073-3361-45ad-a302-b0e431045e1b/primordial-motes-game.zip'
VFX = {'twk': 'c3847fd6-060d-4640-a4f1-9788942f5fdc/abyss-stars', 'mote': 'c46c98bd-4263-4055-a543-3ba005d9155f/abyss-motes'}

def fetch(o):
    import urllib.request
    os.makedirs(os.path.join(o, 'pl'), exist_ok=True)
    get = lambda u, f: os.path.exists(f) or open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'pixel-fetch'})).read())
    for k, (job, idx) in PL.items():
        for i in idx: get(f'https://api.pixellab.ai/mcp/images/{job}/download?index={i}', os.path.join(o, 'pl', f'{k}{i}.png'))
    get(f'https://api.pixellab.ai/mcp/pixel-tools/{AURA}', os.path.join(o, 'pl', 'aura.zip'))
    for k, p in VFX.items():
        for e in ('png', 'json'): get(f'https://api.pixellab.ai/mcp/pixel-tools/{p}.{e}', os.path.join(o, 'pl', f'{k}.{e}'))
def pl(o, k, i): return np.asarray(Image.open(os.path.join(o, 'pl', f'{k}{i}.png')).convert('RGBA')).copy()
def solid(a):
    """the style guide: no half-clear pixels"""
    a = a.copy(); a[..., 3] = np.where(a[..., 3] > 127, 255, 0); return a
def dim(a, k):
    out = solid(a); out[..., :3] = (out[..., :3] * k).astype(np.uint8); return out
def shift(a, dx, dy):
    out = np.zeros_like(a); H, W = a.shape[:2]
    out[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = a[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)]; return out
def unframe(a):
    """the generator drew a one-pixel light frame round its squares (it gridded the board): each edge pixel takes its inner neighbour's"""
    a = a.copy(); a[0] = a[1]; a[-1] = a[-2]; a[:, 0] = a[:, 1]; a[:, -1] = a[:, -2]; return a
def calm(a):
    """a slab's sheen held down: the generator lit a plate or two pale grey, which read as a loose square on the board"""
    a = a.copy(); v = a[..., :3].astype(float); l = v.mean(-1, keepdims=True); k = 1 - .5 * np.clip((l - 50) / 70, 0, 1)
    a[..., :3] = (v * k).astype(np.uint8); return a
def pad(a, H, oy):
    out = np.zeros((H, a.shape[1], 4), np.uint8); out[oy:oy + a.shape[0]] = a; return out
def glow_of(a, k=1.0):
    """the light in a piece: its bright violet pixels alone, brighter, and a dim ring round them"""
    r, g, b = [a[..., i].astype(int) for i in range(3)]
    m = (a[..., 3] > 0) & (b > 120) & (r > 70) & (b - g > 60)
    out = np.zeros_like(a); out[m, :3] = np.clip(a[m, :3].astype(int) * 1.4 * k + 30, 0, 255).astype(np.uint8); out[m, 3] = 255
    p = np.pad(m, 1); ring = (~m) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]); out[ring] = (74, 24, 128, 255)
    return out

# ---------------- the path: the abyss ----------------
def tiles(v):
    """the void as PixelLab drew it, darkened; the floor's rim along the path (a dark glass lip, violet lit on its edge), and below a
    floor edge the glass's broken face falling a few pixels into the dark"""
    vd = v[..., :3].astype(float) * .8; S = np.zeros((256, 256, 4), np.uint8)
    for k in range(16):
        g = geom(k); c = vd.copy()
        dy = g['wall']; c[dy < 1] = C('#6a40a0'); c[(dy >= 1) & (dy < 3)] = C('#1a1226'); c[(dy >= 3) & (dy < 5)] = C('#0c0814')
        im = np.zeros((T, T, 4)); lo = ~g['up']; im[lo, :3] = c[lo]; im[lo, 3] = 255
        e = g['dlow']; cope = g['up'] & (e < 3)
        im[cope, :3] = C('#1c1426'); im[cope & (e >= 1) & (e < 2), :3] = C('#3a2a52'); im[cope & (e < 1), :3] = C('#8a5cc8'); im[cope, 3] = 255
        S[k // 4 * 64:k // 4 * 64 + 64, k % 4 * 64:k % 4 * 64 + 64] = np.clip(im, 0, 255).astype(np.uint8)
    return S

def edge(a):
    """the broken edge: the last three rows of the generator's glass band (the rim) and the shards hanging below it, its 56 px stretched
    to the square's 64, then turned so the shards point up (the game lays a strip for the path above it and mirrors it for below)"""
    a = solid(a)[11:23, 4:60]; a = np.asarray(Image.fromarray(a).resize((64, a.shape[0]), Image.NEAREST))
    return np.ascontiguousarray(a[::-1])

def sheet(o, k):
    """a VFX export's frames, from its spritesheet and json"""
    im = np.asarray(Image.open(os.path.join(o, 'pl', f'{k}.png')).convert('RGBA')); js = json.load(open(os.path.join(o, 'pl', f'{k}.json')))
    return [solid(im[f['frame']['y']:f['frame']['y'] + f['frame']['h'], f['frame']['x']:f['frame']['x'] + f['frame']['w']]) for f in js['frames']]

def prim(o):
    """the Primordial's eight frames, each with frame 0's great eye (the generator flared it white in most)"""
    F = [solid(pl(o, 'prim', i)) for i in range(8)]; yy, xx = np.mgrid[0:256, 0:256]
    eye = np.hypot(xx - 128, yy - 127.5) < 29
    for f in F[1:]: f[eye] = F[0][eye]
    return F

SNAP = ['#08060a', '#0c0d1e', '#1e0d11', '#270e1f', '#191a34', '#3c0e1c', '#38173a', '#202529', '#361651', '#352121', '#421d34', '#591d2e', '#2b334c', '#37372e', '#6c1a2a', '#602152', '#393e41', '#54383a', '#523a31', '#5a347d', '#1d4d4b', '#6c4061', '#862e68', '#922a34', '#50534c', '#4d526a', '#6a5444', '#765557', '#8b4b57', '#c61620', '#66695d', '#846755', '#b64a4c', '#b04881', '#53784d', '#347a70', '#ba2ef0', '#917356', '#83826b', '#b96c69', '#9f7976', '#81867d', '#af7964', '#9e846c', '#b2997b', '#e98637', '#bf9968', '#69baa3', '#cda7a0', '#c2b096', '#caaf88', '#8ac77c', '#e5cf9f', '#ded3bb', '#f1d847', '#d0eae3']
def near(a, every=False):
    """the Primordial's pixels far from SNAP (style.py's FAR) moved to its nearest colour, the rest kept as they are. SNAP is the creatures'
    palette as it stood when this sheet was made, fixed here so the sheet comes out the same whatever art/palette.json holds later: the
    palette is learned from the art, and the art snapped to the palette, so reading the file would chase its own tail"""
    import style; Pr = np.array([style.unhex(h) for h in SNAP]); P = style.lab(Pr)
    a = a.copy(); m = a[..., 3] > 0; X = style.lab(a[m][:, :3]); D = np.sqrt(((X[:, None, :] - P[None]) ** 2).sum(-1))
    px = a[m][:, :3].copy(); far = D.min(1) > (-1 if every else style.FAR); px[far] = Pr[D.argmin(1)[far]]; a[m, :3] = px; return a
def aura(o):
    """the Primordial's aura (vfx_workbench: orbit_motes round its own sprite, violet, exported as a game pack): the motes behind it and
    those in front, each a sheet of 24 frames five to a row, and where each clip stands from the sprite's feet (manifest.json)"""
    import zipfile, io
    z = zipfile.ZipFile(os.path.join(o, 'pl', 'aura.zip')); m = json.loads(z.read('manifest.json')); out = {}
    for c in m['clips']:
        if c['name'] in ('behind', 'front'):
            im = solid(np.asarray(Image.open(io.BytesIO(z.read(c['sheets'][0]['file']))).convert('RGBA')))
            out[c['name']] = (im, {'w': c['frame']['w'], 'h': c['frame']['h'], 'x': c['offset']['x'], 'y': c['offset']['y'], 'cols': c['sheets'][0]['columns']})
    return out, m['frames'], m['fps']
def eyes_dark(A):
    """the colours the dark keeps on the Primordial: its eyes (the great violet one, the small green ones)"""
    px = A.reshape(-1, 4); px = px[px[:, 3] > 0][:, :3].astype(int); cs = np.unique(px, axis=0); keep = []
    for r, g, b in cs:
        if (b > 190 and r > 130 and g < 150) or (g > 110 and g >= r and g > b + 30): keep.append('%02x%02x%02x' % (r, g, b))
    return keep

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); fetch(o)
    S = tiles(unframe(pl(o, 'void', 0)))
    items = [('slab', dim(calm(unframe(pl(o, 'slaba', i))), .85)) for i in PL['slaba'][1]] + [('slab', dim(calm(unframe(pl(o, 'slabb', i))), .9)) for i in PL['slabb'][1]]
    items += [('brkH', edge(pl(o, 'edge', 0))), ('brkV', np.ascontiguousarray(np.transpose(edge(pl(o, 'edge', 0)), (1, 0, 2))))]
    E0 = solid(pl(o, 'eye', 4))
    items += [('eye', E0)] + [('eyeA', solid(pl(o, 'eopen', i))) for i in range(9)] + [('eyeA', solid(pl(o, 'elook', i))) for i in range(1, 8)]
    items += [('eyeC', solid(pl(o, 'eye', i))) for i in (1, 9, 14)]
    fs = [solid(pl(o, 'fis', i)) for i in PL['fis'][1]]; items += [('fis', f) for f in fs] + [('fisG', glow_of(f)) for f in fs]
    items += [('shard', solid(pl(o, 'shard', i))) for i in PL['shard'][1]]
    d = pad(solid(pl(o, 'dais', 1)), 192, 50); items += [('dais', d), ('daisG', glow_of(d, .8))]
    items += [('rift', solid(pl(o, 'rift', 0)))]
    items += [('twk', f) for f in sheet(o, 'twk')] + [('mote', f) for f in sheet(o, 'mote')]
    A, at = atlas(items)
    quant(Image.fromarray(S), 96).save(os.path.join(o, 'tiles.png'), optimize=True)
    quant(Image.fromarray(A), 256).save(os.path.join(o, 'atlas.png'), optimize=True)
    P = near(np.concatenate(prim(o), 1)); q = quant(Image.fromarray(P), 255); q.save(os.path.join(o, 'prim.png'), optimize=True)
    AU, n, fps = aura(o); auj = {'n': n, 'fps': fps}
    for k, (im, r) in AU.items(): quant(Image.fromarray(near(im, every=True)), 32).save(os.path.join(o, f'aura_{k}.png'), optimize=True); auj[k] = r
    json.dump({'aura': auj, 'at': at, 'wang': [[k % 4 * 64, k // 4 * 64] for k in range(16)], 'primEye': eyes_dark(np.asarray(q.convert('RGBA')))},
              open(os.path.join(o, 'heart.json'), 'w'))
    print('heart_floor:', {k: len(v) for k, v in at.items()}, 'atlas', A.shape[1], 'x', A.shape[0], 'prim', P.shape[1], 'x', P.shape[0])
