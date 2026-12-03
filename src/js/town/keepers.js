/* ---- Expansion 4, step 9: the Keepers react ---- */
/* a freed Keeper, as the square keeps them through a visit: tx, ty the tile under their feet; mode home (at their post), walk, stay
   (at a waypoint in the square) or in (gone into the Lodge, away from the square); t the seconds left at it; dest where the walk
   ends (home, or wp: the spot held at the waypoint wpo); pts the path's tiles, made once a walk, never per frame */
function keeperNew(k,x,y,i){
  return {k,tx:x,ty:y,x:x+.5,y:y+.82,base:Math.round((y+.82)*16),shade:false,work:false,face:'d',look:'d',ph:0,
    mode:'home',t:KEEPER_FIRST[0]+i*1.3+Math.random()*KEEPER_FIRST[1],hx:x,hy:y,dest:'home',wpo:null,wpKey:null,spot:-1,
    pts:new Int32Array(400),pn:0,pi:0,gx:x+.5,gy:y+.82,moving:false,wt:0,away:false,want:false,
    L:{x:x*16+8,y:y*16+2,r:22,f:.35}};
}
/* where they belong now (their hut's door, their footing, or their work): outside a visit they stand there at once; in one, a
   Keeper at home walks to the new place. The waypoint they hold is found again in the new list, or let go */
function keeperHome(e,x,y,wps){
  const moved=e.hx!==x||e.hy!==y; e.hx=x; e.hy=y;
  if(!TWN.on){e.x=x+.5; e.y=y+.82; e.mode='home'; e.dest='home'; e.moving=false; e.away=false; e.want=false; e.wpo=null; e.wpKey=null; e.spot=-1; e.face='d'; e.look='d';
    e.tx=x; e.ty=y; e.base=Math.round(e.y*16); return;}
  if(e.wpKey){const w=wps.find(q=>q.key===e.wpKey), s=w&&w.spots[e.spot];
    if(s&&!e.work){e.wpo=w; s.by=e.k;}
    else{e.wpo=null; e.wpKey=null; e.spot=-1;
      if(e.mode==='in'){e.away=false; e.x=LODGE_OUT.x; e.y=LODGE_OUT.y+.32;}
      if(e.mode!=='home')e.want=true, e.dest='home';}}
  if(moved&&(e.mode==='home'||e.dest==='home'))e.want=true, e.dest='home';
  /* a walk under way is worked out again from where they are: what stands may have changed */
  else if(e.mode==='walk')e.want=true;
  e.tx=Math.floor(e.x); e.ty=Math.floor(e.y); e.base=Math.round(e.y*16);
}
/* their small pool of light follows them; gone into the Lodge, it is nowhere in the square */
function keeperLight(e){const L=e.L; if(e.away){L.x=-999; L.y=-999; return;} L.x=Math.round(e.x*16); L.y=Math.round(e.y*16)-11;}
/* the waypoints, from what stands: every bench (the spots before its seat, facing the way it faces), the Hearth Beacon once lit (its
   front and its sides, all looking at it), and in the Lodge each stove, armchair and fireplace in a room that is open (a spot beside
   it, inside; the way in is the Lodge's door). fav: for each Keeper, how many of their favourites stand within KEEPER_FAV_R tiles */
