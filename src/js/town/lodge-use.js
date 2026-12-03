/* ---- Expansion 4, step 5: light and dark, and trophies. Outside Build a tap on a light (the room's own sconces, or a piece that
   burns, or a candle on one) or on a trophy walks you to it, and the button offers to light it, put it out, or look at it. A
   piece put out is saved as out: true (a new one comes down lit); the room's sconces lit are its sconces list. Nothing here is a
   build deed: Undo never takes it back ---- */
const LODGE_ACT=new WeakMap();
function lodgeActOf(d,host){let a=LODGE_ACT.get(d); if(!a)LODGE_ACT.set(d,a={lact:true,lp:d,host:host||null}); return a;}
function lodgeActLit(n){return !n.lp.out;}
function lodgeActLabel(n){
  if(n.lp&&LODGE_ITEMS[n.lp.id].k==='trophy')return LODGE_ITEMS[n.lp.id].n;
  return (lodgeActLit(n)?'Put out the ':'Light the ')+LODGE_ITEMS[n.lp.id].s.toLowerCase();
}
/* still in this room? (a reload or a move makes new pieces) */
function lodgeActHere(n){
  const F=lodgeRoom().furn; return n.host?F.indexOf(n.host)>=0&&(n.host.on||[]).indexOf(n.lp)>=0:F.indexOf(n.lp)>=0;
}
function lodgeActOn(n){
  if(!n||!TWN.inside||TWN.build||!lodgeActHere(n))return false;
  TWN.path=null; TWN.goal=null;
  if(n.lp&&LODGE_ITEMS[n.lp.id].k==='trophy'){lodgeTrophyCard(n.lp); return true;}
  return lodgeToggle(n);
}
/* light it, or put it out; the room's dark and its shadows follow at once */
function lodgeToggle(n){
  if(!n||!lodgeActHere(n))return false;
  let lit; const d=n.lp; if(!LODGE_ITEMS[d.id].light)return false; if(d.out)delete d.out; else d.out=true; lit=!d.out;
  townSave(); LODGE_STALE=true; TWN.near=undefined;
  if(lit)AUDIO.strike(); else AUDIO.snuff();
  return true;
}
/* what a trophy came from, in the Lodge's words; the Grimoire's line follows */
const TROPHY_TEXT={
  keeper:'Its maw, nailed to a board from the harbour. Now and then the board shakes against the wall, as if something below still pulls at it.',
  primordial:'Its eye, in a jar of the brine it came up in. It turns, slowly, to follow the light.',
  stub:'A candle burnt to its last finger in a pewter dish, from a wave you held with nothing else. It has not gone out since.',
  sack:'The Tithe-taker’s sack, split where it burst, hung from a hook. Coins still work loose from it now and then, though nobody puts any in.',
  clapper:'The tongue of the Bellfather’s bell, its bronze gone dull, on a bracket of its own. Nobody strikes it. Some nights the room hums as if someone had.',
  snuffed:'The Last Keeper’s lamp, its glass gone black with the soot of every candle it put out. It will not light. Do not try it.',
  sixeyes:'Six glass eyes in a shadow box, one for every kind of thing you have bound. The Nameless says they are not glass.',
  shard:'A splinter of the stair’s last step, under a bell jar. It came up wet with the morning on it, and it has not dried.'};
function lodgeTrophyCard(d){
  const I=LODGE_ITEMS[d.id];
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  if(I.rumble)lodgeRumble(false);
  const line=I.foe?'The Grimoire, '+FOES[I.foe].n+': '+(LORE[I.foe]||''):I.feat?'Earned in the Ledger: '+featOf(I.feat).n+'.':'Earned: '+I.deed;
  showModal({title:I.n,body:(TROPHY_TEXT[d.id]||'')+'<br><span class="statline">'+line+'</span>',actions:[{label:'Leave',primary:true,fn:closeModal}]});
  townCardTop();
}
/* the Keeper Below's trophy shakes on its board: when tapped, and faintly now and then on its own (townStep()). The sound goes
   through AUDIO, so the game's sound setting silences it; Reduce Motion keeps it still */
