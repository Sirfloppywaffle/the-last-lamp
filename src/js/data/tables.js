/* ---------------- data ---------------- */
const FOES={
  crawler:{n:'Crawler',hp:26,spd:.95,oil:1,ess:4,col:'#5F8C79',r:.29},
  skitter:{n:'Skitterling',hp:12,spd:1.7,oil:1,ess:2,col:'#9C8558',r:.21},
  gnasher:{n:'Gnasher',hp:72,spd:.72,oil:2,ess:9,col:'#B04B3B',r:.36,bind:true},
  watcher:{n:'Watcher',hp:42,spd:.78,oil:1,ess:7,col:'#C9B98C',r:.31,bind:true,fly:true},
  shade:{n:'Shade',hp:30,spd:1.15,oil:1,ess:6,col:'#7B80C4',r:.27,veiled:true},
  wretch:{n:'Ichor Wretch',hp:34,spd:.95,oil:1,ess:7,col:'#8AA43B',r:.31,bind:true,split:2},
  shrieker:{n:'Shrieker',hp:52,spd:1,oil:1,ess:8,col:'#C278CF',r:.31,bind:true,aura:true},
  elite:{n:'Drowned Choirmaster',hp:380,spd:.5,oil:6,ess:45,col:'#5E9FB6',r:.46,aura:true,elite:true},
  /* the Keeper Below walks slower since the Throat has two roads (0.42 to 0.28): its road is 42 long, not 72, and at 0.42 the
     balance simulator found it reached the lamp nine runs in ten; at 0.28 it is under fire about as long as it was (Criss, 28 Nov 2026) */
  boss:{n:'The Keeper Below',hp:2600,spd:.28,oil:99,ess:0,col:'#B8433A',r:.6,boss:true,spawner:true},
  stalker:{n:'Abyssal Stalker',hp:32,spd:1.5,oil:2,ess:8,col:'#4F7FA6',r:.26,veiled:true},
  behemoth:{n:'Trench Behemoth',hp:420,spd:.35,oil:6,ess:35,col:'#7A8486',r:.55,heavy:true},
  boss2:{n:'The Primordial',hp:3400,spd:.38,oil:99,ess:0,col:'#7A4FB8',r:.75,boss:true,aura:true,spawner:true},
  /* a Herald: a named mid-floor terror. It drains heavy oil, but it is no boss, and it never ends the run by itself */
  lastkeeper:{n:'The Last Keeper',hp:440,spd:.42,oil:8,ess:40,col:'#C9A35A',r:.52,herald:true},
  tithetaker:{n:'The Tithe-taker',hp:400,spd:.5,oil:8,ess:0,col:'#9C8A4A',r:.5,herald:true},
  bellfather:{n:'The Bellfather',hp:520,spd:.36,oil:8,ess:40,col:'#8A6A44',r:.56,herald:true},
  /* the Nave's own (floor 3): Harpoons and Whaling Guns must aim at it, not at the ordinary creatures within GUARD_R of it */
  pallbearer:{n:'Pallbearer',hp:110,spd:.6,oil:2,ess:14,col:'#6B5F52',r:.42,guard:true},
  /* the Heart's own (floor 5): the first time it falls below half its life it tears through to another road (veinTick) */
  veinwalker:{n:'Veinwalker',hp:100,spd:.95,oil:2,ess:10,col:'#D8CFBE',r:.34,tear:true},
  /* the Many-Mouthed's own (patron:'mouths'): they climb for what you built, and leave nothing when they die */
  gibberer:{n:'Gibberer',hp:22,spd:1.25,oil:1,ess:0,col:'#B89A8C',r:.24,patron:'mouths'},
  gorger:{n:'Gorger',hp:56,spd:.8,oil:2,ess:0,col:'#80586F',r:.36,patron:'mouths'},
  husk:{n:'Choir-Husk',hp:95,spd:.7,oil:2,ess:0,col:'#8F9A86',r:.4,patron:'mouths'},
  /* never spawns: the look and name of the Keeper once it is bound to you */
  keeper:{n:'Bound Keeper',hp:1,spd:0,oil:0,ess:0,col:'#B0507A',r:.6,bound:true}
};
const GUARD_R=1.3;
/* the Veinwalker's tear: it opens VEIN_T seconds before it steps, and never opens with VEIN_NEAR tiles of road or less to go */
const VEIN_T=1, VEIN_NEAR=4;
const SPAWNABLE=Object.keys(FOES).filter(k=>!FOES[k].bound);

const WARDS={
  candle:{n:'Candle Ward',short:'Candle',cost:30,d:'Casts light, unveils Shades, and slows whatever walks in it.'},
  harpoon:{n:'Brine Harpoon',short:'Harpoon',cost:40,aim:true,d:'Fires barbed bolts at a single creature.'},
  salt:{n:'Salt Circle',short:'Salt',cost:20,path:true,d:'Poured on the path. Anything crossing it moves at half speed until the salt scatters.'},
  chime:{n:'Bone Chime',short:'Chime',cost:60,d:'Rings out in a circle, stunning everything nearby. The four nearest take its full strike, the rest half. A boss it stuns goes deaf to chimes for 4 seconds.'},
  trap:{n:'Hook Trap',short:'Trap',cost:35,path:true,d:'Rusted jaws set on the path. They snap shut on the first thing that walks in, seen or unseen, then reset.'},
  tithe:{n:'Tithe Bowl',short:'Tithe',cost:50,d:'Pays you essence for every creature that dies near it, and a tithe at every break between waves.'},
  effigy:{n:'Hex Effigy',short:'Effigy',cost:40,d:'A pinned doll. Everything that passes near it is hexed for a while and takes 40% more damage from every source.'},
  censer:{n:'Tar Censer',short:'Censer',cost:70,aim:true,d:'Lobs burning pitch that splashes a cluster. It hits whatever it lands on, lit or not.'},
  coil:{n:'Galvanic Coil',short:'Coil',cost:75,aim:true,d:'Throws lightning that leaps from creature to creature. Brine conducts: anything standing in salt takes double.'},
  lance:{n:'Whaling Gun',short:'Whaler',cost:90,aim:true,d:'A slow, enormous harpoon. Double damage to heavy creatures, elites and bosses.'},
  trypot:{n:'Try-pot',short:'Try-pot',cost:30,kit:'whaler',d:'An iron pot that renders the dead into whale oil. Build it where things die. Each Blubber Lamp drinks a measure from it as a wave begins. A full pot pours into the lamp, and whatever is left when the floor ends pours in too.'},
  grasp:{n:'Grasping Dead',short:'Grasp',cost:0,path:true,kit:'occultist',d:'Three bodies rise as arms from a full pile of bones on the path. They seize each creature that walks over them and hold it 2 seconds, seen or unseen, lit or dark. After six they crumble. Bosses they hold only a moment; Behemoths and fliers pass free.'},
  pylon:{n:'Pylon',short:'Pylon',cost:40,kit:'galvanist',d:'An iron mast hung with porcelain and a jar of stored lightning. It links to other pylons within 3.5 tiles with a live wire across the ground; anything crossing a wire is shocked and stunned, and lit for a moment, Shades too. A wire needs a moment to recharge after each shock. The grid must reach the lamp: a pylon in the lamp’s own light is the mains. Behemoths snap wires; fliers pass over.'},
  mirror:{n:'Signal Mirror',short:'Mirror',cost:45,kit:'lamplighter',d:'A mirror on an iron stand. Built in the lamp’s own light, it reflects the lamp in a beam 5 tiles long. Turn it between waves to aim the beam; it locks while the dark comes. The beam lights the ground it crosses, so you can build there, and burns whatever walks through it. A second mirror built in that beam, outside the lamp’s light, bounces it once more, burning half as hard. The light bounces no further.'},
  risen:{n:'The Risen',short:'Risen',cost:0,kit:'occultist',raised:true,d:'Raised from a pile of bones by the rite Raise the Dead. It bites whatever comes near, seen or unseen, harder for every bone it rose from and every tier of madness, and falls when the wave breaks.'},
  bellwire:{n:'Bell Wire',short:'Wire',cost:25,path:true,dark:true,kit:'bellringer',d:'A line of small bells strung across the path, and the one thing that can be strung in the dark. It does no harm: whatever crosses it is heard for 4 seconds, veiled or not, and its jangle hears whatever walks beside it. It rings again 2 seconds later. Three at most. Gnashers chew through it; fliers pass over.'},
  fork:{n:'Tuning Fork',short:'Fork',cost:35,kit:'bellringer',d:'A steel fork on a hollow box. It gives no light: it hums. It stands anywhere within 5 tiles of the lamp or 3.5 of another fork, lit or dark, and you can build inside its hum even in the dark. Wards there are blind: they strike only what is heard, so keep the bell ringing. A toll that reaches it rings again from it, carrying the sound further.'},
  tocsin:{n:'The Tocsin',short:'Tocsin',cost:60,kit:'bellringer',d:'An alarm bell cast as a mortar. It never aims at what is near it: when one of your Bell Wires jangles, there is a breath of silence, then it lobs a shell across the floor and bursts it on that wire, any distance away, in the dark or not. It reloads slowly, so where you string the wires is everything.'},
  weir:{n:'Weir',short:'Weir',cost:45,path:true,fork:true,dark:true,d:'A rotten floodgate set where the stair forks, lit or dark: it needs no light. It shuts one way; flip it between waves. Watchers fly over it. A Behemoth breaks it.'}
};
const BASE_WARDS=['candle','harpoon','salt','chime','trap','tithe','effigy'];
const GIFT_WARDS=['chime','censer','coil','lance'];
/* each kit builds its own candle and harpoon. Underneath they are still the candle and harpoon
   (same key, branches, relics and omens), so only their names and their one twist change */
