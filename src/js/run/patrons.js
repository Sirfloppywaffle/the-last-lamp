/* ---------------- the Many-Mouthed ---------------- */
function hasRoster(){return !!run&&Object.keys(run.roster||{}).some(k=>(run.roster[k]||0)-(k==='watcher'&&run.gift==='tether'&&run.tetherWatcher&&(run.replay||F&&F.trial)?1:0)>0);}
/* the sprites its creatures need on this floor */
function mouthTypes(){
  const t=[], n=patTier('mouths');
  if(n>=1||hasOff('famine'))t.push('gibberer');
  if(n>=1||hasOff('mouth_chime'))t.push('gorger');
  if(n>=3)t.push('husk');
  return t;
}
/* as each wave begins it reads the board. Gibberers for your wards: one for every three (two at most), and one more if you field
   no horror, so it always sends something. Gorgers for your horrors: one each, two at most. Watched sends one more: a Gorger if
   horrors are the heart of what you built, else a Gibberer. Claimed adds a Choir-Husk. Salt, Corpse Candles and the risen dead
   are not wards it counts */
function mouthPack(){
  const tier=patTier('mouths'); if(tier<1||!F)return [];
  let wardN=0, horrorN=0;
  for(const t of F.towers){if(t.kind==='horror')horrorN++; else if(t.kind==='ward'&&t.type!=='salt'&&!t.corpse&&!t.risen&&!(WARDS[t.type]&&WARDS[t.type].raised))wardN++;}
  let gib=Math.min(2,Math.floor(wardN/3))+(horrorN?0:1), gorg=Math.min(2,horrorN);
  if(tier>=2){if(horrorN>=2||(horrorN===1&&wardN<3))gorg++; else gib++;}
  const out=[];
  for(let i=0;i<gib;i++)out.push('gibberer');
  for(let i=0;i<gorg;i++)out.push('gorger');
  if(tier>=3)out.push('husk');
  return out;
}
/* they climb in the middle of the wave, spread across its second half; the Husk at the middle, with the crowd */
function queueMouths(){
  const pack=mouthPack(); if(!pack.length)return;
  const mid=F.queue.reduce((m,q)=>Math.max(m,q.t),0)/2||4, n=pack.length;
  pack.forEach((type,i)=>F.queue.push({t:type==='husk'?mid:mid*(.55+i/n*.9),type,gate:(i+F.wave)%F.nRoots}));
}
/* ---------------- conjunctions: what two patrons do together ---------------- */
/* her current: Phosphor Tide quickens it, and Gorger's Undertow carries Gorgers faster still */
function currentOf(e){let c=hasOff('phosphor')?PHOS_CURRENT:CURRENT; if(e.type==='gorger'&&hasOff('gorgedrag'))c=Math.max(c,GORGE_CURRENT); return c;}
/* Phosphor Tide: a blow that lands in water near a bright spot lights that whole stretch; F.glowT holds each stretch's time */
function glowAt(e){if(!F.glowT||!inWater(e))return false; const si=F.waterStr.get(e.tile); return si!==undefined&&F.glowT[si]>0;}
function phosphorHit(e){
  if(!inWater(e)||!nearSpot(e.x,e.y))return;
  const si=F.waterStr.get(e.tile); if(si===undefined)return;
  if(!F.glowT)F.glowT=[];
  if((F.glowT[si]||0)>PHOS_T-1)return;
  if(!(F.glowT[si]>0))F.fx.push({k:'ring',x:e.x,y:e.y,r0:.1,r1:1.1,t:0,dur:.5,col:'190,150,255'});
  F.glowT[si]=PHOS_T;
}
/* Brine-Choir: the blow rings through the same stretch of water, a fifth as hard. An echo never rings on */
function brineEcho(e,amt,src){
  const si=F.waterStr.get(e.tile); if(si===undefined)return;
  const a=amt*CHOIR_ECHO;
  for(let i=0,n=F.foes.length;i<n;i++){const o=F.foes[i]; if(o!==e&&!o.dead&&inWater(o)&&F.waterStr.get(o.tile)===si)hurt(o,a,src,true);}
}
/* Gorger's Undertow: a death in water drags what walks near it a tile back. Twice each at most, or a kill zone in the water
   could hold a whole wave below it */
