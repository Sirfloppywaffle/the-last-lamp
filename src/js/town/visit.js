/* ---- the visit ---- */
/* the kit you carry walks the square; a first visit has the Lamplighter */
function townKit(){const k=carriedKit(); return TOWN_KITS[k]?k:'lamplighter';}
function townOpen(){
  /* Expansion 4, step 9: each visit the Keepers start at their posts */
  TWN.kst={}; TWN.on=false;
  const T=townData(), A=townArt();
  /* what is built may differ from the last visit (developer mode keeps its own town); nothing is lifted on the way in */
  TWN.lift=null; BLD_SKIP=null; townDecoSync();
  TWN.on=true; TWN.inside=false; TWN.room='main'; TWN.kit=townKit(); TWN.p.x=T.px; TWN.p.y=T.py;
  if(!townFree(TWN.p.x,TWN.p.y)){TWN.p.x=TOWN_SPAWN.x; TWN.p.y=TOWN_SPAWN.y;}
  TWN.build=false; TWN.pick=null; TWN.ghost=null; TWN.lift=null; BLD_SKIP=null; TWN.undo=[]; TWN.tab='pieces'; $('#townTray').hidden=true; $('#townBuild').textContent='Build'; $('#townBuild').classList.remove('on'); TWN.p.face='u'; TWN.p.moving=false; TWN.path=null; TWN.goal=null; TWN.ptr=null; TWN.near=null;
  TWN.lite=gfxLite; TWN.cx=null; TWN.rain=null; TWN.splash=null; townPuffClear();
  T.visits=(T.visits|0)+1;
  /* the tide-pools have never been filled: they are, once (developer mode fills its own copy and keeps nothing) */
  TWN.tipFor=null; TWN.ledgerSaid=false;
  if(!Array.isArray(T.pools))poolsRefill(T);
  townSave(); townArt();
  $('#townOverlay').hidden=false; $('#townAct').hidden=true;
  townHud();
  /* the first time, a card says how to walk; the first time with a haul, a card teaches the haul (rule 23); tips switched off, no card */
  townShowTip();
  return A;
}
/* the card at the bottom: first what became of anything built where a Keeper keeps their place (it came up and paid back; told
   once), then the tips, once each: the walk, the haul, build mode, the Keepers (only once one stands here), a chore (only once one is set) */
