/* Step 9: the Keeper's Lodge (EXPANSION3_TOWN.md §0.5, §7.2). The first house in TOWN_HOUSES, a ruin until restored; inside it
   is one room of 10 by 10 tiles, drawn by the same renderer as the square (the library reference: a diamond red-brown floor,
   shelves of coloured spines, green and amber lamps, a ritual circle). ll-town.lodge is {built, floor, wall, furn:[{id,c,r}]}.
   Costs are shape only, for playtest */
const LODGE_COST={timber:30,iron:15};
const LODGE_W=10, LODGE_H=10;
/* the room: # wall, D the door out (the Grimoire is a piece now, not a tile); none can be walked. . the floor. Expansion 4,
   step 3: L the ladder up to the Attic, against the back wall, and C the hatch down to the Flooded Cellar, in the floor */
const LODGE_MAP=[
  '##L#######',
  '##L#######',
  '#........#',
  '#........#',
  '#........#',
  '#........#',
  '#C.......#',
  '#........#',
  '#........#',
  '####DD####'];
/* U the cellar's ladder back up, H the Attic's hatch back down */
const LODGE_SOLID='#DLCUH';
/* where you stand on coming in (feet between the door's two tiles), and outside, on the square, in front of the Lodge's door */
const LODGE_IN={x:5,y:8.4}, LODGE_OUT={x:17.5,y:8.5};
/* what must always be walkable to inside: the ground before the door, and before the shelf, and (step 3) at the foot of the ladder
   and before the hatch. Nothing solid stands there. The third field names it, for the line that says why not */
const LODGE_KEEP=[[4,8,'door'],[5,8,'door'],[2,2,'ladder'],[1,7,'hatch']];
/* ---- Expansion 4, step 3: the Lodge's rooms. The main room, and under and over it two more, each bought with the haul, each
   with its own floor, wall and furniture, laid with the same tray. Every room is 10 by 10 tiles, so the room's code serves all
   three: lodgeCur() is the one you stand in, lodgeRoom() what is kept of it. The Flooded Cellar has brine over its floor (a
   fixed shallow level here: brine, in art pixels, for step 9 to move); the Attic a round window onto the rain. floor and wall:
   what a room has before you change it, free in that room. Costs are shape only, for playtest ---- */
/* Expansion 4, step 5: a room is dark until you light it. night is its dark with nothing burning (lighter than the square's,
   TOWN_NIGHT), dim its dark with the room well lit (LODGE_WARM of warm light, a light's weight being its radius over 36);
   own: the column of each sconce the room is built with. They are ordinary Candle Sconces that cost nothing (free: true), cold
   (out) until you light them, so they are lifted, moved, stored and salvaged like any piece (lodgeSeed()) */
const LODGE_ROOMS={
  main:{n:'The Keeper’s Lodge',map:LODGE_MAP,keep:LODGE_KEEP,in:LODGE_IN,floor:'planks',wall:'damp',night:.8,dim:.58,own:[1,7],
    hang:[[32,48,'ladder']]},
  cellar:{n:'The Flooded Cellar',tip:'lodgecellar',cost:{iron:25,tallow:10},floor:'flags',wall:'damp',brine:3,night:.82,dim:.64,own:[2],
    map:['#######U##','#######U##','#........#','#........#','#........#','#........#','#........#','#........#','#........#','##########'],
    keep:[[7,2,'ladder']],in:{x:7.5,y:2.6},hang:[[112,128,'ladder']]},
  attic:{n:'The Attic',tip:'lodgeattic',cost:{timber:30,curios:2},floor:'planks',wall:'damp',night:.8,dim:.6,own:[],
    map:['##########','##########','#.H......#','#........#','#........#','#........#','#........#','#........#','#........#','##########'],
    keep:[[2,3,'hatch']],in:{x:2.5,y:3.6},hang:[[0,40,'roof'],[64,96,'window'],[120,160,'roof']]}};
const LODGE_WARM=3;
const LODGE_ROOM_KEYS=['cellar','attic'];
for(const m in LODGE_ROOMS){const R=LODGE_ROOMS[m]; R.kept=new Set(R.keep.map(([x,y])=>y*LODGE_W+x));}
const LODGE_KEPT=LODGE_ROOMS.main.kept;
/* the ways between them: the tile's letter, the room it is in and the one it leads to, the tile you stand on to take it, and the
   letter of the way back, beside which you arrive. Kept objects, so the button's offer stays the same one frame to frame */
