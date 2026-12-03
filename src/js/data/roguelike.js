/* ---------------- the roguelike layer: kits, omens, rooms, pacts, events, embers ---------------- */
const KITS={
  lamplighter:{n:'The Lamplighter',who:'Ambrose Fenn',d:'Your Signal Candles pass light to one another across the dark, up to 4 tiles apart. Your harpoons fire flare bolts. Kindle a creature and it becomes a running torch. A Signal Mirror throws the lamp’s light down the path in a burning beam.',wards:['candle','harpoon','mirror','salt','trap','tithe'],rites:['kindle','pillar'],roster:{}},
  whaler:{n:'The Whaler',who:'Jonah Tolland',d:'Your Blubber Lamps burn wide but cost the lamp oil each wave, unless your Try-pot renders it from the dead. Your harpoons hold what they hit on a line, and Haul Away casts a net that hauls a crowd back and tangles it. Starts with the Whaling Gun.',wards:['candle','harpoon','salt','trap','lance','trypot'],rites:['haul','bell'],roster:{},lock:'kit_whaler',deed:'Kill a Trench Behemoth with harpoons alone.'},
  occultist:{n:'The Occultist',who:'The Nameless',d:'Your Corpse Candles are free and need no lamp, but stand only where something died, and go out when the wave ends. Madness feeds you: your Bone Spears and your horrors hit harder with every tier. Unbind sends a horror charging down the stair. Starts with a bound Watcher and a bound Gnasher.',wards:['candle','harpoon','grasp','effigy','tithe'],rites:['unbind','raise'],roster:{watcher:1,gnasher:1},lock:'kit_occultist',deed:'Break a wave with your madness at Slipping or deeper.'},
  galvanist:{n:'The Galvanist',who:'Dr. Lucan Voss',d:'A mad scientist with a power grid. Pylons string live wires across the path that shock and light what crosses them, if the grid reaches the lamp. Arc Lamps burn bright but flicker. Lightning Rods plant where they strike and join the grid. Overload fires every wire at once, paid in oil, and run too hot it fries your pylons. No ritual binds for him: the Grounding Anchor cages what dies in its circuit. Starts with the Galvanic Coil.',wards:['candle','harpoon','pylon','salt','coil'],rites:['overload','anchor'],roster:{},lock:'kit_galvanist'},
  bellringer:{n:'The Bellringer',who:'Agathe Vell',d:'Agathe Vell rang the bell of St. Agatha’s as the town went under, and came back up the stair blind. She sees by sound. Toll the lamp and everything its ring touches is heard: outlined in the dark, veiled or not, and every ward can strike it, until its echo fades to a ghost. Each Toll makes Noise, and at 5 the dark answers with Stalkers; tap it on the lamp’s own beat for a Perfect Toll. Her bells crack what they strike, and three cracks shatter it. She builds no candles: her Tuning Forks hum in the dark, and she can build inside their hum, but wards there strike only what is heard. Tolls echo back off the walls, and heavy things leave footsteps in the dark; Shades and Stalkers make none. Bell Wires can be strung anywhere on the path, and the Tocsin shells whatever trips them, however far. Clapper Harpoons ring what they strike. She hears the path, even in the dark. She is the only kit that starts with the Bone Chime.',wards:['fork','harpoon','bellwire','tocsin','chime','censer'],rites:['toll','greatbell'],roster:{},lock:'kit_bellringer'}
};
const OMENS={
  moonless:{n:'Moonless',d:'The lamp burns a whole tile smaller.'},
  flooded:{n:'Flooded',d:'Everything moves 10% slower, but salt dissolves twice as fast.'},
  swarm:{n:'Swarm',d:'Every wave brings an extra pack of Skitterlings.'},
  hungering:{n:'Hungering',d:'Kills pay nothing. A relic waits at the end.'},
  frenzied:{n:'Frenzied',d:'Creatures move 15% faster.'},
  ironhide:{n:'Ironhide',d:'Creatures have 25% more health, and pay 30% more when they die.'},
  whispering:{n:'Whispering',d:'Every madness threshold sits 3 lower.'},
  thickdark:{n:'Thick Dark',d:'Candles shine half a tile less.'},
  starved:{n:'Starved',d:'Half the usual essence to start. The gift after it offers one more choice.'}
};
/* Trials (#31, Criss): a door can carry one, and the floor behind it plays by its rule. Pass it and take a relic.
   One door on each fork into floor two or three carries one (never the first floor, the Keeper's or the Primordial's).
   fits(kit) keeps a Trial off a kit it would leave unwinnable: it must never seal a kit's only light, or her forks.
   Each was checked against all five kits (PR notes). Sealed needs two wards it may take; the rest fit every kit */
