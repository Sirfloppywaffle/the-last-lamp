let TOWN=null, TOWN_DEV=null, TOWN_NOTE=[];
const TWN={on:false,k:0,dpr:1,W:0,H:0,vw:0,vh:0,cx:0,cy:0,p:{x:18,y:23,face:'u',moving:false,wt:0},path:null,goal:null,ptr:null,
  near:false,room:'main',kit:'lamplighter',card:false,mark:0,mx:0,my:0,t:0,dt:0,stuck:0,frameMs:0,crowd:[],said:{},kst:{},wps:[],chalk:[]};
/* map expansion, M1: ll-town v 1 to 2, once. The town grew from 24 by 24 tiles to 36 by 36. What was built in the old square
   moves with it (TOWN_V2.dx, dy), and what stood in the old cemetery's yard moves with the yard (cx, cy), headstones in the same
   order; a piece that would now meet a building, a kept place or another piece, wall a place off, or that stood anywhere else,
   goes into Storage whole, and ll-town.grew names it for the card until it is read. Where you stood moves with the square. Nothing else in ll-town
   has a place on the map */
function townV2(t){
  if(!t||typeof t!=='object'||t.v>=2)return t;
  t=Object.assign({},t); t.v=2;
  const V=TOWN_V2, inR=(R,x,y)=>x>=R[0]&&y>=R[1]&&x<R[0]+R[2]&&y<R[1]+R[3];
  const store=Array.isArray(t.store)?t.store.slice():[], keep=[], used=new Set(), gone=[];
  const stow=(d,D,f)=>{const e={s:'town',id:d.id,cost:Object.assign({},D.cost)}; if(f)e.f=f; if(D.grave&&Number.isInteger(d.g)&&d.g>0)e.g=d.g; store.push(e); gone.push(D.n);};
  for(const d of Array.isArray(t.decos)?t.decos:[]){
    const D=d&&TOWN_DECOS[d.id]; if(!D)continue;
    const c=d.c|0, r=d.r|0, f=faceFix(d.f,D), old=decoTiles(d.id,c,r,f), UK=D.path?1e6:0;
    const mv=old.every(([x,y])=>inR(V.square,x,y))?[V.dx,V.dy]:old.every(([x,y])=>inR(V.yard,x,y))?[V.cx,V.cy]:null;
    const nc=mv?c+mv[0]:c, nr=mv?r+mv[1]:r, tiles=decoTiles(d.id,nc,nr,f);
    const door=D.hut?[nc+1,nr+D.h]:null;
    if(!mv||!tiles.every(([x,y])=>townBuildable(x,y,!D.path)&&!used.has(UK+y*TOWN_W+x))||(door&&!townBuildable(door[0],door[1],false))){stow(d,D,f); continue;}
    for(const [x,y] of tiles)used.add(UK+y*TOWN_W+x);
    const e=Object.assign({},d,{c:nc,r:nr});
    if(Number.isInteger(d.x)&&Number.isInteger(d.y)){e.x=d.x+mv[0]*16; e.y=d.y+mv[1]*16;}
    keep.push(e);
  }
  /* oldest first, every piece that stands keeps every kept place in reach; one that would wall one off goes into Storage */
  const solid=[];
  t.decos=keep.filter(d=>{const D=TOWN_DECOS[d.id]; if(D.path)return true;
    if(townKeepOK(solid.concat([d]))){solid.push(d); return true;} stow(d,D,faceFix(d.f,D)); return false;});
  t.store=store;
  const px=+t.px, py=+t.py;
  if(isFinite(px)&&isFinite(py)&&inR(V.square,Math.floor(px),Math.floor(py))){t.px=px+V.dx; t.py=py+V.dy;}
  else if(isFinite(px)&&isFinite(py)&&inR(V.yard,Math.floor(px),Math.floor(py))){t.px=px+V.cx; t.py=py+V.cy;} else{delete t.px; delete t.py;}
  /* a town someone had walked or built in is told how it grew, once */
  if(((t.visits|0)>0||keep.length||gone.length)&&!devOn)t.grew=gone;
  return t;
}
/* what is kept. Old and future shapes merge onto the defaults, so a later step only adds fields (rule 15) */
function townFix(t){
  t=t&&typeof t==='object'?t:{};
  /* map expansion, M2: the map as this town's plots and dock make it, before anything is checked against it */
  townMapSync(t);
  t=townV2(t);
  const o={v:2,startInTown:!!t.startInTown,px:+t.px,py:+t.py,visits:Math.max(0,t.visits|0),res:haulFix(t.res),decos:[],graves:[],graveN:Math.max(0,t.graveN|0),
    chore:KITS[t.chore]&&TOWN_CHORES[t.chore]?t.chore:null,buildings:buildingsFix(t.buildings),gift:typeof t.gift==='string'&&TOWN_GIFTS[t.gift]?t.gift:null,
    rescued:[...new Set(Array.isArray(t.rescued)?t.rescued.filter(k=>TOWN_SOULS[k]):[])],pawn:pawnOK(t.pawn)?t.pawn:null,
    /* step 8: the shrines raised, what each tide-pool holds (null: never filled yet), and the bottles read */
    shrines:shrinesFix(t.shrines),pools:Array.isArray(t.pools)?poolsFix(t.pools):null,
    lore:[...new Set((Array.isArray(t.lore)?t.lore:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<TOWN_BOTTLES.length))]};
  /* Expansion 4, step 1: what waits in storage, and whether Build places on the grid or freely */
  o.store=storeFix(t.store); o.free=t.free===true;
  /* map expansion, M1: the names on the card that says the town grew, kept until it is read (null: nothing to tell) */
  o.grew=Array.isArray(t.grew)?t.grew.filter(n=>typeof n==='string').slice(0,60):null;
  /* Expansion 4, step 4: the furniture sets bought as blueprints (the Peddler, step 6) */
  o.blueprints=blueprintsFix(t.blueprints);
  /* Expansion 4, step 6: runs ended (the Peddler's stock turns over on each), his stock this trip, and the rare dyes bought */
  o.trips=Math.max(0,t.trips|0); o.wares=waresFix(t.wares); o.dyes=rareDyesFix(t.dyes);
  /* Expansion 4, step 7: the colourway each building wears */
  o.paint=paintFix(t.paint);
  /* Expansion 4, step 8: how high the Hearth Beacon burns */
  o.hearth=hearthFix(t.hearth);
  /* map expansion, M2: each plot's gate and what has been cleared in it, and the dock */
  o.plots=plotsFix(t.plots); o.dock=dockFix(t.dock);
  /* Expansion 4, step 9: the notes the Keepers have left in chalk, and the cellar's tide */
  o.chalk=chalkFix(t.chalk); o.tide=tideFix(t.tide);
  /* Expansion 4, step 5: the trophies earned (an old town is given what ll-best shows it did) */
  o.trophies=Array.isArray(t.trophies)?trophiesFix(t.trophies):trophySeed();
  /* Expansion 5, step 1: the Keeper's Ledger, the feats done and when */
  o.ledger=ledgerFix(t.ledger);
  /* Expansion 5, step 3: and the trophies its feats prove */
  trophyLedger(o);
  /* step 9: the Lodge, and its second chore slot (a Keeper of its own, never the first slot's) */
  o.lodge=lodgeFix(t.lodge,o.res);
  trophyTidy(o);
  grimoireEnsure(o); ledgerEnsure(o);
  o.chore2=o.lodge.built&&KITS[t.chore2]&&TOWN_CHORES[t.chore2]&&t.chore2!==o.chore?t.chore2:null;
  if(o.gift&&!townGiftOpen(o.gift,o))o.gift=null;
  townMapSync(o);
  if(!isFinite(o.px)||!isFinite(o.py)||!townFree(o.px,o.py,townSolidOut)){o.px=TOWN_SPAWN.x; o.py=TOWN_SPAWN.y;}
  /* the deaths: each with its own number n, so a headstone stays bound to one even as older ones are let go */
  const gs=(Array.isArray(t.graves)?t.graves:[]).filter(g=>g&&typeof g==='object'&&typeof g.kit==='string'), had=new Set();
  for(const g of gs)o.graveN=Math.max(o.graveN,g.n|0);
  for(const g of gs){
    let n=g.n|0; if(n<1||had.has(n))n=++o.graveN; had.add(n);
    o.graves.push(Object.assign({},g,{n,floor:Math.max(1,g.floor|0),wave:Math.max(0,g.wave|0)}));
  }
  /* what was built. A piece that no longer fits where it stood (a later map, or a broken save) is taken up, and pays back */
  const used=new Set(), moved=[];
  for(const d of Array.isArray(t.decos)?t.decos:[]){
    const D=d&&TOWN_DECOS[d.id]; if(!D)continue;
    const c=d.c|0, r=d.r|0, f=faceFix(d.f,D), tiles=decoTiles(d.id,c,r,f);
    const UK=D.path?1e6:0;
    if(!tiles.every(([x,y])=>townBuildable(x,y,!D.path)&&!used.has(UK+y*TOWN_W+x))){
      for(const k in D.cost)o.res[k]+=D.cost[k];
      /* it stood on a Keeper's place (step 5), which came after it: say so */
      if(tiles.some(([x,y])=>(townKept(x,y)&&townCh(x,y)!=='=')||townCh(x,y)==='S'||townCh(x,y)==='B'))moved.push(D.n);
      continue;}
    /* a hut (step 7) stands only with open ground before its door, and one to a Keeper */
    if(D.hut){const dx=c+1, dy=r+D.h, ok=townBuildable(dx,dy,false)&&!used.has(dy*TOWN_W+dx)&&!o.decos.some(e=>TOWN_DECOS[e.id].hut===D.hut);
      if(!ok){for(const k in D.cost)o.res[k]+=D.cost[k]; moved.push(D.n); continue;}}
    for(const [x,y] of tiles)used.add(UK+y*TOWN_W+x);
    o.decos.push(freeFix(Object.assign({},d,{c,r,f}),D,o.decos,townTouchOK));
  }
  /* nothing built may wall a Keeper in, even when each piece was fine when it went up (step 5). The pieces that stand are kept
     oldest first for as long as every Keeper's place can still be walked to; one that would shut a place off comes up and pays back */
  const solid=o.decos.filter(d=>!TOWN_DECOS[d.id].path);
  if(solid.length&&!townKeepOK(solid)){
    const keep=[];
    for(const d of solid){
      if(townKeepOK(keep.concat([d]))){keep.push(d); continue;}
      for(const k in TOWN_DECOS[d.id].cost)o.res[k]+=TOWN_DECOS[d.id].cost[k];
      moved.push(TOWN_DECOS[d.id].n);
    }
    o.decos=o.decos.filter(d=>TOWN_DECOS[d.id].path||keep.indexOf(d)>=0);
  }
  if(moved.length&&!devOn)TOWN_NOTE=TOWN_NOTE.concat(moved);
  graveTrim(o);
  for(const k in t)if(!(k in o))o[k]=t[k];
  return o;
}