const LODGE_WAYS={
  C:{way:'C',room:'main',to:'cellar',at:[1,7],back:'U'},
  L:{way:'L',room:'main',to:'attic',at:[2,2],back:'H'},
  U:{way:'U',room:'cellar',to:'main',at:[7,2],back:'C'},
  H:{way:'H',room:'attic',to:'main',at:[2,3],back:'L'}};
const LODGE_WAY_LIST=Object.values(LODGE_WAYS);
/* the room you are in (the main room whenever you are not inside), and what is kept of one: {built, floor, wall, furn} */
function lodgeCur(){return TWN.inside&&LODGE_ROOMS[TWN.room]?TWN.room:'main';}
function lodgeRoom(T,m){
  T=T||townData(); m=m||lodgeCur(); if(m==='main')return T.lodge;
  const RS=T.lodge.rooms||(T.lodge.rooms={});
  return RS[m]||(RS[m]={built:false,floor:LODGE_ROOMS[m].floor,wall:LODGE_ROOMS[m].wall,furn:[]});
}
function lodgeRoomBuilt(m,T){T=T||townData(); return lodgeBuilt(T)&&(m==='main'||!!lodgeRoom(T,m).built);}
/* what a floor or a wall costs in this room: the one it starts with is free there */
function lodgeCost(id,m){const I=LODGE_ITEMS[id], R=LODGE_ROOMS[m||lodgeCur()]; return !lodgePiece(I)&&(R.floor===id||R.wall===id)?{}:I.cost;}
/* a piece that stands, hangs or sits on something (furniture, or a trophy: Expansion 4, step 5), as against a floor or a wall */
function lodgePiece(I){return !!I&&(I.k==='furn'||I.k==='trophy');}
/* what the room takes. k: a floor and a wall are laid over the whole room, one of each, the first of each kind free; furniture
   (furn) stands where you tap, like the square's pieces. w, h: its footprint in tiles; flat: walked over (the rug); light: the
   radius of its pool, green for the banker's lamp. Changing or taking up anything gives back all it cost. faces (Expansion 4,
   step 2): how many facings it is drawn in (faceSrc()); diag: its footprint on a drawn diagonal, the tiles it covers facing SW */