const TRIALS={
  rationed:{n:'Rationed',short:'Rationed',d:'Six wards at most beside the path. What lies on the path doesn’t count, and neither do horrors. Upgrades are where the power goes.',fits:()=>true},
  hallowed:{n:'The Hallowed Ground',short:'Hallowed',d:'You build only on four marked patches of ground, lit or dark; nothing stands anywhere else beside the path. Nothing there goes dark, and a candle there burns without the lamp.',fits:()=>true},
  sealed:{n:'Sealed',short:'Sealed',d:'Two of your wards are locked for the floor. Never your light, and never your harpoon.',fits:()=>sealable().length>=SEAL_N},
  once:{n:'One of Each',short:'One of Each',d:'Each kind of ward stands only once. What makes your light is spared: build as many of those as you like.',fits:()=>true},
  bare:{n:'Bare Hands',short:'Bare Hands',d:'Your rites are silent this floor. Only a Bellringer’s Toll still rings.',fits:()=>true},
  unbranched:{n:'Unbranched',short:'Unbranched',d:'Nothing can be upgraded this floor, not even the lamp. Spend on more wards instead.',fits:()=>true},
  night:{n:'The Long Night',short:'Long Night',d:'Candles shine half as far, Tuning Forks hum half as wide, and the lamp burns a tile smaller.',fits:()=>true}
};
/* what makes each kit's light, or the Bellringer's hearing: Sealed never locks it and One of Each never caps it
   (candles of every kind, Tuning Forks, pylons, Bell Wires, and the Try-pot that feeds Blubber Lamps).
   Sealed also leaves the harpoon, so every kit keeps something that strikes. The Long Night halves candle light and fork hum */
const TRIAL_FLOORS=[1,2], RATION_MAX=6, HALLOW_PATCHES=4, HALLOW_SIZE=4,
  TRIAL_SPARE=['candle','fork','pylon','bellwire','trypot'], SEAL_N=2, NIGHT_DIM=.5, NIGHT_LAMP=1;
/* Descents (Expansion 2, expansion/SEEDS-AND-MINI-FLOORS.md §2): a door on the forked stairs may carry a mini floor, a short
   touch game played on the shaft on the way down, after the toll. Only on the landings after floors 2, 3 and 4 (run.floor 1
   to 3 at the landing), on one door that carries no Trial. The plain stair stays the default, and none is played twice in a
   run (run.descents). Failing one costs, and never ends the run; none pays embers. Every number here is shape, not balance */
