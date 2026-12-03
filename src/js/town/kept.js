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
