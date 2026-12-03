# New creatures for the floors: design brief

**Status (2 Dec 2026): design only. Nothing is built. Waiting on Criss's picks.** No PixelLab generations have been spent.

## 1. What the stair does now

I ran the simulator on today's game: 400 runs, 100 for each of four kits. The table shows when a player first meets each creature.

| Floor | New there, by wave | Lost there (of all 400 runs) | New creature? |
|---|---|---|---|
| 1 Cistern | Crawler and Skitterling (1 to 2), Gnasher and Watcher (3 to 4) | 0% | **No.** It is the lesson floor and teaches three or four kinds in four waves (in a third of runs the Watcher comes later, on floor 2 or 3). |
| 2 Ossuary | Shade (1), Wretch (3), Shrieker (5), one Herald (2 to 5) | 1.5% | **No.** Something new comes in most waves already. |
| 3 Nave | Choirmaster (5). Waves 1 to 4: only a Herald you may not have met | 12% | **Yes.** In most runs, four waves with no new ordinary creature (in about a fifth, the Watcher is first met here). |
| 4 Throat | Keeper Below (3), Stalker (4), Behemoth (5) | 15.5% | **Yes, a small one, early.** Waves 1 and 2 have nothing new, and the Stalker and Behemoth really belong to the Heart. |
| 5 Heart | Primordial (5). Waves 1 to 4: nothing | 31% | **Yes.** The final floor has no ordinary creature of its own. |

What to know before reading on:

- The bot won 36% of its runs (Galvanist 29%, Lamplighter 32%, Occultist 39%, Whaler 44%). The other 4% (17 runs) stopped early with "no way on" at a landing. That is a fault in the bot or the game, and it is not part of this work. Those runs count as not won.
- The Bellringer is not in these numbers, because the bot cannot play that kit.
- The bot builds mostly harpoons and plays worse than Criss. Use the numbers to compare before and after, not to judge a person.

## 2. Rules for every idea

- **You meet it alone first.** One comes late in an early wave, when the rest of that wave is nearly done. A few come in a later wave. Those two meetings happen whichever waves the stair draws.
- **It replaces some of the crowd, so the wave stays about as tough.** I check with the simulator after each creature.
- It cannot be bound as a horror, so there is no new horror.
- Each gets a tip, a rules line, a Grimoire entry, a sound, a Ledger bounty, a drawing for the painted board, and tests.
- No idea hides in the dark or snuffs candles. Shades and Stalkers already hide, and the Last Keeper and the Gorger already snuff.

## 3. The ideas

### Floor 3, the Drowned Nave

**A. The Pallbearer (my pick).**
*Look:* a tall, drowned mourner, bent under half a church door strapped to its back, its face behind a black veil.
*New:* it is a shield. Harpoon and Whaling Gun bolts aimed at anything within 1.3 tiles of it hit it instead. No creature takes hits for another today.
*Beat it:* use wards that do not fire bolts (Chime, Censer, Coil, Trap, fire), or catch it alone with many harpoons at once. Two roads mean your spare wards can meet it ahead of the crowd.
*First seen:* wave 2, one alone. Wave 4, two with the crowd.
*Danger:* it soaks up harpoon fire, and the Whaler already loses 36 runs in 100 on this floor. Its health must stay modest.

**B. The Cantor.**
*Look:* a small robed figure with a split hymn-book for a chest, singing with a second mouth.
*New:* every 3 seconds it heals everything near it. No creature heals its neighbours today.
*Beat it:* kill it first.
*First seen:* wave 2, one alone. Wave 4, two.
*Danger:* the answer is the same as the Shrieker's, so it adds less.

