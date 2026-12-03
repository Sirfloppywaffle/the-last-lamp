/* ---- the build tools (Expansion 4, step 1): lift, move, store, salvage, undo, Grid or Free. One set for both scenes: the square's
   pieces (TOWN_DECOS, ll-town.decos) and the Lodge's furniture (LODGE_ITEMS, ll-town.lodge.furn). Stored pieces wait in
   ll-town.store, each kept with the scene it belongs to and what it cost. Nothing here changes anything on the stair ---- */
const BLD_UNDO=10;
function bldScene(){return TWN.inside?'lodge':'town';}
function bldTab(){return TWN.inside?LODGE_ITEMS:TOWN_DECOS;}
function bldList(T){T=T||townData(); return TWN.inside?lodgeRoom(T).furn:T.decos;}
function bldSync(){if(TWN.inside)lodgeSync(); else townDecoSync();}
function bldFits(id,c,r,x,y,f){return TWN.inside?lodgeFits(id,c,r,x,y,f):townFits(id,c,r,x,y,f);}
function bldFree(){return townData().free===true;}
/* where a piece stands: on its tiles alone (Grid, or a piece that keeps to the tiles), or freely, x, y beside the tiles it
   covers most of */
function bldAt(d,I,x,y){
  if(x!=null&&y!=null&&!I.snap){d.x=Math.round(x); d.y=Math.round(y); d.c=Math.round(d.x/16); d.r=Math.round(d.y/16);}
  else{delete d.x; delete d.y;}
  return d;
}
/* where a tap puts a piece: on the grid, as it always has (the square's on the tapped tile, a tall one standing on it; the room's
   centred on it); placing freely, its footprint centred on the thumb to the art pixel, held inside the map. f: the way it faces */