function townShowTip(){
  const T=townData(), b=TWN.build, grew=!!T.grew&&!b, moved=TOWN_NOTE.length>0&&!b, standing=TWN.crowd.some(e=>!e.shade&&!e.soul);
  /* inside the Lodge (step 9): the Lodge's own card first, then build mode's and the shelf's, and nothing from the square */
  /* each of the other rooms (Expansion 4, step 3) has its own card, the first time you stand in it */
  const rt=TWN.inside&&LODGE_ROOMS[lodgeCur()].tip;
  const tide=TWN.inside&&lodgeCur()==='cellar'&&tideKelp(T)>0;
  /* the Ledger (Expansion 5): feats and bounties fulfilled and not yet claimed are told once a visit, after any tip that teaches;
     the bounties' own tip comes once the first is posted */
  const lw=!b&&!TWN.ledgerSaid&&ledgerWaitN(T)>0, bt=!b&&btyList(T).length>0&&tipFresh('bounty');
  const k=TWN.inside?(tipFresh('lodge')?'lodge':rt&&tipFresh(rt)?rt:tide&&tipFresh('lodgetide')&&!b?'lodgetide':tipFresh('lodgedark')&&!b?'lodgedark':b?bldTip():TWN.tipFor&&tipFresh(TWN.tipFor)?TWN.tipFor:bt?'bounty':lw?'ledgerwait':null)
    :grew?'grew':moved?'moved':tipFresh('town')?'town':haulTotal(T.res)>0&&tipFresh('townhaul')?'townhaul':b?bldTip()
    :standing&&tipFresh('townkeepers')?'townkeepers':TWN.crowd.some(e=>e.work)&&tipFresh('townchore')?'townchore'
    :townRescued('croupier',T)&&tipFresh('croupier')?'croupier':townRescued('toothmonger',T)&&tipFresh('toothmonger')?'toothmonger'
    :townRescued('peddler',T)&&tipFresh('townpeddler')?'townpeddler'
    :(Object.values(T.buildings||{}).some(v=>v>0)||T.gift)&&tipFresh('gift')?'gift'
    :TWN.tipFor&&tipFresh(TWN.tipFor)&&!TWN.build?TWN.tipFor:bt?'bounty':lw?'ledgerwait':null;
  TWN.card=k;
  $('#townCardWrap').hidden=!k;
  if(!k)return;
  const nw=k==='ledgerwait'?ledgerWaitN(T):0, nwb=k==='ledgerwait'?btyWaiting(T).length:0;
  const title=k==='ledgerwait'?ledgerWaitWords(nw-nwb,nwb)+(nw>1?' wait':' waits')+' in the Ledger':k==='grew'?'The town grew':k==='moved'?'Taken up':TIPS[k].title,
    text=k==='ledgerwait'?(!lodgeBuilt(T)?'Restore the Keeper’s Lodge on the Rise, and claim '+(nw>1?'their':'its')+' pay at the lectern inside.':TWN.inside?'The lectern glows until you claim '+(nw>1?'them':'it')+'. Walk up to it and tap the Ledger.':'Claim '+(nw>1?'their':'its')+' pay at the lectern in the Keeper’s Lodge, up on the Rise. It glows until you do.'):k==='grew'?'Saltmouth climbs the cliff in two shelves now. The square went down to the lower one whole, with what you built on it; up either stair, the Rise holds the cemetery, the Keeper’s Lodge and the Cracked Belfry. Nobody has cleared the overgrown ground behind the fences.'+(T.grew.length?' What stood where a building or a stair stands now waits in Storage, whole: '+[...new Set(T.grew)].join(', ')+'.':''):k==='moved'?'Something you built stood where a Keeper keeps their place. It comes up, and you are paid back: '+[...new Set(TOWN_NOTE)].join(', ')+'.':TIPS[k].text;
  $('#townCard').innerHTML='<span class="town-ctag">Saltmouth</span><b>'+title+'</b><span>'+text+'</span>'+(k==='town'?'<i>Tap to walk out into the rain</i>':'');
}
/* where you stood is kept for next time */
function townClose(){
  if(!TWN.on)return;
  /* a piece still lifted goes back where it stood (Expansion 4, step 1) */
  if(TWN.lift)bldCancel();
  /* closed from inside the Lodge, you are kept on the square before its door */
  if(TWN.inside){TWN.inside=false; TWN.room='main'; TWN.p.x=LODGE_OUT.x; TWN.p.y=LODGE_OUT.y; townKeepers();}
  const T=townData(); T.px=+TWN.p.x.toFixed(2); T.py=+TWN.p.y.toFixed(2); townSave();
  TWN.on=false; TWN.ptr=null; TWN.path=null; TWN.goal=null; TWN.build=false; TWN.pick=null; TWN.ghost=null;
  $('#townOverlay').hidden=true;
}
/* the Head-frame: the same way down as Descend on the title (a saved run is asked about first, never lost by a tap) */
function townDescend(){
  AUDIO.init(); TWN.path=null; TWN.goal=null; TWN.ptr=null;
  lastSave=store.get(SAVEKEY,null)||lastSave;
  if(lastSave&&lastSave.run){const sv=lastSave;
    showModal({title:'The stair is still waiting',body:'Your run on '+FLOORS[sv.run.floor].name+' is saved. A new descent loses it.',
      actions:[{label:'Continue',primary:true,fn:()=>{closeModal(); townClose(); resumeFrom(sv);}},
        {label:'Start a new descent',fn:()=>{closeModal(); openKitPicker();}},{label:'Stay in Saltmouth',fn:closeModal}]});
  }else openKitPicker();
}
/* tap a tile: the shortest way there over open ground (8 ways, no cutting corners), worked out once, on the tap. A tap on
   something solid walks to the nearest open tile; a tap on the Head-frame walks to its deck and goes down */