const KIT_WARDS={
  lamplighter:{
    candle:{n:'Signal Candle',short:'Signal',d:'Casts light, unveils Shades, and slows what walks in it. Its light leaps up to 4 tiles to another Signal Candle, even across the dark.'},
    harpoon:{n:'Flare Harpoon',short:'Flare',d:'Fires barbed bolts at a single creature. Each bolt flares where it strikes, lighting what stands near it for a moment.'}
  },
  whaler:{
    candle:{n:'Blubber Lamp',short:'Blubber',d:'A lamp of rendered fat. It burns almost a tile wider than a candle, but it drinks: as each wave begins, every Blubber Lamp takes a measure from a Try-pot, or 1 oil from the lamp if the pots are dry.'},
    harpoon:{n:'Tether Harpoon',short:'Tether',d:'Fires barbed bolts on a line. The line holds what it strikes and slows it more the longer it holds, until the harpoon fires at something else.'}
  },
  galvanist:{
    candle:{n:'Arc Lamp',short:'Arc',d:'A glass bulb on a coil-wound post. It shines brighter than a candle but flickers: every few seconds in a wave it cuts out for half a second, and whatever needs its light goes dark with it. When it flares back on, everything in its light is shocked.'},
    harpoon:{n:'Lightning Rod',short:'Rod',d:'Fires copper-tipped bolts. Each one stays planted where it strikes for a few seconds, and while it stands it is a pylon: wires link to it, and coil lightning arcs through it.'}
  },
  bellringer:{
    harpoon:{n:'Clapper Harpoon',short:'Clapper',d:'Fires bronze-headed bolts that ring when they strike. What it hits is heard for 2 seconds, in the dark too, and knocked half a tile back down the path.'}
  },
  occultist:{
    candle:{n:'Corpse Candle',short:'Corpse',cost:0,d:'Free, and it needs no lamp: it burns on the dead. It can only stand beside the path where something died this floor, and each one uses up a body. It goes out when the wave ends.'},
    harpoon:{n:'Bone Spear',short:'Spear',d:'Fires a spear of sharpened bone at a single creature. The madder you are, the harder it hits: 25% more for each tier of madness.'}
  }
};
function wdef(type,k){const K=KIT_WARDS[k===undefined?kit():k]; return K&&K[type]?Object.assign({},WARDS[type],K[type]):WARDS[type];}
/* Signal Candles: how far their light leaps. Flare bolts: how wide and how long each flare burns */
const LEAP=4, GLINT_R=1.3, GLINT_T=1.5, GLINT_MAX=8, STAR_R=3, STAR_T=4;
/* Kindle: how long a creature burns, how far its light reaches, how hard it burns and how fast it runs */
const KINDLE_T=8, KINDLE_R=1.8, KINDLE_DPS=5, KINDLE_RUN=1.25, THREAD_T=2;
/* the Whaler: how much wider a Blubber Lamp burns; the Try-pot's reach, its measure and how many it holds;
   how fast the line's grip tightens and how far it goes; how often Reel In hauls. A measure is 3 oil of the dead, not 6 (Criss,
   29 Nov 2026): at 6 a pot made 2 to 3.5 measures a floor while each Blubber Lamp drinks one a wave, so every lamp cost the lamp
   2 to 4 oil a floor; at 3 the balance simulator has that about halved */
const BLUBBER_LIGHT=.8, POT_R=2.4, POT_MEASURE=3, POT_MAX=4, TETHER_RATE=.12, TETHER_MAX=.4, HAUL_EVERY=4;
/* the Occultist: how far from a body a Corpse Candle can stand; how many bones a pile holds, how near a death has to be
   to join a pile, and how many bodies a floor keeps (the oldest crumble first); what each tier of madness adds to a Bone Spear and
   to every horror; how fast an unbound horror charges, and what it deals (a base, and more for each point of its madness) */
/* the Galvanist's grid: how far pylons link and how many wires each holds; a wire's shock, stun and recharge; how long it lights
   what crosses it; Lightning Rods; the Arc Lamp's flicker and flare; Overload's price and Heat; the lamp's Static Burst */
const PYLON_LINK=3.5, PYLON_LINKS=3, WIRE_DMG=12, WIRE_STUN=.4, WIRE_RECHARGE=1.5, WIRE_REVEAL=1.2, ROD_T=5, ROD_MAX=2,
  ARC_LIGHT=.4, ARC_PERIOD=4, ARC_OFF=.5, ARC_DMG=6, ARC_STUN=.3, OVER_OIL=2, OVER_MUL=3, HEAT_COOL=10, HEAT_FRY=3,
  STATIC_TRIG=1.5, STATIC_R=2.5, STATIC_STUN=1.2, STATIC_CD=12,
  ANCHOR_T=8, ANCHOR_ID=-900000, CAGE_T=5, CAPTURE_VENT=2;
/* the Bellringer hears in the dark. A toll's ring: how fast it sweeps, how far it reaches, how long what it touches stays heard;
   Noise and what it calls; Bell Wires; the Clapper Harpoon; Peal and Cathedral; the Great Bell. A Perfect Toll cracks once, like any
   Toll: at two, every beat cracked the whole floor twice and five Clappers by the lamp carried the Keeper (Criss, v18.5.1).
   It makes full Noise too: at half, its Noise faded as fast as one beat in four seconds made it, so a Toll on every beat cracked
   and heard the whole floor for free, and two Clappers held the Drowned Nave with no oil lost (Criss, v18.5.2) */
const RING_SPD=8, TOLL_R=7, HEAR_T=1.5, NOISE_MAX=5, NOISE_FADE=8, NOISE_AFTER=2, NOISE_CALL=2, TOLL_SWING=3,
  WIRE_HEAR=4, WIRE_ECHO=1.5, WIRE_RING=2, BELLWIRE_MAX=3, CLAP_HEAR=2, CLAP_KNOCK=.5, PEAL_T=4, CATH_R=2, CATH_STUN=.5, PEAL_R=5, PEAL_HEAR=1, PERFECT_NOISE=1, PERFECT_CRACKS=1,
  GREAT_HEAR=4, GREAT_STUN=.5, GREAT_NOISE=3, GHOST_T=1.1, GHOST_MAX=24;
/* the Tocsin: the silence before it answers a Bell Wire, its shell's flight, damage and burst, its reload.
   Resonance: how many cracks shatter a creature (a boss, a Behemoth or elite), how long a crack lasts, what a shatter deals
   and to what is beside it. A Perfect Toll: how near the lamp's own beat the tap must fall */