function bldAnchor(id,tx,ty,wx,wy,f){
  f=f|0; const I=bldTab()[id], F=pieceFoot(I,f), w=F.w*16, h=F.h*16;
  /* a mount (Expansion 4, step 4) hangs on the back wall, in the column under the thumb whatever the row: on the grid by tiles,
     freely by the pixel, held between the side walls */
  if(I.mount){
    if(bldFree()&&wx!=null){const x=clamp(Math.round(wx-w/2),16,144-w); return {c:Math.round(x/16),r:0,x,y:0,f,free:true};}
    const c=clamp(tx-((F.w-1)>>1),1,9-F.w); return {c,r:0,x:c*16,y:0,f,free:false};}
  if(bldFree()&&!I.snap&&wx!=null){
    const W=(TWN.inside?LODGE_W:TOWN_W)*16, H=(TWN.inside?LODGE_H:TOWN_H)*16;
    const x=clamp(Math.round(wx-w/2),0,W-w), y=clamp(Math.round(TWN.inside?wy-h/2:wy-h+8),0,H-h);
    return {c:Math.round(x/16),r:Math.round(y/16),x,y,f,free:true};
  }
  const a=(TWN.inside?lodgeAnchor:townAnchor)(id,tx,ty,f); return {c:a.c,r:a.r,x:a.c*16,y:a.r*16,f,free:false};
}
/* the piece under the thumb: whose footprint holds that art pixel, or else whose tile it is */
function bldPieceAt(tx,ty,wx,wy){
  const tab=bldTab();
  /* what stands on a rug is lifted before the rug: a rug answers only where nothing else does */
  if(wx!=null)for(let pass=0;pass<2;pass++)for(const d of bldList())if(d!==BLD_SKIP&&!!(tab[d.id].flat||tab[d.id].path)===(pass===1)){const R=pieceRect(d,tab[d.id]); if(wx>=R.x&&wx<R.x+R.w&&wy>=R.y&&wy<R.y+R.h)return d;}
  /* inside, with nothing chosen on the tray, a tap on a tall piece's drawing above its footprint lifts it too (the front-most one) */
  if(TWN.inside&&wx!=null&&!TWN.pick){let best=null, bb=-1e9;
    for(const d of bldList()){if(d===BLD_SKIP||d.mount||tab[d.id].flat||tab[d.id].small)continue;
      const I=tab[d.id], R=pieceRect(d,I), a=lodgeFA(d.id,d.f,d.dye,d.out), x0=R.x+a.dx, y0=R.y+a.dy-(a.book?14:0), y1=R.y+a.dy+a.cv.height;
      if(wx>=x0&&wx<x0+a.cv.width&&wy>=y0&&wy<y1&&R.y+R.h>bb){best=d; bb=R.y+R.h;}}
    if(best)return best;}
  return TWN.inside?lodgeAt(tx,ty):townDecoAt(tx,ty);
}
/* what is stored for this scene, of one kind or all */
function bldStored(id,T){T=T||townData(); const s=bldScene(); return T.store.filter(e=>e.s===s&&(!id||e.id===id));}
/* the way a piece chosen on the tray will face: a stored one as it was put away (the first of its kind waiting), a new one south */
function bldPickFace(id){if(TWN.tab!=='store')return 0; const e=bldStored(id)[0]; return e?e.f|0:0;}
/* why a new piece can't go there: a stored one asks only for the ground, a bought one also for its cost (and a headstone, a name) */
function bldWhyNew(id,a){
  const x=a.free?a.x:undefined, y=a.free?a.y:undefined;
  if(TWN.tab==='store')return bldFits(id,a.c,a.r,x,y,a.f);
  return TWN.inside?lodgeCanPlace(id,a.c,a.r,x,y):townCanPlace(id,a.c,a.r,x,y);
}
/* the build session's last ten deeds, newest last; Undo takes them back one at a time, and closing Build forgets them */
function bldDid(e){if(!TWN.build)return; e.s=bldScene(); const U=TWN.undo||(TWN.undo=[]); U.push(e); if(U.length>BLD_UNDO)U.shift();}
/* a walk that now runs into something solid is given up */
function bldWalkCheck(I){if(!I.path&&!I.flat&&TWN.path&&TWN.path.some(p=>townSolid(Math.floor(p.x),Math.floor(p.y)))){TWN.path=null; TWN.goal=null;}}
/* a tap in build mode, in the square or the room: a piece lifted goes there; a piece built is lifted; with a piece chosen on the
   tray it is set down (bought, or from storage for nothing); otherwise it is a walk */