const DESCENTS={
  carry:{n:'The Carry',short:'The Carry',verb:'Hide',
    /* with Pixel chosen the Carry's light is a dark lantern you shutter (pixel stair step 12), so its words say so */
    get d(){return dscPix('carry')?'You carry a dark lantern down a gallery of sleepers. Hold your thumb down to close its shutter and hide the light; lift it to see your feet.':'You carry a small flame down a gallery of sleepers. Hold your thumb down to cup it and hide the light; lift it to see your feet.';},
    pays:'A flask of oil for the lamp. Every stumble spills some.',
    costs:'Every sleeper you wake follows you down, and its dread stays with you on the next floor.',
    fail:'Wake three and the whole gallery stirs: you drop the flask and run.'},
  mirror:{n:'The Mirror Stair',short:'Mirror Stair',verb:'Route',
    d:'The lantern sinks down a shaft of cold sconces, a mirror swinging on either side of it. Drag up or down to swing them and throw its light onto the sconces as they pass.',
    pays:'Every sconce you light widens the lamp below until its first wave breaks.',
    costs:'Every sconce you sink past unlit stays dark, and narrows it.',
    fail:'Leave too many dark and the lamp below burns smaller than it began.'},
  /* fits: a kit that fields no bound horrors is never offered it (the Galvanist cages specimens; he binds nothing) */
  binding:{n:'The Binding',short:'The Binding',verb:'Draw',fits:()=>!gridKit(),
    d:'The lantern sinks past a creature held in its light. Trace the three sigils that hold it, one at a time, dot to dot, before the lantern passes it by.',
    pays:'The creature is bound to you, a horror to field like any other.',
    doorPays:h=>'A '+HORRORS[h].n.replace('Bound ','')+' is held in the light below. Bind it and it is yours.',
    costs:'It asks a pledge first: essence or a relic, laid on the stone and given back if the binding holds.',
    fail:'Let the lantern pass with a sigil undrawn and it slips back into the dark. The stone keeps your pledge.'},
  cast:{n:'The Cast',short:'The Cast',verb:'Aim',
    d:'Iron rings hang on the walls of the shaft, seen only in the lantern’s light, and the cable sways as it sinks. Drag back and let go to cast a weighted line at a ring. The shaft keeps sinking and the lantern keeps swinging, so lead it.',
    pays:'Every ring you catch is a rite charge on the next floor: tap a rite still cooling and it casts at once. Three at most; a fourth gives back its line’s weight.',
    costs:'Every line you cast is weighted with a tenth of the essence you arrive with, never under 5 or over 20, caught or not.',
    fail:'Catch nothing and the weights are gone all the same.'},
  /* fits: never the Occultist. Dread raises his madness tier, and his spears, Risen and horrors hit harder for it, so a wrong
     snuff would pay him instead of costing him (Criss, round 4). Rows are only ever appended (§5.8: the pool's order) */
  smother:{n:'The Smothering',short:'The Smothering',verb:'Order',fits:()=>run.kit!=='occultist',
    d:'The lantern sinks down a narrow tube. Four wicks burn in niches across it, each a different brightness, and black fumes climb toward them. Tap them out, dimmest first, before the fumes reach them.',
    pays:'Every plume you snuff out clean, in order, makes the lamp hold one more oil for the rest of the run.',
    costs:'Every wrong snuff, and every plume that smothers a wick you left lit, is dread on the next floor.',
    fail:'Leave no plume clean and the lamp holds no more than before. The dread stands.'},
  /* every kit may draw it. Appended after smother: built after it (§5.8), and rows are never reordered */
  winch:{n:'The Winch',short:'The Winch',verb:'Steer',
    d:'The cable pays out in jerks down a shaft of black ribs, and arms reach across it from slits in the stone. The lantern hangs from a point over the middle, and every jerk knocks it. Drag left or right to carry it; let go and it swings back to the middle. Be under each purse that falls from above.',
    pays:'Every purse you catch is a tenth of the essence you arrive with, 4 to 12. Sometimes the last is a drowned man’s, pale, and holds a relic.',
    costs:'Every rib or arm you snag on costs the lamp 1 oil, 3 at most, never the last, and dims the lantern.',
    fail:'Catch nothing and the snags are paid all the same.'}
};
const DESCENT_LANDINGS=[1,2,3], DESCENT_CHANCE=.7;
/* a cage on a landing (Expansion 3, step 7): the landings after floors 2, 3 and 4, at most once a run, and what the lock asks.
   Shape only, for playtest */
