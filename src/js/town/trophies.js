/* ---- Expansion 4, step 5: trophies. Each is earned once and for good by the death of its creature on the stair: run.trophies
   gathers them as they fall (killFoe(), through trophyFoe()), and haulCredit() carries them up into ll-town.trophies with the
   haul, so a run that ends in the dark keeps them. A town from before this step gets what ll-best shows was done (past the
   fourth floor: the Keeper Below; a win: the Primordial). One of each stands in the Lodge or waits in Storage. Developer mode
   shows every one and writes none (rule 24) ---- */
const TROPHY_KEYS=Object.keys(LODGE_ITEMS).filter(k=>LODGE_ITEMS[k].k==='trophy');
function trophiesFix(a){return [...new Set((Array.isArray(a)?a:[]).filter(k=>TROPHY_KEYS.includes(k)))];}
function trophySeed(){
  const b=store.get('ll-best',null)||{}, won=(b.wins|0)>0||meta().wins>0;
  return TROPHY_KEYS.filter(k=>LODGE_ITEMS[k].foe==='boss'?won||(b.floor|0)>=5:LODGE_ITEMS[k].foe==='boss2'&&won);
}
function trophyEarned(id,T){if(devOn)return true; T=T||townData(); return Array.isArray(T.trophies)&&T.trophies.includes(id);}
/* earned on this descent, to go up with the haul; a creature's death earns its own (Expansion 5 earns others by its deeds) */
function trophyEarn(k){if(!run||!TROPHY_KEYS.includes(k))return; run.trophies=trophiesFix(run.trophies); if(run.trophies.includes(k))return;
  const fresh=!trophyEarned(k); run.trophies.push(k); if(!fresh)return;
  /* a Herald's (Expansion 5, step 3) waits for the wave's break, with the Ledger's, as nothing of the Ledger shows mid-wave */
  if(LODGE_ITEMS[k].foe&&FOES[LODGE_ITEMS[k].foe].herald&&F&&F.phase==='wave'){F.trophyLater=k; return;}
  trophyBanner(k);}
function trophyFoe(type){if(run&&run.replay&&FOES[type]&&FOES[type].herald)return; for(const k of TROPHY_KEYS)if(LODGE_ITEMS[k].foe===type)trophyEarn(k);}
/* Expansion 5, step 3: a trophy given in the town itself, into the town object the caller saves (a feat's, as it is claimed at the
   Ledger). Returns true if it is new */
function trophyGrant(T,k){if(!TROPHY_KEYS.includes(k))return false; T.trophies=trophiesFix(T.trophies); if(T.trophies.includes(k))return false; T.trophies.push(k); return true;}
/* a feat's trophy (LEDGER_FEATS' trophy), or null */
function featTrophy(f){const k=TROPHY_KEYS.find(k=>LODGE_ITEMS[k].feat===f.id); return k||null;}
/* what a saved town's Ledger proves (townFix()): a feat claimed before its trophy came gives it now, and a Herald's feat fulfilled
   since step 1 proves its death. Nothing else is given back: an older Herald is earned from now on */
function trophyLedger(o){
  const D=o.ledger.done, C=o.ledger.claimed;
  for(const k of TROPHY_KEYS){const I=LODGE_ITEMS[k];
    if(I.feat&&C[I.feat]!=null)trophyGrant(o,k);
    if(I.foe&&FOES[I.foe]&&FOES[I.foe].herald&&D['h_'+I.foe]!=null)trophyGrant(o,k);}
}
/* The Stub That Held (Criss, 13 Nov 2026): a wave cleared with nothing but candles. From the wave's call to its break nothing
   stood on the board but your candles (no other ward, no horror), you cast no rite, and nothing reached the lamp; the lamp's own
   branches may burn. A rite is seen as a cooldown that rises (every rite sets one; Name the Thing sets F.nameUsed). F.candOnly and
   its watch are floor state, never saved. Not on a replayed stair */
function candWatchStart(){F.candOnly=true; F.cdSeen=Object.assign({},F.cd); F.nameSeen=!!F.nameUsed;}
function candWatch(){
  for(let i=0,n=F.towers.length;i<n;i++){const t=F.towers[i]; if(t.kind!=='ward'||t.type!=='candle'){F.candOnly=false; return;}}
  if(!!F.nameUsed!==F.nameSeen){F.candOnly=false; return;}
  for(const k in F.cd){const c=F.cd[k]; if(c>(F.cdSeen[k]||0)+1e-6){F.candOnly=false; return;} F.cdSeen[k]=c;}
}
function candWatchEnd(){
  if(F.candOnly)candWatch();
  const ok=F.candOnly&&!run.replay&&F.towers.some(t=>t.kind==='ward'&&t.type==='candle'&&!t.dead);
  F.candOnly=false;
  if(!ok)return;
  trophyEarn('stub');
}
/* a trophy's banner, the first time it is earned (trophyEarn): its art and its name under the wave's banner, for five seconds of
   real time; nothing under it is covered from a tap (pointer-events: none) and nothing moves when it shows */
