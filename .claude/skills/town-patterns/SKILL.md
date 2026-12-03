---
name: town-patterns
description: How to add things to Saltmouth (the town in src/js/town/) as the code stands after Expansion 4 step 9 (Keepers who walk, lore chalk, the cellar's tide), map expansion M3 (fog, the outer dark, the ground's Wang edges), M2 (plots and the dock) and M1 (two shelves), Expansion 4 step 8 (the Hearth Beacon), step 7 (the village), step 6 (the Peddler) and art passes A2 and A3a - new pixel art (runbook §3), loops that animate, light and dark indoors and trophies, turning pieces, a tappable thing, the #townAct offer, keeping a tile clear, new ll-town and run fields, town tips, the Lodge's scene switch, its rooms and its catalogue (sets, wall mounts, small things, dyes), test hooks and the devices test. Use when building or changing anything in the town.
---

# Adding to Saltmouth

Background: runbook §3 (the step 2 code) and the Saltmouth row of the code map, `docs/CODEMAP.md` (every name since). Rules: runbook §2. The code wins over all of these; search `src/` for each name below before trusting it.

## Something tappable (a person, a door, a stone)

- [ ] **The tap:** a branch in `townTapTile(tx,ty)`, before the plain walk at the end. Already standing in front (`Math.hypot` < ~1.5)? Act at once. Otherwise set `TWN.goal` and `TWN.path=townPathTo(<tile in front>)`, set the marker (`TWN.mark`, `mx`, `my`) from the path's last point, and clear the goal if there is no path. The workshop, shrine and pool branches are the models.
- [ ] **The goal:** a string for one-of-a-kind things (`'frame'`, `'lodge'`), an object keyed by kind for many (`{shrine:k}`, `{pool:i}`, `{workshop:id}`).
- [ ] **Arrival:** a line at the end of `townStep(dt)`, beside the others: `if(TWN.goal&&TWN.goal.<kind>&&!TWN.path&&!R){…; TWN.goal=null; if(<still close>)<act>;}`.

## The `#townAct` offer

- [ ] `townNearAct()` returns your thing when it is nearest (add a distance test beside the others). Return a **stable** value (a string, or an object made once and kept in a table, like `POOL_ACT[i]`): `townStep()` compares it with `!==` every frame, and a fresh object would rewrite the button every frame.
- [ ] `townActLabel(n)`: the button's text for it.
- [ ] The `$('#townAct').addEventListener('click',…)` chain: what the button does. On `click` (rule 5).

## Keeping a tile clear

- [ ] Push the tile in front of the new door or station onto `TOWN_KEEP` (the `TOWN_KEEP.push` lines after it are per step). `townCanPlace()` then refuses a piece there or one that walls it off (`townReaches()`), and `townFix()` takes up and pays back any saved piece that does.
- [ ] Turning earth into building tiles in `TOWN_MAP`? Keep each row 36 long; `townFix()` already pays back what stood there.
- [ ] **The map since M1** (map expansion): 36 by 36, two shelves joined by two stairs (`TOWN_STAIRS`, foot and head kept clear). Read places from their tables (`TOWN_HOUSES`, `TOWN_WORKSHOPS`, `TOWN_SOULS`, `TOWN_SHRINES`, `HEARTH`, `LODGE_OUT`, `TOWN_FRAME_AT`, `TOWN_SPAWN`), never from numbers. A plot (`TOWN_PLOTS`) is `x` tiles, solid while shut. A change to where things stand in an old town is a migration in `townFix()` (`townV2()` is the model: move by an offset, Storage for what no longer fits, `townData().grew` for the card). In tests, `__t.at(x, y)` is a tile of the old 24 by 24 square.

## Saved state

- [ ] **`ll-town` fields:** a default in `townFix()`, validated from whatever is stored (a `…Fix()` helper per field, like `shrinesFix`, `lodgeFix`). Never rename or remove a field (rule 15). Read and write only through `townData()`/`townSave()` (rule 24). Add it to the storage keys in `docs/CODEMAP.md`.
- [ ] **`run` fields:** a default for an old save in `resumeFrom()` (like `run.haul=haulFix(run.haul)`), or make every reader treat a missing field as the default (like `run.chore2`, `run.candleSeen`).
- [ ] **Per-visit state** goes on `TWN` and is reset in `townOpen()` (and in `lodgeEnter()`/`lodgeLeave()` if it is per scene). Never saved.