const LODGE_ITEMS={
  planks:{k:'floor',set:'rooms',n:'Rotted Ship-Planks',s:'Planks',cost:{}},
  parquet:{k:'floor',set:'rooms',n:'Diamond Parquet',s:'Parquet',cost:{timber:20}},
  flags:{k:'floor',set:'rooms',n:'Cistern Flagstones',s:'Flags',cost:{iron:20}},
  damp:{k:'wall',set:'rooms',n:'Damp Stone',s:'Stone',cost:{}},
  library:{k:'wall',set:'rooms',n:'Mahogany Library',s:'Library',cost:{timber:30}},
  brass:{k:'wall',set:'rooms',n:'Brass-Ribbed Bulkhead',s:'Brass',cost:{iron:30}},
  /* the Grimoire: the Lodge has one, from the day it stands, a book floating over a podium. book: its podium is drawn by
     lodgeBookFA() and the book itself by townDraw() (it opens as you come near; an aura for every creature met and relic found),
     it is never on the tray, may be lifted, turned, moved and stored but never salvaged, and there is only ever one */
  grimoire:{k:'furn',set:'rooms',n:'Grimoire',s:'Grimoire',cost:{},w:1,faces:4,book:true,one:true},
  /* Expansion 5, step 1: the Keeper's Ledger, a lectern with the ledger open on it. one: a piece of one of a kind, as the Grimoire
     is (never on the tray, never salvaged, never walled in, only ever one; lifted, turned, moved and stored like any piece), whose
     every message names it. Its candle stub glows, and a gold mote hangs in that glow for each feat done (ledgerMotes()) */
  ledger:{k:'furn',set:'rooms',n:'Keeper’s Ledger',s:'Ledger',cost:{},w:1,faces:4,glow:'ab',one:true},
  /* Expansion 4, step 5: the Lodge's own hearth, the brightest light it takes */
  hearth:{k:'furn',set:'rooms',n:'Stone Fireplace',s:'Fireplace',cost:{iron:12,timber:4,tallow:3},w:2,light:52,glow:'9abc',faces:4,dyes:['ash']},
  /* Fisherman's (open from the start) */
  stove:{k:'furn',set:'fisher',n:'Cast-Iron Stove',s:'Stove',cost:{iron:10,tallow:2},light:36,glow:'vkab89',faces:4,dyes:['rust']},
  chest:{k:'furn',set:'fisher',n:'Sea Chest',s:'Chest',cost:{timber:10,iron:3},w:2,faces:4,top:4,dyes:['tar','wine','bleach']},
  wheel:{k:'furn',set:'fisher',n:'Ship’s Wheel',s:'Wheel',cost:{timber:6,iron:2},mount:true,h:2,faces:1,dyes:['tar','bleach']},
  baro:{k:'furn',set:'fisher',n:'Barometer',s:'Barometer',cost:{iron:6,tallow:1},mount:true,h:2,faces:1,dyes:['verd','tar']},
  shiplamp:{k:'furn',set:'fisher',n:'Ship’s Lantern',s:'Wall lantern',cost:{iron:4,tallow:2},mount:true,h:2,light:30,glow:'a9c',faces:1,dyes:['rust','tar']},
  anchor:{k:'furn',set:'fisher',n:'Rusted Anchor',s:'Anchor',cost:{iron:8},mount:true,h:2,faces:1,dyes:['tar','verd']},
  lantern:{k:'furn',set:'fisher',n:'Hurricane Lantern',s:'Lantern',cost:{iron:2,tallow:2},small:true,light:26,glow:'9abc',faces:1,dyes:['rust','tar']},
  bottle:{k:'furn',set:'fisher',n:'Ship in a Bottle',s:'Bottle',cost:{timber:2,curios:1},small:true,faces:1,dyes:['verd']},
  /* Old Library (open from the start) */
  chair:{k:'furn',set:'library',n:'Armchair',s:'Chair',cost:{timber:8,tallow:2},faces:8,diag:[[0,0]],dyes:['wine','tar','bleach']},
  desk:{k:'furn',set:'library',n:'Banker’s Desk',s:'Desk',cost:{timber:12,iron:4},w:2,faces:4,top:4,dyes:['tar','wine','bleach']},
  shelf:{k:'furn',set:'library',n:'Bookshelf',s:'Shelf',cost:{timber:10},faces:4,top:2,dyes:['tar','wine','bleach']},
  rug:{k:'furn',set:'library',n:'Ritual Rug',s:'Rug',cost:{tallow:8,curios:1},w:3,h:3,flat:true,faces:1,dyes:['tar','wine']},
  portrait:{k:'furn',set:'library',n:'Drowned Portrait',s:'Portrait',cost:{timber:5,tallow:2},mount:true,h:2,faces:1,dyes:['wine','tar']},
  sconce:{k:'furn',set:'library',n:'Candle Sconce',s:'Sconce',cost:{iron:2,tallow:2},mount:true,h:2,light:28,glow:'bc',faces:1,dyes:['bleach','verd']},
  floorlamp:{k:'furn',set:'library',n:'Standing Lamp',s:'Lamp',cost:{iron:6,tallow:3},light:40,steady:true,glow:'bac',faces:1,dyes:['verd','tar']},
  candle:{k:'furn',set:'library',n:'Candle in a Saucer',s:'Candle',cost:{tallow:1},small:true,light:22,glow:'abc',faces:1,dyes:['bleach']},
  books:{k:'furn',set:'library',n:'Stack of Books',s:'Books',cost:{timber:3},small:true,faces:1,dyes:['wine','tar','bleach']},
  ink:{k:'furn',set:'library',n:'Inkwell and Quill',s:'Ink',cost:{iron:1,tallow:1},small:true,faces:1,dyes:['wine']},
  /* Drowned Chapel (a blueprint from the Peddler) */
  pew:{k:'furn',set:'chapel',n:'Chapel Pew',s:'Pew',cost:{timber:12},w:2,faces:4,dyes:['tar','wine','bleach']},
  font:{k:'furn',set:'chapel',n:'Holy-Water Font',s:'Font',cost:{iron:10,tallow:2},faces:1,dyes:['ash','blush']},
  lectern:{k:'furn',set:'chapel',n:'Chapel Lectern',s:'Lectern',cost:{timber:8,iron:2},faces:4,dyes:['tar','wine','bleach']},
  icon:{k:'furn',set:'chapel',n:'Drowned Saint',s:'Saint',cost:{timber:4,curios:1},mount:true,h:2,faces:1,dyes:['tar','wine']},
  bell:{k:'furn',set:'chapel',n:'Ship’s Bell',s:'Bell',cost:{iron:8,tallow:1},mount:true,h:2,faces:1,dyes:['verd','rust']},
  votive:{k:'furn',set:'chapel',n:'Votive Rack',s:'Votives',cost:{iron:3,tallow:4},mount:true,h:2,light:26,glow:'abc9',faces:1,dyes:['rust','tar']},
  candelabra:{k:'furn',set:'chapel',n:'Candelabra',s:'Candles',cost:{iron:6,tallow:4},light:34,glow:'bc',faces:1,dyes:['rust','bleach']},
  skull:{k:'furn',set:'chapel',n:'Pilgrim’s Skull',s:'Skull',cost:{curios:1},small:true,faces:1,dyes:['ash']},
  /* Brass Observatory (a blueprint from the Peddler) */
  telescope:{k:'furn',set:'observ',n:'Brass Telescope',s:'Telescope',cost:{iron:12,timber:4},faces:4,dyes:['tar','rust']},
  orrery:{k:'furn',set:'observ',n:'Orrery',s:'Orrery',cost:{iron:14,curios:2},faces:1,dyes:['verd','tar']},
  chart:{k:'furn',set:'observ',n:'Chart Table',s:'Chart table',cost:{timber:12,iron:3},w:2,faces:4,top:4,dyes:['tar','wine','bleach']},
  clock:{k:'furn',set:'observ',n:'Stopped Clock',s:'Clock',cost:{iron:6,timber:2},mount:true,h:2,faces:1,dyes:['verd','tar']},
  stars:{k:'furn',set:'observ',n:'Star Chart',s:'Star chart',cost:{timber:3,tallow:2},mount:true,h:2,faces:1,dyes:['wine','bleach']},
  walllamp:{k:'furn',set:'observ',n:'Brass Wall Lamp',s:'Wall lamp',cost:{iron:6,tallow:2},mount:true,h:2,light:30,steady:true,glow:'ab9c',faces:1,dyes:['verd','tar']},
  hourglass:{k:'furn',set:'observ',n:'Brass Hourglass',s:'Hourglass',cost:{iron:2,tallow:1},small:true,faces:1,dyes:['verd','rust']},
  /* Deep-One Coral (a blueprint from the Peddler) */
  coral:{k:'furn',set:'coral',n:'Coral Cluster',s:'Coral',cost:{tallow:6,curios:1},faces:1,dyes:['blush','ash']},
  urn:{k:'furn',set:'coral',n:'Brine Urn',s:'Urn',cost:{tallow:6,iron:2},faces:1,dyes:['tar','verd']},
  ctable:{k:'furn',set:'coral',n:'Coral Table',s:'Coral table',cost:{tallow:8,curios:1},w:2,faces:1,top:4,dyes:['blush','ash']},
  fan:{k:'furn',set:'coral',n:'Coral Fan',s:'Fan',cost:{tallow:5,curios:1},mount:true,h:2,faces:1,dyes:['blush','ash']},
  mask:{k:'furn',set:'coral',n:'Pearl-Eyed Mask',s:'Mask',cost:{tallow:4,curios:2},mount:true,h:2,faces:1,dyes:['ash','blush']},
  anemone:{k:'furn',set:'coral',n:'Glow-Anemone',s:'Anemone',cost:{tallow:6,curios:1},mount:true,h:2,light:30,steady:true,col:'cold',glow:'gfc',faces:1,dyes:['blush','ash']},
  shell:{k:'furn',set:'coral',n:'Conch Shell',s:'Shell',cost:{tallow:2},small:true,faces:1,dyes:['blush','ash']},
  /* Expansion 4, step 5: trophies (k: 'trophy'), one of each kind, earned on the stair and never bought: foe is the creature
     whose death earns it (TROPHY_FOE); a trophy is placed, lifted, turned and stored like furniture, costs nothing, takes no dye,
     and a tap on it outside Build shows its Grimoire line. rumble: it shakes now and then, and when tapped. Expansion 5's
     Keeper's Ledger adds more here, earned by trophyEarn() */
  keeper:{k:'trophy',set:'trophy',n:'The Keeper Below’s Maw',s:'Maw',cost:{},mount:true,h:2,faces:1,foe:'boss',rumble:true},
  primordial:{k:'trophy',set:'trophy',n:'The Primordial’s Eye',s:'Eye',cost:{},faces:1,foe:'boss2',glow:'x'},
  /* earned by a deed, not a death (no foe): deed is what the card and the Lodge say of it, and trophyEarn() is called where it is done */
  stub:{k:'trophy',set:'trophy',n:'The Stub That Held',s:'Stub',cost:{},faces:1,glow:'9ab',deed:'Clear a wave with nothing but candles: no other ward, no horror, no rite, and nothing reaching the lamp.'},
  /* Expansion 5, step 3: the Ledger's trophies. One a Herald, earned by its death (foe) as a boss's is, but never on a replayed
     stair; and two for feats (feat: a LEDGER_FEATS id), earned when that feat is claimed at the Ledger (trophyGrant()) */
  sack:{k:'trophy',set:'trophy',n:'The Tithe-taker’s Sack',s:'Sack',cost:{},mount:true,h:2,faces:1,foe:'tithetaker'},
  clapper:{k:'trophy',set:'trophy',n:'The Bellfather’s Clapper',s:'Clapper',cost:{},mount:true,h:2,faces:1,foe:'bellfather'},
  snuffed:{k:'trophy',set:'trophy',n:'The Last Keeper’s Lamp',s:'Lamp',cost:{},faces:1,foe:'lastkeeper'},
  sixeyes:{k:'trophy',set:'trophy',n:'The Six Eyes',s:'Eyes',cost:{},mount:true,h:2,faces:1,feat:'horrors',glow:'kghaxc'},
  shard:{k:'trophy',set:'trophy',n:'The Morning Shard',s:'Shard',cost:{},faces:1,feat:'d5',glow:'i'}};