const RUMBLE_T=16;
function lodgeRumble(soft){TWN.shake=.7; AUDIO.trophyRumble(soft);}
/* the light or the trophy under a tap (art pixels): the front-most whose drawing holds it */
function lodgeThingAt(x,y){
  const A=LODGE_ART; if(!A||!A.acts)return null;
  let best=null;
  for(const a of A.acts){const h=a.h; if(x>=h[0]&&x<h[2]&&y>=h[1]&&y<h[3]&&(!best||a.base>best.base))best=a;}
  return best;
}
/* a tap in the room: the shelf or the door walk there and act; build mode places and takes up; anything else is a walk */
function lodgeTapTile(tx,ty){
  if(TWN.build){lodgeBuildTap(tx,ty); return;}
  const ch=lodgeCh(tx,ty), W=LODGE_WAYS[ch];
  let goal=null, gx=tx, gy=ty;
  /* a Keeper come in to stand by the fire (Expansion 4, step 9): walk up and talk */
  const kp=townKeeperAt(tx,ty);
  if(kp){if(Math.hypot(TWN.p.x-kp.x,TWN.p.y-kp.y)<1.5){TWN.path=null; TWN.goal=null; townMeet(kp); return;}
    TWN.goal={keeper:kp}; TWN.path=townPathTo(kp.tx,kp.ty); if(TWN.path&&TWN.path.length>1)TWN.path.pop();
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.path=null;
    return;}
  const px=TWN.tapPx, th=px&&lodgeThingAt(px[0],px[1]);
  if(th){goal=th.n; gx=th.s[0]; gy=th.s[1];}
  else if(ch==='D'){goal='door'; gy=8;}
  /* Expansion 4, step 3: the ladder or the hatch, walked to and taken (or, not yet bought, what opens it) */
  else if(W){goal=W; gx=W.at[0]; gy=W.at[1];}
  if(goal){
    if(townNearAct()===goal){TWN.path=null; TWN.goal=null; if(goal==='door')lodgeLeave(); else if(goal==='shelf')lodgeShelf(); else if(goal==='ledger')ledgerCard(); else if(goal.lact)lodgeActOn(goal); else lodgeWay(goal); return;}
    TWN.goal=goal; TWN.path=townPathTo(gx,gy);
  }else{TWN.goal=null; TWN.path=townPathTo(tx,ty);}
  if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else if(goal)TWN.goal=null;
}
/* furniture goes down centred on the tap (the desk reaches to its right) */
function lodgeAnchor(id,tx,ty,f){const F=pieceFoot(LODGE_ITEMS[id],f); return {c:tx-((F.w-1)>>1),r:ty-((F.h-1)>>1)};}
/* can someone standing on (sx, sy) in the room walk to the door and the shelf? */
function lodgeReaches(sx,sy,extra){
  const prev=townBFS(sx,sy), ok=(x,y)=>prev[y*TOWN_W+x]>=0;
  /* and each piece of one of a kind, wherever it stands (extra: the tiles of one being set down now) */
  return LODGE_ROOMS[lodgeCur()].keep.every(([x,y])=>ok(x,y))&&(!extra||lodgeRingSeen(extra,ok))
    &&lodgeRoom().furn.every(d=>d===BLD_SKIP||!LODGE_ITEMS[d.id].one||lodgeRingSeen(lodgeTiles(d.id,d.c,d.r,d.f),ok));
}
/* what the haul is short of for this floor, wall or piece: a floor or a wall gives back the one it replaces */
function lodgeShort(id,T){
  T=T||townData(); const I=LODGE_ITEMS[id], R=haulFix(T.res);
  if(!lodgePiece(I)){const old=lodgeCost(lodgeRoom(T)[I.k]); for(const k in old)R[k]+=old[k];}
  return townShort(lodgeCost(id),R);
}
/* '' if the piece can stand there, or why not; x, y and f as townFits(), over the room's floor */
function lodgeFits(id,c,r,x,y,f){
  const I=LODGE_ITEMS[id]; if(!lodgePiece(I))return 'Choose a piece first.';
  /* Expansion 4, step 4: a mount hangs on the back wall (its tiles are wall, never floor); a small thing stands on a surface, and
     is set on one by lodgePlaceSmall() */
  if(I.mount){
    const X=x!=null&&y!=null?x:c*16, why=lodgeMountWhy(id,c,X); if(why)return why;
    const RS=footRects(X,0,pieceFoot(I,f));
    if(lodgeRoom().furn.some(d=>d!==BLD_SKIP&&LODGE_ITEMS[d.id].mount&&rectsHit(RS,pieceRects(d,LODGE_ITEMS[d.id]))))return 'Something hangs there already.';
    return '';}
  if(I.small)return 'Set it on a desk, a chest, a shelf or a table.';
  const free=x!=null&&y!=null; if(free){c=Math.round(x/16); r=Math.round(y/16);}
  const tiles=lodgeTiles(id,c,r,f), RS=footRects(free?x:c*16,free?y:r*16,pieceFoot(I,f));
  for(const [x,y] of free?footTiles(RS):tiles){
    const ch=lodgeCh(x,y);
    if(ch==='C'||ch==='H')return 'Not over the hatch.';
    if(TWN.crowd.some(e=>e.inside&&e.tx===x&&e.ty===y))return 'Someone stands there.';
    if(ch!=='.')return 'There is no floor there.';
  }
  const K=LODGE_ROOMS[lodgeCur()].keep;
  for(const [x,y] of tiles){
    if(!I.flat&&lodgeKept(x,y)){const k=K.find(e=>e[0]===x&&e[1]===y); return 'Keep the way to the '+(k?k[2]:'door')+' clear.';}
    /* a rug is walked over and stood on, so it only keeps another rug off its tiles, and a rug may lie under anything */
    const at=lodgeAt(x,y); if(at&&!!LODGE_ITEMS[at.id].flat===!!I.flat)return 'Something stands there already.';
  }
  if(lodgeRoom().furn.some(d=>d!==BLD_SKIP&&!!LODGE_ITEMS[d.id].flat===!!I.flat&&rectsHit(RS,pieceRects(d,LODGE_ITEMS[d.id]))))return 'Something stands there already.';
  if(!I.flat){
    for(const [x,y] of tiles)LODGE_BLOCK.add(y*LODGE_W+x);
    const P=TWN.p, onYou=!townFree(P.x,P.y);
    const IN=LODGE_ROOMS[lodgeCur()].in, cut=!onYou&&(!lodgeReaches(Math.floor(IN.x),Math.floor(IN.y),I.one&&tiles)||!lodgeReaches(clamp(Math.floor(P.x),0,LODGE_W-1),clamp(Math.floor(P.y),0,LODGE_H-1),I.one&&tiles));
    /* what it would cut off, by name: the way out, or a piece of one of a kind (the Grimoire, the Ledger) */
    let lost=null;
    if(cut){const prev=townBFS(Math.floor(IN.x),Math.floor(IN.y)), okT=(x,y)=>prev[y*TOWN_W+x]>=0;
      lost=(I.one?[[id,tiles]]:[]).concat(lodgeRoom().furn.filter(d=>d!==BLD_SKIP&&LODGE_ITEMS[d.id].one).map(d=>[d.id,lodgeTiles(d.id,d.c,d.r,d.f)]))
        .filter(([,t])=>!lodgeRingSeen(t,okT)).map(([k])=>oneName(k,true));
      if(!LODGE_ROOMS[lodgeCur()].keep.every(([x,y])=>okT(x,y))||!lost.length)lost.unshift(lodgeCur()==='main'?'the door':'the way back');}
    for(const [x,y] of tiles)LODGE_BLOCK.delete(y*LODGE_W+x);
    if(onYou)return 'You are standing there.';
    if(cut)return 'That would wall off '+lost.join(' or ')+'.';
  }
  return '';
}
function lodgeCanPlace(id,c,r,x,y){
  const lock=lodgeLockWhy(id); if(lock)return lock;
  /* one of each trophy (Expansion 4, step 5): a second waits where the first is */
  const I=LODGE_ITEMS[id], at=(I.k==='trophy'||I.one)&&trophyWhere(id);
  if(at)return oneName(id)+(at==='store'?' waits in Storage.':at===lodgeCur()?' is here already.':' is in '+LODGE_ROOMS[at].n.replace(/^The /,'the ')+'.');
  const why=lodgeFits(id,c,r,x,y); if(why)return why;
  const short=lodgeShort(id,townData()); if(short)return 'You need '+short+'.';
  return '';
}
function lodgePlace(id,c,r,x,y){
  const why=lodgeCanPlace(id,c,r,x,y); if(why)return why;
  const T=townData(), I=LODGE_ITEMS[id], d=bldAt({id,c,r},I,x,y);
  for(const k in I.cost)T.res[k]-=I.cost[k];
  lodgeRoom(T).furn.push(d); bldDid({a:'place',d,cost:I.cost}); townSave(); lodgeSync(); townHud(); townTrayUI(); townPuffAt(d,I);
  if(!I.flat&&TWN.path&&TWN.path.some(p=>townSolid(Math.floor(p.x),Math.floor(p.y)))){TWN.path=null; TWN.goal=null;}
  return '';
}
/* a piece taken straight up, and all it cost comes back */
function lodgeTakeUp(d){
  const T=townData(), L=lodgeRoom(T), i=d?L.furn.indexOf(d):-1; if(i<0||LODGE_ITEMS[d.id].one)return false;
  const I=LODGE_ITEMS[d.id], back=lodgeCostOf(d); L.furn.splice(i,1); for(const k in back)T.res[k]+=back[k];
  townSave(); lodgeSync(); townHud(); townTrayUI();
  townSay('You take up the '+I.n+(townCostText(back)?': '+townCostText(back)+' back.':'.'));
  return true;
}
/* lay a floor or hang a wall over the whole room: the one it replaces gives back all it cost. '' when done, or why not */
function lodgeStyleWhy(id){
  const I=LODGE_ITEMS[id], T=townData(), L=lodgeRoom(T); if(!I||lodgePiece(I)||!lodgeBuilt(T))return 'Not here.';
  if(L[I.k]===id)return 'The room has it already.';
  const short=lodgeShort(id,T); if(short)return 'You need '+short+'.';
  const back=lodgeCost(L[I.k]), cost=lodgeCost(id); T.res=haulFix(T.res);
  for(const k in back)T.res[k]+=back[k];
  for(const k in cost)T.res[k]-=cost[k];
  L[I.k]=id; townSave(); lodgeSync(); townHud(); townTrayUI();
  return '';
}
/* the same, with the line the tray shows */
function lodgeStyle(id){
  const T=townData(), I=LODGE_ITEMS[id], prev=I&&!lodgePiece(I)?lodgeRoom(T)[I.k]:null, old=prev&&LODGE_ITEMS[prev], back=prev?townCostText(lodgeCost(prev)):'', why=lodgeStyleWhy(id);
  if(why)return why;
  bldDid({a:'style',k:I.k,from:prev,to:id}); townTrayUI();
  AUDIO.place&&AUDIO.place();
  return I.n+(I.k==='floor'?' laid.':' hung.')+(back?' The '+old.n+' gives back '+back+'.':'');
}
function lodgeBuildTap(tx,ty){bldTap(tx,ty);}
function lodgePickLine(id){
  if(!id)return 'Lay a floor or a wall, choose a piece, or tap one to lift it.';
  const I=LODGE_ITEMS[id], c=townCostText(lodgeCost(id)); return I.n+(c?' · '+c:' · free')+(I.small?' · tap a surface':I.mount?' · tap the wall':'');
}
