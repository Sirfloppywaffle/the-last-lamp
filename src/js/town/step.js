function townActLabel(n){return n&&n.lact?lodgeActLabel(n):n&&n.chalk?'Read the chalk':n==='frame'?'Descend the stair':n==='lodge'?(lodgeBuilt()?'Enter the Lodge':'The Keeper’s Lodge'):n==='door'?'Leave the Lodge':n==='hearth'?'The Hearth Beacon':n==='dock'?'The dock':n.plot?TOWN_PLOTS[n.plot].n:n==='shelf'?'The Grimoire':n==='ledger'?'The Keeper’s Ledger':n.way?lodgeWayLabel(n):n.w?TOWN_WORKSHOPS[n.w].n:n.s?TOWN_SOULS[n.s].act:n.sh?TOWN_SHRINES[n.sh].short:n.pool!=null?'The tide-pool':n.k?(n.shade?'Who stood here?':n.soul?'Talk to '+TOWN_SOULS[n.k].who:'Talk to '+(KITS[n.k].who||KITS[n.k].n)):'Read the headstone';}
/* what the button at the bottom offers where you stand: the Head-frame's deck, a Keeper (or the footing of one not freed), or a
   headstone within reach, whichever is nearest. Nothing while you build */
function townNearAct(){
  if(TWN.build)return null;
  const P=TWN.p; let best=null, bd=1e9, d;
  /* inside the Lodge (step 9): its door, or the Grimoire shelf */
  if(TWN.inside){
    const m=lodgeCur();
    if(m==='main'){d=Math.hypot(P.x-5,P.y-8.5); if(d<1.3){best='door'; bd=d;}}
    /* and (Expansion 4, step 3) the ladder or the hatch to another room */
    for(let i=0;i<LODGE_WAY_LIST.length;i++){const W=LODGE_WAY_LIST[i]; if(W.room!==m)continue; d=Math.hypot(P.x-(W.at[0]+.5),P.y-(W.at[1]+.5)); if(d<1.2&&d<bd){bd=d; best=W;}}
    /* (Expansion 4, step 5) a light within reach, or a trophy: the distance to the tiles it is reached from */
    const A=LODGE_ART&&LODGE_ART.room===m?LODGE_ART.acts:null;
    /* standing level between two (the shelf and a lamp), the one you tapped is the one offered */
    if(A)for(let i=0;i<A.length;i++){const t=A[i].t; d=Math.hypot(Math.max(t[0]-P.x,0,P.x-t[2]),Math.max(t[1]-P.y,0,P.y-t[3])); if(d<.9&&(d<bd-1e-6||(d<bd+1e-6&&A[i].n===TWN.goal))){bd=d; best=A[i].n;}}
    /* (Expansion 4, step 9) a Keeper who has come in to stand by the fire */
    for(let i=0,c=TWN.crowd;i<c.length;i++){const e=c[i]; d=Math.hypot(P.x-e.x,P.y-e.y); if(d<1.3&&d<bd){bd=d; best=e;}}
    return best;
  }
  d=Math.hypot(P.x-TOWN_DECK.x,P.y-TOWN_DECK.y); if(d<1.4){best='frame'; bd=d;}
  d=Math.hypot(P.x-LODGE_OUT.x,P.y-LODGE_OUT.y); if(d<1.5&&d<bd){best='lodge'; bd=d;}
  for(const s of townData().decos){if(s.id!=='stone')continue; d=Math.hypot(P.x-(s.c+.5),P.y-(s.r+.5)); if(d<1.3&&d<bd){bd=d; best=s;}}
  for(let i=0,c=TWN.crowd;i<c.length;i++){const e=c[i]; if(e.away)continue; d=Math.hypot(P.x-e.x,P.y-e.y); if(d<1.5&&d<bd){bd=d; best=e;}}
  /* Expansion 4, step 9: a Keeper's note in chalk, from on it or beside it */
  for(let i=0,L=TWN.chalk;i<L.length;i++){d=Math.hypot(P.x-(L[i].tx+.5),P.y-(L[i].ty+.5)); if(d<1&&d<bd){bd=d; best=CHALK_ACT[L[i].k];}}
  for(const k of TOWN_BUILDING_KEYS){const W=TOWN_WORKSHOPS[k]; d=Math.hypot(P.x-(W.dx+.5),P.y-(W.dy+.5)); if(d<1.5&&d<bd){bd=d; best=W.act;}}
  for(const k in TOWN_SOULS){const S=TOWN_SOULS[k]; d=Math.hypot(P.x-(S.dx+.5),P.y-(S.dy+.5)); if(d<1.5&&d<bd){bd=d; best=S.near;}}
  for(const k in TOWN_SHRINES){const S=TOWN_SHRINES[k]; d=Math.hypot(P.x-(S.dx+.5),P.y-(S.dy+.5)); if(d<1.5&&d<bd){bd=d; best=S.act;}}
  for(let i=0;i<TOWN_POOLS.length;i++){d=Math.hypot(P.x-(TOWN_POOLS[i][0]+.5),P.y-(TOWN_POOLS[i][1]+.5)); if(d<1.3&&d<bd){bd=d; best=POOL_ACT[i];}}
  d=Math.hypot(P.x-HEARTH.sx,P.y-HEARTH.sy); if(d<1.5&&d<bd){bd=d; best='hearth';}
  /* map expansion, M2: a shut gate, from before it; the dock from its foot, or anywhere on it once restored */
  for(const k of PLOT_KEYS){const L=TOWN_PLOTS[k]; if(plotOpen(k))continue; d=Math.hypot(P.x-(L.front[0]+.5),P.y-(L.front[1]+.5)); if(d<1.3&&d<bd){bd=d; best=L.act;}}
  {const K=TOWN_DOCK, up=dockBuilt();
    for(const [x,y] of K.front){d=Math.hypot(P.x-(x+.5),P.y-(y+.5)); if(d<1.3&&d<bd){bd=d; best='dock';}}
    if(up&&P.x>=K.x&&P.x<K.x+K.w&&P.y>=K.y&&P.y<K.y+K.h&&.5<bd){bd=.5; best='dock';}}
  return best;
}
/* one step of the walk, real time (rule 14). Steering and walking a path both move the feet and slide along what is solid */
function townStep(dt){
  const P=TWN.p, R=TWN.ptr; TWN.t+=dt; if(TWN.mark>0)TWN.mark-=dt;
  /* holding still steers, except while a piece is chosen: then holding shows where it would go, and lifting sets it down */
  if(R&&!R.steer&&!R.lift&&!(TWN.build&&TWN.pick)&&performance.now()-R.t0>250){R.steer=true; TWN.path=null; TWN.goal=null;}
  let vx=0, vy=0, w=null;
  if(R&&R.steer){const dx=R.x-R.x0, dy=R.y-R.y0, L=Math.hypot(dx,dy);
    if(L>8){const m=Math.min(1,(L-8)/32)*TOWN_SPEED; vx=dx/L*m; vy=dy/L*m;}}
  else if(TWN.path){
    /* skip ahead to the furthest point in plain sight, so the walk doesn't zig-zag tile to tile */
    while(TWN.path.length>1&&townClear(P.x,P.y,TWN.path[1].x,TWN.path[1].y))TWN.path.shift();
    w=TWN.path[0];
    if(w){const dx=w.x-P.x, dy=w.y-P.y, L=Math.hypot(dx,dy), st=TOWN_SPEED*dt;
      if(L<=st){vx=dx/(dt||1); vy=dy/(dt||1);} else{vx=dx/L*TOWN_SPEED; vy=dy/L*TOWN_SPEED;}}
  }
  const sp=Math.hypot(vx,vy), x0=P.x, y0=P.y;
  if(sp>1e-6&&dt>0){const nx=P.x+vx*dt; if(townFree(nx,P.y))P.x=nx; const ny=P.y+vy*dt; if(townFree(P.x,ny))P.y=ny;}
  if(w&&Math.hypot(w.x-P.x,w.y-P.y)<.02){TWN.path.shift(); if(!TWN.path.length)TWN.path=null;}
  /* a path that runs into something (it shouldn't) is given up rather than pushed against */
  if(TWN.path&&dt>0){TWN.stuck=Math.hypot(P.x-x0,P.y-y0)<1e-4?TWN.stuck+dt:0; if(TWN.stuck>.3){TWN.path=null; TWN.goal=null; TWN.stuck=0;}}
  P.moving=sp>.05&&(P.x!==x0||P.y!==y0);
  /* the facing holds until the other way clearly wins, so a walk near the diagonal doesn't flicker between side and front (#127) */
  if(P.moving){const ax=Math.abs(vx), ay=Math.abs(vy), side=P.face==='r'||P.face==='l', h=side?ax*1.35>ay:ax>ay*1.35;
    P.face=h?(vx>0?'r':'l'):(vy>0?'d':'u'); P.wt+=dt*Math.min(1,sp/TOWN_SPEED);}
  /* the Keepers go about their day (Expansion 4, step 9) */
  keeperStep(dt);
  /* a Keeper turns to face you when you come within two tiles, and looks out at the square (or the way their waypoint looks) when
     you do not; walking, they face the way they go */
  for(let i=0,c=TWN.crowd;i<c.length;i++){const e=c[i]; if(e.shade||e.away||e.moving)continue; const dx=P.x-e.x, dy=P.y-e.y;
    e.face=dx*dx+dy*dy<4?(Math.abs(dx)>Math.abs(dy)*1.1?(dx>0?'r':'l'):(dy>0?'d':'u')):(e.look||'d');}
  /* the button shows while you stand by the Head-frame, a Keeper or a headstone; a path that ends there acts when you arrive */
  const near=townNearAct();
  if(near!==TWN.near){TWN.near=near; const b=$('#townAct'); b.hidden=!near; if(near)b.textContent=townActLabel(near);}
  if(TWN.goal==='frame'&&!TWN.path&&!R){TWN.goal=null; if(near==='frame')townDescend();}
  /* the Lodge (step 9): its door from the square, and inside, its door out and the Grimoire shelf */
  if(TWN.goal==='lodge'&&!TWN.path&&!R){TWN.goal=null; if(Math.hypot(P.x-LODGE_OUT.x,P.y-LODGE_OUT.y)<1.6)townLodgeDoor();}
  if(TWN.goal==='hearth'&&!TWN.path&&!R){TWN.goal=null; if(Math.hypot(P.x-HEARTH.sx,P.y-HEARTH.sy)<1.8)townHearth();}
  if(TWN.goal==='dock'&&!TWN.path&&!R){TWN.goal=null; if(near==='dock')townDock();}
  if(TWN.goal&&TWN.goal.plot&&!TWN.path&&!R){const k=TWN.goal.plot; TWN.goal=null; if(near===TOWN_PLOTS[k].act)townGate(k);}
  if(TWN.goal==='door'&&!TWN.path&&!R){TWN.goal=null; if(near==='door')lodgeLeave();}
  if(TWN.goal==='shelf'&&!TWN.path&&!R){TWN.goal=null; if(near==='shelf')lodgeShelf();}
  if(TWN.goal==='ledger'&&!TWN.path&&!R){TWN.goal=null; if(near==='ledger')ledgerCard();}
  if(TWN.goal&&TWN.goal.way&&!TWN.path&&!R){const W=TWN.goal; TWN.goal=null; if(near===W)lodgeWay(W);}
  if(TWN.goal&&TWN.goal.lact&&!TWN.path&&!R){const G=TWN.goal; TWN.goal=null; if(near===G)lodgeActOn(G);}
  /* the Keeper Below's trophy (Expansion 4, step 5), hung in this room, shakes now and then */
  if(TWN.shake>0)TWN.shake-=dt;
  if(TWN.inside&&LODGE_ART&&LODGE_ART.rumble&&!TWN.card){TWN.rumT=(TWN.rumT>0?TWN.rumT:RUMBLE_T)-dt; if(TWN.rumT<=0){TWN.rumT=RUMBLE_T*(1+Math.random()); lodgeRumble(true);}}
  if(TWN.goal&&TWN.goal.stone&&!TWN.path&&!R){const d=TWN.goal.stone; TWN.goal=null; if(Math.hypot(P.x-(d.c+.5),P.y-(d.r+.5))<1.6)townEpitaph(d);}
  if(TWN.goal&&TWN.goal.chalk&&!TWN.path&&!R){const k=TWN.goal.chalk; TWN.goal=null; if(near===CHALK_ACT[k])townChalk(k);}
  if(TWN.goal&&TWN.goal.keeper&&!TWN.path&&!R){const e=TWN.goal.keeper; TWN.goal=null; if(Math.hypot(P.x-e.x,P.y-e.y)<1.8)townMeet(e);}
  if(TWN.goal&&TWN.goal.soul&&!TWN.path&&!R){const k=TWN.goal.soul, S=TOWN_SOULS[k]; TWN.goal=null; if(S&&Math.hypot(P.x-(S.dx+.5),P.y-(S.dy+.5))<1.8)townSoulCard(k);}
  if(TWN.goal&&TWN.goal.shrine&&!TWN.path&&!R){const k=TWN.goal.shrine, S=TOWN_SHRINES[k]; TWN.goal=null; if(S&&Math.hypot(P.x-(S.dx+.5),P.y-(S.dy+.5))<1.8)townShrine(k);}
  if(TWN.goal&&TWN.goal.pool!=null&&!TWN.path&&!R){const i=TWN.goal.pool, q=TOWN_POOLS[i]; TWN.goal=null; if(q&&Math.hypot(P.x-(q[0]+.5),P.y-(q[1]+.5))<1.6)townPoolCard(i);}
  if(TWN.goal&&TWN.goal.workshop&&!TWN.path&&!R){const wid=TWN.goal.workshop, wk=TOWN_WORKSHOPS[wid]; TWN.goal=null; if(wk&&Math.hypot(P.x-(wk.dx+.5),P.y-(wk.dy+.5))<1.8)townWorkshop(wid);}
  if(TWN.ghost&&TWN.ghost.t>0){TWN.ghost.t-=dt; if(TWN.ghost.t<=0)TWN.ghost=null;}
}