**C. The Congregant** (from the old brainstorm: a Shade turned inside out).
*Look:* a kneeling, pale figure that fades wherever candlelight falls.
*New:* candlelight hides it, and it shows everywhere else.
*Beat it:* keep a stretch of road lit only by the lamp, or use wards that need no sight.
*First seen:* wave 2, one alone. Wave 4, two.
*Danger:* this floor also has Shades, which need candles to be seen, so a player would fight two opposite rules at once. The Whaler would suffer most. I do not recommend it.

### Floor 4, the Throat

**A. The Gulper (my pick).**
*Look:* a wet sac of throat-flesh with a ring of small teeth, and shapes pressing out from inside.
*New:* it swallows ordinary creatures it catches up with, up to three. They are safe inside. When it dies it spits them out alive where it fell.
*Beat it:* kill it far from the lamp, or kill the small ones before it reaches them. If it reaches the lamp, it drains its own oil and theirs.
*First seen:* wave 2, one alone, with a few Crawlers for it to swallow. Wave 5, two with the crowd.
*Danger:* it only moves small creatures around, so it adds little health.

**B. The Slick.**
*Look:* a long creature that leaves a shine of spit behind it.
*New:* creatures within 1.3 tiles cannot be slowed or stunned.
*Beat it:* kill it first, or use straight damage.
*First seen:* wave 2, one alone. Wave 5, two.
*Danger:* it makes the Salt and Chime wards feel useless for a while.

I left out a creature that takes root and breeds. On this floor Skitterlings are already nearly half of what comes, because the Keeper Below keeps calling them.

### Floor 5, the Abyssal Heart

**A. The Veinwalker (my pick).**
*Look:* a thin figure of black glass, jagged like the floor, with a single violet eye in its chest.
*New:* every 7 seconds it opens a tear and steps to another road, at the same distance from the lamp. Nothing changes roads today, except at a fork.
*Beat it:* a stun or hold stops the step. A tear shows for 1 second at both ends, so you can see where it is going. It never steps within 6 tiles of the lamp.
*First seen:* wave 2, one alone, after that wave's Behemoth. Wave 4, three.
*Danger:* this is the hardest floor, so it takes the place of some Stalkers.

**B. The Echo.**
*Look:* a person-shaped gap in the dark, edged in violet.
*New:* it remembers the last kind of ward that hurt it, and the next hit from that same kind does 60% less.
*Beat it:* use two kinds of ward side by side.
*First seen:* wave 2, one alone. Wave 4, three.
*Danger:* harpoon-only builds would struggle most. That suits the game's rule against one dominant build, but it is harsh on the last floor.

### A spare, if you still want one on floor 2

**The Knitbone:** a walking heap of mixed bones. When it falls, it stands up once at half health, unless it fell in candlelight, a Flare or a bound Watcher's gaze (the same things that reveal Shades). It fits the bone chapel best of all, but that floor is already busy.

## 4. My recommended set and order

1. **Pallbearer** (Nave). It fills the biggest empty stretch.
2. **Veinwalker** (Heart). The last floor needs something of its own.
3. **Gulper** (Throat). It is the smallest gain, so it goes last.

Each is one small pull request, measured and reviewed before the next.

## 5. Cost and speed

- **PixelLab:** about 25 to 45 generations each (looks to choose from, then a walk). Earlier creatures cost about 20 to 45. I ask first, with a cap of **45 each, 135 for all three**. 346 are left, and they refill on 29 December.
- **The Fold:** small risk for all three. Each adds one 64-pixel sheet (about 15 to 25 KB). The Pallbearer is checked only when a bolt lands, and only while one is alive. The Gulper lowers how many creatures are on screen. The Veinwalker adds two short flashes. The Cantor, the Slick and the Echo would each add a small check per creature, which is cheap with few of them.
- **Starting numbers** (tuned with the simulator): Pallbearer 150 health, Gulper 130, Veinwalker 60. For scale, the Nave's heaviest wave carries about 2,450 health.

## 6. What Criss decides

1. Which creatures: the three above, a different pick for a floor, or fewer.
2. Whether up to 45 generations for the first one is fine.