function bldTap(tx,ty){
  const px=TWN.tapPx, wx=px?px[0]:tx*16+8, wy=px?px[1]:ty*16+8; TWN.tapPx=null;
  if(TWN.lift){bldLiftTap(tx,ty,wx,wy); return;}
  /* Expansion 4, step 7: on the Paint tab a tap on a building that stands gives it its next colourway */
  if(TWN.tab==='paint'&&!TWN.inside){const B=townPaintAt(wx,wy); if(B){townPaintCycle(B.art); return;}}
  /* Expansion 4, step 4: a small thing chosen on the tray goes on whatever surface the tap lands on (from Storage, for nothing);
     with nothing chosen, a tap on one lifts it */
  const pk=TWN.inside&&TWN.pick&&LODGE_ITEMS[TWN.pick];
  if(pk&&pk.small){
    const id=TWN.pick, st=TWN.tab==='store'?bldStored(id)[0]:null, why=lodgePlaceSmall(id,wx,wy,st);
    TWN.ghost=null;
    if(why){townSay(why); return;}
    if(st){const n=bldStored(id).length; townSay('From storage: the '+pk.n+'.'+(n?' '+n+' more wait.':'')); if(!n)TWN.pick=null; townTrayUI();}
    else townSay(lodgePickLine(id));
    return;}
  if(TWN.inside){const it=lodgeItemAt(wx,wy); if(it){bldLiftItem(it.host,it.o); return;}}
  /* map expansion, M2: a tap on debris shows what it is and what clearing it costs or gives back; on a shut gate, what opens it */
  if(!TWN.inside){const db=townDebrisAt(tx,ty); if(db){townDebrisCard(db); return;}
    const gk=townGateAt(tx,ty); if(gk&&!plotOpen(gk)){townGate(gk); return;}}
  const d=bldPieceAt(tx,ty,wx,wy);
  /* a piece chosen on the tray is set down, not lifted, when the tap lands on a path (or a path is chosen and it lands on a piece):
     a path is the floor under a bench, not a thing in its way */
  const pk2=!TWN.inside&&TWN.pick&&bldTab()[TWN.pick];
  if(d&&!(pk2&&!!pk2.path!==!!(bldTab()[d.id]||{}).path)){bldLift(d); return;}
  if(!TWN.pick){TWN.goal=null; TWN.path=townPathTo(tx,ty); if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} return;}
  const id=TWN.pick, I=bldTab()[id], a=bldAnchor(id,tx,ty,wx,wy,bldPickFace(id)), x=a.free?a.x:undefined, y=a.free?a.y:undefined;
  let why, line;
  if(TWN.tab==='store'){why=bldPlaceStored(id,a.c,a.r,x,y); const n=bldStored(id).length;
    if(!why){line='From storage: the '+I.n+'.'+(n?' '+n+' more wait.':''); if(!n)TWN.pick=null; townTrayUI();}}
  else if(TWN.inside){why=lodgePlace(id,a.c,a.r,x,y); line=lodgePickLine(id);}
  else{const w=I.grave?gravesWaiting()[0]:null; why=townPlace(id,a.c,a.r,x,y); line=w?'The stone takes '+townWho(w.kit)+'’s name.':townPickLine(id);}
  TWN.ghost={id,c:a.c,r:a.r,x:a.x,y:a.y,f:a.f,why,t:.5};
  townSay(why||line);
}
/* a stored piece set down: it costs nothing, and a headstone keeps the name it carried */
function bldPlaceStored(id,c,r,x,y){
  const T=townData(), s=bldScene(), i=T.store.findIndex(e=>e.s===s&&e.id===id); if(i<0)return 'Nothing like it waits in storage.';
  const st=T.store[i], I=bldTab()[id], f=st.f|0, why=bldFits(id,c,r,x,y,f); if(why)return why;
  const d=bldAt({id,c,r},I,x,y); if(st.g)d.g=st.g; if(f)d.f=f;
  if(st.dye)d.dye=st.dye; if(st.on)d.on=st.on.map(q=>Object.assign({},q)); if(st.free)d.free=true;
  T.store.splice(i,1); bldList(T).push(d); bldDid({a:'place',d,st});
  townSave(); bldSync(); townHud(); townTrayUI(); bldWalkCheck(I); townPuffAt(d,I);
  return '';
}
/* lift a piece: it leaves the scene (it blocks nothing and lights nothing) and follows the thumb as a ghost, until it is placed,
   stored, or cancelled back exactly where it stood. Lifting never walls anything off, so any piece may be lifted */
function bldLift(d){
  if(!TWN.build||TWN.lift||!d||bldList().indexOf(d)<0)return false;
  const I=bldTab()[d.id], R=pieceRect(d,I);
  const f=d.f|0;
  TWN.lift={d,id:d.id,from:{c:d.c,r:d.r,x:d.x,y:d.y,f},x:R.x,y:R.y,c:d.c,r:d.r,f,why:'',key:null,free:d.x!=null,art:null};
  BLD_SKIP=d; TWN.pick=null; TWN.ghost=null; TWN.path=null; TWN.goal=null; TWN.mark=0;
  bldSync(); TWN.lift.art=bldArt(d,f);
  bldLiftTo(R.x,R.y);
  townTrayUI(); townSay('You lift the '+I.n+'. Drag it, or tap where it goes. ⟳ turns it.');
  return true;
}
/* lift a small thing off its surface (Expansion 4, step 4): it stays in its host's list, unseen, until it is set down, stored or
   cancelled, so a lift that is never finished loses nothing. Its x, y are the point it stands on (a slot's, or the thumb's) */