const TOCSIN_DELAY=.6, TOCSIN_FLIGHT=.9, TOCSIN_DMG=40, TOCSIN_R=1.1, TOCSIN_RELOAD=5,
  RES_SHATTER=3, RES_BIG=5, RES_BOSS=8, RES_FADE=3, SHATTER_DMG=20, SHATTER_PCT=.1, SHATTER_BOSS=120, SHATTER_R=1, SHATTER_SPLASH=12,
  PERFECT_WIN=.25;
/* Tuning Forks: how far one can stand from the lamp or the last fork, how wide its hum (where she can build in the dark), how far
   its ring carries a toll on. Echoes: how strongly a toll returns off the walls. Footsteps: how often a heavy thing's tread ripples */
const FORK_LAMP=5, FORK_REACH=3.5, FORK_HUM=2.3, FORK_RING=3, FORK_DRONE=5, ECHO_HEAR=1, STEP_EVERY=.55, STEP_MAX=40;
/* the Signal Mirror's beam: how long, how wide each patch of its light, how hard it burns. Haul Away: how far it drags */
/* Haul Away: the net's reach, how far it drags (Behemoths a third as far), how long they stay tangled and how much that slows them;
   whatever is already on one of your lines is hauled too, wherever it is */
const MIRROR_LEN=5, MIRROR_R=.8, MIRROR_DPS=10, MIRROR_HIT=.5, MIRROR_BOUNCE=.5, NET_R=1.6, HAUL_BACK=3, HAUL_TIME=.45, TANGLE_T=3, TANGLE_SLOW=.5;
const GRASP_HOLD=2, GRASP_BOSS=.5, GRASP_GRIPS=6, RISEN_DMG=14, RISEN_RANGE=1.5, RISEN_RATE=1;
const CORPSE_REACH=1.5, PILE_MAX=3, PILE_GATHER=1.5, BODY_MAX=12, SPEAR_TIER=.25, DREAD_TIER=.1, HORROR_TIER=.2, UNBIND_SPD=7, UNBIND_BASE=30, UNBIND_PER=20;

const HORRORS={
  gnasher:{n:'Bound Gnasher',cost:30,mad:3,range:1.35,dmg:24,rate:.9,aim:true,d:'Bites whatever passes within reach. Brutal and short-ranged.'},
  watcher:{n:'Bound Watcher',cost:25,mad:2,range:3.4,dmg:5,rate:1.2,aim:true,d:'Its gaze is light. Everything in range is lit and unveiled, Shades included.'},
  wretch:{n:'Bound Wretch',cost:35,mad:3,range:2.5,dmg:4,rate:.8,poison:6,aim:true,d:'Spits ichor that poisons for 6 damage a second over 3 seconds.'},
  shrieker:{n:'Bound Shrieker',cost:40,mad:4,range:2,dmg:4,rate:1/3,push:1.3,d:'Every 3 seconds it screams everything in range backward along the path. Choirmasters and Heralds go back a third as far, and no scream moves the same one again for 3 seconds.'},
  elite:{n:'Bound Choir',cost:50,mad:5,range:2.4,dps:6,slow:.35,d:'A drowned hymn. Everything in range slows by 35% and rots for 6 damage a second.'},
  keeper:{n:'Bound Keeper',cost:90,mad:7,range:3.2,dmg:65,rate:.4,aim:true,d:'The conquered lord of the Throat. Colossal damage and range. Radiates dread that slows all nearby.'}
};

