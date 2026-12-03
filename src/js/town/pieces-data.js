const FIG_IDLE_DT=.3;
const HAUL={floor:{timber:8,iron:5},herald:{iron:8},boss:{tallow:5,curios:1},tollPer:20};
const HAUL_KEYS=['timber','iron','tallow','curios'];
/* build mode (step 4): what the haul buys for the square. Costs are shape only, for playtest. path: laid into the ground and
   walked on; everything else stands up and is solid. light: the radius of its pool, in art pixels. w, h: its footprint in
   tiles; s: its name on the tray. grave: it carries the name of the oldest death that has no stone yet. Salvaging a piece gives
   back all it cost. snap (Expansion 4, step 1): it keeps to the tiles even in Free placement, because paths are painted into the
   ground tile by tile and a fence joins the fences beside it. faces (Expansion 4, step 2): 2 for a path (its stones or boards run
   across or along) and a fence (which way it runs alone); anything without is round enough to look the same every way */
const TOWN_DECOS={
  cobble:{n:'Wet Cobblestone',s:'Cobbles',cost:{iron:2},path:true,snap:true,terr:1,grp:'ground'},
  shell:{n:'Shell Path',s:'Shells',cost:{iron:1,tallow:1},path:true,snap:true,terr:3,grp:'ground'},
  board:{n:'Boardwalk',s:'Boards',cost:{timber:2},path:true,snap:true,faces:2,terr:4,terrT:5,grp:'ground'},
  shell2:{n:'Pale Shell Path',s:'Pale Shells',cost:{iron:1,tallow:1},path:true,snap:true,terr:6,grp:'ground',pack:'paving'},
  board2:{n:'Tarred Boardwalk',s:'Tarred',cost:{timber:2},path:true,snap:true,faces:2,terr:7,terrT:8,grp:'ground',pack:'paving'},
  board3:{n:'Outlined Boardwalk',s:'Outlined',cost:{timber:2},path:true,snap:true,faces:2,terr:9,terrT:10,grp:'ground',pack:'paving'},
  lamp:{n:'Iron Street-Lamp',s:'Lamp',cost:{iron:6,tallow:4},light:40,grp:'light'},
  brazier:{n:'Brazier',s:'Brazier',cost:{iron:8,tallow:6},light:50,grp:'light'},
  post1:{n:'Gibbet Lantern',s:'Gibbet',cost:{iron:6,tallow:4},light:40,art:'lamp1',faces:8,grp:'light'},
  post2:{n:'Drift Lantern',s:'Drift',cost:{timber:5,tallow:4},light:40,art:'lamp2',faces:8,grp:'light',pack:'posts'},
  post3:{n:'Candle Bollard',s:'Bollard',cost:{iron:5,tallow:4},light:34,art:'lamp3',faces:8,grp:'light',pack:'posts'},
  post4:{n:'Hooked Lamp-Post',s:'Hook',cost:{iron:6,tallow:4},light:40,art:'lamp4',faces:8,grp:'light',pack:'posts'},
  post5:{n:'Mast-Stump Lantern',s:'Mast',cost:{timber:6,tallow:4},light:40,art:'lamp5',faces:8,grp:'light',pack:'posts'},
  post6:{n:'Whale-Rib Lamp',s:'Rib Lamp',cost:{iron:4,curios:1,tallow:4},light:40,art:'lamp6',faces:8,grp:'light',pack:'posts'},
  fence:{n:'Wrought-Iron Fence',s:'Fence',cost:{iron:3},snap:true,faces:2,grp:'fence'},
  rail1:{n:'Picket Fence',s:'Pickets',cost:{timber:3},w:2,art:'fence1',faces:4,grp:'fence'},
  rail2:{n:'Plank Rail',s:'Rail',cost:{timber:3},w:2,art:'fence2',faces:4,grp:'fence',pack:'fences'},
  rail3:{n:'Greened Railing',s:'Greened',cost:{iron:4},w:2,art:'fence3',faces:4,grp:'fence',pack:'fences'},
  rail4:{n:'Rope and Posts',s:'Rope',cost:{timber:3,iron:1},w:2,art:'fence4',faces:4,grp:'fence',pack:'fences'},
  bench1:{n:'Plank Bench',s:'Plank',cost:{timber:5},w:2,art:'bench1',faces:4,grp:'seat'},
  bench2:{n:'Driftwood Log',s:'Log',cost:{timber:4},w:2,art:'bench2',faces:4,grp:'seat',pack:'benches'},
  bench3:{n:'Stone Bench',s:'Slab',cost:{iron:8},w:2,art:'bench3',faces:4,grp:'seat',pack:'benches'},
  bench4:{n:'Hatch-Cover Bench',s:'Hatch',cost:{timber:6,iron:2},w:2,art:'bench4',faces:4,grp:'seat',pack:'benches'},
  bench5:{n:'Iron-Frame Bench',s:'Iron',cost:{iron:7},w:2,art:'bench5',faces:4,grp:'seat',pack:'benches'},
  bench6:{n:'Chapel Pew',s:'Pew',cost:{timber:7,curios:1},w:2,art:'bench6',faces:4,grp:'seat',pack:'benches'},
  tree:{n:'Blood-Lichen Tree',s:'Tree',cost:{timber:8,tallow:4},w:2,h:2,grp:'plant'},
  planter1:{n:'Kelp Trough',s:'Trough',cost:{timber:4,tallow:2},w:2,art:'plant1',faces:4,grp:'plant'},
  planter2:{n:'Kelp Barrel',s:'Barrel',cost:{timber:4,tallow:2},art:'plant2',faces:8,grp:'plant',pack:'planters'},
  planter3:{n:'Kelp Cauldron',s:'Cauldron',cost:{iron:5,tallow:2},w:2,art:'plant3',faces:4,grp:'plant',pack:'planters'},
  planter4:{n:'Kelp Urn',s:'Urn',cost:{iron:3,tallow:2},art:'plant4',faces:8,grp:'plant',pack:'planters'},
  planter5:{n:'Boat Planter',s:'Boat',cost:{timber:6,tallow:2},w:2,art:'plant5',faces:4,grp:'plant',pack:'planters'},
  planter6:{n:'Kelp Crate',s:'Crate',cost:{timber:4,tallow:2},w:2,art:'plant6',faces:4,grp:'plant',pack:'planters'},
  stone:{n:'Mossy Headstone',s:'Headstone',cost:{iron:5},grave:true,grp:'stone'},
  statue1:{n:'Lamp-Bearer',s:'Bearer',cost:{iron:10,curios:1},art:'stat1',faces:8,grp:'stone'},
  statue2:{n:'Drowned Sailor',s:'Sailor',cost:{iron:10,curios:1},art:'stat2',faces:8,grp:'stone',pack:'statues'},
  statue3:{n:'Stone Mermaid',s:'Mermaid',cost:{iron:10,curios:1},art:'stat3',faces:8,grp:'stone',pack:'statues'},
  statue4:{n:'Kneeling Figure',s:'Kneeling',cost:{iron:10,curios:1},art:'stat4',faces:8,grp:'stone',pack:'statues'},
  statue5:{n:'Blind Saint',s:'Saint',cost:{iron:10,curios:1},art:'stat5',faces:8,grp:'stone',pack:'statues'},
  statue6:{n:'Squid Idol',s:'Idol',cost:{iron:10,curios:2},art:'stat6',faces:8,grp:'stone',pack:'statues'},
  /* a Keeper's hut (step 7): 2 by 2, one for each Keeper you have freed. Its door is the tile below its right half (the Keeper
     stands there when not at work, and it is kept clear and walkable like a station: townHutDoors()) */
  hut_lamplighter:{n:'Ambrose’s Hut',s:'Ambrose',cost:{timber:20,iron:6},w:2,h:2,art:'hut1',grp:'hut',hut:'lamplighter',snap:true,light:22},
  hut_whaler:{n:'Jonah’s Hut',s:'Jonah',cost:{timber:20,iron:6},w:2,h:2,art:'hut2',grp:'hut',hut:'whaler',snap:true,light:22},
  hut_occultist:{n:'The Nameless’s Hut',s:'Nameless',cost:{timber:20,iron:6},w:2,h:2,art:'hut3',grp:'hut',hut:'occultist',snap:true,light:22},
  hut_galvanist:{n:'Voss’s Hut',s:'Voss',cost:{timber:20,iron:6},w:2,h:2,art:'hut4',grp:'hut',hut:'galvanist',snap:true,light:22},
  hut_bellringer:{n:'Agathe’s Hut',s:'Agathe',cost:{timber:20,iron:6},w:2,h:2,art:'hut5',grp:'hut',hut:'bellringer',snap:true,light:22}};