function bldLiftItem(h,o){
  if(!TWN.build||TWN.lift||!h||!o||!h.on||h.on.indexOf(o)<0)return false;
  const sp=lodgeSlotPoint(h,o.s), I=LODGE_ITEMS[o.id];
  TWN.lift={d:o,item:true,host:h,s:o.s,id:o.id,from:{host:h,s:o.s},x:sp[0],y:sp[1],c:0,r:0,f:0,why:'',key:null,free:false,art:null};
  BLD_SKIP=o; TWN.pick=null; TWN.ghost=null; TWN.path=null; TWN.goal=null; TWN.mark=0;
  bldSync(); TWN.lift.art=bldArt(o,0);
  townTrayUI(); townSay('You lift the '+I.n+'. Drag it, or tap where it goes.');
  return true;
}
/* the lifted piece's look facing f, made when it is lifted and each time it turns, relative to its footprint's top-left: what
   stands and what glows (it casts no light while held), and, in the Lodge, its colourway and what stands on it; a small thing
   is relative to the point it stands on */
function bldArt(d,f){
  f=f|0;
  if(TWN.inside){
    if(LODGE_ITEMS[d.id].small){const a=lodgeFA(d.id,0,d.dye,d.out); return [{c:a.cv,x:-(a.cv.width>>1),y:-a.cv.height}];}
    const a=lodgeFA(d.id,f,d.dye,d.out), o=[{c:a.cv,x:a.dx,y:a.dy}]; if(a.book)o.push({c:lodgeBookFrame(a.g,0,0),x:0,y:a.dy-14}); if(a.em)o.push({c:a.em,x:a.dx+a.ex,y:a.dy+a.ey});
    if(d.on&&a.top)for(const q of d.on){const ia=lodgeFA(q.id,0,q.dye,q.out), t=a.top[q.s]; o.push({c:ia.cv,x:a.dx+t[0]-(ia.cv.width>>1),y:a.dy+t[1]-ia.cv.height});}
    return o;}
  const props=[], lights=[], em=[]; townDecoProps({id:d.id,c:d.c,r:d.r,f,g:d.g},0,0,props,lights,em,true);
  return props.concat(em.map(o=>o.fl?{c:o.fl[0],x:o.x,y:o.y}:o));
}
/* move the lifted piece's footprint to (x, y) in art pixels, held inside the map: on the grid it snaps to the nearest tiles,
   freely it stays to the pixel. Whether it can go there is worked out only when it moves. true if it moved */