const TREES={
  harpoon:[
    {k:'speed',n:'Speed',t:[[35,'Reload 25% faster'],[50,'Reload 25% faster again'],[120,'Twin Reel: two bolts per shot']]},
    {k:'strength',n:'Strength',t:[[35,'+6 damage'],[55,'+8 damage'],[130,'Piercing Barb: bolts pass through everything in a line']]},
    {k:'sight',n:'Sight',t:[[30,'+0.4 range'],[45,'+0.4 range'],[110,'Deepwater Eye: fires into the dark and hits Shades']]}],
  candle:[
    {k:'glow',n:'Glow',t:[[15,'+0.5 light'],[25,'+0.5 light'],[50,'Beacon: wards in its light deal 20% more damage']]},
    {k:'wax',n:'Wax',t:[[15,'Slow rises to 30%'],[25,'Slow rises to 40%'],[50,'Tallow Snare: roots each creature for 1s the first time it enters']]},
    {k:'ember',n:'Ember',t:[[15,'Burns 3 damage a second in its light'],[25,'Burns 6 damage a second'],[50,'Pyre: anything dying in its light bursts for 12 damage']]}],
  chime:[
    {k:'res',n:'Resonance',t:[[40,'+0.25 range'],[60,'+0.25 range'],[140,'Choir of Bone: every ring sounds twice, striking again']]},
    {k:'toll',n:'Toll',t:[[40,'+0.3s stun'],[60,'+0.3s stun'],[140,'Deathknell: stunned creatures take 30% more damage from everything']]},
    {k:'marrow',n:'Marrow',t:[[40,'+6 damage'],[60,'+8 damage'],[140,'Shatter: its kills burst into shrapnel for 10 damage']]}],
  censer:[
    {k:'swing',n:'Swing',t:[[45,'Lobs 25% faster'],[65,'Lobs 25% faster again'],[150,'Volley: three lobs at once']]},
    {k:'pitch',n:'Pitch',t:[[45,'Leaves burning ground, 4 damage a second'],[65,'Burning ground, 7 damage a second'],[150,'Inferno: wider pools, 10 damage a second, lasting 4s']]},
    {k:'spread',n:'Spread',t:[[45,'+0.25 splash'],[65,'+0.25 splash'],[150,'Cluster: each lob splits into three']]}],
  lamp:[
    {k:'wick',n:'Wick',t:[[40,'+0.5 light'],[60,'+0.5 light'],[120,'Sunlamp: +0.5 light, and lamplight unveils Shades']]},
    {k:'reservoir',n:'Reservoir',t:[[35,'Refill 3 oil'],[50,'Refill 3 oil'],[100,'Wellspring: +1 oil after every wave']]},
    {k:'fire',n:'Fire',t:[[40,'Scorches creatures beside it, 6 damage a second'],[60,'Scorch rises to 10 damage a second'],[130,'Corona: 16 damage a second within 2.2 tiles']]}],
  trap:[
    {k:'barbs',n:'Barbs',t:[[30,'+20 damage'],[45,'+25 damage'],[90,'Bloodletting: what it catches bleeds 10 damage a second for 4s']]},
    {k:'spring',n:'Spring',t:[[30,'Resets 25% faster'],[45,'Resets 25% faster again'],[90,'Twin Jaws: snaps on two creatures at once']]},
    {k:'chain',n:'Chain',t:[[25,'Holds 0.5s longer'],[40,'Holds 0.5s longer'],[90,'Drag Below: hauls its catch 1.5 tiles back along the path']]}],
  tithe:[
    {k:'greed',n:'Greed',t:[[35,'+2 essence per death nearby'],[50,'+3 more per death'],[110,'Gilded Tithe: the tithe between waves triples']]},
    {k:'blood',n:'Blood',t:[[40,'Every 20 deaths nearby restore 1 oil'],[55,'Every 14 deaths restore 1 oil'],[120,'Blood Price: every 8 deaths nearby restore 1 oil']]},
    {k:'reach',n:'Reach',t:[[30,'+0.5 range'],[40,'+0.5 range'],[90,'Sacrament: creatures in its range move 20% slower']]}],
  effigy:[
    {k:'malice',n:'Malice',t:[[35,'Hexed creatures take 55% more'],[50,'Hexed creatures take 70% more'],[110,'Doom: hexed creatures burst for 18 when they die, hexing what they hit']]},
    {k:'pins',n:'Pins',t:[[30,'Hexed creatures bleed 4 damage a second'],[45,'Bleed rises to 8 a second'],[100,'Voodoo: every hit on a hexed creature echoes 30% onto another']]},
    {k:'wither',n:'Wither',t:[[30,'Hexed creatures move 12% slower'],[45,'They move 24% slower'],[100,'Unmasking: everything in its range can be seen, in the dark and veiled alike']]}],
  coil:[
    {k:'cap',n:'Capacitance',t:[[45,'+6 damage'],[60,'+8 damage'],[130,'Overcharge: every fourth discharge strikes for triple']]},
    {k:'cond',n:'Conduction',t:[[40,'Leaps to 1 more creature'],[55,'Leaps to 1 more, and loses nothing per leap'],[130,'Storm: leaps up to 2.6 tiles and stuns what it touches']]},
    {k:'freq',n:'Frequency',t:[[40,'Discharges 25% faster'],[55,'Discharges 25% faster again'],[120,'Static Field: everything in range takes 5 damage a second']]}],
  lance:[
    {k:'powder',n:'Powder',t:[[55,'+25 damage'],[75,'+35 damage'],[150,'Flensing: what it strikes takes 25% more damage from everything for 5s']]},
    {k:'breech',n:'Breech',t:[[50,'Reloads 25% faster'],[70,'Reloads 25% faster again'],[140,'Barbed Line: pins its target 1.5s, even heavy ones (bosses 0.5s)']]},
    {k:'spy',n:'Spyglass',t:[[40,'+0.6 range'],[55,'+0.6 range'],[120,'Deep Sight: fires into the dark and at veiled things']]}]
};
/* a kit's own ward swaps one branch for one that fits it; the other two stay as they are */
/* a branch in a kit's own words: the same key and costs (so the same effect underneath), a new name and new lines */
function rb(base,n,lines){return {k:base.k,n,t:base.t.map((x,i)=>[x[0],lines[i]||x[1]])};}
const [GLOW,WAX,EMBER]=TREES.candle, [SPEED,STRENGTH]=TREES.harpoon, [WICK,RESERVOIR]=TREES.lamp;
const KIT_TREES={
  lamplighter:{
    candle:[rb(GLOW,'Lens',['A polished lens: +0.5 light','A finer lens: +0.5 light','Beacon: wards in its light deal 20% more damage']),
      {k:'signal',n:'Signal',t:[[15,'Its light leaps 1 tile further'],[25,'Leaps 1 tile further again'],[50,'Fire Thread: anything that crosses its threads catches fire']]},
      rb(EMBER,'Burner',['The lantern runs hot: its light burns 3 damage a second','Hotter: 6 damage a second','Pyre: anything dying in its light bursts for 12 damage'])],
    harpoon:[rb(SPEED,'Windlass',['A quicker crank: reloads 25% faster','Reloads 25% faster again','Twin Reel: two flare bolts per shot']),
      rb(STRENGTH,'Heavy Bolts',['+6 damage','+8 damage','Piercing Flare: bolts pass through everything in a line']),
      {k:'flare',n:'Flare',t:[[30,'Flares burn wider'],[45,'Flares burn a second longer'],[110,'Starshell: every fourth bolt lights a wide circle for 4 seconds']]}]
  },
  whaler:{
    candle:[rb(GLOW,'Fat',['More fat in the dish: +0.5 light','A heaped dish: +0.5 light','Beacon: wards in its light deal 20% more damage']),
      rb(WAX,'Smoke',['Its greasy smoke slows by 30%','Thicker smoke: slows by 40%','Tar Snare: the smoke roots each creature for 1s the first time it enters']),
      {k:'reek',n:'Reek',t:[[15,'Its smoke clings: what leaves its light stays slowed 2 seconds'],[25,'It clings 4 seconds'],[50,'Lure: at a fork, everything but a boss takes the way it lights']]}],
    harpoon:[rb(SPEED,'Winch',['A geared winch: reloads 25% faster','Reloads 25% faster again','Twin Reel: two lines per shot']),
      rb(STRENGTH,'Iron',['A heavier iron: +6 damage','+8 damage','Through-Iron: bolts pass through everything in a line']),
      {k:'line',n:'Line',t:[[30,'The line slows by up to 55%'],[45,'The line holds a tile further out'],[110,'Reel In: every 4 seconds the line hauls its catch a tile back']]}]
  },
  galvanist:{
    candle:[rb(GLOW,'Filament',['A thicker filament: +0.5 light','+0.5 light again','Floodlight: wards in its light deal 20% more damage']),
      rb(WAX,'Field',['Its field numbs: what stands in it slows by 30%','Slows by 40%','Seize: the first time each creature enters, the current locks its limbs for 1s']),
      {k:'spark',n:'Spark',t:[[15,'Its flare shocks for 4 more'],[25,'4 more again'],[50,'Steady Current: it never cuts out, and still flares']]}],
    harpoon:[rb(SPEED,'Solenoid',['A stronger solenoid: fires 25% faster','Fires 25% faster again','Twin Rods: two bolts per shot']),
      rb(STRENGTH,'Copper',['A heavier copper tip: +6 damage','+8 damage','Arc Bolt: bolts pass through everything in a line']),
      {k:'charge',n:'Charge',t:[[30,'Rods stand 2 seconds longer'],[45,'Each harpoon keeps 3 rods'],[110,'Thunderhead: a rod bursts when it falls, shocking all within 1.5 tiles']]}],
    pylon:[{k:'volt',n:'Voltage',t:[[30,'Its wires shock for 6 more'],[45,'8 more again'],[100,'Arc Flash: its wires stun twice as long']]},
      {k:'span',n:'Span',t:[[25,'Links 0.5 tiles further'],[40,'0.5 further again'],[90,'Relay: it holds 2 more wires']]},
      {k:'cap',n:'Capacitor',t:[[30,'Its wires recharge 20% faster'],[45,'20% faster again'],[100,'Insulated: an Overload never fries it']]}],
    lamp:[rb(WICK,'Carbon',['Thicker carbons: +0.5 light','+0.5 light again','Floodlamp: +0.5 light, and lamplight unveils Shades']),
      rb(RESERVOIR,'Accumulator',['Refill 3 oil','Refill 3 oil','Wellspring: +1 oil after every wave']),
      {k:'dynamo',n:'Dynamo',t:[[40,'Every wire recharges 20% faster'],[60,'20% faster again'],[130,'Static Burst: when something comes close, the lamp discharges and stuns everything near it, then recharges']]}]
  },
  bellringer:{
    fork:[{k:'pitch',n:'Pitch',t:[[15,'Its hum spreads 0.5 tiles wider'],[25,'0.5 wider again'],[50,'Long Note: the next fork can stand 2 tiles further from it']]},
      {k:'sustain',n:'Sustain',t:[[15,'What its ring hears stays heard 0.5s longer'],[25,'1s longer'],[50,'Drone: it rings by itself every 5 seconds of a wave, with no Noise']]},
      {k:'overtone',n:'Overtone',t:[[15,'Its ring carries 0.5 tiles further'],[25,'0.5 further again'],[50,'Overtone: its ring hears veiled things too, and cracks twice']]}],
    harpoon:[rb(SPEED,'Crank',['A quicker crank: fires 25% faster','Fires 25% faster again','Twin Clappers: two bolts per shot']),
      rb(STRENGTH,'Bronze',['Heavier bronze: +6 damage','+8 damage','Tolling Bolt: bolts pass through everything in a line']),
      {k:'ring',n:'Ring',t:[[30,'What it strikes is heard 1 second longer'],[45,'Its knock sends them a quarter tile further'],[110,'Peal Bolt: each strike rings out, hearing everything within 1.5 tiles, veiled too']]}],
    bellwire:[{k:'chord',n:'Chord',t:[[20,'Its jangle hears 0.5 tiles further'],[30,'0.5 further again'],[70,'Carillon: what its jangle hears is staggered for half a second']]},
      {k:'rope',n:'Rope',t:[[20,'Rings again half a second sooner'],[30,'Half a second sooner again'],[70,'Tarred Rope: Gnashers cannot chew through it']]},
      {k:'linger',n:'Linger',t:[[20,'What it hears stays heard 1 second longer'],[30,'1 second longer again'],[70,'Marked: what it hears takes 15% more damage while heard']]}],
    tocsin:[{k:'powder',n:'Powder',t:[[40,'+15 damage'],[60,'+20 damage'],[130,'Grapeshot: its burst is 0.6 tiles wider']]},
      {k:'breech',n:'Breech',t:[[40,'Reloads 20% faster'],[60,'20% faster again'],[130,'Ready Rounds: it holds two shells']]},
      {k:'clang',n:'Clang',t:[[35,'Its burst rings: what it hits is heard 2 seconds, veiled too'],[50,'And staggered for half a second'],[120,'Crack Shot: its burst lays two cracks, not one']]}],
    lamp:[rb(WICK,'Votive',['A votive wick: +0.5 light','+0.5 light again','Sanctuary Lamp: +0.5 light, and lamplight unveils Shades']),
      rb(RESERVOIR,'Font',['Refill 3 oil','Refill 3 oil','Wellspring: +1 oil after every wave']),
      {k:'peal',n:'Peal',t:[[60,'The lamp tolls on its own every 4 seconds of a wave, 5 tiles out, and makes no Noise'],[80,'It tolls every 3.5 seconds'],[150,'Cathedral: every toll of the lamp staggers everything within 2 tiles for half a second']]}]
  },
  /* a Corpse Candle burns one wave, so it takes no branches */
  occultist:{
    candle:[],
    harpoon:[rb(SPEED,'Sinew',['Corded sinew: hurls 25% faster','Hurls 25% faster again','Twin Spears: two spears per throw']),
      rb(STRENGTH,'Splinter',['A sharper splinter: +6 damage','+8 damage','Splintering Spear: it passes through everything in a line']),
      {k:'dread',n:'Dread',t:[[30,'Each tier of madness adds 10% more'],[45,'Each tier adds 10% more again'],[110,'Soul Spear: what it kills leaves its sigil, if its kind can be bound']]}]
  }
};
TREES.pylon=KIT_TREES.galvanist.pylon;
TREES.bellwire=KIT_TREES.bellringer.bellwire;
TREES.tocsin=KIT_TREES.bellringer.tocsin;
TREES.fork=KIT_TREES.bellringer.fork;
function treeOf(type,k){const K=KIT_TREES[k===undefined?kit():k]; return K&&K[type]?K[type]:TREES[type];}
const TARGETS=[['first','First'],['last','Last'],['strong','Strongest']];
const RITES={
  flare:{n:'Flare',cd:28,d:'Everything on the floor is lit and unveiled for 5 seconds.'},
  pillar:{n:'Pillar of Salt',cd:22,d:'Tap the board. Everything nearby freezes for 2.5 seconds and takes 10 damage.'},
  bell:{n:'Drowning Bell',cd:34,d:'Every creature on the floor takes 25 damage, lit or not.'},
  wisp:{n:'Will-o’-Wisp',cd:30,fork:true,d:'Tap a way at a fork. For 8 seconds, everything that reaches the fork follows the wisp, whatever it wants. Bosses ignore it.'},
  name:{n:'Name the Thing',cd:0,d:'Once per floor. Tap a visible creature and its whole kind takes 60% more damage until the floor ends.'},
  kindle:{n:'Kindle',cd:30,kit:'lamplighter',d:'Tap a creature you can see. It burns for 8 seconds: it lights the dark around it, wakes your wards there, and takes fire damage, but it runs faster. Bosses burn without running.'},
  anchor:{n:'Grounding Anchor',cd:30,kit:'galvanist',d:'Tap anywhere to drive a grounding spike into the floor for 8 seconds. Every powered pylon within 3.5 tiles is forced to link to it. Its wires never shock: they make a cage. A creature you could bind that dies inside a triangle of the Anchor and two wired pylons is caught; tap it within 5 seconds to capture it. The Anchor burns out when it catches something, and a capture draws 2 Heat out of your grid.'},
  overload:{n:'Overload',cd:0,oil:OVER_OIL,kit:'galvanist',d:'Paid in oil, not time: 2 oil, and every live wire fires at once at triple strength, arcs leap between your pylons, and every wire recharges. Each Overload adds Heat, which cools 1 every 10 seconds. Cast at 3 Heat or more, it fries your hardest-worked pylons.'},
  haul:{n:'Haul Away',cd:24,kit:'whaler',d:'Tap the path to cast a whaling net. Everything under it, and everything already on one of your lines, is hauled 3 tiles back down the path and left tangled, 50% slower for 3 seconds. Behemoths are dragged only a tile; bosses only tangle.'},
  raise:{n:'Raise the Dead',cd:30,kit:'occultist',d:'Tap a pile of bones. Its dead stand up beside the path as a Risen that bites whatever comes near, seen or unseen, until the wave breaks. The more bones, the harder it bites.'},
  unbind:{n:'Unbind',cd:25,kit:'occultist',d:'Tap one of your horrors on the board. It breaks its binding and charges down the path toward where they come from, tearing through everything in its way. Then it is gone for good.'},
  toll:{n:'Toll',cd:TOLL_SWING,kit:'bellringer',d:'The lamp tolls. A ring sweeps 7 tiles out from it, and everything it touches is heard for 1.5 seconds: outlined in the dark, veiled or not, and every ward can strike it. Each toll makes Noise. At 5 Noise the dark answers, and two Abyssal Stalkers climb toward the sound. With Peal, tap it on the lamp’s own beat for a Perfect Toll: half again as far, and faster. It makes as much Noise as any Toll.'},
  greatbell:{n:'The Great Bell',cd:30,kit:'bellringer',d:'One huge toll across the whole floor. Everything is heard for 4 seconds, veiled or not, and staggered for half a second. It makes 3 Noise.'},
  ebb:{n:'The Ebb',cd:30,patron:'mother',d:'The water draws back. Everything standing in it is dragged 2 tiles back down the path. Bosses and Behemoths hold their ground.'},
  feed:{n:'Feed the Dark',cd:22,patron:'mouths',d:'The lamp gutters for 2.5 seconds and burns 1.2 smaller. Everything within 3 tiles of it is dragged 1.5 tiles back (a Behemoth a third as far, never a boss), and your horrors strike twice as fast and into the dark. In a wave, you carry 4 dread until it breaks.'}
};
const RELICS={
  tallow:{n:'Tallow of Saints',d:'Your wards that stand in the outermost tile of the lamp’s own light fire 25% faster. When the lamp shrinks, the edge moves in with it.',lore:'Rendered from three drowned saints. Its flame blesses only the edge, where the light meets the dark.'},
  reserve:{n:'Oil Reserve',d:'Restore 4 oil. Oil you gain past the brim is not lost: it spills, 8 at most. In a wave, the spill burns on the path under the foremost creature in the lamp’s light.',lore:'A copper cistern strapped under the burner. Overfill it and it weeps fire down the steps.'},
  whetted:{n:'Whetted Barbs',d:'Your harpoon and Whaling Gun leave a barb in what they strike, three at most, each slowing it 10%. When it dies, each barb tears free into the nearest thing you can see within 2.5 tiles, for half the blow.',lore:'Filed backward on sharkskin, so the iron goes in smooth and comes out only through another body.'},
  saltflats:{n:'Salt Flats',d:'Two Salt Circles within 2.5 tiles of each other salt the path between them. A bridge wears the nearer circle, and refilling one refills both.',needs:['salt'],lore:'Cut from the bed of a sea that dried before the stair was dug. Two grains remember the bed that joined them.'},
  quiet:{n:'Quiet Mind',d:'Build, upgrade and cast nothing for 10 seconds of a wave and you are still: madness counts 3 lower, and your next ward or upgrade costs 30% less. Acting ends it. A Toll does not.',lore:'Ear-plugs of cold lead and beeswax. The sea still roars, but outside your skull.'},
  wax:{n:'Sealing Wax',curse:true,d:'As each floor’s first wave begins, your striking ward nearest the lamp is sealed, and one more for each horror you field (three at most). Each lowers madness by 1, and what it strikes takes 25% more for 4 seconds. But it fires 30% slower and cannot be sold.',lore:'Red tallow and powdered bone. What it shuts stays shut until the floor is done.'},
  bounty:{n:'Bounty of the Deep',curse:true,d:'Kills on the far half of the path, toward where they climb out, pay 40% more essence. Kills on the near half pay 25% less. Water always counts as far.',lore:'A grappling iron tangled in kelp and coin. The deep pays those who go down to meet it.'},
  binder:{n:'Binder’s Thread',d:'Bindable creatures leave their sigil twice as often.'},
  ledger:{n:'Brined Ledger',needs:['salt'],d:'Salt Circles also burn whatever stands in them, 6 damage a second.'},
  veil:{n:'Mourning Veil',d:'Shades and Abyssal Stalkers can be seen wherever there is light.'},
  key:{n:'Ossuary Key',d:'Merchants sell on bone credit, down to −25 essence, paid out of the next floor’s purse. For the first two waves after you buy, kills within 2.5 tiles of the lamp pay 3 more.',lore:'Carved from a debtor’s collarbone. The vault opens on a promise and collects at the bottom step.'},
  compass:{n:'Drowned Compass',d:'The stair forks into four doors instead of three.'},
  blackwick:{n:'Black Wick',curse:true,d:'The lamp burns 1.2 tiles wider, but loses 1 oil at the start of every wave.'},
  glass:{n:'Glass Lantern',curse:true,d:'The lamp holds 6 less oil, but everything you field deals 15% more damage.'},
  leech:{n:'Leech Jar',pack:'relics_deep',d:'A kill feeds the jar only if it dies held, stunned, on a line, tangled, in salt or in water. At 8 the jar bursts: 1 oil, and everything in the lamp’s light bleeds 15 over 3 seconds and walks 30% slower.',lore:'Stoppered with pitch and full of blind black ribbons. They will not drink from blood that runs fast.'},
  shadow:{n:'Second Shadow',pack:'relics_deep',needs:['effigy'],d:'Hexes linger twice as long after leaving an Effigy.'},
  marrow:{n:'Thunder Marrow',pack:'relics_deep',needs:['chime','trap','grasp','pylon','coil'],d:'When a ward of yours stuns, shocks or seizes a creature, thunder leaps to your nearest striking ward within 2.5 tiles of it: that ward fires at once and deals 25% more for 3 seconds. Each ward sends it once every 3 seconds. In the Wrong Sun’s glare it leaps to two.',lore:'The split femur of a storm-struck whale, still humming. Strike it and the iron beside it answers.'},
  /* Dead Reckoning keeps Witch Salt's key, so a saved run that carried Witch Salt carries this */
  witchsalt:{n:'Dead Reckoning',curse:true,pack:'relics_deep',notKit:['bellringer'],d:'The lamp burns 1.5 tiles smaller, and every light you build costs double: candles, forks, pylons, wires, try-pots, mirrors. A ward past the edge of the lamp\'s own light, where only your lights reach, strikes 40% farther and deals 25% more. The Occultist\'s candles stay free, but shine 40% less far out there. Tap a ward to see if it counts.',lore:'A brass octant with its mirrors smoked black. You chart the shoals by what strikes the hull.'},
  choirwalls:{n:'Choir in the Walls',curse:true,pack:'relics_forbidden',d:'Horrors cost no madness, but a horror you field is never yours again. Recall it, or carry it to the stair, and it goes into the walls: your roster loses it.',lore:'Plaster over a hollow wall, warm to the touch. Lay your ear to it and something you bound is humming, a little out of tune.'},
  gilded:{n:'Gilded Teeth',curse:true,pack:'relics_forbidden',d:'Every kill pays 2 more essence, but the stair burns all essence except your salvage.'},
  hollow:{n:'Hollow Crown',curse:true,pack:'relics_forbidden',d:'Every gift offers one more choice, but the lamp holds 4 less oil.'},
  eyes:{n:'A Thousand Eyes',curse:true,pack:'relics_forbidden',d:'Everything in light can be seen, veiled or not, but every madness threshold sits 2 lower.'}
};
/* while patrons were tested, the relics that only changed a number rested off the stair (#29). The Relic Overhaul (#89)
   gave each a rule instead, so they are back. Turn this on again to rest the keys in RESTING */