/* the tray shows one group at a time (the first chip turns to the next, as the Lodge's sets do). pack: a variant that waits for a
   pack from the Peddler (kept in ll-town.blueprints with the Lodge's sets; developer mode opens them all). The first piece of
   each kind is open from the start; a hut is open once its Keeper is freed */
const TOWN_GROUPS={
  ground:{n:'Paths',s:'Paths',rep:'cobble'},light:{n:'Lights',s:'Lights',rep:'lamp'},seat:{n:'Benches',s:'Benches',rep:'bench1'},
  plant:{n:'Trees and planters',s:'Plants',rep:'planter1'},stone:{n:'Stones and statues',s:'Stones',rep:'statue1'},
  fence:{n:'Fences',s:'Fences',rep:'fence'},hut:{n:'Keepers’ huts',s:'Huts',rep:'hut_lamplighter'}};
const TOWN_GROUP_KEYS=Object.keys(TOWN_GROUPS);
const TOWN_PACKS={
  posts:{n:'Lantern posts',d:'Five more posts for the square’s lanterns: a drift-wood one, a candle bollard, a hooked one, a mast stump, a whale’s rib.',cost:{curios:3}},
  benches:{n:'Benches',d:'A log, a stone slab, a hatch cover on barrels, an iron frame, a chapel pew.',cost:{curios:3}},
  planters:{n:'Kelp planters',d:'Black kelp in a barrel, a cauldron, an urn, a boat and a crate.',cost:{curios:3}},
  statues:{n:'Statues',d:'A drowned sailor, a mermaid, a kneeling figure, a blind saint and a squid-headed idol.',cost:{curios:4}},
  fences:{n:'Fences',d:'A plank rail, a greened railing, a rope between posts.',cost:{curios:2}},
  paving:{n:'Paving',d:'Pale shells, tarred boards and outlined boards: the other ways to lay a path.',cost:{curios:3}}};