const KEEPER_FACE=[[0,1,'d'],[-1,1,'l'],[-1,0,'l'],[-1,-1,'u'],[0,-1,'u'],[1,-1,'u'],[1,0,'r'],[1,1,'r']];
function keeperLookAt(dx,dy){return Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u');}
function keeperWaypoints(T){
  const out=[], doors=townHutDoors(T), taken=new Set();
  const free=(x,y,kept)=>x>0&&y>0&&x<TOWN_W-1&&y<TOWN_H-1&&!townSolidOut(x,y)&&'/=dgG'.indexOf(townCh(x,y))<0&&(kept||!townKept(x,y))&&!doors.some(q=>q[0]===x&&q[1]===y)&&!taken.has(y*TOWN_W+x);
  const near=(tiles,ids,sets,room)=>{const o={};
    for(const k in KEEPER_FAV){const F=KEEPER_FAV[k]; let n=0;
      if(room){for(const d of lodgeRoom(T,room).furn){if(!d||d===BLD_SKIP||!LODGE_ITEMS[d.id])continue; const t=lodgeTiles(d.id,d.c,d.r,d.f), hit=t.some(([x,y])=>tiles.some(([a,b])=>Math.max(Math.abs(x-a),Math.abs(y-b))<=KEEPER_FAV_R));
        if(!hit)continue; if(LODGE_ITEMS[d.id].set===F.set)n++; for(const q of d.on||[])if(q&&LODGE_ITEMS[q.id]&&LODGE_ITEMS[q.id].set===F.set)n++;}}
      else for(const d of T.decos){if(d===BLD_SKIP||!F.town.includes(d.id))continue; if(decoTiles(d.id,d.c,d.r,d.f).some(([x,y])=>tiles.some(([a,b])=>Math.max(Math.abs(x-a),Math.abs(y-b))<=KEEPER_FAV_R)))n++;}
      o[k]=n;}
    return o;};
  const spot=(x,y,look)=>{taken.add(y*TOWN_W+x); return {x,y,look,by:null};};
  /* the benches */
  for(const d of T.decos){
    if(d===BLD_SKIP||TOWN_DECOS[d.id].grp!=='seat')continue;
    const f=(d.f|0)&7, [fx,fy,look]=KEEPER_FACE[f], tiles=decoTiles(d.id,d.c,d.r,d.f), spots=[];
    for(const [x,y] of tiles){const a=x+fx, b=y+fy; if(free(a,b))spots.push(spot(a,b,look));}
    if(!spots.length)for(const [x,y] of tiles)for(let j=0;j<8;j++){const a=x+KEEPER_FACE[j][0], b=y+KEEPER_FACE[j][1]; if(!tiles.some(t=>t[0]===a&&t[1]===b)&&free(a,b))spots.push(spot(a,b,keeperLookAt(x-a,y-b)));}
    if(spots.length)out.push({key:'b'+d.id+'@'+d.c+','+d.r+'/'+f,kind:'bench',spots,fav:near(tiles)});
  }
  /* the Hearth Beacon, lit: its front first, then its sides */
  if(hearthLv(T)>0){const H=HEARTH, spots=[], tiles=[];
    for(let y=H.y;y<H.y+H.h;y++)for(let x=H.x;x<H.x+H.w;x++)tiles.push([x,y]);
    for(const [x,y] of H.front)if(free(x,y,true))spots.push(spot(x,y,'u'));
    for(const [x,y,l] of [[H.x-1,H.y+H.h,'u'],[H.x+H.w,H.y+H.h,'u'],[H.x-1,H.y+1,'r'],[H.x+H.w,H.y+1,'l'],[H.x-1,H.y,'r'],[H.x+H.w,H.y,'l']])if(free(x,y))spots.push(spot(x,y,l));
    if(spots.length)out.push({key:'hearth',kind:'hearth',spots,fav:near(tiles)});}
  /* the Lodge's warm places and its armchairs: in through the door, to a spot beside them */
  if(lodgeBuilt(T)){const door=[Math.floor(LODGE_OUT.x),Math.floor(LODGE_OUT.y)];
    for(const m of ['main',...LODGE_ROOM_KEYS]){
      if(!lodgeRoomBuilt(m,T))continue;
      const L=lodgeRoom(T,m), RM=LODGE_ROOMS[m], blk=new Set(), used=new Set();
      /* a piece in your hands still holds its tiles (so nobody steps into the place it may go back to) and stays a waypoint, so
         whoever stands by it waits for it to be set down and follows it; it counts as nobody's favourite meanwhile */
      for(const d of L.furn){const I=d&&LODGE_ITEMS[d.id]; if(!I||I.mount||I.flat||I.small)continue; for(const [x,y] of lodgeTiles(d.id,d.c,d.r,d.f))blk.add(y*LODGE_W+x);}
      const ok=(x,y)=>x>0&&y>1&&x<LODGE_W-1&&y<LODGE_H-1&&lodgeCh(x,y,m)==='.'&&!blk.has(y*LODGE_W+x)&&!RM.kept.has(y*LODGE_W+x)&&!used.has(y*LODGE_W+x);
      for(const d of L.furn){
        const kind=d&&KEEPER_LODGE[d.id]; if(!kind)continue;
        const f=(d.f|0)&7, tiles=lodgeTiles(d.id,d.c,d.r,d.f), cxx=tiles.reduce((s,t)=>s+t[0],0)/tiles.length, cyy=tiles.reduce((s,t)=>s+t[1],0)/tiles.length, spots=[];
        /* a warm place is stood before, facing it; an armchair beside, looking the way it looks */
        const [fx,fy]=KEEPER_FACE[f], order=kind==='warm'?[[fx,fy]]:[[fy,-fx],[-fy,fx],[fx,fy]];
        for(const [ox,oy] of order.concat(KEEPER_FACE.map(q=>[q[0],q[1]])))for(const [x,y] of tiles){const a=x+ox, b=y+oy;
          if(spots.length<(kind==='warm'?2:1)&&!tiles.some(t=>t[0]===a&&t[1]===b)&&ok(a,b)){used.add(b*LODGE_W+a);
            spots.push({x:a,y:b,look:kind==='warm'?keeperLookAt(cxx-a,cyy-b):KEEPER_FACE[f][2],by:null});}}
        /* keyed by the piece itself, so a Keeper by it follows it when it is moved about the room */
        if(spots.length)out.push({key:'l'+m+keeperPid(d),kind:'lodge',room:m,door,spots,fav:near(tiles,null,null,m)});
      }}}
  return out;
}
const KEEPER_PID=new WeakMap(); let KEEPER_PN=0;
function keeperPid(d){let n=KEEPER_PID.get(d); if(!n){n=++KEEPER_PN; KEEPER_PID.set(d,n);} return n;}
/* the Keepers gone in to a piece of the room you stand in, each beside it (made when the scene changes, never per frame) */
function keepersInside(KS){
  const m=lodgeCur(), out=[];
  for(const k in KS){const e=KS[k], w=e.wpo, s=w&&w.spots[e.spot]; if(e.mode!=='in'||!w||w.room!==m||!s)continue;
    out.push({k,st:e,inside:true,tx:s.x,ty:s.y,x:s.x+.5,y:s.y+.82,base:Math.round((s.y+.82)*16),shade:false,work:false,face:s.look,look:s.look,ph:e.ph});}
  return out.sort((a,b)=>a.base-b.base);
}
/* choose where to go: each waypoint with a spot free, weighed 1 and 2 more for each favourite near it (up to three), and a lit Hearth
   2 more and its level: the Keepers gather at it. null when there is nowhere */
function keeperPick(e){
  const W=TWN.wps||[]; let sum=0;
  const wt=w=>w.spots.some(s=>!s.by)?1+2*Math.min(3,w.fav[e.k]|0)+(w.kind==='hearth'?2+hearthLv():0):0;
  for(const w of W)sum+=wt(w);
  if(!sum)return null;
  let r=Math.random()*sum;
  for(const w of W){const v=wt(w); if(!v)continue; r-=v; if(r<0)return w;}
  return null;
}
/* the walk: a path over the square (both shelves and their stairs, around whatever is solid on TOWN_MAP), worked out once, into
   the Keeper's own buffer of tiles. false when there is no way */
function keeperPath(e,gx,gy){
  const W=TOWN_W, sx=clamp(Math.floor(e.x),0,W-1), sy=clamp(Math.floor(e.y),0,TOWN_H-1);
  if(TWN.inside||townSolidOut(sx,sy)||townSolidOut(gx,gy))return false;
  const prev=townBFS(sx,sy), s=sy*W+sx, g=gy*W+gx; if(prev[g]<0)return false;
  let n=0; for(let j=g;j!==s;j=prev[j])n++;
  if(n>e.pts.length)return false;
  for(let j=g,q=n-1;q>=0;q--){e.pts[q]=j; j=prev[j];}
  e.pn=n; e.pi=0; e.gx=gx+.5; e.gy=gy+.82; e.mode='walk'; e.moving=false; return true;
}
/* send a Keeper home, or to the waypoint they hold; a waypoint with no way to it is let go, and a Keeper with no way home is
   simply there (a piece set down round them, say) */
function keeperGo(e){
  if(e.dest==='wp'&&e.wpo){const s=e.wpo.spots[e.spot], [gx,gy]=e.wpo.kind==='lodge'?e.wpo.door:[s.x,s.y];
    if(keeperPath(e,gx,gy))return; keeperDrop(e);}
  e.dest='home';
  if(!keeperPath(e,e.hx,e.hy)){e.x=e.hx+.5; e.y=e.hy+.82; keeperAt(e);}
}
function keeperDrop(e){if(e.wpo&&e.wpo.spots[e.spot])e.wpo.spots[e.spot].by=null; e.wpo=null; e.wpKey=null; e.spot=-1;}
/* arrived: home for a while, or at the waypoint (in the square, facing the way its spot looks; through the Lodge's door, gone in) */
function keeperAt(e){
  e.moving=false; e.mode='home'; e.look='d';
  if(e.dest==='wp'&&e.wpo){const s=e.wpo.spots[e.spot], fav=e.wpo.fav[e.k]|0;
    e.t=(KEEPER_STAY[0]+Math.random()*KEEPER_STAY[1])*(fav?KEEPER_LINGER:1)+(e.wpo.kind==='hearth'?hearthLv()*2:0);
    if(e.wpo.kind==='lodge'){e.mode='in'; e.away=true;}
    else{e.mode='stay'; e.look=s.look; e.x=s.x+.5; e.y=s.y+.82;}}
  else{e.dest='home'; e.t=e.work?1e9:KEEPER_HOME[0]+Math.random()*KEEPER_HOME[1];}
  e.face=e.look; e.tx=Math.floor(e.x); e.ty=Math.floor(e.y); e.base=Math.round(e.y*16); keeperLight(e);
}
/* one step of the Keepers' day, real time, outside only (never while you build, while a card is open, or inside the Lodge: they
   wait). Nothing here makes anything: a walk follows the tiles worked out when it began */
let MODAL_EL=null;
function keeperStep(dt){
  if(!TWN.on||TWN.inside||TWN.build||!(dt>0))return;
  const md=MODAL_EL||(MODAL_EL=document.getElementById('modal')); if(md&&!md.hidden)return;
  const C=TWN.crowd; let moved=false;
  for(let i=0;i<C.length;i++){const e=C[i]; if(!e.mode)continue;
    /* someone you are walking up to waits for you */
    if(TWN.goal&&TWN.goal.keeper===e){if(e.moving){e.moving=false;} continue;}
    if(e.want){e.want=false; keeperGo(e);}
    if(e.mode==='walk'){keeperWalk(e,dt); moved=true; continue;}
    e.t-=dt; if(e.t>0)continue;
    if(e.mode==='home'){
      const w=e.work?null:keeperPick(e);
      if(w){const j=w.spots.findIndex(s=>!s.by); w.spots[j].by=e.k; e.wpo=w; e.wpKey=w.key; e.spot=j; e.dest='wp'; keeperGo(e); moved=true;
        if(tipFresh('townwander')&&!TWN.card){TWN.tipFor='townwander'; townShowTip();}}
      else e.t=KEEPER_HOME[0]+Math.random()*KEEPER_HOME[1];}
    else{/* their time at the waypoint is up: back out of the Lodge's door if they went in, and home */
      if(e.mode==='in'){e.away=false; e.x=LODGE_OUT.x; e.y=LODGE_OUT.y+.32;}
      keeperDrop(e); e.dest='home'; keeperGo(e); moved=true;}
  }
  /* kept in order of where their feet stand, for townDraw() to slot them among the props: a few swaps at most, in place */
  if(moved)for(let i=1;i<C.length;i++){const e=C[i]; let j=i-1; while(j>=0&&C[j].base>e.base){C[j+1]=C[j]; j--;} C[j+1]=e;}
}
/* along the path: skipping ahead to the furthest tile in plain sight, as you do, at KEEPER_SPEED; the last point is their spot */
function keeperPtX(e,q){return q>=e.pn-1?e.gx:e.pts[q]%TOWN_W+.5;}
function keeperPtY(e,q){return q>=e.pn-1?e.gy:((e.pts[q]/TOWN_W)|0)+.5;}
function keeperWalk(e,dt){
  if(e.pn<=0){keeperAt(e); return;}
  while(e.pi<e.pn-1&&townClear(e.x,e.y,keeperPtX(e,e.pi+1),keeperPtY(e,e.pi+1)))e.pi++;
  let st=KEEPER_SPEED*dt; const x0=e.x, y0=e.y;
  while(st>0){const tx=keeperPtX(e,e.pi), ty=keeperPtY(e,e.pi), dx=tx-e.x, dy=ty-e.y, L=Math.hypot(dx,dy);
    if(L<=st){e.x=tx; e.y=ty; st-=L; if(e.pi>=e.pn-1){keeperAt(e); return;} e.pi++;}
    else{e.x+=dx/L*st; e.y+=dy/L*st; st=0;}}
  const vx=e.x-x0, vy=e.y-y0, ax=Math.abs(vx), ay=Math.abs(vy), side=e.face==='r'||e.face==='l', h=side?ax*1.35>ay:ax>ay*1.35;
  if(ax+ay>1e-6)e.face=h?(vx>0?'r':'l'):(vy>0?'d':'u');
  e.moving=true; e.wt+=dt*KEEPER_SPEED/TOWN_SPEED;
  e.tx=Math.floor(e.x); e.ty=Math.floor(e.y); e.base=Math.round(e.y*16); keeperLight(e);
}
/* every walk under way, ended where it was going (tests; and the same as opening the square fresh): nothing else changes */
function keepersSettle(){const KS=TWN.kst||{}; for(const k in KS){const e=KS[k];
  if(!(e.want||e.mode==='walk'))continue; e.want=false;
  if(e.dest==='wp'&&e.wpo){const s=e.wpo.spots[e.spot]; e.x=s.x+.5; e.y=s.y+.82;} else{e.dest='home'; e.x=e.hx+.5; e.y=e.hy+.82;}
  keeperAt(e);}}
/* a Keeper (walking or lingering, not at home) on this tile of the square, for townFits(): nothing is set down on someone */
function townKeeperOn(x,y){if(!TWN.on)return false; const C=TWN.crowd; for(let i=0;i<C.length;i++){const e=C[i]; if(e.mode&&e.mode!=='home'&&!e.away&&e.tx===x&&e.ty===y)return true;} return false;}
/* what a Keeper says when you talk to them where they linger: by a favourite of theirs, or by the lit Hearth; else null */
function keeperSays(k){const e=TWN.kst&&TWN.kst[k], w=e&&(e.mode==='stay'||e.mode==='in')&&e.wpo; if(!w)return null;
  return (w.fav[k]|0)>0?KEEPER_FAV[k].says:w.kind==='hearth'?KEEPER_FAV[k].hearth:null;}