const RELICS_RESTING=false;
const RESTING=['tallow','whetted','bounty','reserve','quiet','wax','key','saltflats','marrow','witchsalt','leech'];
function resting(k){return RELICS_RESTING&&RESTING.includes(k);}
/* the overhauled relics (#89). Oil Reserve: what it restores, how much spill it holds, how fast the spill burns (oil a second) and the fire it
   lays (damage a second, for how long). Tallow of Saints: how deep its edge, how much shorter a ward's wait there. Whetted Barbs: how many
   barbs, each one's slow, how far a torn barb flies and for how much of the blow. Salt Flats: how near two circles bridge. Quiet Mind: how
   long you wait, how much lower madness counts, what your next build costs. Sealing Wax: how many seal, how much longer a sealed ward waits,
   its mark and how long it lasts. Bounty of the Deep: far half, near half. Ossuary Key: credit, for how many waves, how near the lamp, how
   much more. Leech Jar: kills to burst, oil, its bleed, how long, its slow. Thunder Marrow: how far it leaps, each ward's wait, how long the
   struck ward hits harder and by how much. Dead Reckoning: how much smaller the lamp, how much farther and harder beyond its light,
   what your lights cost (×), and how far the Occultist's free Corpse Candles shine beyond the lamp's light (×) */
const RESERVE_OIL=4, SPILL_MAX=8, SPILL_DRAIN=.4, SPILL_DPS=14, SPILL_T=3,
  TALLOW_RIM=1, TALLOW_CD=.8, BARB_MAX=3, BARB_SLOW=.1, BARB_R=2.5, BARB_HIT=.5, BRIDGE_R=2.5,
  STILL_T=10, STILL_MAD=3, STILL_DISC=.7, WAX_MAX=3, WAX_CD=1/.7, WAX_MARK=1.25, WAX_MARK_T=4,
  BOUNTY_FAR=1.4, BOUNTY_NEAR=.75, KEY_CREDIT=25, KEY_WAVES=2, KEY_R=2.5, KEY_ESS=3,
  LEECH_N=8, LEECH_OIL=1, LEECH_DMG=15, LEECH_T=3, LEECH_SLOW=.3,
  MARROW_R=2.5, MARROW_CD=3, MARROW_T=3, MARROW_DMG=1.25, RECKON_LAMP=1.5, RECKON_RANGE=1.4, RECKON_DMG=1.25,
  RECKON_COST=2, RECKON_CORPSE=.6;