const CAGE_LANDINGS=[1,2,3], CAGE_CHANCE=.4, CAGE_PRICE=15;
/* The Carry, in tiles of the gallery and seconds: you walk CARRY_SPEED tiles a second past CARRY_N sleepers. A sleeper in your
   uncupped light (CARRY_R) stirs at CARRY_STIR a second and settles at CARRY_CALM; at 1 it wakes. Cupped, the flame hides,
   but after CARRY_HOLD seconds held you stumble: the hand comes away, the flame flares to CARRY_FLARE_R for CARRY_STUMBLE_T
   (stirring at CARRY_FLARE_MUL the rate) and the flask spills CARRY_SPILL. Uncupped, your footing comes back at CARRY_BREATHE */
const CARRY_N=7, CARRY_SPEED=1, CARRY_X=1.15, CARRY_R=1.75, CARRY_STIR=.85, CARRY_CALM=.1, CARRY_HOLD=3.5, CARRY_BREATHE=.9,
  CARRY_STUMBLE_T=.8, CARRY_FLARE_R=2.4, CARRY_FLARE_MUL=1.2, CARRY_OIL=5, CARRY_SPILL=1, CARRY_MAD=1, CARRY_FAIL=3,
  CARRY_FIRST=4, CARRY_GAP=[3.2,4.6], CARRY_PAIR=[1.3,1.7], CARRY_TAIL=3.5, CARRY_CAP=44;
/* The Mirror Stair, in tiles of the shaft and seconds: the lantern sinks MIR_SPEED tiles a second past MIR_N cold sconces set in
   the walls, MIR_W either side of the middle. A mirror swings on an arm either side of the lantern's crown (MIR_ARM: across,
   then up from the flame); the lantern's light strikes it and it throws the light onto its own wall. You swing it by dragging
   up or down: the spot of light on the wall moves MIR_GAIN tiles for every tile the thumb moves, between MIR_SPOT[0] and
   MIR_SPOT[1] tiles below the lantern (it starts at MIR_REST). A sconce within MIR_TOL of the spot catches after MIR_KINDLE
   seconds in it, and is kept; out of it, its ember cools at MIR_COOL a second, so a wavering aim loses what it gave. The shaft
   keeps sinking, so the spot has to follow the sconce up. A sconce that rises past the
   highest spot unlit stays dark. A sconce sliding past a spot left still is in it for 2·MIR_TOL/MIR_SPEED s, less than
   MIR_KINDLE, so an idle thumb lights none. Each lit one widens the next floor's lamp by MIR_GLOW until its first wave breaks;
   each dark one narrows it by MIR_DIM: light more than you leave dark and the lamp gains (anything less is the failure).
   One close pair of sconces stands on the same wall, so one mirror has to catch one and swing to the next */
const MIR_N=7, MIR_SPEED=1, MIR_W=2.1, MIR_ARM=[.55,-.55], MIR_SPOT=[-1,3.4], MIR_REST=1.2, MIR_GAIN=1, MIR_TOL=.28, MIR_KINDLE=.75, MIR_COOL=1.5,
  MIR_GLOW=.2, MIR_DIM=.2, MIR_FIRST=5, MIR_GAP=[2.4,3.4], MIR_PAIR=[1,1.3], MIR_TAIL=3, MIR_CAP=44;
/* The Binding, in seconds: BIND_N sigils, each a path of BIND_SEGS[i] strokes through a 3×3 field of dots, all inside
   BIND_TIME, the time the lantern takes to sink past the creature. A dot is caught within BIND_SNAP of the gap between dots.
   It binds one of BIND_KINDS, named on the door. The pledge: BIND_SHARE of the essence you arrive with, never under BIND_MIN
   (Knucklebones' floor) and never offered if you arrive with less; or one relic you pick from BIND_PULL non-cursed ones */