## Teaching it

- [ ] `TIPS.<key>={where:'town',when:()=>false,title,text}`.
- [ ] Show it once: either add `tipFresh('<key>')?'<key>'` to the chain in `townShowTip()`, or, for a tip about a thing you just opened, set `TWN.tipFor='<key>'; townShowTip();` (as `lodgeShelf()` and the pools do).

## The Lodge (step 9): the second scene

- [ ] `TWN.inside` is true inside. `townSolid()` asks `lodgeSolid()` there and `townSolidOut()` outside; use `townSolidOut` when you mean the square whatever the scene (`townFix()` does).
- [ ] `townTapTile()` hands over to `lodgeTapTile()`; `townNearAct()` returns only `'door'` or `'shelf'` inside; `townDraw()` draws `lodgeArt()` (rebuilt when its signature changes) with no rain.
- [ ] `lodgeEnter()`/`lodgeLeave()` reset the walk, the camera and `TWN.tipFor`; anything new per scene resets there too. `TWN.crowd` is empty inside.
- [ ] Room furniture: `LODGE_ITEMS`; kept clear: each room's `LODGE_ROOMS[m].keep` (the main room's is `LODGE_KEEP`); placing: `lodgeCanPlace()`/`lodgePlace()`.
- [ ] **Rooms (Expansion 4, step 3):** the Lodge is three rooms of 10×10, `LODGE_ROOMS` (main, cellar, attic). Inside, `lodgeCur()` is the room you stand in (`TWN.room`) and `lodgeRoom(T,m)` what is kept of one: never read `T.lodge.furn`/`.floor`/`.wall` directly, or you get the main room wherever you are. Anything checking the room's map passes the room when it runs outside a visit (`lodgeCh(x,y,m)`, `lodgeKeepOK(pieces,m)`, as `lodgeRoomFix()` does). A new way between rooms is a letter in the map, in `LODGE_SOLID` and in `LODGE_WAYS`, with its `at` tile in that room's `keep`. Anything new per room goes in `LODGE_ROOMS` and `lodgeArt()` (its signature names the room); `lodgeGo()` resets the visit as `lodgeEnter()` does.

## Build mode (Expansion 4, step 1): lift, storage, undo, Grid / Free

- [ ] A new kind of piece goes in `TOWN_DECOS` (square) or `LODGE_ITEMS` (`k:'furn'`, the Lodge); the `bld…` functions serve both scenes through `bldTab()`/`bldList()`/`bldSync()`/`bldFits()`. Give it `snap:true` if it must keep to the tiles (painted into the ground, or joined to its neighbours).
- [ ] A piece may carry `x, y` (art pixels, Free) beside `c, r`; always read its footprint with `pieceRect(d,I)`, never `d.c*16`. `c, r` are the tiles it blocks, so walking and `TOWN_KEEP` checks stay on tiles.
- [ ] Anything that draws or blocks pieces skips `BLD_SKIP` (the piece held). A new deed the player can take back calls `bldDid({a:…})` and gets a branch in `bldUndo()`.
- [ ] New saved fields on a piece survive Store (`bldStow()` builds the stored entry) and `storeFix()`.

## Turning, and new art (Expansion 4, step 2)

- [ ] **New art:** `expansion/EXPANSION4_RUNBOOK.md` §3. PixelLab (`get_object` for a piece Criss made), then `tools/png2rows.py` to rows, every colour on a `PX` letter (a new letter only if none is close, said in the PR), drawn with `tRows()`; 16 px wide a tile, up to 24 on a diagonal, standing on its tile and rising above it. Check it in the shots.
- [ ] A new piece declares `faces` (1, 2, 4 or 8) and, if its diagonals are drawn and cover other tiles than its straight footprint, `diag` (its tiles facing SW). Its painter takes the drawn facing `s` (`lodgeFurnDraw(id,s)`); mirrors come from `faceSrc()`.
- [ ] Read a footprint with `pieceFoot(I,d.f)` / `pieceRect(d,I)` / `decoTiles(id,c,r,f)`, never `I.w`: a piece on its side swaps w and h. Anything that places, checks or draws a piece passes its `f`.
- [ ] A new field on a piece rides along with `f`: in `bldStow()`, `storeFix()`, `bldPlaceStored()` and `townFix()`/`lodgeFix()`.