/* each piece's key, from the row itself (dyeFix() is handed the row) */
const LODGE_ID=new Map(Object.keys(LODGE_ITEMS).map(k=>[LODGE_ITEMS[k],k]));
/* ---- Expansion 4, step 4: the catalogue. Seven pieces give light (light: radius; steady: no flicker; col: its colour): a wall light for each set, a standing lamp and a candelabra. Five themed sets and the Lodge's own floors and walls. A set is open from the start
   (open) or bought as a blueprint from the Peddler (step 6), kept in ll-town.blueprints; developer mode shows them all. A wall
   mount (mount) hangs on the back wall: its footprint is wall tiles, never floor, 1 tile wide and 2 tall, and where it may
   hang is each room's hang list. A small thing (small) stands on a surface: a piece with top: n slots along its top, half a
   tile apart, holds up to n of them, kept in the host's on list, so lifting, storing or salvaging the host takes them with it.
   dyes: its other colourways (LODGE_DYES), one tallow each (DYE_COST); the piece's own colours are the first. Costs: shape ---- */
const LODGE_SETS={
  rooms:{n:'The Lodge’s own',s:'Lodge',open:true,rep:'parquet'},
  fisher:{n:'Fisherman’s',s:'Fisher',open:true,rep:'chest'},
  library:{n:'Old Library',s:'Library',open:true,rep:'desk'},
  chapel:{n:'Drowned Chapel',s:'Chapel',rep:'pew'},
  observ:{n:'Brass Observatory',s:'Brass',rep:'telescope'},
  coral:{n:'Deep-One Coral',s:'Coral',rep:'coral'},
  trophy:{n:'Trophies',s:'Trophies',open:true,rep:'keeper'}};