/* the Bound Shrieker against a Choirmaster or a Herald: a third of its push, at most once in SHRIEK_REST seconds */
const SHRIEK_BIG=1/3, SHRIEK_REST=3;
const BIND_N=3, BIND_SEGS=[3,4,5], BIND_TIME=27, BIND_SNAP=.36, BIND_KINDS=['gnasher','watcher','wretch','shrieker','elite'],
  BIND_SHARE=.25, BIND_MIN=20, BIND_PULL=3,
  BIND_RARE='elite', BIND_RARE_P=.08, BIND_COMMON=BIND_KINDS.filter(k=>k!==BIND_RARE);
/* The Cast, in tiles of the shaft and seconds: the lantern sinks CAST_SPEED tiles a second past CAST_RINGS iron rings hung
   CAST_RX out from the middle (the walls stand at CAST_W), the first CAST_FIRST tiles down and CAST_GAP apart. Its cable
   swings CAST_SWAY either way every CAST_SWAY_P seconds. You have CAST_LINES lines. Drag back and let go: the weight flies the
   other way at CAST_POW tiles a second for every tile pulled (CAST_PULL at most; under CAST_SLACK it is no throw), plus the
   lantern's own swing, and falls at CAST_G. It catches a ring it passes within CAST_CATCH of. It is lost on the stone, at the
   end of its CAST_LINE of line, or after CAST_FLY seconds; either way it takes CAST_REEL to wind back. A ring shows only within
   CAST_GLOW of the lantern. Each ring caught is a rite charge on the next floor, CAST_MAX at most, and one caught past that gives
   back its line's weight; each line cast costs CAST_TITHE of the essence you arrive with, never under CAST_TITHE_MIN or over
   CAST_TITHE_MAX (Criss: a share alone swings too far between a poor run and a rich one), and never more in all than you arrived
   with. The walk lasts the whole shaft, unless your lines run out first (Criss and Gemini, #103: it ended too soon) */
const CAST_RINGS=5, CAST_LINES=4, CAST_MAX=3, CAST_TITHE=.1, CAST_TITHE_MIN=5, CAST_TITHE_MAX=20, CAST_SPEED=.85, CAST_W=2, CAST_RX=1.68,
  CAST_FIRST=3.6, CAST_GAP=[3,3.8], CAST_TAIL=3, CAST_CAP=34, CAST_SWAY=.55, CAST_SWAY_P=2.1, CAST_HAND=.32, CAST_PULL=2.2, CAST_SLACK=.35,
  CAST_POW=3.4, CAST_G=7, CAST_CATCH=.26, CAST_LINE=3.2, CAST_FLY=1.4, CAST_REEL=.45, CAST_GLOW=3, CAST_FY=.46;
/* The Smothering, in seconds and brightness levels (the dimmest wick is 1), as Criss tuned them on the Fold test (#106, #108):
   SMO_PLUMES plumes of SMO_WICKS wicks, their levels SMO_LEVELS, shuffled across the niches. In plume i the fumes take
   SMO_RISE[i] to climb to the wicks; any still lit when they arrive is smothered. From the second plume the wicks gutter: each
   swings up to SMO_DRIFT[i] levels either way (at least SMO_AMP_MIN of it), from one extreme to the other in SMO_PERIOD/2,
   never under SMO_B_MIN (auto-brightness crushes the dark end first). Fair by construction: at most one crossing a plume, none
   in its first SMO_CALM, and two wicks within SMO_TIE of each other both count as the dimmest. SMO_GAP between plumes, and
   before the first while the lantern sinks to its niches. A clean plume (in order, none smothered) deepens the lamp by
   SMO_DEPTH, SMO_DEPTH_MAX at most; a wrong snuff or a smothered plume is SMO_MAD dread on the next floor, SMO_MAD_MAX at most.
   All flames are one size: only their light ranks them (the pool on the wall, the halo, the flame's own strength) */