/* every open tile reachable from (sx, sy): prev holds the way back, -1 where it can't be reached */
const TOWN_DX=[1,-1,0,0,1,1,-1,-1], TOWN_DY=[0,0,1,-1,1,-1,1,-1];
function townBFS(sx,sy){
  const W=TOWN_W, N=W*TOWN_H, prev=TWN.prev||(TWN.prev=new Int16Array(N)), q=TWN.q||(TWN.q=new Int16Array(N)), s=sy*W+sx;
  prev.fill(-1); prev[s]=s; let h=0, t=0; q[t++]=s;
  while(h<t){const i=q[h++], x=i%W, y=(i/W)|0;
    for(let k=0;k<8;k++){const dx=TOWN_DX[k], dy=TOWN_DY[k], nx=x+dx, ny=y+dy;
      if(nx<0||ny<0||nx>=W||ny>=TOWN_H||townSolid(nx,ny))continue;
      if(dx&&dy&&(townSolid(x+dx,y)||townSolid(x,y+dy)))continue;
      const j=ny*W+nx; if(prev[j]>=0)continue; prev[j]=i; q[t++]=j;}}
  return prev;
}
/* can someone standing on (sx, sy) still walk to everything in TOWN_KEEP: the deck, and every Keeper's place? Every one: with
   ten places to keep, one cut off is one too many */
function townReaches(sx,sy,extra){const prev=townBFS(sx,sy); return TOWN_KEEP.concat(townHutDoors(),extra||[]).every(([x,y])=>prev[y*TOWN_W+x]>=0);}
/* the door of each Keeper's hut that stands (Expansion 4, step 7): the tile below its right half. A piece lifted is not counted */
function townHutDoors(T){const out=[]; for(const d of (T||townData()).decos){const D=TOWN_DECOS[d.id]; if(D.hut&&d!==BLD_SKIP)out.push([d.c+1,d.r+D.h]);} return out;}
function townHutDoorOf(k,T){for(const d of T.decos){const D=TOWN_DECOS[d.id]; if(D.hut===k&&d!==BLD_SKIP)return [d.c+1,d.r+D.h];} return null;}
function townPathTo(tx,ty){
  const W=TOWN_W, N=W*TOWN_H;
  const sx=clamp(Math.floor(TWN.p.x),0,W-1), sy=clamp(Math.floor(TWN.p.y),0,TOWN_H-1), s=sy*W+sx, prev=townBFS(sx,sy);
  let g=ty*W+tx;
  if(tx<0||ty<0||tx>=W||ty>=TOWN_H||prev[g]<0){let best=-1, bd=1e9;
    for(let i=0;i<N;i++){if(prev[i]<0)continue; const dd=Math.hypot(i%W+.5-(tx+.5),((i/W)|0)+.5-(ty+.5)); if(dd<bd-1e-6){bd=dd; best=i;}}
    g=best;}
  if(g<0)return null;
  const pts=[]; for(let i=g;i!==s;i=prev[i])pts.push({x:i%W+.5,y:((i/W)|0)+.5}); pts.reverse();
  return pts;
}
/* nothing solid between two points, for a Keeper's feet */
function townClear(ax,ay,bx,by){const n=Math.ceil(Math.hypot(bx-ax,by-ay)/.2); for(let i=1;i<=n;i++){if(!townFree(ax+(bx-ax)*i/n,ay+(by-ay)*i/n))return false;} return true;}
/* the Keeper (or the dark shade of one) whose figure stands on this tile: a figure is a tile and a half tall, so the tile above
   the feet counts too */