const LODGE_SET_KEYS=Object.keys(LODGE_SETS);
const DYE_COST={tallow:2};
/* a colourway is a swap of palette letters, whatever the piece is drawn in: no new art */
const LODGE_DYES={
  tar:{n:'Tarred',sw:{5:'1',6:'2',7:'3',o:'4',p:'4',8:'3',9:'4'}},
  wine:{n:'Wine-dark',sw:{5:'l',6:'m',7:'n',o:'j',p:'k',8:'j',9:'k'}},
  bleach:{n:'Salt-bleached',sw:{5:'6',6:'7',7:'o',o:'d',p:'d',8:'9',9:'o'}},
  verd:{n:'Verdigris',sw:{9:'f',a:'g',b:'g',p:'e',o:'e',c:'g'}},
  rust:{n:'Rust',sw:{1:'8',2:'8',3:'9',4:'9',r:'9',q:'8'}},
  blush:{n:'Blushed',sw:{f:'j',g:'k',y:'l'}},
  ash:{n:'Ash',sw:{f:'3',g:'4',y:'1',d:'e',u:'3'}},
  /* Expansion 4, step 6: the rare colourways, bought once from the Peddler (ll-town.dyes) and then free to use like any other on
     every piece they change (dyeWays()): the brine's greens, a wreck's gilt, bone, and pearl for what is coral */
  drown:{n:'Drowned Green',rare:true,sw:{5:'t',6:'y',7:'f',o:'e',p:'g',8:'u',9:'e'}},
  gilt:{n:'Wreck-Gilt',rare:true,sw:{5:'6',6:'o',7:'p',o:'b',p:'b',8:'9',9:'a',4:'p'}},
  bone:{n:'Bone-White',rare:true,sw:{5:'3',6:'e',7:'d',o:'c',p:'c',8:'d',9:'c'}},
  pearl:{n:'Pearl',rare:true,sw:{f:'e',g:'d',y:'3',k:'c',j:'d'}}};