/* the wards that strike: what Sealing Wax seals and where Thunder Marrow's thunder lands */
const STRIKERS=['harpoon','lance','coil','censer','chime'];
/* patrons: old things below the stair that offer gifts, and remember every one (#30). Each offering raises that patron's
   Attention; at each threshold it changes your floors. The Drowned Mother is the first: her price is water on the path */
const PATRONS={
  mother:{n:'The Drowned Mother',glyph:'≈',ic:'pt-mother',
    d:'She lies under all the water below the stair. She gives freely, and she remembers everything she gives.',
    tiers:[{at:1,n:'Noticed',d:'Water stands on the path of every floor. Its current carries creatures through it 30% faster.'},
           {at:3,n:'Watched',d:'The water rises: as each wave begins, the flood creeps one tile further up the path.'},
           {at:5,n:'Claimed',d:'Whatever walks in her water goes under. It cannot be seen or struck there unless something unveils it.'}]},
  sun:{n:'The Wrong Sun',glyph:'☼',ic:'pt-sun',
    d:'An alien light that burns above the dark stair. It shines without heat and sears whatever stands beneath its glare.',
    tiers:[{at:1,n:'Noticed',d:'Three bright spots burn on the path of every floor. Whatever stands in one is seen. But a Stalker that crosses one has seen the lamp, and runs 40% faster for 3 seconds.'},
           {at:3,n:'Watched',d:'The glare spreads onto the stone beside each spot, and sears whatever stands in a spot, 3 a second. As each wave begins, another spot opens.'},
           {at:5,n:'Claimed',d:'Your wards that stand in the glare fire 25% slower.'}]},
  /* the third (#83, from Gemini's design, reviewed by Claude): its price is creatures shaped by what you build, and dread */
  mouths:{n:'The Many-Mouthed',glyph:'ᗯ',ic:'pt-mouths',
    d:'It gnaws at the roots of the stair, where the names were eaten. It lends you teeth, and comes up to count them.',
    tiers:[{at:1,n:'Noticed',d:'Its creatures climb with every wave, shaped by what you build: Gibberers for your wards, Gorgers for your horrors. Nothing it sends leaves essence, bones or sigils.'},
           {at:3,n:'Watched',d:'You carry 3 dread on every floor, and one more of its creatures climbs each wave. Gorgers snuff candles and silence forks too.'},
           {at:5,n:'Claimed',d:'A Choir-Husk climbs with every wave and veils whatever walks near it. Bindings may break at Whispers, and half the time at Slipping or deeper.'}]}
};
/* the water: how fast its current carries them, how much floods at first, how far it can rise */
const CURRENT=1.3, FLOOD_N=2, FLOOD_LEN=3, FLOOD_MAX=14, NEAR_WATER=1.5, PATRON_BREAK=.15;
/* the Wrong Sun's spots: how many burn at first and at most; how far the glare reaches once Watched; its burn;
   how much faster a sighted Stalker runs, and for how long; how much slower a ward in the glare fires (cooldown ×);
   Solar Glare's burst. 3 a second: measured with no wards, 8 let three spots take 25 of a floor-one Crawler's 30 health and
   twelve kill anything before a ward fired (Gemini's first 15 was worse). At 3, three spots take about a third, and a floor has too few waves to reach eight */