function bldLiftTo(x,y){
  const L=TWN.lift; if(!L)return false;
  /* a small thing: the slot of the surface nearest the thumb, or red where there is none */
  if(L.item){
    x=Math.round(x); y=Math.round(y); const key='i'+x+','+y; if(key===L.key)return false; L.key=key;
    const h=lodgeHostAt(x,y), s=h?lodgeSlotNear(h,x,y,L.d):-1;
    if(h&&s>=0){const sp=lodgeSlotPoint(h,s); L.host=h; L.s=s; L.x=sp[0]; L.y=sp[1]; L.why='';}
    else{L.host=null; L.s=-1; L.x=x; L.y=y; L.why=h?'There is no room left on it.':'Set it on a desk, a chest, a shelf or a table.';}
    return true;}
  const I=bldTab()[L.id], F=pieceFoot(I,L.f), w=F.w*16, h=F.h*16, free=bldFree()&&!I.snap;
  x=clamp(Math.round(x),0,(TWN.inside?LODGE_W:TOWN_W)*16-w); y=clamp(Math.round(y),0,(TWN.inside?LODGE_H:TOWN_H)*16-h);
  if(I.mount){y=0; x=clamp(x,16,144-w);}
  if(!free){x=Math.round(x/16)*16; y=Math.round(y/16)*16;}
  const key=x+','+y+','+free+','+L.f; if(key===L.key)return false;
  L.key=key; L.x=x; L.y=y; L.c=Math.round(x/16); L.r=Math.round(y/16); L.free=free;
  L.why=free?bldFits(L.id,L.c,L.r,x,y,L.f):bldFits(L.id,L.c,L.r,undefined,undefined,L.f);
  return true;
}
/* is this art pixel on the lifted piece's own footprint */
function bldOnLift(wx,wy){
  const L=TWN.lift; if(!L||wx==null)return false;
  return footRects(L.x,L.y,pieceFoot(bldTab()[L.id],L.f)).some(R=>wx>=R.x&&wx<R.x+R.w&&wy>=R.y&&wy<R.y+R.h);
}
/* a tap while a piece is lifted puts it there (where a tap would set a new piece down); a tap on the piece itself turns it
   (Expansion 4, step 2). Held there, it turns back (the pointer handlers) */
function bldLiftTap(tx,ty,wx,wy){
  const L=TWN.lift;
  if(L.item){bldLiftTo(wx,wy); townSay(bldLiftLine()); return;}
  if(bldOnLift(wx,wy)){bldTurn(1); return;}
  const a=bldAnchor(L.id,tx,ty,wx,wy,L.f); bldLiftTo(a.x,a.y); townSay(bldLiftLine());
}
/* ⟳: the lifted piece turns an eighth clockwise (dir 1) or back (-1); a piece kept to the tiles turns a quarter. Its footprint
   keeps its top-left, so turning eight times (four for a path or a fence) brings it back exactly as it was */