function undertowDrag(e){
  let n2=0;
  for(let i=0,n=F.foes.length;i<n;i++){const o=F.foes[i];
    if(o===e||o.dead||o.def.boss||o.def.heavy||o.def.fly||(o.dragN||0)>=DRAG_MAX||dst(o.x,o.y,e.x,e.y)>DRAG_R)continue;
    o.dragN=(o.dragN||0)+1; o.d=Math.max(0,o.d-DRAG_BACK); const q=posAt(F.paths[o.gate],o.d); o.x=q[0]; o.y=q[1]; o.tile=Math.floor(o.x)+','+Math.floor(o.y); n2++;}
  if(n2)F.fx.push({k:'ring',x:e.x,y:e.y,r0:DRAG_R,r1:.1,t:0,dur:.45,col:'106,169,159'});
}
/* Violet Husking: the bodies burn violet a while. F.hlights is floor state only, never saved */
function huskLightAt(x,y,r){const L=F.hlights; if(!L)return false; for(let i=0;i<L.length;i++)if(dst(x,y,L[i].x,L[i].y)<=r)return true; return false;}
function huskingKill(e){
  if(e.def.boss)return;
  const L=F.hlights||(F.hlights=[]);
  for(let i=0;i<L.length;i++)if(dst(e.x,e.y,L[i].x,L[i].y)<=HUSKL_R)L[i].fed=true;
  let burn=e.type==='gorger'||e.type==='husk';
  if(e.type==='gibberer'){F.huskN=(F.huskN||0)+1; burn=F.huskN%HUSKL_EVERY===0;}
  if(!burn)return;
  L.push({x:e.x,y:e.y,t:HUSKL_T,fed:false});
  F.fx.push({k:'ring',x:e.x,y:e.y,r0:.1,r1:HUSKL_R,t:0,dur:.5,col:'190,150,255'});
}
/* Sun-Drunk Chorus: as one of its creatures changes tile. wasSpot: the tile it left was a bright spot */
function sunDrunk(e,wasSpot){
  if(e.def.patron!=='mouths'||e.def.boss)return;
  /* once each: it stares in the first spot it reaches, and cries out once as it walks out of that spot */
  if(inSpot(e)){if(!e.drunkK){e.drunkK=e.tile; if(!e.def.heavy)e.stunT=Math.max(e.stunT,DRUNK_T); F.fx.push({k:'ring',x:e.x,y:e.y,r0:.55,r1:.15,t:0,dur:.4,col:'190,150,255'});}}
  else if(wasSpot&&e.drunkK&&!e.drunkOut){e.drunkOut=true; e.drunkRunT=DRUNK_RUN_T; if(F.phase==='wave')F.drunkMad=Math.min(DRUNK_DREAD_MAX,(F.drunkMad||0)+1);}
}
/* the clocks: glowing water, burning husks, and the dread an unfed husk leaves behind */
function conjTick(dt){
  if(F.glowT)for(let i=0;i<F.glowT.length;i++)if(F.glowT[i]>0)F.glowT[i]-=dt;
  const M=F.huskMad;
  if(M&&M.length)for(let i=M.length-1;i>=0;i--){M[i]-=dt; if(M[i]<=0)M.splice(i,1);}
  const L=F.hlights;
  if(L&&L.length)for(let i=L.length-1;i>=0;i--){L[i].t-=dt; if(L[i].t<=0){if(!L[i].fed)(F.huskMad||(F.huskMad=[])).push(HUSKL_DREAD_T); L.splice(i,1);}}
}
/* the dread conjunctions bring: Brine-Choir's risen water, Sun-Drunk Chorus's escapes, unfed husks */
function conjDread(){
  let d=0;
  if(hasOff('brinechoir')&&run.water&&run.water.floor===run.floor)d+=Math.min(CHOIR_DREAD_MAX,run.water.gain||0);
  if(F.phase==='wave')d+=F.drunkMad||0;
  if(F.huskMad)d+=Math.min(HUSKL_DREAD_MAX,F.huskMad.length);
  return d;
}
/* madness is what your horrors bring; dread is what the Many-Mouthed brings. Both push you through the same tiers (madTier), but
   only the madness of horrors you paid for feeds the Occultist or opens free horrors (boundMadTier). Worked out live: a few
   short loops, no allocation */