const SPOT_N=3, SPOT_MAX=8, SPOT_GLARE=1.5, SUN_DPS=3, SIGHT_RUN=1.4, SIGHT_T=3, SUN_SLOW=1/.75, SPEC_SLOW=1/.8, GLARE_DMG=20, GLARE_R=.9, ALIEN_BURN=4, ASH_BURN=6;
/* the Many-Mouthed. Dread: Watched's 3, 2 for each Gibberer alive (6 at most). A Gibberer's chatter reaches 1.6 tiles, and a ward
   there waits a quarter longer between shots. A Gorger lashes its tongue 2 tiles at a horror (1.8 at a candle or fork once
   Watched) every 4.5 seconds: 2 seconds dazed or snuffed, 8 health back; horrors hurt it 35% less. A Choir-Husk veils what walks
   within 1.8 tiles. Measured against floor one (wave 1 is 330 health): three Gibberers add 23%, two Gorgers 39% */
const MOUTH_DREAD=3, GIB_DREAD=2, GIB_DREAD_MAX=6, GIB_R=1.6, GIB_SLOW=1.25, GORGE_R=2, GORGE_WARD_R=1.8, GORGE_CD=4.5, GORGE_FIRST=1.5, GORGE_T=2, GORGE_HEAL=8, GORGE_RESIST=.65, HUSK_R=1.8;
/* its offerings. Open Your Ears: 4 dread, wards 20% quicker from Whispers, flickers twice as often. The Dark Bites First: 10 and a
   tile back (a third for a Behemoth, none for a boss), the lamp half a tile smaller. Feed the Dark: 2.5 seconds, 1.2 light, 4 dread
   once a wave, 1.5 tiles back within 3 of the lamp. Salted Teeth: 7 a step, 0.45s off the horror's wait, 2 salt a step, within
   1.5 of a horror. Living Bait: within 2 of a horror, 0.8 tiles back, 1 dread a snap, 3 at most a wave. Hollow Effigy: 2 dread
   each, a hexed creature walks 25% slower, horrors reach it half a tile further. Teeth on the Thread: 8 and a 0.3s hold a link;
   horrors reach a Kindled creature a tile further and hurt it a quarter more. Blood in the Try-pot: twice the render, horrors
   strike what is on the line 40% faster, the line snaps 1.5 tiles back. Wired Specimens: a shock sheds half a second.
   The Answering Choir: a quarter second of striking into the dark */
const EARS_DREAD=4, EARS_FAST=.8, BITE_DMG=10, BITE_BACK=1, BITE_LAMP=.5, FEED_T=2.5, FEED_LIGHT=1.2, FEED_DREAD=4, FEED_R=3, FEED_BACK=1.5,
  SALT_TEETH=7, SALT_SHAVE=.45, SALT_R=1.5, BAIT_R=2, BAIT_BACK=.8, BAIT_DREAD_MAX=3, EFFIGY_DREAD=2, EFFIGY_SLOW=.75, EFFIGY_REACH=.5,
  THREAD_BITE=8, THREAD_HOLD=.3, KINDLE_REACH=1, KINDLE_BITE=1.25, POT_BLOOD=2, LINE_FAST=1.4, LINE_SNAP=1.5, ARC_SHED=.5, CHOIR_DEEP=.25;
