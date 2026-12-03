function townFrame(raw){
  /* never back in time: the first frame's stamp can come before the last one taken, and a clock below zero would pick no loop frame */
  TWN.dt=Math.max(0,Math.min(.05,raw));
  townStep(TWN.dt);
  const t0=performance.now(); townDraw(); TWN.frameMs=TWN.frameMs*.9+(performance.now()-t0)*.1;
}
/* a tap walks there; hold (a quarter second) or drag past 12 px and the thumb steers, from where it went down.
   Nothing shows until you hold: the stick is a faint ring at that spot */
function townPtrXY(ev){const r=$('#townCv').getBoundingClientRect(); return [ev.clientX-r.left,ev.clientY-r.top];}
$('#townCv').addEventListener('pointerdown',ev=>{
  if(!TWN.on||TWN.card||TWN.ptr)return; ev.preventDefault();
  if(ev.pointerType!=='mouse'&&(ev.clientX<DSC_EDGE||ev.clientX>innerWidth-DSC_EDGE))return;
  const [x,y]=townPtrXY(ev); TWN.ptr={id:ev.pointerId,x0:x,y0:y,x,y,t0:performance.now(),steer:false,far:0};
  /* a piece lifted (Expansion 4, step 1): a drag slides it from where it is, so the thumb never hides it, and nobody walks */
  /* held still on the lifted piece itself (Expansion 4, step 2), it turns back a step without waiting for the thumb to lift */
  if(TWN.build){if(TWN.lift){const R=TWN.ptr, [wx,wy]=townPtrPx(x,y); R.lift={x:TWN.lift.x,y:TWN.lift.y};
      if(bldOnLift(wx,wy))R.hold=setTimeout(()=>{if(TWN.ptr===R&&R.far<=6&&TWN.lift){R.turned=true; bldTurn(-1);}},BLD_HOLD);}
    else townGhostAt(...townPtrTile(x,y),...townPtrPx(x,y));}
  try{$('#townCv').setPointerCapture(ev.pointerId);}catch(e){}
});
/* the tile under a point on the canvas (CSS px) */
/* by the camera offset the square was last drawn with (TWN.lcx/lcy), so a tap lands on the tile you see under your thumb */
function townPtrTile(x,y){const [wx,wy]=townPtrPx(x,y); return [Math.floor(wx/16),Math.floor(wy/16)];}
/* the art pixel in the scene under a point on the canvas, for placing freely */
function townPtrPx(x,y){const k=TWN.k/TWN.dpr, cx=TWN.lcx!=null?TWN.lcx:Math.round(TWN.cx), cy=TWN.lcy!=null?TWN.lcy:Math.round(TWN.cy); return [x/k+cx,y/k+cy];}
$('#townCv').addEventListener('pointermove',ev=>{const R=TWN.ptr;
  /* a mouse shows the footprint as it passes; a thumb shows it only while it is down */
  if(!R){if(TWN.on&&TWN.build&&ev.pointerType==='mouse'){const [x,y]=townPtrXY(ev); townGhostAt(...townPtrTile(x,y),...townPtrPx(x,y));} return;}
  if(ev.pointerId!==R.id)return; const [x,y]=townPtrXY(ev); R.x=x; R.y=y; R.far=Math.max(R.far,Math.hypot(x-R.x0,y-R.y0));
  if(R.lift){if(R.far>6&&TWN.lift){const k=TWN.k/TWN.dpr; if(bldLiftTo(R.lift.x+(x-R.x0)/k,R.lift.y+(y-R.y0)/k))townSay(bldLiftLine());} return;}
  if(!R.steer&&R.far>12){R.steer=true; TWN.path=null; TWN.goal=null;}
  if(TWN.build){if(R.steer){if(TWN.ghost&&TWN.ghost.t<0)TWN.ghost=null;} else townGhostAt(...townPtrTile(x,y));}});
function townLift(ev){const R=TWN.ptr; if(!R||ev.pointerId!==R.id)return; TWN.ptr=null;
  /* a lifted piece: a drag has already moved it; a tap puts it where the tap lands */
  if(R.lift){clearTimeout(R.hold); if(!R.turned&&ev.type!=='pointercancel'&&TWN.on&&R.far<=6){const [x,y]=townPtrXY(ev); TWN.tapPx=townPtrPx(x,y); townTapTile(...townPtrTile(x,y));} return;}
  if(TWN.ghost&&TWN.ghost.t<0&&ev.pointerType!=='mouse')TWN.ghost=null;
  /* a slow tap (held past the quarter second, never moved) is still a tap: phones make plenty of them */
  if(ev.type==='pointercancel'||!TWN.on||R.far>12||(R.steer&&performance.now()-R.t0>600))return;
  const [x,y]=townPtrXY(ev);
  TWN.tapPx=townPtrPx(x,y); townTapTile(...townPtrTile(x,y)); TWN.tapPx=null;}
