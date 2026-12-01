# tools/pixel

Tools for the pixel stair (`expansion/PIXEL_RUNBOOK.md`), kept so each step doesn't rebuild them. The Python needs numpy and Pillow. `shots.js` needs Playwright, as the tests do; run it from the repo. Work in a scratch folder: only the finished PNGs go into `index.html`, as data URIs (`pack.py uri`).

- `px.py`: the drawing kit. Masks (ellipse, capsule), dome shading from a mask's own distance field, banded onto a colour ramp, a selective outline, single pixels for details.
- `bones.py`: bone stamps on top of `px.py`: skulls from the front, 7 to 13 px wide; long bones at any angle; crossed bones. Each piece gets its own outline, so they pack tight into patterns.
- `ossuary_floor.py`: the Ossuary's floor (Criss's pick, 26 Nov 2026: Sedlec's chapel with borders). The set graded for contrast; the three-colour hex floor; pyramids of skulls; the borders of skulls and crossed bones along the aisles; the sunburst dais.
- `ossuary_props.py`: step 7's first props, drawn with `px.py` (skulls, bones, chalk circles, bone chips) or recoloured (6c's spare bones, the Cistern's dais and rift). The floor still uses its bone chips and recoloured rift.
- `floor.py`: a floor from one PixelLab Wang set. `fetch` gets the sheet and builds the `PIX_AT` row. `grade` moves the palette darker or warmer and paints out a feature that would repeat every square. `slabs` lays one slab a square under the sheet, for a set whose slab grid misses the board's squares.
- `nave_floor.py`: the Drowned Nave's floor (Criss's direction D, 28 Nov 2026): the checkered aisle's Wang sheet, slate slabs, hymnals and weed by hand; the weathered piers, the pews, the rose window and the shattered stained glass from PixelLab (the glass brightened, `bright()`), fetched by job and cleaned (`pier()`: one foot for all, the top faded into the dark); the Cistern's rift recoloured. `python tools/pixel/nave_floor.py $W cistern-atlas.png` (the atlas from `pack.py extract index.html props.cistern`) writes `tiles.png`, `atlas.png` and `nave.json` (the `at` rects and `PIX_AT` row) as they are in `index.html`.
- `throat_floor.py`: the Throat's floor (Criss's direction 1, the Gullet, with the Ribcage's ribs turned to fangs, 29 Nov 2026): the gullet's Wang sheet, the veins and their glow, the teeth along the gullet's lips, mucus and loose teeth by hand; the pads of flesh, the great fangs, the mouth the lamp stands in, the wound of a rift, clusters of teeth and polyps from PixelLab, fetched by job and cleaned (`slab()`: the corners' white background filled and the pad darkened; `fang()`: one foot for all). `python tools/pixel/throat_floor.py $W` writes `tiles.png`, `atlas.png` and `throat.json` as they are in `index.html`.
- `heart_floor.py`: the Abyssal Heart's floor and the Primordial (Criss's direction 2, the Abyss, 30 Nov 2026: "go all out"), every piece from PixelLab, fetched by job and cleaned: shattered obsidian slabs (the generator's one-pixel frame taken off, their sheen held down), the void the path is, the glass broken off along it, eyes that open (`animate_image`, pinned to an open eye), fissures and their glow, shards, the lamp's plinth on an island of glass and its glowing ring, a torn rift; the void's stars and motes and the Primordial's aura from `vfx_workbench`; the Primordial at 256 px and its idle. The Primordial's off-palette pixels move to `SNAP`, the creatures' palette fixed in the script, so its sheet and `art/palette.json` stay each other's fixed point. `python tools/pixel/heart_floor.py $W` writes `tiles.png`, `atlas.png`, `prim.png`, `aura_*.png` and `heart.json` as they are in `index.html`.
- `rift_floor.py`: each floor's rift alive (step 11, Criss's direction A, the wound): its own rift cut from its atlas in `index.html`, moved so its hole is centred, split into rim and hole, the hole churning under the rim in colours from the floor's palette (and a red churn alone for a rift a Herald or a boss is coming out of), with the burst when something climbs out (a `vfx_workbench` puff, recoloured by tone). `python tools/pixel/rift_floor.py $W` writes `rift_<deco>.png`, `red_<deco>.png` and `rift.json` (each floor's `riftW`).
- `style.py`: the style check (`docs/STYLE.md`). `audit` checks every piece of stair art in `index.html` against its palette (`npm run check` runs it); `check` a new PNG against a set, with `--snap` to move its colours onto the palette; `palette --set <set>` relearns one set of `art/palette.json` from its approved art, keeping the others (`palette` alone relearns all; the same art always gives the same file).
- `pack.py`: `extract` takes an image out of `PIX_SRC`, `sheet` and `atlas` make palette PNGs and the atlas's rects for `PIX_FLOOR`, and `uri` makes the data URI.
- `shots.js`: candidate art laid by the game itself on each of a floor's maps, lit and in the dark, with wards and creatures. Use it for the contact sheets, before anything goes into `index.html`.

Step 7's floor, start to finish (each step reproduces what is in `index.html` exactly):

```bash
python3 tools/pixel/floor.py fetch cd2895e0-dfa2-4c17-b82f-76e3f47c54e8 $W
python3 tools/pixel/floor.py slabs $W --src sheet.png --roll -30,-41 --bands N=2,S=1,W=8,E=2
python3 tools/pixel/ossuary_floor.py $W
python3 tools/pixel/pack.py extract index.html props.cistern $W/cistern-atlas.png
python3 tools/pixel/ossuary_props.py $W --cistern-atlas $W/cistern-atlas.png
python3 tools/pixel/pack.py sheet $W/tiles.png $W/tiles_q.png
python3 tools/pixel/pack.py atlas $W/spec.json $W/pk
node tools/pixel/shots.js $W/shots $W/cand.json
```

`$W` is a scratch folder. `slabs` is run only for its cut: which pixels of the set the walls keep. The atlas's `spec.json` lists, in this order: `hex0.png` to `hex7.png` as `slab`, `pyr0.png` to `pyr2.png` as `col`, `friezeH.png`, `friezeV.png`, `dais.png`, `o_rift_r.png` as `rift`, and `o_chips_a.png` and `o_chips_b.png` as `chips`. `cand.json` is described at the top of `shots.js`. The first round's props used 6c's spare bones (`bones22.png`, `bones9.png`), which are on the orphan branch `claude/shots-cistern-detail`; pass them with `--spare`.