const BLD_HOLD=450;
function bldTurn(dir){
  const L=TWN.lift; if(!L)return false;
  if(L.item){townSay('A small thing does not turn.'); return false;}
  const I=bldTab()[L.id];
  L.f=(L.f+(I.snap||(!TWN.inside&&I.faces&&I.faces<8)?2:1)*(dir<0?-1:1)+8)&7; L.key=null; L.art=bldArt(L.d,L.f);
  bldLiftTo(L.x,L.y);
  townSay(L.why||'The '+I.n+' faces '+FACE_WORD[L.f]+'.');
  AUDIO.place&&AUDIO.place();
  return true;
}
function bldLiftLine(){const L=TWN.lift; return !L?'':L.why||'The '+bldTab()[L.id].n+' can stand here. Place sets it down.';}
/* ✓ Place: the lifted piece goes down where its ghost is, if it can */
function bldDrop(){
  const L=TWN.lift; if(!L)return 'Nothing is lifted.';
  if(L.why){townSay(L.why); return L.why;}
  /* a small thing: onto its slot (it may change surface); nothing else about it changes */
  if(L.item){
    const o=L.d, from=L.from, to=L.host, I=LODGE_ITEMS[o.id];
    BLD_SKIP=null; TWN.lift=null;
    if(to!==from.host||L.s!==from.s){
      from.host.on.splice(from.host.on.indexOf(o),1); if(!from.host.on.length)delete from.host.on;
      o.s=L.s; (to.on||(to.on=[])).push(o); bldDid({a:'moveitem',o,from,to});}
    townSave(); bldSync(); townTrayUI(); AUDIO.place&&AUDIO.place();
    townSay('You set the '+I.n+' down.');
    return '';}
  const d=L.d, I=bldTab()[d.id], f=L.from;
  BLD_SKIP=null; TWN.lift=null;
  d.c=L.c; d.r=L.r; d.f=L.f; if(L.free){d.x=L.x; d.y=L.y;} else{delete d.x; delete d.y;}
  if(d.c!==f.c||d.r!==f.r||d.x!==f.x||d.y!==f.y||d.f!==f.f)bldDid({a:'move',d,from:f});
  townSave(); bldSync(); townTrayUI(); bldWalkCheck(I); AUDIO.place&&AUDIO.place(); townPuffAt(d,I);
  townSay('You set the '+I.n+' down.');
  return '';
}
/* ✕ Cancel: back exactly where it stood */
function bldCancel(){
  const L=TWN.lift; if(!L)return false;
  BLD_SKIP=null; TWN.lift=null; bldSync(); townTrayUI();
  townSay('The '+bldTab()[L.id].n+' goes back where it stood.');
  return true;
}
/* Store: the lifted piece is put away whole, with what it cost, to be set down again for nothing */
function bldStow(){
  const L=TWN.lift; if(!L)return false;
  const T=townData(), d=L.d, I=bldTab()[d.id];
  /* a small thing comes off its surface and waits whole in Storage, with its colourway (Expansion 4, step 4) */
  if(L.item){
    const h=L.from.host, i=h.on?h.on.indexOf(d):-1; BLD_SKIP=null; TWN.lift=null;
    if(i<0){bldSync(); townTrayUI(); return false;}
    h.on.splice(i,1); if(!h.on.length)delete h.on;
    const st={s:'lodge',id:d.id,cost:haulFix(lodgeCostOf(d))}; if(d.dye)st.dye=d.dye;
    T.store.push(st); bldDid({a:'storeitem',host:h,o:d,st,slot:L.from.s});
    townSave(); bldSync(); townHud(); townTrayUI();
    townSay('The '+I.n+' goes into storage.');
    return true;}
  const list=bldList(T), i=list.indexOf(d);
  BLD_SKIP=null; TWN.lift=null;
  if(i<0){bldSync(); townTrayUI(); return false;}
  list.splice(i,1);
  /* it goes from where it was held, raising dust there */
  townPuffAt({id:d.id,c:L.c,r:L.r,x:L.x,y:L.y,f:L.f},I);
  /* a Lodge piece is stored with its colourway and everything that stood on it, and all that cost */
  const st={s:bldScene(),id:d.id,cost:haulFix(TWN.inside?lodgeCostOf(d):I.cost)}; if(d.g)st.g=d.g; if(L.f)st.f=L.f;
  if(TWN.inside){if(d.dye)st.dye=d.dye; if(d.on&&d.on.length)st.on=d.on; if(d.free)st.free=true;}
  T.store.push(st); bldDid({a:'store',d,i,st});
  townSave(); bldSync(); townHud(); townTrayUI();
  townSay('The '+I.n+' goes into storage.');
  return true;
}
/* Salvage from the lifted piece, in one tap: Store and Salvage together. It is gone and all it cost is back in the haul; Undo takes
   it back for what it cost. A piece of one of a kind (the Grimoire, the Ledger) is never broken up */
function bldScrap(){
  const L=TWN.lift; if(!L)return false;
  const I=bldTab()[L.id];
  if(TWN.inside&&I.one){townSay(oneName(L.id)+' is not yours to break up. Store it, or set it down where you like.'); return false;}
  const T=townData(), U=TWN.undo||(TWN.undo=[]);
  if(!bldStow())return false;
  const st=T.store.pop(), d=U.pop(); if(!st||!d)return false;
  T.res=haulFix(T.res); for(const k of HAUL_KEYS)T.res[k]+=st.cost[k];
  bldDid(d.a==='storeitem'?{a:'scrapitem',host:d.host,o:d.o,st,slot:d.slot}:{a:'scrap',d:d.d,i:d.i,st});
  townSave(); townHud(); townTrayUI();
  const back=townCostText(st.cost); townSay('You salvage the '+I.n+(back?': '+back+' back.':'.'));
  return true;
}
/* Salvage, in Storage: a stored piece gives back all it cost (the old take-up), and a headstone's name waits again */
function bldSalvage(id){
  if(TWN.inside&&LODGE_ITEMS[id]&&LODGE_ITEMS[id].one){townSay(oneName(id)+' is not yours to break up. Set it down where you like.'); return false;}
  const T=townData(), s=bldScene(), i=T.store.findIndex(e=>e.s===s&&e.id===id); if(i<0)return false;
  const st=T.store[i]; T.store.splice(i,1); T.res=haulFix(T.res); for(const k of HAUL_KEYS)T.res[k]+=st.cost[k];
  bldDid({a:'salvage',st,i});
  townSave(); townHud(); townTrayUI();
  /* broken up where you stand */
  townPuff(TWN.p.x*16,TWN.p.y*16);
  const back=townCostText(st.cost); townSay('You salvage the '+bldTab()[id].n+(back?': '+back+' back.':'.'));
  return true;
}
/* Undo: the newest deed taken back. A piece put back where it stood must still fit there (you may be standing on it: step
   aside), and salvage taken back must be paid for again; otherwise the deed stays to try again */