$('#townCv').addEventListener('pointerup',townLift); $('#townCv').addEventListener('pointercancel',townLift);
$('#townOverlay').addEventListener('contextmenu',ev=>ev.preventDefault());
window.addEventListener('blur',()=>{TWN.ptr=null;});
/* rule 5: the card, the back button and the Head-frame's button all go on click */
$('#townCard').addEventListener('click',()=>{if(!TWN.card)return; const k=TWN.card; TWN.card=null; if(k==='ledgerwait')TWN.ledgerSaid=true; else if(k==='moved')TOWN_NOTE=[]; else if(k==='grew'){townData().grew=null; townSave();} else tipSeen(k); townShowTip();});
$('#townBack').addEventListener('click',()=>{townClose(); showTitle();});
$('#townAct').addEventListener('click',()=>{if(!TWN.on||!TWN.near||TWN.build)return; const n=TWN.near;
  if(n.lact){lodgeActOn(n); return;}
  if(n.chalk){townChalk(n.chalk); return;}
  if(n==='frame')townDescend(); else if(n==='lodge')townLodgeDoor(); else if(n==='door')lodgeLeave(); else if(n==='hearth')townHearth(); else if(n==='dock')townDock(); else if(n.plot)townGate(n.plot); else if(n==='shelf')lodgeShelf(); else if(n==='ledger')ledgerCard(); else if(n.way)lodgeWay(n); else if(n.w)townWorkshop(n.w); else if(n.s)townSoulCard(n.s); else if(n.sh)townShrine(n.sh); else if(n.pool!=null)townPoolCard(n.pool); else if(n.k){if(n.shade)townShadeCard(n.k); else townMeet(n);} else townEpitaph(n);});
$('#townBuild').addEventListener('click',()=>{if(TWN.on)townBuildSet(!TWN.build);});
/* the build tools (Expansion 4, step 1), on click (rule 5): Pieces or Storage, Grid or Free, Undo; and while a piece is lifted,
   Place, Cancel and Store */
$('#townTools').addEventListener('click',ev=>{
  if(!TWN.build||TWN.lift)return;
  const t=ev.target.closest('[data-tab]');
  if(t){TWN.tab=t.dataset.tab==='store'?'store':t.dataset.tab==='paint'&&!TWN.inside?'paint':'pieces'; TWN.pick=null; TWN.ghost=null; townTrayUI();
    townSay(TWN.tab==='store'?bldStoreLine():TWN.tab==='paint'?townPaintLine():TWN.inside?lodgePickLine(null):townPickLine(null));
    if(TWN.tab==='paint'&&tipFresh('townpaint')){TWN.tipFor='townpaint'; townShowTip();} return;}
  const g=ev.target.closest('[data-snap]'); if(g){bldSnapSet(g.dataset.snap==='free'); return;}
  if(ev.target.closest('#townUndo'))bldUndo();
});
$('#townDrop').addEventListener('click',()=>{if(TWN.build)bldDrop();});
$('#townCancel').addEventListener('click',()=>{if(TWN.build)bldCancel();});
$('#townStow').addEventListener('click',()=>{if(TWN.build)bldStow();});
$('#townScrap').addEventListener('click',()=>{if(TWN.build)bldScrap();});
/* Dye (Expansion 4, step 4): a lifted piece takes its next colourway, for tallow; the first time says how it goes */
$('#townDye').addEventListener('click',()=>{if(!TWN.build)return; if(bldDye()&&tipFresh('lodgedye')){TWN.tipFor='lodgedye'; townShowTip();}});
/* ⟳ (Expansion 4, step 2): a tap turns the lifted piece a step clockwise; held, it turns it back a step, and the click that
   follows the hold is let go */
let bldHeld=0;
$('#townTurn').addEventListener('pointerdown',()=>{clearTimeout(bldHeld); TWN.turnBack=false; if(!TWN.build||!TWN.lift)return;
  bldHeld=setTimeout(()=>{if(TWN.build&&TWN.lift){TWN.turnBack=true; bldTurn(-1);}},BLD_HOLD);});