function townKeeperAt(tx,ty){for(let i=0,c=TWN.crowd;i<c.length;i++){const e=c[i]; if(!e.away&&tx===e.tx&&(ty===e.ty||ty===e.ty-1))return e;} return null;}
function townTapTile(tx,ty){
  if(TWN.inside){lodgeTapTile(tx,ty); return;}
  if(TWN.build){townBuildTap(tx,ty); return;}
  /* a Keeper: walk up and talk (at once if you stand by them). A shade needs no walk: it says who is missing */
  const wk=townWorkshopAt(tx,ty);
  if(wk){
    if(Math.hypot(TWN.p.x-(wk.dx+.5),TWN.p.y-(wk.dy+.5))<1.5){TWN.path=null; TWN.goal=null; townWorkshop(wk.id); return;}
    TWN.goal={workshop:wk.id}; TWN.path=townPathTo(wk.dx,wk.dy);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.goal=null;
    return;
  }
  /* the Keeper's Lodge, or the ground before its door (step 9): walk to the door, and go in (or, a ruin, see what restores it) */
  const lb=TOWN_HOUSES[0], lx=Math.floor(LODGE_OUT.x), ly=Math.floor(LODGE_OUT.y);
  if((tx>=lb.x&&tx<lb.x+lb.w&&ty>=lb.y&&ty<lb.y+lb.h)||(tx===lx&&ty===ly)){
    if(Math.hypot(TWN.p.x-LODGE_OUT.x,TWN.p.y-LODGE_OUT.y)<1.5){TWN.path=null; TWN.goal=null; townLodgeDoor(); return;}
    TWN.goal='lodge'; TWN.path=townPathTo(lx,ly);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.goal=null;
    return;
  }
  /* a patron's shrine, or the ground before it (step 8): walk to the front and deal there */
  const sk=SHRINE_AT[ty*TOWN_W+tx];
  if(sk){const S=TOWN_SHRINES[sk];
    if(Math.hypot(TWN.p.x-(S.dx+.5),TWN.p.y-(S.dy+.5))<1.5){TWN.path=null; TWN.goal=null; townShrine(sk); return;}
    TWN.goal={shrine:sk}; TWN.path=townPathTo(S.dx,S.dy);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.goal=null;
    return;
  }
  /* the Hearth Beacon, or the ground before it (Expansion 4, step 8): walk to its front and feed it there */
  if(hearthAt(tx,ty)){
    if(Math.hypot(TWN.p.x-HEARTH.sx,TWN.p.y-HEARTH.sy)<1.5){TWN.path=null; TWN.goal=null; townHearth(); return;}
    const [fx,fy]=HEARTH.front[TWN.p.x<HEARTH.sx?0:1];
    TWN.goal='hearth'; TWN.path=townPathTo(fx,fy);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.goal=null;
    return;
  }
  /* map expansion, M2: a shut plot's gate, or the ground before it: walk to the front and open it there */
  const gk=townGateAt(tx,ty)||PLOT_KEYS.find(k=>TOWN_PLOTS[k].front[0]===tx&&TOWN_PLOTS[k].front[1]===ty);
  if(gk&&!plotOpen(gk)){const [fx,fy]=TOWN_PLOTS[gk].front;
    if(Math.hypot(TWN.p.x-(fx+.5),TWN.p.y-(fy+.5))<1.5){TWN.path=null; TWN.goal=null; townGate(gk); return;}
    TWN.goal=TOWN_PLOTS[gk].act; TWN.path=townPathTo(fx,fy);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.goal=null;
    return;
  }
  /* the dock and its boat: a ruin is dealt with from the shingle at its foot; restored, you walk out to the boat */
  if(townDockAt(tx,ty)){const [fx,fy]=townDockStand();
    if(Math.hypot(TWN.p.x-(fx+.5),TWN.p.y-(fy+.5))<1.5){TWN.path=null; TWN.goal=null; townDock(); return;}
    TWN.goal='dock'; TWN.path=townPathTo(fx,fy);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.goal=null;
    return;
  }
  /* a tide-pool (step 8): step up to it and look */
  const pi=POOL_AT[ty*TOWN_W+tx];
  if(pi!=null){
    if(Math.hypot(TWN.p.x-(tx+.5),TWN.p.y-(ty+.5))<1.3){TWN.path=null; TWN.goal=null; townPoolCard(pi); return;}
    TWN.goal={pool:pi}; TWN.path=townPathTo(tx,ty);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.goal=null;
    return;
  }
  /* someone in the square (a Keeper, a freed soul, or a Keeper's dark footing) before their place: you tap the person */
  const kp=townKeeperAt(tx,ty);
  /* a rescued soul's place (step 7): the Drowned Oar, the Toothmonger's stall. Walk to its front and deal there */
  const so=kp?null:townSoulAt(tx,ty);
  if(so){const S=TOWN_SOULS[so];
    if(Math.hypot(TWN.p.x-(S.dx+.5),TWN.p.y-(S.dy+.5))<1.5){TWN.path=null; TWN.goal=null; townSoulCard(so); return;}
    TWN.goal={soul:so}; TWN.path=townPathTo(S.dx,S.dy);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.goal=null;
    return;
  }
  if(kp){
    if(kp.shade){TWN.path=null; TWN.goal=null; townShadeCard(kp.k); return;}
    if(Math.hypot(TWN.p.x-kp.x,TWN.p.y-kp.y)<1.5){TWN.path=null; TWN.goal=null; townMeet(kp); return;}
    TWN.goal={keeper:kp}; TWN.path=townPathTo(kp.tx,kp.ty);
    if(TWN.path&&TWN.path.length>1)TWN.path.pop();
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.path=null;
    return;
  }
  /* a Keeper's note in chalk (Expansion 4, step 9): walk onto it and read it */
  const ck=townDecoAt(tx,ty,false)?null:townChalkAt(tx,ty);
  if(ck){
    if(Math.hypot(TWN.p.x-(tx+.5),TWN.p.y-(ty+.5))<1){TWN.path=null; TWN.goal=null; townChalk(ck.k); return;}
    TWN.goal=CHALK_ACT[ck.k]; TWN.path=townPathTo(tx,ty);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.goal=null;
    return;
  }
  const ch=townCh(tx,ty);
  /* a headstone: walk up to it and read it (at once if you stand by it already) */
  const sd=townDecoAt(tx,ty);
  if(sd&&sd.id==='stone'){
    if(Math.hypot(TWN.p.x-(sd.c+.5),TWN.p.y-(sd.r+.5))<1.3){TWN.path=null; TWN.goal=null; townEpitaph(sd); return;}
    TWN.goal={stone:sd}; TWN.path=townPathTo(tx,ty);
    if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;} else TWN.path=null;
    return;
  }
  /* the Head-frame and its tower, which rises over the two middle columns of cobbles behind it (not the outer ones) */
  const frame=ch==='H'||ch==='='||((tx===TOWN_FRAME_AT.x+1||tx===TOWN_FRAME_AT.x+2)&&(ty===TOWN_FRAME_AT.y-2||ty===TOWN_FRAME_AT.y-1));
  if(frame){TWN.goal='frame'; if(Math.hypot(TWN.p.x-TOWN_DECK.x,TWN.p.y-TOWN_DECK.y)<.5){townDescend(); return;}
    const pts=townPathTo(TWN.p.x<TOWN_DECK.x?TOWN_FRAME_AT.x+1:TOWN_FRAME_AT.x+2,TOWN_FRAME_AT.y+2); TWN.path=pts?pts.concat([{x:TOWN_DECK.x,y:TOWN_DECK.y}]):null;}
  else{TWN.goal=null; TWN.path=townPathTo(tx,ty);}
  if(TWN.path&&TWN.path.length){const e=TWN.path[TWN.path.length-1]; TWN.mark=.6; TWN.mx=e.x; TWN.my=e.y;}
}