let trophyBannerT=0;
function trophyBanner(id){
  const I=LODGE_ITEMS[id], rows=LODGE_ROWS[id]&&LODGE_ROWS[id][0]; if(!I)return;
  const cv=$('#trophyBannerArt'), c=cv.getContext('2d'); c.clearRect(0,0,cv.width,cv.height);
  if(rows){cv.width=rows[0].length; cv.height=rows.length; cv.style.width=cv.width*2+'px'; cv.style.height=cv.height*2+'px'; tRows(c,rows,0,0);}
  $('#trophyBannerS').textContent=I.n; $('#trophyBannerB').textContent='A trophy for the Lodge';
  const b=$('#trophyBanner'), st=$('#stage').getBoundingClientRect(); b.classList.remove('is-ledger');
  if(st.width&&!TWN.on){b.style.left=Math.round(st.left+st.width/2)+'px'; b.style.top=Math.round(st.top+112)+'px';} else{b.style.left=''; b.style.top='';}
  b.classList.add('is-show'); AUDIO.coin();
  clearTimeout(trophyBannerT); trophyBannerT=setTimeout(()=>b.classList.remove('is-show'),5000);
}
/* where a trophy is now: placed in a room, or in Storage (null: nowhere, so it can be set down) */
function trophyWhere(id,T){
  T=T||townData();
  for(const m of ['main',...LODGE_ROOM_KEYS])if(lodgeRoom(T,m).furn.some(d=>d.id===id))return m;
  return T.store.some(e=>e.s==='lodge'&&e.id===id)?'store':null;
}
/* a saved town: a trophy not earned is let go, and only the first of each is kept (it cost nothing, so nothing pays back) */
function trophyTidy(o){
  const ok=new Set(o.trophies), seen=new Set(), one=id=>LODGE_ITEMS[id].k==='trophy'||LODGE_ITEMS[id].one,
    keep=id=>{if(LODGE_ITEMS[id].k==='trophy'&&!devOn&&!ok.has(id))return false; if(seen.has(id))return false; seen.add(id); return true;};
  for(const L of [o.lodge,...LODGE_ROOM_KEYS.map(m=>o.lodge.rooms[m])])L.furn=L.furn.filter(d=>!one(d.id)||keep(d.id));
  o.store=o.store.filter(e=>e.s!=='lodge'||!one(e.id)||keep(e.id));
}
/* a piece of one of a kind by name, for the lines that say what it may not do: "The Grimoire", "the Keeper's Ledger" */
function oneName(id,low){const n=LODGE_ITEMS[id].n.replace(/^The /,''); return (low?'the ':'The ')+n;}
/* the Lodge always has its Grimoire, in a room or in Storage: one that is nowhere (a Lodge just restored, a save from before it
   could be moved, or one whose place was taken) stands where the shelf always stood, or waits in Storage if that is taken */
function grimoireEnsure(o){
  if(!o.lodge.built||trophyWhere('grimoire',o))return;
  const F=o.lodge.furn, mask=lodgeTiles('grimoire',4,2,0);
  if(F.some(d=>lodgeTiles(d.id,d.c,d.r,d.f).some(([x,y])=>mask.some(m=>m[0]===x&&m[1]===y)&&!LODGE_ITEMS[d.id].flat&&!LODGE_ITEMS[d.id].mount)))o.store.push({s:'lodge',id:'grimoire',cost:haulFix({})});
  else F.unshift({id:'grimoire',c:4,r:2,free:true});
}
/* Expansion 5, step 1: the Lodge always has its Ledger too. One that is nowhere (the first time the Lodge is opened after the Ledger
   came, a Lodge just restored, or one whose place was lost) stands in the main room on the free tile nearest the Grimoire (or where
   the Grimoire's shelf stood, if the book is elsewhere): floor, kept clear of nothing, and leaving the door, the ways and both books
   in reach. With no such tile it waits in Storage */
function ledgerEnsure(o){
  if(!o.lodge.built||trophyWhere('ledger',o))return;
  const F=o.lodge.furn, g=F.find(d=>d.id==='grimoire'), gx=g?g.c:4, gy=g?g.r:2, solid=F.filter(d=>!LODGE_ITEMS[d.id].flat&&!LODGE_ITEMS[d.id].mount);
  const used=new Set(); for(const d of solid)for(const [x,y] of lodgeTiles(d.id,d.c,d.r,d.f))used.add(y*LODGE_W+x);
  const spots=[]; for(let y=0;y<LODGE_H;y++)for(let x=0;x<LODGE_W;x++)if(lodgeCh(x,y,'main')==='.'&&!lodgeKept(x,y,'main')&&!used.has(y*LODGE_W+x))spots.push([x,y]);
  /* nearest first, along the back wall before out into the room, and to the Grimoire's right (the ladder and the hatch are on the left) */
  const far=([x,y])=>Math.abs(x-gx)+Math.abs(y-gy)*1.5+(x<gx?.5:0);
  spots.sort((a,b)=>far(a)-far(b)||a[1]-b[1]||a[0]-b[0]);
  for(const [x,y] of spots){const d={id:'ledger',c:x,r:y,f:0,free:true}; if(lodgeKeepOK(solid.concat([d]),'main')){F.push(d); return;}}
  o.store.push({s:'lodge',id:'ledger',cost:haulFix({})});
}