for(const k of ['pointerup','pointercancel','pointerleave'])$('#townTurn').addEventListener(k,()=>clearTimeout(bldHeld));
$('#townTurn').addEventListener('click',()=>{if(TWN.turnBack){TWN.turnBack=false; return;} if(TWN.build)bldTurn(1);});
/* the tray's chips: tap one to choose it, again to put it down (on click, rule 5) */
$('#townTrow').addEventListener('click',ev=>{
  if(!TWN.build)return;
  if(ev.target.closest('#townLight')){
    if(!devOn)return;
    window.devNoDark=!window.devNoDark; townTrayUI(); townSay(window.devNoDark?'Darkness off. Developer mode.':'Darkness on.'); return;
  }
  if(ev.target.closest('#townMaterials')){
    if(!devOn)return;
    /* townData keeps developer materials and everything bought with them in its private copy. */
    const T=townData(); for(const k of HAUL_KEYS)T.res[k]+=100;
    TWN.ghost=null; townHud(); townTrayUI(); townSay('+100 of each material. Developer mode: not saved.'); return;
  }
  /* Storage (Expansion 4, step 1): a stored piece is chosen like any other and set down for nothing; Salvage gives it back for all it cost */
  if(ev.target.closest('#townSalvage')){
    if(TWN.tab==='store'&&TWN.pick){const id=TWN.pick; bldSalvage(id); TWN.ghost=null; townTrayUI();}
    else townSay(bldStored().length?'Choose a stored piece first: Salvage gives back all it cost.':bldStoreLine());
    return;}
  const pb=ev.target.closest('[data-paint]'); if(pb){townPaintCycle(pb.dataset.paint); return;}
  const sb=ev.target.closest('[data-stored]');
  if(sb){const id=sb.dataset.stored; TWN.pick=TWN.pick===id?null:id; TWN.ghost=null; townTrayUI(); townSay(TWN.pick?bldStoredLine(id):bldStoreLine()); return;}
  /* the Lodge's chips (step 9): a floor or a wall is laid at once; a piece of furniture is chosen, then set down with a tap */
  /* Expansion 4, step 4: the set chip shows the next set; a piece of a set not yet bought says who sells it */
  const ss=ev.target.closest('[data-lodgeset]');
  if(ss){const k=lodgeSetCur(), nx=LODGE_SET_KEYS[(LODGE_SET_KEYS.indexOf(k)+1)%LODGE_SET_KEYS.length]; TWN.set=nx; TWN.pick=null; TWN.ghost=null; townTrayUI();
    townSay(LODGE_SETS[nx].n+(!lodgeSetOpen(nx)?' · locked: ask the Peddler for its blueprint':nx==='trophy'?' · earned on the stair, one of each':'')); return;}
  const lb=ev.target.closest('[data-lodge]');
  if(lb){const id=lb.dataset.lodge, I=LODGE_ITEMS[id]; TWN.ghost=null;
    const lock=lodgeLockWhy(id); if(lock){townSay(lock); return;}
    if(!lodgePiece(I)){townSay(lodgeStyle(id)); return;}
    TWN.pick=TWN.pick===id?null:id; townTrayUI(); townSay(lodgePickLine(TWN.pick));
    /* the first wall mount or small thing you choose says how it goes */
    if(TWN.pick&&(I.mount||I.small)&&I.k!=='trophy'){TWN.tipFor=I.mount?'lodgemount':'lodgesmall'; townShowTip();}
    if(TWN.pick&&I.k==='trophy'){TWN.tipFor='lodgetrophy'; townShowTip();}
    return;}
  const gb=ev.target.closest('[data-townset]');
  if(gb&&TWN.build){const k=townGroupCur(), nx=TOWN_GROUP_KEYS[(TOWN_GROUP_KEYS.indexOf(k)+1)%TOWN_GROUP_KEYS.length]; TWN.grp=nx; TWN.pick=null; TWN.ghost=null; townTrayUI(); if(tipFresh('townvillage')){TWN.tipFor='townvillage'; townShowTip();}
    townSay(TOWN_GROUPS[nx].n+(townGroupIds(nx).some(id=>townLockWhy(id).startsWith('Locked'))?' · some shut: ask the Peddler':'')); return;}
  const b=ev.target.closest('[data-deco]'); if(!b||!TWN.build)return;
  const lk=townLockWhy(b.dataset.deco); if(lk){TWN.pick=null; TWN.ghost=null; townTrayUI(); townSay(lk); return;}
  TWN.pick=TWN.pick===b.dataset.deco?null:b.dataset.deco; TWN.ghost=null;
  townTrayUI(); townSay(townPickLine(TWN.pick));
});