/* its letters as colours, for tRows(); made when first asked for, once PX is there */
const LODGE_DYE_PAL={};
function dyePal(k){
  if(!k||!LODGE_DYES[k])return null;
  if(!LODGE_DYE_PAL[k]){const P=LODGE_DYE_PAL[k]={}; for(const a in LODGE_DYES[k].sw)P[a]=PX[LODGE_DYES[k].sw[a]];}
  return LODGE_DYE_PAL[k];
}
/* the sets open to you now: the free ones, a blueprint you hold, or all of them in developer mode (which never writes) */
function lodgeSetOpen(k,T){const S=LODGE_SETS[k]; if(!S)return false; if(S.open||devOn)return true; T=T||townData(); return Array.isArray(T.blueprints)&&T.blueprints.includes(k);}
function blueprintsFix(b){return [...new Set((Array.isArray(b)?b:[]).filter(k=>(LODGE_SETS[k]&&!LODGE_SETS[k].open)||TOWN_PACKS[k]))];}
/* Expansion 4, step 6: the rare dyes bought from the Peddler, kept in ll-town.dyes */
function rareDyesFix(b){return [...new Set((Array.isArray(b)?b:[]).filter(k=>LODGE_DYES[k]&&LODGE_DYES[k].rare))];}
function dyeOwned(k,T){if(!LODGE_DYES[k])return false; if(!LODGE_DYES[k].rare||devOn)return true; T=T||townData(); return Array.isArray(T.dyes)&&T.dyes.includes(k);}
/* does a rare dye change this piece? Only if enough of its front is drawn in the letters it swaps (a dozen pixels, and a tenth
   of it), so a pearl that touches a pew's two green nails is never offered. Worked out once a piece and dye */
const DYE_TOUCH={};
function dyeTouches(id,k){
  const key=id+'|'+k; if(key in DYE_TOUCH)return DYE_TOUCH[key];
  const I=LODGE_ITEMS[id], D=LODGE_DYES[k], R=id==='chair'?LODGE_CHAIR:LODGE_ROWS[id];
  let n=0, all=0; if(I&&D&&R&&R[0]&&I.dyes&&I.dyes.length)for(const r of R[0])for(const ch of r){if(ch==='.')continue; all++; if(D.sw[ch])n++;}
  return DYE_TOUCH[key]=n>=12&&n>=all*.1;
}
/* every colourway a piece can wear: its own list, then each rare dye that changes it. owned: only the ones you hold */
function dyeWays(id,owned){
  const I=LODGE_ITEMS[id]; if(!I||!I.dyes||!I.dyes.length)return [];
  return I.dyes.concat(Object.keys(LODGE_DYES).filter(k=>LODGE_DYES[k].rare&&dyeTouches(id,k)&&(!owned||dyeOwned(k))));
}