const SMO_PLUMES=3, SMO_WICKS=4, SMO_LEVELS=[1,1.45,1.95,2.5], SMO_RISE=[5.9,5.2,4.7], SMO_DRIFT=[0,.3,.5], SMO_AMP_MIN=.4,
  SMO_PERIOD=10, SMO_B_MIN=.6, SMO_B_MAX=3.6, SMO_TIE=.15, SMO_CALM=1.5, SMO_GAP=2.2, SMO_DEPTH=1, SMO_DEPTH_MAX=3, SMO_MAD=1,
  SMO_MAD_MAX=3, SMO_CAP=40, SMO_XS=[.16,.387,.613,.84];
/* The Winch, in tiles of the shaft and seconds (§5.5): the lantern sinks WINCH_SPEED tiles a second down a shaft whose walls
   stand at WINCH_W. WINCH_RIBS black ribs jut WINCH_JUT from the walls, WINCH_RIB_H thick: four alone, set WINCH_FIRST down and
   WINCH_GAP apart, and one pair across from each other (jutting WINCH_PAIR, the long end of the range) that leaves the shaft's
   tightest gap, its last purse hung just inside one tip. WINCH_ARMS arms reach WINCH_REACH out of slits in the stone: every
   WINCH_ARM_P seconds their fingers show for WINCH_FINGERS, then they are out for WINCH_ARM_OUT. Drag left or right: the lantern
   follows the thumb's sideways travel (WINCH_GAIN), WINCH_LAG behind on its cable, never faster than WINCH_TOP; it is WINCH_LR
   across each way of its middle and WINCH_LH up and down. WINCH_PURSES purses fall: a glint at the top marks where, WINCH_GLINT
   before it drops, and it takes WINCH_DROP to fall to the lantern. Within WINCH_CATCH of it when it arrives and the hook takes it.
   A rib or an arm touched is a snag: WINCH_SNAG oil (WINCH_SNAG_MAX at most), the lantern held still WINCH_LURCH, its glow down
   WINCH_DIM from WINCH_GLOW (never under WINCH_GLOW_MIN), and WINCH_GRACE before the next can count. A purse is WINCH_PURSE of
   what you arrive with, WINCH_PURSE_MIN to WINCH_PURSE_MAX; WINCH_RELIC of shafts, the last is the drowned man's and holds a relic
   instead. Every purse falls where the lantern can be, and can get to round the stone (winchReach): WINCH_REROLL tries, then where
   the last fell, then the nearest spot it can reach. The arms reach WINCH_REACH, across the middle (Criss, playing #111: the middle
   was a safe lane); one squeezed against the pair reaches WINCH_REACH_PAIR. The lantern swings on a cable fixed over the middle
   (winchSway): held, it chases the thumb with weight (WINCH_HAND); let go, it swings back to the middle, a damped pendulum of
   period WINCH_SWAY_P (damping WINCH_SWAY_Z). Every jerk of the cable (WINCH_JERK a second) knocks it, up to WINCH_KICK, WINCH_KICKS
   of them rolled with the shaft; the stone knocks it back with WINCH_BOUNCE of its swing */
const WINCH_SPEED=.9, WINCH_W=2, WINCH_RIBS=6, WINCH_JUT=[.8,1.3], WINCH_PAIR=[1.15,1.3], WINCH_RIB_H=.34, WINCH_FIRST=4.2, WINCH_GAP=[3,4],
  WINCH_TAIL=3.5, WINCH_ARMS=3, WINCH_REACH=1.9, WINCH_REACH_PAIR=1.2, WINCH_ARM_P=2.4, WINCH_FINGERS=.5, WINCH_ARM_OUT=.9, WINCH_ARM_H=.26, WINCH_PURSES=3,
  WINCH_GLINT=1, WINCH_DROP=.9, WINCH_CATCH=.35, WINCH_LAG=.12, WINCH_TOP=3, WINCH_GAIN=1, WINCH_LR=.2, WINCH_LH=.22,
  WINCH_GLOW=2.6, WINCH_DIM=.3, WINCH_GLOW_MIN=1.7, WINCH_LURCH=.6, WINCH_GRACE=1, WINCH_SNAG=1, WINCH_SNAG_MAX=3,
  WINCH_PURSE=.1, WINCH_PURSE_MIN=4, WINCH_PURSE_MAX=12, WINCH_RELIC=.25, WINCH_REROLL=6, WINCH_CAP=40, WINCH_FY=.46,
  WINCH_SWAY_P=2, WINCH_SWAY_Z=.1, WINCH_WARN=.3, WINCH_HAND=.15, WINCH_JERK=.85, WINCH_KICK=.8, WINCH_KICKS=40, WINCH_BOUNCE=.35;