/* offerings change what you do, not just a number. A kit's own (kit:) only reach that kit; an offer of three holds at most one */
const OFFERINGS={
  brine:{p:'mother',n:'Brine Pools',need:()=>run.wards.includes('salt'),d:'Your Salt Circles turn to brine. They no longer slow: each pool drags whatever wades into it a tile back, once. Bosses and Behemoths wade on.'},
  undertow:{p:'mother',n:'Undertow',need:()=>run.wards.includes('harpoon'),d:'A harpoon bolt that strikes something standing in water holds it under for a second. A boss, for a moment.'},
  hymn:{p:'mother',n:'Hymn Under the Water',need:()=>run.wards.includes('chime'),d:'Everything standing in water hears your Bone Chimes, wherever it is. Each ring strikes and stuns it too.'},
  milk:{p:'mother',n:'Her Milk',d:'What dies in water feeds the lamp: every 4 deaths there restore 1 oil.'},
  cradle:{p:'mother',n:'The Cradle',d:'Once, when a creature would put the lamp out, she catches it and leaves it 5 oil. Not a boss. When she does, her Attention rises by 2.'},
  ebb:{p:'mother',n:'The Ebb',need:()=>!run.rites.includes('ebb')&&run.rites.length<4,d:'A new rite. The water draws back, and drags everything standing in it 2 tiles back down the path. Bosses and Behemoths hold their ground.'},
  still:{p:'mother',kit:'lamplighter',n:'Still Water',d:'Signal Candles that stand beside water pass their light to each other through it, however far apart.'},
  drowned:{p:'mother',kit:'lamplighter',n:'Drowned Flares',d:'A flare bolt that strikes something standing in water floats there, and burns three times as long.'},
  deep:{p:'mother',kit:'whaler',n:'Into the Deep',d:'Whatever is on your line cannot move while it stands in water, for up to 3 seconds a catch. Bosses and Behemoths still can.'},
  livewater:{p:'mother',kit:'galvanist',n:'Live Water',d:'A wire that touches water electrifies it: each time it shocks something, everything standing in that water is shocked too.'},
  drownedpeal:{p:'mother',kit:'bellringer',n:'The Drowned Peal',d:'Her water carries the bell. Every time the lamp tolls, whatever stands in her water is heard, anywhere on the floor, veiled or not.'},
  lullaby:{p:'mother',kit:'bellringer',n:'Her Lullaby',d:'She hums the dark to sleep. Noise fades twice as fast, but your Toll reaches 2 tiles less far.'},
  ground:{p:'mother',kit:'galvanist',n:'Grounded',d:'A pylon that stands beside water never fries, and while one does, your grid sheds Heat twice as fast.'},
  graves:{p:'mother',kit:'occultist',n:'Wet Graves',d:'A Corpse Candle that stands beside water does not go out when the wave ends.'},
  souls:{p:'mother',kit:'occultist',n:'Drowned Souls',d:'Whatever dies in water leaves its sigil, if its kind can be bound.'},
  fat:{p:'mother',kit:'whaler',n:'Her Fat',d:'A Blubber Lamp that stands beside water drinks from it as a wave begins, not from your pots or your lamp.'},
  /* The Wrong Sun offerings */
  aliencandle:{p:'sun',n:'Alien Spectrum',need:()=>run.wards.includes('candle'),d:'Your candles burn the wrong colour. Whatever walks in their light is seared, 4 a second however many candles reach it, but your wards that stand in it fire 20% slower.'},
  solarflare:{p:'sun',n:'Solar Glare',d:'When you cast Flare, every bright spot bursts: 20 to everything within a tile of it. An Arc Lamp’s flare bursts the spots in its light.'},
  sunbeam:{p:'sun',n:'Searing Rays',d:'Whatever stands in a bright spot is seared, 3 a second, from the start. Doubled once it has Watched you.'},
  solartrap:{p:'sun',n:'Blinded Prey',d:'Whatever stands in a bright spot is dazzled and walks 20% slower. A Stalker dazzled there never sights the lamp.'},
  sun_signal:{p:'sun',kit:'lamplighter',n:'Alien Leaps',d:'Signal Candles leap 2 tiles further across the dark. But a Stalker that walks in their light has seen the lamp, and runs 40% faster for 3 seconds.'},
  sun_arc:{p:'sun',kit:'galvanist',n:'Disorienting Flare',d:'A creature an Arc Lamp’s flare stuns forgets the way and walks back down the path for 2 seconds. Once each. Not a boss, a Behemoth or a Herald.'},
  sun_chime:{p:'sun',kit:'bellringer',n:'Resonant Glare',d:'Every time the lamp tolls, each bright spot flashes. Whatever stands in one is heard, and stunned for a moment.'},
  sun_corpse:{p:'sun',kit:'occultist',n:'Alien Ash',d:'A Corpse Candle that stands within a tile and a half of a bright spot shines a tile further and sears what walks in its light, 6 a second.'},
  sun_harpoon:{p:'sun',kit:'whaler',n:'Solar Tether',d:'Whatever is on your line takes half again from everything while it stands in a bright spot.'},
  /* The Many-Mouthed offerings: four need nothing, so every kit has four to be offered */
  openears:{p:'mouths',n:'Open Your Ears',d:'You carry 4 dread on every floor. While you are at Whispers or deeper your wards reload 20% faster, but the lamp flickers twice as often.'},
  first_bite:{p:'mouths',n:'The Dark Bites First',need:()=>run.wards.includes('candle'),d:'The first time each creature walks out of a candle’s light into the dark, the dark bites it for 10 and drags it a tile back down the path. A Behemoth a third as far; a boss only bitten. Your lamp burns half a tile smaller.'},
  feed:{p:'mouths',n:'Feed the Dark',need:()=>!run.rites.includes('feed')&&run.rites.length<4,d:'A new rite. The lamp gutters for 2.5 seconds, 1.2 smaller: everything within 3 tiles of it is dragged 1.5 tiles back (a Behemoth a third as far, never a boss), and your horrors strike twice as fast and into the dark. Feed it in a wave and you carry 4 dread until the wave breaks.'},
  famine:{p:'mouths',n:'Swallowed Sigils',need:()=>!gridKit(),d:'Creatures you could bind leave their sigil twice as often. A sigil left to fade while a wave is fought hatches a Gibberer where it lay.'},
  teeth:{p:'mouths',n:'Teeth in the Stair',d:'The first creature to reach the lamp each wave is eaten whole, and costs no oil. Never a boss or a Herald. Every one after it costs 1 more oil.'},
  unpaid:{p:'mouths',n:'Unpaid Teeth',need:()=>hasRoster()&&!has('choirwalls'),d:'For each tier of madness your paid horrors bring, one more horror costs nothing to field. It still brings its madness. If your paid madness falls, the free ones beyond it go back to your roster.'},
  bloodsalt:{p:'mouths',n:'Salted Teeth',need:()=>run.wards.includes('salt')&&hasRoster(),d:'A Salt Circle within 1.5 tiles of a horror bites each creature that steps into it for 7 and takes half a second off that horror’s wait. It wears out twice as fast, and dissolves when the wave breaks.'},
  baited:{p:'mouths',n:'Living Bait',need:()=>run.wards.includes('trap')&&hasRoster(),d:'A Hook Trap within 2 tiles of a horror resets twice as fast and drags its catch almost a tile back. Each snap, that horror strikes at once, and you take 1 dread until the wave breaks (3 at most).'},
  holloweffigy:{p:'mouths',n:'Hollow Effigy',need:()=>run.wards.includes('effigy')&&hasRoster(),d:'Each Hex Effigy adds 2 dread. What it hexes walks 25% slower, and your horrors reach it from half a tile further.'},
  mouth_corpse:{p:'mouths',kit:'occultist',n:'Borrowed Flesh',d:'Where one of your horrors breaks loose or is Unbound, it leaves a body on the path that remembers what it was. A Corpse Candle lit on that body raises its phantom on the candle, striking as it did while the candle burns, at no madness.'},
  mouth_signal:{p:'mouths',kit:'lamplighter',n:'Teeth on the Thread',d:'The light between your Signal Candles grows teeth: each link bites a creature the first time it crosses, for 8, and holds it a moment. Your horrors reach a Kindled creature from a tile further and hurt it a quarter more.'},
  mouth_harpoon:{p:'mouths',kit:'whaler',n:'Blood in the Try-pot',need:()=>hasRoster(),d:'A Try-pot renders twice as much from what your horrors kill. Your horrors strike what is held on a line 40% faster, and when one kills it there, the line snaps to the nearest creature and hauls it 1.5 tiles back. Never a boss, a Behemoth or a Herald.'},
  mouth_arc:{p:'mouths',kit:'galvanist',n:'Wired Specimens',need:()=>hasRoster(),d:'Your fielded specimens take wires from your pylons, if a pylon has a link to spare, and never fry. Each shock on a wire tied to one sheds half a second of its wait.'},
  mouth_chime:{p:'mouths',kit:'bellringer',n:'The Answering Choir',need:()=>hasRoster(),d:'A Perfect Toll makes every horror you field strike at once, into the dark, and crack what it hits. But at 5 Noise a Gorger climbs with the Stalkers.'},
  /* conjunctions (#87, from Gemini's design, reviewed by Claude): two patrons who have both noticed you offer one gift
     together. pair: who offers it; p is only the first of them. None of them is kit-shaped: each works through the water,
     the bright spots and the Many-Mouthed's own creatures, so every kit can take every one */
  phosphor:{p:'mother',pair:['mother','sun'],n:'Phosphor Tide',d:'One bright spot always burns in her water. When a blow lands on something in her water within a tile and a half of a bright spot, that stretch of water glows violet for 6 seconds. Whatever stands in it is seen, veiled or not, and takes a quarter more. Her current runs faster: 45%, not 30%.'},
  gorgedrag:{p:'mother',pair:['mother','mouths'],n:'Gorger’s Undertow',d:'A Gibberer in water brings 1 dread, not 2. When anything dies in water, what walks within 2 tiles of it is dragged a tile back, twice at most. Never a boss or a Behemoth. But a Gorger that steps into water raises it a tile, twice a wave at most, and her current carries Gorgers 40% faster.'},
  brinechoir:{p:'mother',pair:['mother','mouths'],n:'Brine-Choir',d:'A blow that lands on something in water rings through it: everything else in the same water takes a fifth as much. Each tile her water gains on a floor brings you 1 dread, 3 at most.'},
  sundrunk:{p:'sun',pair:['sun','mouths'],n:'Sun-Drunk Chorus',d:'Its creatures stop to stare at the Wrong Sun: the first time one steps into a bright spot, it stands still for a second. But one that walks out of a spot alive runs 20% faster for 3 seconds and brings you 1 dread until the wave breaks, 3 at most.'},
  husking:{p:'sun',pair:['sun','mouths'],n:'Violet Husking',d:'A Gorger or Choir-Husk you kill, and every third Gibberer, burns violet where it fell for 6 seconds. Whatever stands in that light is seen, and a Gibberer within a tile and a half of it walks 30% slower. A husk that burns out before anything else dies in its light leaves you 1 dread for 6 seconds.'}
};
/* conjunctions: how often one takes the third card (neither, one or both of the pair Watched), and how many a run may take
   (one a pair). Phosphor Tide: 6 seconds of glow, a quarter more, her current at 1.45. Gorger's Undertow: 2 tiles, a tile back,
   twice each, 1 dread a wet Gibberer, two rises a wave, Gorgers at 1.4. Brine-Choir: a fifth, 3 dread at most. Sun-Drunk Chorus: a second
   still, 20% faster for 3 seconds, 3 dread at most. Violet Husking: 6 seconds, a tile of light, Gibberers 30% slower within a
   tile and a half, every third Gibberer, 1 dread for 6 seconds (3 at most) */
const CONJ_CHANCE=[.25,.4,.6], CONJ_MAX=2, PHOS_T=6, PHOS_DMG=1.25, PHOS_CURRENT=1.45, DRAG_R=2, DRAG_BACK=1, DRAG_MAX=2, DRAG_RISE=2, GORGE_CURRENT=1.4,
  CHOIR_ECHO=.2, CHOIR_DREAD_MAX=3, DRUNK_T=1, DRUNK_RUN=1.2, DRUNK_RUN_T=3, DRUNK_DREAD_MAX=3,
  HUSKL_T=6, HUSKL_R=1, HUSKL_GIB_R=1.5, HUSKL_SLOW=.3, HUSKL_EVERY=3, HUSKL_DREAD_T=6, HUSKL_DREAD_MAX=3;
