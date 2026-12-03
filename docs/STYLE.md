# The Last Lamp: pixel art style guide

The rules every new piece of pixel art keeps, so the stair and the town look like one game. **Read this before making art** for the pixel stair (`expansion/PIXEL_RUNBOOK.md`) or for Saltmouth (`expansion/ART_UPGRADE.md`). Those runbooks say *what* to make step by step; this file says *how it must look*. Where a runbook's step is more specific, the step wins.

Every rule marked **(checked)** is enforced by `tools/pixel/style.py`, which `npm run check` runs on every PR (§7).

---

## 1. The look in one breath

A drowned stair under a dying town, seen from a **low top-down** angle, lit by **one warm lamp** in the dark. Salt, rot, rust, tallow, bone and black water. **Eerie, never cute.** The creatures are Lovecraftian: wrong shapes, too many eyes, wet light.

- **Dark first.** Most of the screen is near-black, and light is what you spend. A floor's average brightness sits around 0.15 to 0.2 out of 1 (checked: 0.40 at most). Creatures are brighter, about 0.25 to 0.47, so you can read them (checked: 0.55 at most).
- **Muted, with one or two loud colours.** Colour is mostly greyed. The few saturated pixels are lamplight (amber to cream), eyes and lures (cyan, gold, red), and violet for anything from below.
- **Warm against cold.** The lamp and fire are warm. Water, stone and the dark are cold: each floor's own hue (§3).

## 2. Pixels