const ROOMS={
  merchant:{n:'A Merchant’s Alcove',tag:'Merchant',d:'Something trades in the dark. Spend your essence on relics, wards and bindings before the stair burns it.'},
  shrine:{n:'A Bleeding Shrine',tag:'Shrine',d:'Make a pact: power, for a price.'},
  event:{n:'Something in the Dark',tag:'Unknown',d:'You hear something off the stair. You could go and look.'},
  rest:{n:'A Quiet Landing',tag:'Rest',d:'Tend the lamp. Restore oil, or deepen its reservoir.'},
  reliquary:{n:'A Forgotten Reliquary',tag:'Reliquary',d:'Another gift lies here, waiting to be taken.'},
  bones:{n:'The Knucklebones',tag:'Gamble',d:'Something hooded waits at a stone table. It will play knucklebones for the essence the stair would burn.'},
  deep:{n:'The Deep Stair',tag:'Elite',d:'No landing. The next floor is fiercer, with tougher creatures and more of them. Clear it and take a relic.'},
  /* Expansion 3, step 7: never drawn by makeDoors(); cageDoor() hangs it on a door after the doors are rolled */
  cage:{n:'A Locked Cage',tag:'Cage',d:'Someone from Saltmouth hangs over the drop in an iron cage. Pay essence to open it, or walk past.'}
};
const PACTS={
  flame:{n:'Feed the flame',d:'The lamp holds 4 less oil. Choose a relic.'},
  blood:{n:'Blood for essence',d:'Lose 5 oil. Gain 150 essence.'},
  curse:{n:'Embrace the curse',d:'Take a cursed relic, then choose a relic.'},
  name:{n:'Whisper a name',d:'Bind a Drowned Choir. Every madness threshold sits 2 lower for the rest of the run.'},
  forget:{n:'Forget a ward',d:'Lose a random ward from your arsenal forever. Choose two relics.'},
  burn:{n:'Burn your essence',d:'Lose all your essence. The lamp holds 6 more oil.'}
};
const HALL=[
  {k:'kit_galvanist',n:'The Galvanist',d:'A new kit: a mad scientist’s power grid of pylons, arc lamps and lightning.',cost:70},
  {k:'kit_bellringer',n:'The Bellringer',d:'A new kit: Agathe Vell, the blind bellringer, who sees the dark by its echoes.',cost:110},
  {k:'relics_deep',n:'Relics of the Deep',d:RELICS_RESTING?'Second Shadow joins the relic pool, and Leech Jar, Thunder Marrow and Dead Reckoning when they return to the stair.':'Leech Jar, Second Shadow, Thunder Marrow and Dead Reckoning join the relic pool.',cost:50},
  {k:'relics_forbidden',n:'Forbidden Relics',d:'Four cursed relics with great power join the pool: Choir in the Walls, Gilded Teeth, Hollow Crown, A Thousand Eyes.',cost:90},
  {k:'events_more',n:'Older Stories',d:'Three more things can happen off the stair.',cost:60},
  {k:'merchant_plus',n:'A Regular Customer',d:'Merchants stock one more relic.',cost:60}
];
const DEPTHS=['','Creatures have 15% more health.','Every floor carries an omen.','Each floor starts with 25% less essence.','Bosses have 30% more health.','The lamp holds 5 less oil.'];