function dread(){
  if(!F||!run)return 0;
  let d=(patTier('mouths')>=2?MOUTH_DREAD:0)+(hasOff('openears')?EARS_DREAD:0);
  if(hasOff('holloweffigy'))for(const t of F.towers)if(t.kind==='ward'&&t.type==='effigy')d+=EFFIGY_DREAD;
  /* Gorger's Undertow: the water muffles a Gibberer to half */
  const muffle=hasOff('gorgedrag');
  let g=0; for(let i=0,n=F.foes.length;i<n;i++){const e=F.foes[i]; if(!e.dead&&e.type==='gibberer')g+=muffle&&inWater(e)?GIB_DREAD/2:GIB_DREAD;}
  d+=Math.min(GIB_DREAD_MAX,g);
  if(F.phase==='wave')d+=(F.feedMad||0)+(F.baitMad||0);
  /* the sleepers woken on The Carry followed you down, and so did The Smothering's smoke */
  d+=wokeDread()+fumeDread();
  return d+conjDread();
}
function horrorMadness(paidOnly){let m=0, tetherFielded=false; if(!F)return 0; for(const t of F.towers)if(t.kind==='horror'){if(t.townTether)tetherFielded=true; if(!(paidOnly&&t.free))m+=horrorMad(t.type);}
  if(!paidOnly&&run&&!run.replay&&run.gift==='tether'&&!F.trial&&run.tetherWatcher&&!tetherFielded)m+=horrorMad('watcher');
  return m;}
function tierOf(m){const T=tiers(); return m>=T[2]?3:m>=T[1]?2:m>=T[0]?1:0;}
function boundMadness(){return horrorMadness(true);}
function boundMadTier(){return F?tierOf(boundMadness()):0;}
/* the Gibberers, Choir-Husks and Pallbearers alive, gathered once a frame into arrays that are reused, not rebuilt */
function mouthsGather(){
  F.gibs=F.gibs||[]; F.husks=F.husks||[]; F.bearers=F.bearers||[]; F.gibs.length=0; F.husks.length=0; F.bearers.length=0;
  for(let i=0,n=F.foes.length;i<n;i++){const e=F.foes[i]; if(e.dead)continue; if(e.type==='gibberer')F.gibs.push(e); else if(e.type==='husk')F.husks.push(e); else if(e.def.guard)F.bearers.push(e);}
}
/* the Choir-Husk veils whatever walks within 1.8 tiles of it, like a Shade. Not itself, not a boss, not a Herald */
function huskVeiled(e){
  if(e.type==='husk'||e.def.boss||e.def.herald)return false;
  for(const h of F.husks)if(!h.dead&&dst(e.x,e.y,h.x,h.y)<=HUSK_R)return true;
  return false;
}
/* the Gorger lashes its tongue at the nearest horror within 2 tiles: dazed for 2 seconds, and it heals 8. Watched, with no horror
   in reach, it snuffs a candle or silences a fork within 1.8. Then it rests 4.5 seconds */