function bldUndo(){
  const U=TWN.undo||[], e=U[U.length-1]; if(!e||TWN.lift)return false;
  if(e.s!==bldScene()){U.length=0; townTrayUI(); return false;}
  const T=townData(), list=bldList(T), tab=bldTab(), no=why=>{townSay(why==='You are standing there.'?'You are standing where it stood. Step aside first.':why); return false;};
  let say;
  /* Expansion 4, step 4: a small thing set on a surface, moved, stored, or a piece dyed */
  if(e.a==='small'){const h=e.host, i=h.on?h.on.indexOf(e.o):-1; if(i<0||list.indexOf(h)<0){U.pop(); townTrayUI(); return false;}
    h.on.splice(i,1); if(!h.on.length)delete h.on; const n=tab[e.o.id].n;
    if(e.st){T.store.push(e.st); say='The '+n+' goes back into storage.';}
    else{T.res=haulFix(T.res); for(const k in e.cost)T.res[k]+=e.cost[k]; const back=townCostText(e.cost); say='You take back the '+n+(back?': '+back+' back.':'.');}}
  else if(e.a==='moveitem'){const to=e.to, i=to.on?to.on.indexOf(e.o):-1, h=e.from.host;
    if(i<0||list.indexOf(h)<0||(h.on||[]).some(q=>q.s===e.from.s)){U.pop(); townTrayUI(); return false;}
    to.on.splice(i,1); if(!to.on.length)delete to.on; e.o.s=e.from.s; (h.on||(h.on=[])).push(e.o); say='The '+tab[e.o.id].n+' goes back where it stood.';}
  else if(e.a==='storeitem'){const j=T.store.indexOf(e.st), h=e.host; if(j<0||list.indexOf(h)<0||(h.on||[]).some(q=>q.s===e.slot))return no('Something stands where it stood.');
    T.store.splice(j,1); (h.on||(h.on=[])).push(e.o); e.o.s=e.slot; say='The '+tab[e.o.id].n+' comes out of storage, back where it stood.';}
  else if(e.a==='dye'){const r=bldDyeSet(e.d,e.from); if(r)return no(r); say='The '+tab[e.d.id].n+' is '+(e.from?LODGE_DYES[e.from].n.toLowerCase():'its own colour')+' again.';}
  else if(e.a==='place'){const i=list.indexOf(e.d); if(i<0){U.pop(); townTrayUI(); return false;}
    list.splice(i,1); const n=tab[e.d.id].n;
    if(e.st){T.store.push(e.st); say='The '+n+' goes back into storage.';}
    else{T.res=haulFix(T.res); for(const k in e.cost)T.res[k]+=e.cost[k]; const back=townCostText(e.cost); say='You take back the '+n+(back?': '+back+' back.':'.');}}
  else if(e.a==='move'){
    BLD_SKIP=e.d; bldSync(); const why=bldFits(e.d.id,e.from.c,e.from.r,e.from.x,e.from.y,e.from.f); BLD_SKIP=null;
    if(why){bldSync(); return no(why);}
    e.d.c=e.from.c; e.d.r=e.from.r; e.d.f=e.from.f; if(e.from.x!=null){e.d.x=e.from.x; e.d.y=e.from.y;} else{delete e.d.x; delete e.d.y;}
    say='The '+tab[e.d.id].n+' goes back where it stood.';}
  else if(e.a==='store'){const j=T.store.indexOf(e.st); if(j<0){U.pop(); townTrayUI(); return false;}
    const why=bldFits(e.d.id,e.d.c,e.d.r,e.d.x,e.d.y,e.d.f); if(why)return no(why);
    T.store.splice(j,1); list.splice(Math.min(e.i,list.length),0,e.d); say='The '+tab[e.d.id].n+' comes out of storage, back where it stood.';}
  else if(e.a==='salvage'){T.res=haulFix(T.res); const short=townShort(e.st.cost,T.res); if(short)return no('You need '+short+' to take that back.');
    for(const k of HAUL_KEYS)T.res[k]-=e.st.cost[k]; T.store.splice(Math.min(e.i,T.store.length),0,e.st); say='The '+tab[e.st.id].n+' is back in storage.';}
  else if(e.a==='scrap'){const short=townShort(e.st.cost,T.res); if(short)return no('You need '+short+' to take that back.');
    const why=bldFits(e.d.id,e.d.c,e.d.r,e.d.x,e.d.y,e.d.f); if(why)return no(why);
    T.res=haulFix(T.res); for(const k of HAUL_KEYS)T.res[k]-=e.st.cost[k]; list.splice(Math.min(e.i,list.length),0,e.d); say='The '+tab[e.d.id].n+' is back, and the haul pays for it again.';}
  else if(e.a==='scrapitem'){const h=e.host; if(list.indexOf(h)<0||(h.on||[]).some(q=>q.s===e.slot))return no('Something stands where it stood.');
    const short=townShort(e.st.cost,T.res); if(short)return no('You need '+short+' to take that back.');
    T.res=haulFix(T.res); for(const k of HAUL_KEYS)T.res[k]-=e.st.cost[k]; (h.on||(h.on=[])).push(e.o); e.o.s=e.slot; say='The '+tab[e.o.id].n+' is back, and the haul pays for it again.';}
  else if(e.a==='paint'){const r=townPaintSet(e.art,e.from); if(r)return no(r); say='The '+TOWN_PAINTABLE.find(q=>q.art===e.art).n+' is '+(e.from?TOWN_PAINTS[e.from].n.toLowerCase():'its own colours')+' again.';}
  else if(e.a==='style'){const why=lodgeStyleWhy(e.from); if(why)return no(why); say='The '+LODGE_ITEMS[e.from].n+' is back.';}
  U.pop(); townSave(); bldSync(); townHud(); townTrayUI(); townSay(say); AUDIO.place&&AUDIO.place();
  return true;
}
/* Grid or Free, kept in ll-town.free */
function bldSnapSet(free){
  const T=townData(); T.free=!!free; townSave(); TWN.ghost=null;
  if(TWN.lift){const L=TWN.lift; L.key=null; bldLiftTo(L.x,L.y);}
  townTrayUI(); townSay(free?'Free: a piece goes where your thumb puts it. Paths and fences keep to the tiles.':'Grid: every piece sits square on the tiles.');
}
function bldStoreLine(){const n=bldStored().length; return n?'Storage: '+n+' waiting. Choose one to set it down for nothing.':'Storage is empty. Lift a piece, then Store it.';}
function bldStoredLine(id){const S=bldStored(id); return !S.length?bldStoreLine():bldTab()[id].n+' · stored ×'+S.length+' · Salvage gives back '+(townCostText(S[0].cost)||'nothing');}
