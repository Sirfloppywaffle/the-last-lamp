# New creatures for the floors: design brief

**Status (3 Dec 2026): the Pallbearer is in the game (v21.1.0, #234). Criss then picked the Veinwalker (look 1, at most 30 generations), which is being built, with 100 health instead of 60 so its tear is seen. The rest wait.**

## 1. The short version

- **My picks:** the **Pallbearer** (floor 3) first, then the **Veinwalker** (floor 5). Each is one small pull request, measured and reviewed before the next.
- **Floor 4** could have one later. **Floors 1 and 2** need none.
- **Art:** up to 45 PixelLab generations each. 346 are left, and they refill on 29 December.

## 2. What each floor has now

From 400 simulator runs of today's game (100 for each of four kits). "Lost there" is out of all 400.

| Floor | Creatures it uses now (new ones, and the wave) | Lost there | New one? |
|---|---|---|---|
| 1 Cistern | Crawler, Skitterling, Gnasher, Watcher | 0% | **No.** The lesson floor, with three or four kinds to teach in four waves. |
| 2 Ossuary | those, plus Shade (wave 1), Wretch (3), Shrieker (5) and a Herald | 1.5% | **No.** Something new in most waves. |
| 3 Nave | those, plus the Choirmaster (wave 5) and a Herald | 12% | **Yes.** In most runs, no new ordinary creature. |
| 4 Throat | those, plus the Keeper Below (3), Stalker (4), Behemoth (5) and a Herald | 15.5% | **Maybe, later.** Three new things already. |
| 5 Heart | Stalkers, Behemoths, Wretches, Shades and others met before, plus the Choirmaster and the Primordial (5) | 31% | **Yes.** No ordinary creature of its own. |

A Herald walks in one wave of floors 2, 3 and 4, never wave 1. A run meets each Herald once.

The bot wins 36% of its runs: Galvanist 29%, Lamplighter 32%, Occultist 39%, Whaler 44%. It plays worse than Criss, builds mostly harpoons and candles, and does not play the Bellringer. 17 runs (4%) stopped early at a landing with "no way on". That is a separate fault, not fixed here.

## 3. Rules for all of them

- **You meet one before a crowd.** One comes in the floor's **wave 1**, and for the Pallbearer it sets off first, so the Crawlers catch up with it near the lamp and you see what it does. Two or three come in wave 4. This happens in every run, whichever waves the stair draws. The counts are exact, not scaled up like other groups. The strip above the board shows it coming.
- Each was meant to take the place of part of the crowd. Measured for the Pallbearer, that made the Whaler's floor far too easy (88% cleared, from 58%), so its crowd stays as it was. I measure before and after with the simulator. Wave 1 already costs the Whaler most on the Nave and the Heart, so I watch that closely. The bot rarely builds the wards that answer these, so Criss's play decides.
- None can be bound, so there is no new horror. Each gets a tip, a rules line, a Grimoire entry, a sound (the Pallbearer: a knock when it takes a shot), a Ledger bounty, a drawing for the painted board, and tests.
- None hides in the dark or snuffs candles. Shades, Stalkers, the Last Keeper and the Gorger already do.

## 4. The ideas

### Floor 3, the Drowned Nave

**A. The Pallbearer (my pick).**
*Look:* a tall drowned mourner, bent under half a church door on its back, face behind a black veil. A pale ring shows what it guards.
*New:* Harpoons and Whaling Guns never strike ordinary creatures within 1.3 tiles of a Pallbearer they can see. They strike it if they can reach it; if not, something outside the ring, or they wait (Criss's playtest, 3 Dec 2026: the first rule only pulled a shot when the ward could also reach the Pallbearer, so harpoons kept shooting into the ring). No creature takes hits for another today. One Pallbearer never guards another.
*Beat it:* use wards that don't fire bolts (Chime, Censer, Coil, Trap), or pour fire into it. It walks at 0.6 (a Crawler walks at 0.95), so quick creatures outrun its ring.
*It does not guard* Choirmasters, Heralds, Behemoths or bosses.
*Danger:* the Whaler already loses 36 in 100 here, and the Whaler and Occultist start with few ways to hurt without bolts. So its health stays low.

**B. The Cantor.**
*Look:* a small robed singer, its chest a split hymn-book with a second mouth.
*New:* every 3 seconds it heals everything near it. Nothing heals its neighbours today.
*Beat it:* kill it first. The Shrieker already asks this, so it adds less.

**C. The Congregant** (the old idea: a Shade turned inside out).
*Look:* a pale kneeling figure that fades wherever candlelight falls.
*New:* candlelight hides it; it shows everywhere else.
*Beat it:* leave a stretch of road without candles. Shades need candles here, so the two fight each other. I'd skip it.

### Floor 5, the Abyssal Heart

**A. The Veinwalker (my pick).**
*Look:* a thin, cracked figure as white as old bone, so it shows on black glass, with one violet eye.
*New:* the first time it falls below half health, it tears through to another road, the same distance from the lamp. It picks the road with the least of your light that reaches that far, or the next road if they tie. If no road reaches that far yet, it waits until one does. Nothing changes roads today, except at a fork.
*Beat it:* kill it from above half in one burst, or defend all three roads. A stun or a pin delays the tear. The tear shows for 1 second at both ends first. With 4 tiles of road or less to go, it never tears. It walks at a Crawler's pace.
*Danger:* this is the hardest floor, so it takes the place of some of the crowd.

**B. The Echo.**
*Look:* a cracked mask of pale glass that wears a different ward's shape each time it is hit.
*New:* it remembers the last kind of ward that hurt it, and the next hit from that same kind does 60% less.
*Beat it:* use two kinds of ward side by side.
*Danger:* harpoon-only builds suffer most. It is also the most work, because most wards don't say who hit.

### Floor 4, the Throat, if Criss wants one

**A. The Gulper.**
*Look:* a wet sac of throat-flesh with a ring of small teeth, shapes pressing out from inside.
*New:* it is slow (0.5), and it swallows small creatures that pass it (Crawlers, Skitterlings, Shades, Stalkers, Wretches), up to three. When it dies it spits them out alive, as hurt as they were. If it reaches the lamp, so do they.
*Beat it:* kill it far from the lamp, or kill the small ones first.
It can also help you by holding fast creatures up, so it comes up road 1.

**B. The Slick.**
*Look:* a long, shining thing inside a ring of wet light.
*New:* creatures inside its ring can't be slowed or stunned.
*Beat it:* kill it first.

### A spare for floor 2

**The Knitbone:** a walking heap of mixed bones. When it falls, it stands up once at half health, unless it fell in candlelight, a Flare or a bound Watcher's gaze. It suits the bone chapel best, but that floor is already full.

## 5. Cost and speed

- **PixelLab:** about 25 to 45 generations each: candidates to choose from, then a walk. The Heralds averaged 45 and the creature redesign about 20. I ask before spending, and stop at **45 each**. Free fixes such as mirroring come first.
- **The Fold:** small risk. Each adds one 64-pixel sheet (about 15 to 25 KB). The Pallbearer is checked as a ward fires, and only while one is alive. The Veinwalker checks its own health once. The Cantor, Slick and Gulper add a small check per creature. The Echo does the same, and it also needs most wards changed.
- **Starting health** (before the floor's own bonus): Pallbearer 110 (about 200 on the Nave, where a wave brings about 1,800 on average); Veinwalker 60 (about 150 on the Heart). The simulator tunes these.

## 6. What Criss decides

1. Which creatures, and whether the Throat gets one now.
2. Whether up to 45 generations is fine for the first.