function gorgerLatch(e,dt){
  if(e.latchCd===undefined)e.latchCd=GORGE_FIRST;
  if(e.latchCd>0){e.latchCd-=dt; return;}
  if(e.stunT>0||e.pinT>0)return;
  let tgt=null, bd=GORGE_R;
  for(const t of F.towers){if(t.kind!=='horror'||t.dead||t.dark||t.dazeT>0)continue; const d=dst(e.x,e.y,t.x,t.y); if(d<=bd){bd=d; tgt=t;}}
  if(!tgt&&patTier('mouths')>=2){bd=GORGE_WARD_R;
    for(const t of F.towers){if(t.kind!=='ward'||(t.type!=='candle'&&t.type!=='fork')||t.dead||t.snuffT>0)continue; const d=dst(e.x,e.y,t.x,t.y); if(d<=bd){bd=d; tgt=t;}}}
  if(!tgt)return;
  e.latchCd=GORGE_CD; e.hp=Math.min(e.max,e.hp+GORGE_HEAL);
  if(tgt.kind==='ward'){tgt.snuffT=Math.max(tgt.snuffT||0,GORGE_T); F.fx.push({k:'snuff',x:tgt.x,y:tgt.y-.35,t:0,dur:1.4}); F.L=lightsNow();}
  else tgt.dazeT=Math.max(tgt.dazeT||0,GORGE_T);
  F.fx.push({k:'tongue',x:e.x,y:e.y,tx:tgt.x,ty:tgt.y-.2,t:0,dur:.5});
  AUDIO.bite();
}
/* Unpaid Teeth: one free horror for each tier of paid madness. A free one still brings its madness, but never counts toward the
   tiers that open more; if paid madness falls, the dearest free ones go back to the roster */
function freeHorrors(){let n=0; if(F)for(const t of F.towers)if(t.kind==='horror'&&t.free)n++; return n;}
function freeOpen(){return !!F&&hasOff('unpaid')&&!has('choirwalls')&&freeHorrors()<boundMadTier();}
function horrorCost(type){return freeOpen()?0:HORRORS[type].cost;}
function syncFree(){
  if(!F||!freeHorrors())return;
  const max=hasOff('unpaid')&&!has('choirwalls')?boundMadTier():0;
  let n=freeHorrors(); if(n<=max)return;
  const fr=F.towers.filter(t=>t.kind==='horror'&&t.free).sort((a,b)=>HORRORS[b.type].cost-HORRORS[a.type].cost);
  while(n>max&&fr.length){const t=fr.shift(); removeTower(t); n--;
    F.fx.push({k:'ring',x:t.x,y:t.y,r0:.5,r1:.05,t:0,dur:.6,col:'169,124,226'}); F.fx.push({k:'float',x:t.x,y:t.y-.4,txt:'back to your roster',col:PAL.mad,t:0,dur:1.2,size:.22});}
  F.L=lightsNow();
}
/* the nearest working horror within r of x,y (for Salted Teeth and Living Bait) */
function nearHorror(x,y,r){let best=null, bd=r; for(const t of F.towers){if(t.kind!=='horror'||t.dead||t.dark)continue; const d=dst(x,y,t.x,t.y); if(d<=bd){bd=d; best=t;}} return best;}
/* what a horror can reach and how often it strikes, against one creature. Hollow Effigy reaches the hexed, Teeth on the Thread the
   Kindled; Feed the Dark doubles the pace, and Blood in the Try-pot quickens it on what a line holds */
