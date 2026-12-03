/* ---- Expansion 4, step 9: the Keepers react. Each Keeper's favourite set: one of the Lodge's (set) and the square's pieces of the
   same feel (town). A waypoint with something of their favourite near it holds them longer (KEEPER_LINGER), and one of their
   square favourites built near their post makes them leave a note in chalk, once. says: what they say lingering near a favourite;
   hearth: by the lit Hearth Beacon ---- */
const KEEPER_FAV={
  lamplighter:{set:'library',town:['lamp','brazier','post1','statue1','bench1','rail1'],
    says:'Someone trims these wicks proper. I can tell from across the square.',hearth:'The Beacon draws well tonight. I would know.'},
  whaler:{set:'fisher',town:['bench2','bench4','post2','post5','post6','planter2','planter5','planter6','rail2','rail4','statue2'],
    says:'Tar and rope and wet wood. Close your eyes and there is a deck under you.',hearth:'Warm as a try-pot. Mind the sparks.'},
  occultist:{set:'coral',town:['statue3','statue6','planter1','planter4','tree'],
    says:'The coral remembers the water. It is patient. So am I.',hearth:'The fire keeps them from the glass. Not from the cloth.'},
  galvanist:{set:'observ',town:['post4','fence','rail3','planter3','bench5'],
    says:'Brass and iron, properly earthed. Something here could hold a charge.',hearth:'Combustion. Crude, but the rain does stand back from it.'},
  bellringer:{set:'chapel',town:['bench6','post3','statue4','statue5','bench3'],
    says:'This place has a quiet I know. The quiet before a bell.',hearth:'The rain is softer here. I can hear the fire instead.'}};
/* where a Keeper goes when idle: any bench in the square, the Hearth Beacon once it burns, and in the Lodge the stove, an armchair
   or the fireplace. How many seconds they stay at home, linger at a waypoint (longer by KEEPER_LINGER near a favourite) and the
   first wait after the square opens (staggered so they do not all leave at once); how fast they walk, in tiles a second. Shape only */
const KEEPER_LODGE={stove:'warm',hearth:'warm',chair:'seat'};
const KEEPER_HOME=[6,8], KEEPER_STAY=[10,8], KEEPER_FIRST=[1.5,3], KEEPER_LINGER=1.8, KEEPER_SPEED=1.6, KEEPER_FAV_R=4;
/* lore chalk: a note each, left within CHALK_R tiles of their post (their hut's door, or their footing) the first time one of their
   square favourites stands that near it. In their own hand; Agathe's is raised dots, read by touch */
const CHALK_R=3, CHALK_A=.8, CHALK_SHINE=.6;
const KEEPER_CHALK={
  lamplighter:{hand:'in Ambrose’s careful capitals',lines:['Forty-one wicks on the harbour wall. I count forty-two.','The one that is not mine burns under the water.','If you read this by lamplight, trim it. If not, go in.']},
  whaler:{hand:'in Jonah’s heavy hand, the chalk pressed to a stub',lines:['Tide-table for a sea that is not there any more.','Something sang under the hull the night we came home. We did not come home.','Haul what you hit. Do not haul what hits back.']},
  occultist:{hand:'in no hand at all: the lines lie as if the chalk were never lifted',lines:['THE CLOTH IS THIN HERE.','They have counted the stairs. There are more than there were.','This is not my name. Leave it where it is.']},
  galvanist:{hand:'in Voss’s figures, crossed out and written again',lines:['Current through brine: three tenths of what it should be. Something drinks it.','Lightning comes up out of the sea here. Measured twice.','Earth every wire. The earth is not the earth.']},
  bellringer:{hand:'in raised dots, read with the fingertips',lines:['The fog-bell rang on its own at the fourth hour.','Nine bells under the bay. Mine makes ten.','When it rings back, do not answer it with yours.']}};
/* the cellar's tide: the brine rises TIDE_PX art pixels a step, a step for each lamp that goes out below (up to TIDE_MAX), and drains
   when you win the stair (floor 5 cleared). What it reached it leaves kelp and barnacles on, until the next win after it drained.
   Shape only */
const TIDE_MAX=4, TIDE_PX=2;
/* what must always be walkable to: the Head-frame's deck, and every Keeper's station and workplace. townCanPlace() refuses any
   piece that would cut one off from the Head-frame's side of the square, and nothing may stand on one (townBuildable) */
const TOWN_KEEP=[[17,18],[18,18]].concat(...Object.values(TOWN_STAND).map(s=>[s.st,s.wk]));
for(const k of TOWN_BUILDING_KEYS)TOWN_KEEP.push([TOWN_WORKSHOPS[k].dx,TOWN_WORKSHOPS[k].dy]);
/* step 7: where the rescued souls stand, and the ground in front of their places, even before they are home */
for(const k in TOWN_SOULS)TOWN_KEEP.push(TOWN_SOULS[k].st,[TOWN_SOULS[k].dx,TOWN_SOULS[k].dy]);
/* step 8: the ground before each shrine, and the tide-pools */
for(const k in TOWN_SHRINES)TOWN_KEEP.push([TOWN_SHRINES[k].dx,TOWN_SHRINES[k].dy]);
for(const q of TOWN_POOLS)TOWN_KEEP.push(q);
/* step 9: the ground before the Lodge's door */
TOWN_KEEP.push([Math.floor(LODGE_OUT.x),Math.floor(LODGE_OUT.y)]);
/* Expansion 4, step 8: the ground before the Hearth Beacon */
for(const t of HEARTH.front)TOWN_KEEP.push(t);
/* map expansion, M1: the foot and the head of each stair up the cliff, so nothing built ever shuts a stair (TOWN_STAIRS: each
   stair's left column; it is two wide, from the Rise's last row above the cliff to the Square's first below it) */
const TOWN_STAIRS=[], STAIR_Y=TOWN_MAP.findIndex(r=>r.includes('/'));
for(let x=0;x<TOWN_W;x++)if(TOWN_MAP[STAIR_Y][x]==='/'&&TOWN_MAP[STAIR_Y][x-1]!=='/')TOWN_STAIRS.push(x);
for(const x of TOWN_STAIRS)TOWN_KEEP.push([x,STAIR_Y-1],[x+1,STAIR_Y-1],[x,STAIR_Y+2],[x+1,STAIR_Y+2]);
/* map expansion, M2: where you stand to open each plot's gate, and the shingle at the dock's foot: never built on, never walled off,
   whatever is shut or cleared */
for(const k of PLOT_KEYS)TOWN_KEEP.push(TOWN_PLOTS[k].front.slice());
for(const f of TOWN_DOCK.front)TOWN_KEEP.push(f.slice());
const TOWN_KEPT=new Set(TOWN_KEEP.map(([x,y])=>y*TOWN_W+x));
function townKept(x,y){return TOWN_KEPT.has(y*TOWN_W+x);}