## The catalogue (Expansion 4, step 4)

- [ ] **A new Lodge piece** is a row in `LODGE_ITEMS` with a `set` (a key of `LODGE_SETS`), `cost` (the four materials only), `faces`, `dyes` (2 to 4 colourways in all, so 1 to 3 keys of `LODGE_DYES`), and its rows in `LODGE_ROWS` (from PixelLab, `tools/png2rows.py --outline <the piece's darkest letter>`, §3). Floor pieces need `w`/`h` and the rows of every facing `faces` says is drawn: just 0 for `faces: 1`, 0 and 2 for `faces: 2`, 0, 2 and 4 for `faces: 4`, and 0 to 7 for `faces: 8` (a facing with no rows silently shows facing 0). `glow: 'letters'` for what burns (and `light: r`).
- [ ] **A wall mount** is `mount:true, h:2`: wall tiles, `r` 0, never solid. Each room's `hang` list in `LODGE_ROOMS` holds the wall ranges already taken (`[from, to, what]`); a mount may not overlap one. A new fixed fixture on a back wall (a lamp, a door) adds its range there.
- [ ] **A surface** is `top: n` plus `LODGE_TOPS[id][facing]` (the two ends of its lane in the art's canvas, for each drawn facing). **A small thing** is `small:true`; it is never in `furn` itself, only in its host's `on`. Cost, dye and storage of a piece all go through `lodgeCostOf(d)`; never `I.cost` for a piece that exists.
- [ ] **A new dye** is a swap in `LODGE_DYES` (letters to letters); a piece lists the keys it takes.
- [ ] **A new set** is a row in `LODGE_SETS` (`rep` is the piece its chip shows; no `open` means a blueprint in `ll-town.blueprints`, which step 6's Peddler sells). The tray, the locked chips and "Ask the Peddler" follow from it; the tests check each set has a floor piece, a wall mount and a small thing.
- [ ] Anything that reads or writes a Lodge piece keeps `dye` and `on` with it (`bldStow()`, `bldPlaceStored()`, `storeFix()`, `lodgeRoomFix()`).

## Things that move (art pass A1)

- [ ] **Frames, never live drawing:** a loop is a few canvases made once (from rows: `fireFrames()`, `tPts()` for sparse moving pixels), and `townDraw()` picks one by the clock: a prop with `fr` (and `ph`; `wk` steps it at the water's pace), a glow with `fl`. Frame 0 is the still, and Lite and Reduce Motion show only it.
- [ ] **A new Lodge piece that burns** (`glow` and `light`, neither `steady` nor `col`) needs a `LODGE_FIRE` row: frames of its flame's zone in its own rows, facing 0, the first exactly its rows (`loops.test.js` checks both). Its light follows the frame through `fk`.
- [ ] Anything new that animates draws nothing per frame it could cache (rule 17) and has its still.

## Light and dark indoors, and trophies (Expansion 4, step 5)

- [ ] **A new light** in the Lodge is a `LODGE_ITEMS` row with `light` and `glow` (and a `LODGE_FIRE` row if it burns). `lodgeArt()` gives it its weight `w` (radius over 36; `col:'cold'` half), so the room's dark (`A.dark`, between the room's `night` and `dim`) follows; it can be put out (`out`) with a tap outside Build, and its glow letters turn to soot through `LODGE_SNUFF` (add a letter there if yours is new). A fixed light of a room (like the window) is a light with `w:0` and its floor point `fx, fy`.
- [ ] **Shadows** come from `lodgeShade()`, once per room signature: every floor piece that is not flat or a mount throws one from each light. Anything new that changes how the room looks belongs in `lodgeArt()`'s `sig`, or the shadows go stale.
- [ ] **Something tappable in a room** (outside Build) goes in `lodgeArt()`'s `acts` (`act(n, tiles…, hit box…, base)`), with a stable offer `n` (`lact:true`; `lodgeActOf()` keeps one per piece); `lodgeActLabel()` names it and `lodgeActOn()` does it. `townNearAct()` and `lodgeTapTile()` already read `acts`.
- [ ] **A piece of one of a kind** (Expansion 5, step 1: the Grimoire and the Keeper's Ledger) is `one: true` on its `LODGE_ITEMS` row: never on the tray, never salvaged or taken up, one only, its ring always reachable, its lines named by `oneName()`. It needs an `…Ensure()` in `townFix()` (and where the Lodge is restored) to stand it somewhere or put it in Storage; `ledgerEnsure()` is the model. A test that expects the main room to hold only the Grimoire must now allow for the Ledger beside it.
- [ ] **A Ledger feat** (Expansion 5) is a `LEDGER_FEATS` row (`id` never renamed: `ll-town.ledger.done` keeps it); a run feat reads the run handed to `test(r)`, set where the game notices the moment, and a lifetime one reads `ll-meta`, `ll-town`, `ll-codex`.
- [ ] **A new trophy** is a `LODGE_ITEMS` row with `k:'trophy'`, `set:'trophy'`, `cost:{}`, `faces:1`, its rows, and one of: `foe` (the `FOES` key whose death earns it in `killFoe()`; a Herald's never on a replay, its banner held to the wave's break), `deed` with a call to `trophyEarn(id)` where the deed is done on the stair, or `feat` (a `LEDGER_FEATS` id: given by `ledgerClaim()` through `trophyGrant()` when that feat is claimed, Expansion 5, step 3); a line in `TROPHY_TEXT`. An old town gets a new trophy only from what it can prove (`trophySeed()`, `trophyLedger()`). Anything that asks "is this furniture?" asks `lodgePiece(I)`, never `I.k==='furn'`.

## A Keeper drawn whole (art pass A2)

- [ ] **A figure from PixelLab** is a `TOWN_FIG` entry: `walk` and `idle`, each `{d, u, r}` lists of frames (rows up to 16 by 24, stood on the bottom row; `l` is `r` mirrored), on the Keeper's own letters: `png2rows.py --kit <name> --frames N --width 16 --height 24` on a strip (runbook §3). `townSprites()` puts them on `TOWN_SPR[k][f].walk`/`.idle` and keeps the three steps (`[idle0, walk1, walk(1+n/2)]`), so `town.test.js` counts 12 frames a figure: 96 for the eight there are; `townFigPick()` is the only place that chooses one.
- [ ] **What glows** is the Keeper's `em` letters, drawn again after the dark. Mark only the thing that burns with them: gold elsewhere goes on a letter of the Keeper's own that does not glow (Ambrose's buckle is `Y`).
- [ ] PixelLab's template walk and idle redraw the head every frame; a pixel's wobble reads as the face swelling. Lock the head rows to the standing frame in every frame of a facing (`figure.test.js` checks it).
- [ ] PixelLab's template walk and idle drop what the figure holds: lay it back from the still in every frame and check the contact sheet (`figure.test.js` saves `figure-compare.png`). Give a thin tool a dark ring before converting, or `--kit`'s edge rule turns a 1 px shaft into outline. A thing drawn in one view only gets painted into the others from it.
- [ ] **Its palette** comes from the standing frames (the still and the idle); the walk snaps onto it (the templates tint and invent colours). New colours go on letters of the figure's own after its `art pass A2` comment in its `pal`; no colour that does not glow may be as near a glowing letter as one that does not (a tie goes to the letter listed first, so Ambrose's buckle, the lantern's own gold, needed `Y` set by hand): keep glowing colours apart, and check where the `em` letters fall after converting. A soul's palette is its `art.pal` (`--kit croupier` works).
- [ ] **Every figure has an entry** (#145, and the Peddler on #148). `figure.test.js` lists the figures it expects and `town.test.js` counts their frames (12 each): a new figure goes in both. Lock the head after `png2rows.py`, in letters (`ART_UPGRADE.md` §4, step 6's note).

## A soul who sells (Expansion 4, step 6)

- [ ] **A new rescued soul** is a `TOWN_SOULS` row (texts, `st`, `box`, `dx`/`dy`, `art`); `cagePool()`, the landing, `TOWN_KEEP`, `townSoulAt()` and the haul pick it up by themselves. Its place is drawn in `townArt()` and rebuilt through the `TOWN_STALL` signature in `townSyncBuildings()`; `townSoulCard()` sends it to its own card. `rescue.test.js` wants every soul home before no cage hangs.
- [ ] **A rotating stock** is kept, not recomputed: `peddlerStock()` rolls on its salt keyed on `ll-town.trips` (`townTrip()` from `victory()`/`defeat()`) and saves `{trip, items}`, so buying or reopening never rerolls it. A new ware is a `PEDDLER_WARES` row.
- [ ] **A rare dye** is a `LODGE_DYES` row with `rare: true`; it reaches a piece through `dyeWays()` only when `dyeTouches()` says it changes it, and `dyeFix()` keeps it on a saved piece.

## The square's buildings and props (art pass A3a)

- [ ] **A building** is a `TOWN_HOUSES` entry with `art` (a key of `TOWN_BLD_ROWS`: `rows`, and `ruin` if it can be ruined) and a `TOWN_BLD` row (`win`: one list of pane rects `[x, y, w, h]` in its rows per entry of its `win`/`lit`). `townHouse(b)` makes it as it stands (ruin, lit panes, the Lodge's `attic`), once per state; `townArt()` stands it on its footprint's foot, centred, and lights its lit panes. Panes light by a letter swap (`BLD_LIT`, or the row's `lit`), never by a second drawing, so the glow is the glass. A new state of a building that changes its look goes into `townHouse()`'s key.
- [ ] **A prop's canvas stands on its tile's foot:** draw it at `base - canvas.height` (trees, headstones, fences, braziers all do), so new art of another height needs no offsets. The brazier's flame sits at `BRZ_FLAME` over its tile, its body at `BRZ_Y`.
- [ ] **The fence** is one piece cut in two (`FENCE_PARTS`: a post and a 16 px run of bars): runs east to west are bars with a post at an open end, runs north to south a post a tile.
- [ ] New square art follows runbook §3: candidates on a contact sheet for Criss, his pick converted with `png2rows.py --outline <darkest letter>`, stray pixels from the job's sheet dropped, logged in `ART_UPGRADE.md` §6.

## The village (Expansion 4, step 7)

- [ ] **A new piece for the square from PixelLab** is a `TOWN_DECOS` row with `art` (a key of `TOWN_PIECE_ROWS`: rows from `tools/png2rows.py --outline <darkest letter>`, on PX letters, each on its own line), a `grp` in `TOWN_GROUPS`, `w`/`h` (default 1; a piece up to ~24 px wide takes a tile, wider two; art may overhang a few pixels like eaves) and `cost`. Give it `light` and the lantern's glass on letters `a b c` for a glow and a light; the painter is `townPieceArt()` through `townDecoProps()`, standing on the footprint's foot, centred. `pack: <key of TOWN_PACKS>` shuts it until the Peddler's pack (a `pk:` row in `PEDDLER_WARES`, kept in `ll-town.blueprints`); the first piece of a kind has none. `townLockWhy()` is the one place that says why a piece is shut (a pack, or a Keeper not freed).
- [ ] **A path** has `terr` (a code in `TERR_SET`; `terrT` the turned board's) and a Wang set in `TOWN_WANG` (16 tiles on PX letters, whatever the set drew as earth being `ec`'s own earth tile). It is painted by `townWangRepaint()` from `townDecoSync()`; never paint a laid tile by hand.
- [ ] **A building's colourway** is a swap in `TOWN_PAINTS` (letters to letters; never `a b c`, the glow); a new building that can be painted is a `TOWN_PAINTABLE` row (`up(T)`: when it stands) and its house needs its `TOWN_BLD` panes, which a swap never touches.
- [ ] **A Keeper's hut** is `hut: <kit>` on a 2 by 2 `snap` piece; its door is the tile below its right half, kept like a station: anything that places, checks or saves pieces already reads `townHutDoors()` (`townFits()`, `townReaches()`, `townKeepOK()`, `townFix()`). `townKeepers()` stands the Keeper at the door unless a chore has them at work.

- A path is a floor: `TOWN_AT` holds what stands on a tile and `TOWN_PAT` the path under it, so `townDecoAt(x,y)` answers a piece first, and `townDecoAt(x,y,true|false)` asks for only a path or only a piece. A piece conflicts with pieces, a path with paths; `townFix()` keys its `used` set the same way. `bldTap` sets a chosen piece down when the tap lands on a path (or a path when it lands on a piece).
- Check any new Wang set as a lone tile, a pair, an L and a 2 by 2, not only a big block; a cell of one path all round takes that path's own `1111` tile in `townWangSel()`.
- Developer mode: the tray's `#townLight` chip turns off the square's darkness (`window.devNoDark`, the same flag as the pause menu's Darkness switch).

## Tests

- [ ] **`tests/hook.js`:** add each function a test calls to the `HOOK` object, on the line for your step (functions by name, tables as getters: `get TOWN_X(){return TOWN_X}`).
- [ ] **A step test** in `tests/t/<name>.test.js`, modelled on `town.test.js` (or the step's own, like `lodge.test.js`).
- [ ] **`tests/t/devices.test.js`:** a block per new button, card or panel, inside the per-device loop, after the other Saltmouth blocks. Use developer mode (`__t.setDev(true)`, and put it back) so nothing is written; check the control is inside the safe area and takes a thumb (44 px), nothing moved, and print `FAIL <device>: …` if not; take a `<scene>-'+nm+'.png'` screenshot for the `shots` skill.
## The Hearth Beacon (Expansion 4, step 8)

- [ ] **A fixed thing in the square that grows by levels** is the Hearth's pattern: a letter on `TOWN_MAP` (solid, in `WANG_TER` for the ground under it), its front in `TOWN_KEEP`, a `{lv}` field in `ll-town` read by a function that makes nothing (it runs every frame through `townDressSig()`, so a change rebuilds `townArt()`), a card that pays a level at a time, and `TOWN_ART.hearth` holding what `townDraw()` needs.
- [ ] **The rain** is drawn in screen space from `TWN.rain`; anything that thins it tests a drop's world point (`R[j]+cx`) and keeps a fixed share per drop index, never a fresh roll (a drop would blink). `TWN.rainN` is the count drawn last frame, for tests.
- [ ] **Something drawn into the ground** that paths must cover is its own canvas after the ground (`TOWN_ART.carve`), rebuilt from `townDecoSync()` when `changed.length`, reading `TOWN_LAID`; never paint it into `ground`, which `townWangRepaint()` rewrites from the Wang sets.
- [ ] **A big flat image on the ground** (the carving) is ranked onto the ground's own letters by share of pixels, not snapped to the nearest colour, so it sits in the stone at the stone's own tones.

- Turning a PixelLab piece in the square: never mirror or borrow a view from another drawing (Criss on #151: a turned piece must be the same piece). Make a `create_8_direction_object` with the piece's front (its `TOWN_PIECE_ROWS`, rendered on `PX`, 32 px) as `reference_image_base64` (10 generations), keep the front as facing 0, and put the other views in `TOWN_PIECE_TURN[art]` keyed by f (`png2rows.py --max 90 --outline <edge letter>`; `--max` because PixelLab's greys can sit past 28 and only `z` is free): 1 to 7 for a one-tile piece (`faces: 8`), 2, 4, 6 for a two-tile one (`faces: 4`). If the front is a profile the job reads as another side (the hooked lamp-post's arm read as east), start the turn from that direction so ⟳ still goes round in order. `townPieceFace(d)` picks the view; an end-on view of a long piece stands half a tile up. A thin piece seen end-on (iron railing) is a thin line at this camera: that is the piece, not a bug; `view: 'high top-down'` shows more of a picket fence's length (rail1 uses it for its ends).

## Plots and the dock (map expansion, M2)

- [ ] **The map you read is the town in use.** `TOWN_MAP0` is the town as drawn; `townMapSync(T)` writes `TOWN_MAP` from it and the town's `plots` and `dock` (`x` → ground, `G` → `g`, debris `X`, `D` → `d`). It runs from `townData()` when the town object changes and in `townFix()`; anything that changes a plot or the dock calls it, then `townArt()` (the art rebuilds on `MAP_N`). Never write `TOWN_MAP` by hand.
- [ ] **A new piece of debris** goes at the **end** of its plot's `lay` rows' reading order, or in a new row below: `ll-town.plots` keeps cleared pieces by index, so reordering a lay regrows or clears the wrong things in every saved town. A new kind is a `TOWN_DEBRIS` letter (`w`, `clear`/`gives`, `fixed`) and its `TOWN_DEBRIS_ROWS`.
- [ ] **A new plot** is a `TOWN_PLOTS` row (its `x` tiles on `TOWN_MAP`, a `G` gate on its edge, a `front` outside it, which goes into `TOWN_KEEP`), a key in `plotsFix()` by itself, and gate rows (shut, open).
- [ ] A shut plot's tiles and its debris are solid letters, so `townKeepOK()`, `townReaches()` and `townBuildable()` need nothing new; `plots.test.js` checks every kept place with everything shut, open and cleared.

## Fog, the outer dark and the ground's edges (map expansion, M3)

- [ ] **Fog over a new place** is a key in `TOWN_FOG.areas` (`r`: tiles, `dy`: how far apart its rows of banks lie). Its frames are baked with the square's art (`townFogBake()`), so anything that should change the fog (like the Hearth's level) must already rebuild `townArt()` through `townDressSig()`. Never compose fog per frame: `townFog()` draws one picture an area.
- [ ] **The outer dark** reads `A.lightsD` in `townOuter()` (from `townDecoSync()`): any new light a player builds counts in the plot it stands in by being in that list. A fixed light of the town's own must never stand in a plot, or the plot is lit before anything is built.
- [ ] **A new ground terrain** past the paths' is a code above 10 in `WANG_TER` (or `PLOT_TER` for tiles a letter doesn't say), a Wang set in `TOWN_WANG`, and its place in `NAT_SET`, `NAT_UNDER`, `NAT_ORDER`. A terrain that keeps its own procedural pixels (the sea, the rock) also gets a `TOWN_WANG_UP` mask of its pure pixels; `townWangPx()` hands those back to `townGroundPx()`.
- [ ] A Wang set's straight edge repeats a tile; check a new set over a long run (the shore) as well as a blob, and break a whole tile's flecks by the cell (`MOSS_FLECK`) if they read as a grid.
- [ ] `fog.test.js` counts canvases and image reads over two walks of the square: copy it for anything drawn per frame.

## Keepers who walk, chalk, the tide (Expansion 4, step 9)

- [ ] **A freed Keeper is a state for the visit** (`TWN.kst[k]`, reset in `townOpen()`), and `TWN.crowd` holds those very objects: never rebuild a Keeper as a fresh object in `townKeepers()`, or they blink back to their post. Their place to belong is `keeperHome()`'s; a change while the square is open is walked to. A test that looks where a Keeper stands after a change calls `__t.keepersSettle()` first.
- [ ] **A new waypoint** is a kind in `keeperWaypoints()` (spots `{x, y, look, by}`, `fav` per Keeper, a `key` that names its piece and place so a held spot survives a rebuild); a Lodge piece is a key of `KEEPER_LODGE`. Its weight is `keeperPick()`'s.
- [ ] **Nothing per frame:** `keeperStep()`/`keeperWalk()` read the path worked out once into the Keeper's own buffer; no closures, arrays or objects in them (`keepers4.test.js` counts canvases and image reads over a walk, as `fog.test.js` does). Anything that iterates the crowd skips `e.away` (gone into the Lodge).
- [ ] **A Keeper's line** where they linger is `keeperSays()`; a new reason to speak goes there.
- [ ] **A chalk note** is `ll-town.chalk[k]`, left by `chalkCheck()` once; the art is `CHALK_ROWS`, drawn from `TWN.chalk` (`chalkArt()`).
- [ ] **The cellar's water** is `tideBrine()`; what it left is `tideKelp()`. Anything new drawn in the cellar that depends on it goes in `lodgeArt()`'s `sig`.