function packOpen(k,T){if(!k||devOn)return true; T=T||townData(); return Array.isArray(T.blueprints)&&T.blueprints.includes(k);}
/* why a piece is shut, or '': a variant whose pack is not bought, a hut whose Keeper is not freed */
function townLockWhy(id,T){
  const D=TOWN_DECOS[id]; if(!D)return '';
  if(D.pack&&!packOpen(D.pack,T))return 'Locked: ask the Peddler for the '+TOWN_PACKS[D.pack].n.toLowerCase()+'.';
  if(D.hut&&kitLocked(D.hut))return (KITS[D.hut].who||KITS[D.hut].n)+' is not freed yet.';
  return '';
}
function townGroupCur(){return TOWN_GROUPS[TWN.grp]?TWN.grp:'ground';}
function townGroupIds(g){return Object.keys(TOWN_DECOS).filter(id=>TOWN_DECOS[id].grp===g);}
/* the last deaths kept without a stone; a death with a stone is kept as long as its stone stands */
const TOWN_GRAVES=12;
/* the Keepers in the square (step 5). st: the tile each stands on when they are here; wk: the tile they work at when set to a
   chore. Feet near a tile's middle. Both are kept walkable and reachable whatever is built (TOWN_KEEP), and nothing is ever
   built on them. The Nameless and Agathe share the two tiles before the crypt: the cemetery's side pockets are walled in by
   its graves, and nobody can walk to them */
const TOWN_STAND={
  lamplighter:{st:[25,21],wk:[25,29]},
  whaler:{st:[15,29],wk:[20,31]},
  occultist:{st:[6,4],wk:[30,20]},
  galvanist:{st:[20,19],wk:[23,23]},
  bellringer:{st:[7,4],wk:[30,11]}};
/* a chore (step 5): while you are down, the Keeper puts materials by for each floor you clear, and nothing else (pillar 2:
   never embers, never anything on the stair). The pay joins the haul and comes up with it. every: floors to a payment.
   Shape only, for playtest */
const TOWN_CHORES={
  lamplighter:{pay:{timber:12},job:'stacks drift-timber on the breakwater'},
  whaler:{pay:{tallow:15},job:'renders tallow at the try-pots'},
  galvanist:{pay:{iron:8},job:'stokes the kiln'},
  occultist:{pay:{curios:1},every:3,job:'scribes in the ledger'},
  bellringer:{pay:{timber:5,iron:5},job:'tolls the fog-bell'}};
/* what a Keeper says when you talk to them: two lines each, in turn */
const TOWN_BARKS={
  lamplighter:['Keep the tallow dry. Water in the wax makes a sputtering wick, and a sputtering wick gets you eaten.','Forty years on the harbour lamps. I still count wicks in my sleep.'],
  whaler:['The sea took the lower wharves. Whatever is down that stair smells worse than whale-belly.','Hold what you hit. Haul it in. The rest is rendering.'],
  occultist:['They press their eyes against the inside of the cloth. They have not seen the rain.','Do not ask my name. It is not here to answer.'],
  galvanist:['Candles are superstition. Bring me drowned iron and I will wire this whole cliff.','The rain is a conductor. Do not stand in it while I work.'],
  bellringer:['Listen to the rain on the slate. Every roof has its own note.','I cannot see you. I can hear that you are afraid.']};