function hReachOf(e){return (hasOff('holloweffigy')&&e.hex?EFFIGY_REACH:0)+(hasOff('mouth_signal')&&e.kindleT>0?KINDLE_REACH:0);}
function hReach(){return hasOff('holloweffigy')||hasOff('mouth_signal')?hReachOf:null;}
function onLine(e){return !!(e&&e.tetherBy&&e.tetherBy.tethered===e);}
function hWait(H,e){let w=1/H.rate; if(F.feedT>0)w/=2; if(e&&hasOff('mouth_harpoon')&&onLine(e))w/=LINE_FAST; return w;}
/* one horror (or a phantom on a Corpse Candle) takes its turn. Feed the Dark and the Answering Choir let it strike into the dark */
function horrorAct(t,type,dt){
  const H=HORRORS[type], mult=beaconAt(t.x,t.y)*horrorBoost(), blind=F.feedT>0||t.deepT>0;
  if(t.deepT>0)t.deepT-=dt;
  if(type==='elite'){for(const e of allIn(t.x,t.y,H.range,blind))hurt(e,H.dps*mult*dt*(F.feedT>0?2:1),'horror'); return;}
  t.cd-=dt; if(t.cd>0)return;
  if(type==='shrieker'){
    const es=allIn(t.x,t.y,H.range,blind);
    if(!es.length){t.cd=.15; return;}
    /* a Choirmaster or a Herald is screamed back a third as far, and not again for SHRIEK_REST seconds whichever Shrieker screams:
       slow as they are, a full push every 3 seconds held them on one spot for good (Criss, #127) */
    for(const e of es){
      if(!e.def.boss&&!e.def.heavy){const big=e.def.elite||e.def.herald;
        if(!big)e.d=Math.max(0,e.d-H.push);
        else if(!(e.shoveT>F.time)){e.d=Math.max(0,e.d-H.push*SHRIEK_BIG); e.shoveT=F.time+SHRIEK_REST;}}
      hurt(e,H.dmg*mult,'horror'); hStruck(t,e);}
    F.fx.push({k:'ring',x:t.x,y:t.y,r0:.3,r1:H.range,t:0,dur:.6,col:'194,120,207'});
    t.cd=hWait(H,null); AUDIO.shriek(); return;
  }
  const e=pickTarget(t.x,t.y,H.range,t.tgt,blind,null,hReach());
  if(!e){t.cd=type==='gnasher'?.08:.1; return;}
  t.cd=hWait(H,e);
  if(type==='wretch'){F.shots.push({k:'spit',x:t.x,y:t.y,tg:e,tx:e.x,ty:e.y,spd:7,dmg:H.dmg*mult,poison:H.poison,deep:t.deepT>0}); return;}
  hurt(e,H.dmg*mult,'horror'); hStruck(t,e);
  if(type==='gnasher'){F.fx.push({k:'bite',x:e.x,y:e.y,t:0,dur:.28}); AUDIO.bite();}
  else if(type==='watcher')F.fx.push({k:'beam',x:t.x,y:t.y,tx:e.x,ty:e.y,t:0,dur:.2});
  else if(type==='keeper'){F.fx.push({k:'burst',x:e.x,y:e.y,col:'#B8433A',r:.8,t:0,dur:.4}); F.fx.push({k:'kbeam',x:t.x,y:t.y-.1,tx:e.x,ty:e.y,t:0,dur:.3}); AUDIO.boom(); F.shake=Math.max(F.shake,.06);}
}
/* the Answering Choir: a horror striking in a Perfect Toll's answer cracks what it hits */
function hStruck(t,e){if(t.deepT>0&&hasOff('mouth_chime'))crack(e,1);}
/* Teeth on the Thread: each Signal Candle link bites a creature once, the first time it crosses */
function threadBite(e){
  for(const [a,b] of F.links){if(segDist(e.x,e.y,a.x,a.y,b.x,b.y)>.35)continue; const k=a.id*65536+b.id, bit=e.linkBit||(e.linkBit=[]); if(bit.includes(k))continue; bit.push(k);
    hurt(e,THREAD_BITE,'thread'); if(!e.def.heavy)e.stunT=Math.max(e.stunT,e.def.boss?.1:THREAD_HOLD);
    F.fx.push({k:'ring',x:e.x,y:e.y,r0:.1,r1:.45,t:0,dur:.3,col:'255,190,110'}); if(e.dead)return;}
}
/* The Dark Bites First: once each, as a creature walks out of a candle's light */
function darkBite(e){
  e.bitten=true;
  hurt(e,BITE_DMG,'dark');
  F.fx.push({k:'tongue',x:e.x+.5,y:e.y-.5,tx:e.x,ty:e.y,t:0,dur:.4,dark:true});
  if(e.dead||e.def.boss)return;
  e.haulLeft=e.def.heavy?BITE_BACK/3:BITE_BACK; e.haulT=HAUL_TIME;
}
/* Feed the Dark: the lamp gutters; what is near it is dragged back, and your horrors feed */
function castFeed(){
  F.feedT=FEED_T; F.cd.feed=RITES.feed.cd;
  if(F.phase==='wave')F.feedMad=FEED_DREAD;
  let n=0;
  for(let i=0,m=F.foes.length;i<m;i++){const e=F.foes[i]; if(e.dead||e.def.boss||dst(e.x,e.y,F.lx,F.ly)>FEED_R)continue;
    e.haulLeft=e.def.heavy?FEED_BACK/3:FEED_BACK; e.haulT=HAUL_TIME; n++;}
  F.L=lightsNow(); F.shake=Math.max(F.shake,.15);
  F.fx.push({k:'ring',x:F.lx,y:F.ly,r0:FEED_R,r1:.3,t:0,dur:.7,col:'150,60,60'});
  AUDIO.shriek(); banner('Feed the Dark','mad',n?n+' dragged back into the dark':'The lamp gutters');
  return true;
}
/* Blood in the Try-pot: a horror kills what a line holds, and the line snaps to the nearest creature it may haul */
function lineSnap(e){
  const h=e.tetherBy; if(!h||h.dead||h.dark)return;
  const hs=h.st||wstat(h); let nx=null, bd=hs.range+(hs.leash||0);
  for(const o of F.foes){if(o.dead||o===e||o.def.boss||o.def.heavy||o.def.herald)continue; const d=dst(o.x,o.y,h.x,h.y); if(d<=bd){bd=d; nx=o;}}
  if(!nx){h.tethered=null; return;}
  h.tethered=nx; nx.tetherBy=h; nx.tetherT=0; nx.haulLeft=LINE_SNAP; nx.haulT=HAUL_TIME;
  F.fx.push({k:'hline',x:h.x,y:h.y-.2,e:nx,t:0,dur:HAUL_TIME+.2});
}
/* Borrowed Flesh: a horror you lose leaves a body on the path that remembers its kind, [path, distance, kind] */
function addHorrorCorpse(gate,d,type){
  if(!corpseKit()||!hasOff('mouth_corpse')||!F||!F.paths[gate])return;
  if(!run.corpses||run.corpses.floor!==run.floor)run.corpses={floor:run.floor,list:[]};
  const L=run.corpses.list;
  L.push([gate,Math.round(d*100)/100,type]);
  /* past BODY_MAX the oldest plain body crumbles first; a remembered one only if nothing else is left */
  while(L.length>BODY_MAX){const i=L.findIndex(x=>!x[2]); L.splice(i>=0?i:0,1);}
  corpseSync();
}
/* the Answering Choir: a Perfect Toll, and every horror you field strikes at once, into the dark */
function choirAnswers(){
  let n=0;
  for(const t of F.towers)if(t.kind==='horror'&&!t.dead&&!t.dark){t.cd=0; t.deepT=CHOIR_DEEP; n++; F.fx.push({k:'ring',x:t.x,y:t.y,r0:.1,r1:.6,t:0,dur:.35,col:'169,124,226'});}
  return n;
}
/* Solar Glare: the spots burst, all of them (Flare) or those within r of x,y (an Arc Lamp) */
function sunBurst(x,y,r){
  if(!hasOff('solarflare')||!F.spotPts)return;
  const s=F.spotPts.slice();
  for(let i=0;i<s.length;i+=2)if(r==null||dst(x,y,s[i],s[i+1])<=r)burst(s[i],s[i+1],GLARE_R,GLARE_DMG,'190,150,255');
}