- **Whole pixels only.** No anti-aliasing, no soft brushes, no smooth gradients. A gradient is banded: 3 to 5 flat steps.
- **Every pixel is there or not.** No half-transparent pixels on a sprite's edge (checked). Glow, light and darkness are the game's job: it draws them, not the sprite. The exceptions are pieces that lie on the path see-through on purpose (the Salt Circle, the Hook Trap, Haul Away's tangle); they're named in `style.py` (`TRANSLUCENT`).
- **Light from the top left.** Highlights go top-left and the core shadow bottom-right (`px.py`'s light, `(-1, -1.3, 1.5)`). The lamp's light on the board is drawn by the game, so don't paint a second light source into a sprite.
- **Outline: selective, one pixel, darker than the fill.** It's darker on the shadow side and may drop out where a lit edge meets the light. Never pure black: use the set's darkest colour (bone, for example, uses `#120d09`, with `#2c2219` on the lit edges).
- **Shading: a dome, banded onto a ramp.** 4 or 5 tones from dark to light per material (bone: `#4e4232 #7d6d55 #a8977a #cdbd9d #ece0c3`). `px.py` does this from a mask.
- **Colours per piece:** a creature sheet uses about 100, a ward 10 to 40, a floor's tileset 13 to 130 (checked: 160 at most).

## 3. Palettes

There are **two palette systems**, one for each half of the game.

**Saltmouth (the town) is locked to `PX`.** It's in `src/js/town/kits.js`: about 30 colours named by letters, with each Keeper's own colours on uppercase letters. Town art is stored as rows of those letters, so it can't leave the palette, and `loops.test.js` checks every letter. A new letter needs a reason in its PR; only `z` is free. Every PixelLab call for the town passes `PX` as hex.

**The stair has a palette per set, in `art/palette.json`** (swatches: `art/palette.png`). Each set's palette is learned from the art Criss has approved (§7):

| Set | What it covers | Colours |
|---|---|---|
| `floor:cistern` | the Cistern's tiles and props: teal water, wet slate | 24 |
| `floor:ossuary` | the Ossuary: bone, umber, chalk | 24 |
| `floor:nave` | the Drowned Nave: cold blue stone, stained glass | 24 |
| `floor:throat` | the Throat: wet red flesh, ivory teeth (learned from step 9's art; the other sets as they were) | 24 |
| `floor:heart` | the Abyssal Heart: black glass, a starry void, violet light (learned from step 10's art) | 24 |
| `creatures` | every creature, Herald, horror and boss sheet (learned again in step 10, with the Primordial); a floor's rift sheet (`PIX_SRC.rifts`, step 11) is checked against its floor's set instead; a creature's effects (`PIX_SRC.fx`, the Primordial's aura) are checked against it but are light: no brightness limit, and left out when it is learned | 56 |
| `pieces` | the kit lamps, wards and board marks | 80 |

- **Each floor owns one hue** (`FLOORS[].hue`: Cistern 188, Ossuary 36, Nave 205, Throat 358, Heart 275). Its stone and water lean that way. Lamplight, bone and the near-blacks are shared by every floor.
- **A new floor starts from its proposed palette.** Pass it to PixelLab with the prompt. When Criss approves the floor's art, run `style.py palette --set floor:<key>` in its PR, and that set is learned from the real art and loses "proposed"; every other set stays as it is.
- **Creatures share one palette on every floor,** so they read the same wherever they walk.

## 4. Sizes and the grid

| What | Size | Notes |
|---|---|---|
| Stair floor tile | one board square; tilesets cut at 32 px a Wang tile and laid at the floor's `ts` | `PIX_FLOOR`, `PIX_AT` |
| Creature | 64 × 64 a frame; big ones (Choirmaster, Keeper Below, Behemoth, the Primordial) 128 × 128 | sheets of 8 to 16 frames in a row |
| Kit lamp, ward | 32 × 48 or 48 × 48 | its foot on the tile's centre, as the paint was |
| UI icon | 32 × 32 or 48 × 48, frames in a row | CSS `.ui-ic-*` |
| Town tile, figure | 16 px a tile; figures about 16 × 24 to 28 | `ART_UPGRADE.md` §2 |

Draw at the real size; the game scales by whole numbers only. A piece larger than the thing it replaces is fine to draw, but the game's numbers (reach, hit box, speed) never change for art (`PIXEL_RUNBOOK.md` §2 rule 1).

## 5. Motion

- **Animate what's alive.** Creatures blink, look about, chomp, scuttle; wards move when they act. A sheet is 8 frames (`animate_image`), played forwards, or forwards and back (`seq`) if it doesn't loop.
- **The body holds still between frames.** Take only what moves from each frame, and keep one frame's body (`PIXEL_RUNBOOK.md` §3, "stable bodies").
- **Every motion has a still,** frame 0, for Lite and Reduce Motion (rule 18), and nothing allocates per frame (rule 17).
- **The dark keeps the eyes.** A creature in the dark shows only its eye pixels (`ART_PX[...].eye`). Pick them by looking at the creature in the dark.

## 6. Making a piece

Three ways. Use whichever fits, and check the result the same way.

1. **PixelLab** (`mcp__pixellab__*`). The runbook's settings:
   - `create_image_pixflux` with `view: "low top-down"`, `outline: "selective outline"`, `shading: "detailed shading"`, `detail: "highly detailed"`, and `no_background: true`.
   - End every prompt with **"dark muted palette, eerie, lit by warm lamplight"**.
   - Pass the set's palette.
   - Look at every frame of an animation: the generator sometimes turns the subject into something else.
2. **By hand with `tools/pixel/`**: `px.py` (masks, dome shading, outlines) and `bones.py` (skulls and bones). Free, and exact.
3. **Blender** (`tools/blender/`, #191): model, light and render headless, then `blender_pixels.py` brings it down to a sprite in the palette. Good for anything made of many repeated parts (the Ossuary's skull pyramids).

Then:

```bash
python tools/pixel/style.py check piece.png --set floor:throat                    # does it keep to the style?
python tools/pixel/style.py check piece.png --set floor:throat --snap fixed.png   # move every colour onto the palette
```

`--snap` usually rescues a PixelLab piece that drifted: it moves each colour to the nearest one in the palette and makes the alpha whole. **Look at the snapped piece before using it:** a piece far from the palette can lose detail when snapped, and then it needs a new generation, not a snap.

## 7. The check (`tools/pixel/style.py`)

```bash
python tools/pixel/style.py audit          # every piece of stair art in src/art/ against its set (npm run check runs this)
python tools/pixel/style.py check a.png --set creatures
python tools/pixel/style.py palette --set floor:heart   # relearn one set from its approved art; the others stay as they are
python tools/pixel/style.py palette        # relearn every set (the same art always gives the same file)
```

(`python3` on Linux and macOS.)

What it checks, per piece:

| Rule | Floors | Creatures | Pieces |
|---|---|---|---|
| Pixels far from every palette colour (colour difference over 12) | 5% at most | 5% | 8% |
| Mean brightness | 0.40 at most | 0.55 | 0.85 (bone and flame are bright) |
| Half-transparent pixels | 8% at most | 2% | 2% (path pieces exempt) |
| Colours | 160 at most | 160 | 160 |

**How the limits were set:** every piece Criss has approved passes, and things that don't belong fail clearly:
- a bright cartoon-green blob: 100% off-palette;
- the Ossuary's bone props checked as Throat art: 12%;
- a creature checked as a floor: 82%;
- Saltmouth's town palette checked as a stair piece: 23%;
- the Watcher recoloured garishly: 80%, and too bright.

**Relearning:** run `palette --set <set>` only after Criss approves new art for that set, and commit `art/palette.json` and `art/palette.png` with that art. Each piece's pixels are sampled from its own seed, so the same art always gives the same file and new art moves only its own set (until 29 Nov 2026 one random stream fed every piece, so adding the Throat's tiles moved every set and failed the Bellringer's lamp). The file is reviewed like code: a palette that drifts to fit bad art defeats the check.

## 8. Before a PR

- [ ] It reads at game size on a folded Fold (the `fold-app` shots), in the light and in the dark.
- [ ] `style.py check` passes for its set, or the PR says why not.
- [ ] Two or three candidates shown to Criss, not twenty (`PIXEL_RUNBOOK.md` §3).
- [ ] Animated pieces have a still frame; nothing changed how anything plays.
- [ ] The PR says how many kilobytes the art adds, and how many PixelLab generations it used.
