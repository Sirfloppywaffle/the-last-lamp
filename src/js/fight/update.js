/* ---------------- update ---------------- */
/* Quiet Mind: nothing built, upgraded or cast for a while in a wave, and you are still until you act */
function stillTick(dt){
  if(!has('quiet')||F.phase!=='wave'||F.still)return;
  F.stillT=(F.stillT||0)+dt;
  if(F.stillT>=STILL_T){F.still=true; F.fx.push({k:'float',x:F.lx,y:F.ly-.7,txt:'Still',col:'#B9C4D6',t:0,dur:1.6,size:.3}); forceUI();}
}
function quietAct(){if(!F)return; F.stillT=0; if(F.still){F.still=false; forceUI();}}
/* Oil Reserve: in a wave, the spill burns a little at a time on the path under the foremost creature in the lamp's light */
function spillTick(dt){
  if(!(run.spill>0)||F.phase!=='wave'||!has('reserve'))return;
  F.spillCd=(F.spillCd||0)-dt; if(F.spillCd>0)return;
  F.spillCd=1;
  const R=lampRadius(); let lead=null, best=-1;
  for(let i=0,n=F.foes.length;i<n;i++){const e=F.foes[i]; if(e.dead||e.def.fly||dst(e.x,e.y,F.lx,F.ly)>R)continue;
    const P=F.paths[e.gate], p=P?e.d/P.len:0; if(p>best){best=p; lead=e;}}
  if(!lead)return;
  run.spill=Math.max(0,run.spill-SPILL_DRAIN);
  let pool=null; for(const q of F.pools)if(q.spill&&dst(q.x,q.y,lead.x,lead.y)<.6){pool=q; break;}
  if(pool)pool.t=pool.max; else F.pools.push({x:lead.x,y:lead.y,r:.55,dps:SPILL_DPS,t:SPILL_T,max:SPILL_T,spill:true});
}
/* Sealing Wax: as a floor's first wave begins, the striking wards nearest the lamp are sealed, one and one more per horror you field */
function waxSeal(){
  let hz=0; for(const t of F.towers)if(t.kind==='horror'&&!t.dead)hz++;
  const ws=F.towers.filter(t=>t.kind==='ward'&&!t.dead&&!t.sealed&&STRIKERS.includes(t.type)).sort((a,b)=>dst(a.x,a.y,F.lx,F.ly)-dst(b.x,b.y,F.lx,F.ly)).slice(0,Math.min(WAX_MAX,1+hz));
  for(const t of ws){t.sealed=true; F.fx.push({k:'ring',x:t.x,y:t.y,r0:.6,r1:.15,t:0,dur:.5,col:'170,40,40'});}
  if(ws.length)banner(RELICS.wax.n,'relic',ws.length===1?'One ward is sealed':ws.length+' wards are sealed');
}
function update(dt){
  if(F.intro){
    const I=F.intro; I.t+=dt; F.time+=dt*.35;
    if(F.shake>0)F.shake-=dt;
    if(!I.shook&&I.t>1.05){I.shook=true; F.shake=.75;}
    for(const f of F.fx)f.t+=dt*.35;
    if(I.t>=I.dur){F.intro=null; $('#bossCard').hidden=true; forceUI();}
    return;
  }
  F.time+=dt;
  conjTick(dt);
  mouthsGather();
  syncFree();
  if(F.feedT>0)F.feedT-=dt;
  const tier=madTier();
  /* Open Your Ears: the lamp flickers twice as often */
  if(tier>=1){F.flickNext-=dt; if(F.flickNext<=0){F.flickT=1.2; F.flickNext=rnd(4,8)/(hasOff('openears')?2:1);}}
  if(F.flickT>0)F.flickT-=dt;
  /* a tier speaks once as you reach it. Mid-wave, dread comes and goes with the Gibberers, so a wave only speaks of a tier
     deeper than any it has already reached */
  if(tier>F.lastTier&&(F.phase!=='wave'||tier>(F.peakTier||0))){
    const lines=['','The lamp starts to flicker','Bindings may break when a wave begins','The lamp shrinks and they move faster'];
    banner(TIERNAMES[tier],'mad',lines[tier]);
    AUDIO.slip();
  }
  if(F.phase==='wave')F.peakTier=Math.max(F.peakTier||0,tier);
  F.lastTier=tier;
  run.peakMad=Math.max(run.peakMad,madness());
  /* a charged cast in waiting: its own wait runs on underneath, and it settles when the cast lands or is let go */
  if(F.chg){F.chg.left-=dt; chargeSettle();}
  for(const k in F.cd)F.cd[k]=Math.max(0,F.cd[k]-dt);
  if(F.phase==='wave'&&F.candOnly)candWatch();
  stillTick(dt);
  spillTick(dt);
  if(has('saltflats')||F.bridge){F.bridgeT=(F.bridgeT||0)-dt; if(F.bridgeT<=0)bridgeSync();}
  if(F.flareT>0)F.flareT-=dt;
  if(F.wisp){F.wisp.t-=dt; if(F.wisp.t<=0)F.wisp=null;}
  if(F.hurtFlash>0)F.hurtFlash-=dt;
  if(F.shake>0)F.shake-=dt;
  F.L=lightsNow();
  F.cands=F.towers.filter(t=>t.kind==='ward'&&t.type==='candle'&&!t.dark).map(t=>{t.st=wstat(t); return t;});
  F.knell=F.towers.some(t=>t.kind==='ward'&&t.type==='chime'&&!t.dark&&t.br.toll>=3);
  F.effigies=F.towers.filter(t=>t.kind==='ward'&&t.type==='effigy'&&!t.dark).map(t=>{t.st=wstat(t); return t;});
  F.bowls=F.towers.filter(t=>t.kind==='ward'&&t.type==='tithe'&&!t.dark).map(t=>{t.st=wstat(t); return t;});
  for(const t of F.towers){if(t.ping>0)t.ping-=dt; if(t.snap>0)t.snap-=dt; if(t.recoil>0)t.recoil-=dt;}
  for(const e of F.foes)if(!e.dead)applyHex(e,dt);
  /* a flicker is not being cut off (an Arc Lamp's, or the lamp's own at Whispers): the warning waits until it is lit again,
     and in a wave it speaks once at most */
  if(!flickering()){
    const darkN=F.towers.filter(t=>t.dark).length;
    if(darkN>(F.lastDark||0)&&(F.phase!=='wave'||F.darkHintWave!==F.wave)&&(F.phase!=='wave'||(F.darkHintWave=F.wave,true)))hint(darkN===1?'Something you built is cut off from the lamp. It does nothing until light reaches it again.':darkN+' of your wards are cut off from the lamp and doing nothing until light returns.',3400);
    F.lastDark=darkN;
  }
  if(F.phase==='wave'){
    F.waveT+=dt;
    while(F.queue.length&&F.queue[0].t<=F.waveT){const q=F.queue.shift(); spawnFoe(q.type,q.gate,0); riftEmerge(q.gate);}
  }
  updateArcLamps();
  updateHeralds(dt);
  updateFoes(dt);
  updateCharges(dt);
  updateGrid(dt);
  updateStatic(dt);
  updateTolls(dt);
  for(let i=F.towers.length-1;i>=0;i--)if(F.towers[i].smashed)removeTower(F.towers[i]);
  
  /* the Signal Mirror's beam burns whatever walks through it */
  if(F.beams&&F.beams.length)for(const b of F.beams)for(let i=0,n=F.foes.length;i<n;i++){const e=F.foes[i]; if(!e.dead&&segDist(e.x,e.y,b.x0,b.y0,b.x1,b.y1)<=.45)hurt(e,MIRROR_DPS*(b.bounce?MIRROR_BOUNCE:1)*dt,'mirror');}
  const ls=lstat();
  if(ls.fire){for(let i=0,n=F.foes.length;i<n;i++){const e=F.foes[i]; if(!e.dead&&dst(e.x,e.y,F.lx,F.ly)<=ls.fire.r) hurt(e,ls.fire.dps*dt);}}
  
  let poolOut=0;
  for(let i=0; i<F.pools.length; i++){
    F.pools[i].t -= dt;
    for(let j=0,n=F.foes.length;j<n;j++){const e=F.foes[j]; if(!e.dead&&dst(e.x,e.y,F.pools[i].x,F.pools[i].y)<=F.pools[i].r) hurt(e,F.pools[i].dps*dt);}
    if(F.pools[i].t > 0) F.pools[poolOut++] = F.pools[i];
  }
  F.pools.length = poolOut;
  let glOut=0;
  for(let i=0;i<F.glints.length;i++){F.glints[i].t-=dt; if(F.glints[i].t>0)F.glints[glOut++]=F.glints[i];}
  F.glints.length=glOut;
  
  updateTowers(dt);
  updateShots(dt);
  
  let foeOut=0;
  for(let i=0; i<F.foes.length; i++){ if(!F.foes[i].dead) F.foes[foeOut++] = F.foes[i]; }
  F.foes.length = foeOut;

  let fxOut=0;
  for(let i=0; i<F.fx.length; i++){
    F.fx[i].t += dt;
    if(F.fx[i].t < F.fx[i].dur) F.fx[fxOut++] = F.fx[i];
  }
  F.fx.length = fxOut;

  let soulOut=0;
  for(let i=0; i<F.souls.length; i++){
    const so=F.souls[i];
    so.t -= dt;
    if(so.t > 0){F.souls[soulOut++] = so; continue;}
    /* Swallowed Sigils: a sigil left to fade in a wave hatches a Gibberer where it lay */
    if(!so.taken&&!so.big&&!so.cage&&!so.core&&F.phase==='wave'&&hasOff('famine')){const nr=nearestPathPoint(so.x,so.y); spawnFoe('gibberer',nr.gate,nr.d);
      F.fx.push({k:'ring',x:so.x,y:so.y,r0:.6,r1:.1,t:0,dur:.5,col:'184,154,140'});}
  }
  F.souls.length = soulOut;

  for(const t of F.towers)if(t.ring>0)t.ring-=dt;
  if(F.phase==='wave'&&!F.queue.length&&!F.foes.length)waveCleared();
}
function updateFoes(dt){
  const leaning=madTier()>=3;
  const auras=F.foes.filter(e=>!e.dead&&e.def.aura);
  const choirs=F.towers.filter(t=>t.kind==='horror'&&t.type==='elite'&&!t.dark);
  const keepers=F.towers.filter(t=>t.kind==='horror'&&t.type==='keeper'&&!t.dark);
  for(let fI=0,fN=F.foes.length;fI<fN;fI++){const e=F.foes[fI]; 
    if(e.dead)continue;
    if(e.hitT>0)e.hitT-=dt;
    if(e.revealT>0)e.revealT-=dt;
    if(e.markT>0)e.markT-=dt;
    if(e.shatterT>0)e.shatterT-=dt;
    if(e.crackT>0){e.crackT-=dt; if(e.crackT<=0&&e.cracks>0){e.cracks--; e.crackT=e.cracks?RES_FADE:0;}}
    /* the echo fades; what it showed leaves a ghost where it last was */
    if(e.heardT>0){e.heardT-=dt; if(e.heardT<=0){e.heardT=0; if(bellKit()&&!canSee(e))addGhost(e);}}
    if(e.poisonT>0){e.poisonT-=dt; hurt(e,e.poisonDps*dt,e.poisonH?'horror':undefined); if(e.dead)continue;}
    if(e.bleedT>0){e.bleedT-=dt; hurt(e,10*dt); if(e.dead)continue;}
    if(e.flenseT>0)e.flenseT-=dt;
    if(e.waxT>0)e.waxT-=dt;
    if(e.leechT>0){e.leechT-=dt; hurt(e,LEECH_DMG/LEECH_T*dt); if(e.dead)continue;}
    if(F.threads.length&&!(e.kindleT>0)&&!e.def.fly)for(const [a,b] of F.threads)if(segDist(e.x,e.y,a.x,a.y,b.x,b.y)<=.35){e.kindleT=THREAD_T; break;}
    if(F.links.length&&!e.def.fly&&hasOff('mouth_signal')){threadBite(e); if(e.dead)continue;}
    if(e.kindleT>0){e.kindleT-=dt; hurt(e,KINDLE_DPS*dt); if(e.dead)continue;}
    /* the Wrong Sun's spots sear what stands in one (Watched, and Searing Rays), held or not */
    if(inSpot(e)){const burn=(patTier('sun')>=2?SUN_DPS:0)+(hasOff('sunbeam')?SUN_DPS:0); if(burn){hurt(e,burn*dt,'sun'); if(e.dead)continue;}}
    if(e.def.spawner){
      e.spawnT-=dt;
      if(e.spawnT<=0){e.spawnT=5; spawnFoe('skitter',e.gate,Math.max(0,e.d-.3)); spawnFoe('skitter',e.gate,Math.max(0,e.d-.6));}
    }
    if(e.type==='gorger')gorgerLatch(e,dt);
    let slow=0, inCand=false, cIn=null, sear=false;
    for(const c of F.cands){
      const cs=c.st;
      if(dst(e.x,e.y,c.x,c.y)>cs.light)continue;
      slow=Math.max(slow,cs.slow); inCand=true; if(!cIn)cIn=c;
      if(cs.reek){e.reekT=cs.reek; e.reekS=Math.max(e.reekS||0,cs.slow);}
      if(cs.burn)hurt(e,cs.burn*dt);
      if(cs.alien)sear=true;
      if(hasOff('sun_signal')&&e.type==='stalker')sighted(e);
      if(cs.snare){
        e.snared=e.snared||[];
        if(!e.snared.includes(c.id)){e.snared.push(c.id); e.stunT=Math.max(e.stunT,e.def.boss?.4:1);}
      }
    }
    /* Alien Spectrum sears once, however many candles' light it stands in (it stacked, and a field of plain candles cleared waves) */
    if(sear&&!e.dead)hurt(e,ALIEN_BURN*dt);
    if(e.dead)continue;
    /* The Dark Bites First: it walked out of a candle's light, and the candle still burns (not hauled, not snuffed, not cut off) */
    if(hasOff('first_bite')){
      if(cIn)e.cIn=cIn;
      else if(e.cIn){const c=e.cIn; e.cIn=null; if(!e.bitten&&!c.dead&&!c.dark&&!(c.snuffT>0)&&!(e.haulT>0)){darkBite(e); if(e.dead)continue;}}
    }
    /* Reek: the smoke clings for a while after they leave the light */
    if(!inCand&&e.reekT>0){e.reekT-=dt; slow=Math.max(slow,e.reekS||0); if(e.reekT<=0)e.reekS=0;}
    /* the line: it tightens while the harpoon holds it, and lets go if the harpoon is lost, dark, or fires elsewhere */
    if(e.tetherBy){const h=e.tetherBy, hs=h.st;
      if(h.dead||h.dark||h.tethered!==e||!hs||dst(e.x,e.y,h.x,h.y)>hs.range+hs.leash){e.tetherBy=null; e.tetherT=0;}
      else{const t0=e.tetherT; e.tetherT+=dt; slow=Math.max(slow,Math.min(hs.tMax,TETHER_RATE*e.tetherT));
        /* Into the Deep: in her water the line holds it still, for a while */
        if(hasOff('deep')&&e.tetherT<3&&inWater(e)&&!e.def.boss&&!e.def.heavy&&!(e.freeT>0))slow=1;
        if(hs.haul&&!e.def.boss&&!e.def.heavy&&Math.floor(e.tetherT/HAUL_EVERY)>Math.floor(t0/HAUL_EVERY)){
          e.d=Math.max(0,e.d-1); const q=posAt(F.paths[e.gate],e.d); e.x=q[0]; e.y=q[1]; e.tile=Math.floor(e.x)+','+Math.floor(e.y);
          F.fx.push({k:'ring',x:e.x,y:e.y,r0:.1,r1:.5,t:0,dur:.3,col:'201,194,178'});}}}
    if(e.def.heavy)e.stunT=0;
    if(e.deafT>0)e.deafT-=dt;
    /* hauled: it slides back down the path for a moment, and nothing else moves it */
    if(e.haulT>0){const step=Math.min(e.haulLeft,e.haulLeft*dt/e.haulT); e.haulT-=dt; e.haulLeft-=step; e.d=Math.max(0,e.d-step);
      const q=posAt(F.paths[e.gate],e.d); e.x=q[0]; e.y=q[1]; e.tile=Math.floor(e.x)+','+Math.floor(e.y); continue;}
    if(e.tangleT>0)e.tangleT-=dt;
    if(e.def.herald)heraldHeld(e,dt);
    if(e.pinT>0){e.pinT-=dt; continue;}
    if(e.stunT>0){e.stunT-=dt; continue;}
    if(e.def.tear)veinTick(e,dt);

    /* Disorienting Flare: it forgets the way, and walks back down the path for a while */
    if(e.disorientT>0){
      e.disorientT-=dt;
      e.d=Math.max(0,e.d-e.def.spd*.8*dt);
      const q=posAt(F.paths[e.gate],e.d);
      e.x=q[0]; e.y=q[1]; e.tile=Math.floor(e.x)+','+Math.floor(e.y);
      continue;
    }
    /* the Wrong Sun's spots: Blinded Prey dazzles what stands in one;
       a Stalker that crosses one undazzled has seen the lamp */
    if(inSpot(e)){
      if(hasOff('solartrap'))slow=Math.max(slow,.2);
      else if(e.type==='stalker')sighted(e);
    }
    if(e.sightT>0)e.sightT-=dt;
    if(e.drunkRunT>0)e.drunkRunT-=dt;

    const st=saltAt(e.tile); if(st){if(!hasOff('brine'))slow=Math.max(slow,.5); if(has('ledger'))hurt(e,6*dt);}
    for(const t of choirs)if(dst(e.x,e.y,t.x,t.y)<=HORRORS.elite.range)slow=Math.max(slow,HORRORS.elite.slow);
    for(const t of keepers)if(dst(e.x,e.y,t.x,t.y)<=HORRORS.keeper.range)slow=Math.max(slow,.45);
    if(e.hex)slow=Math.max(slow,e.hex.slow);
    if(e.tangleT>0)slow=Math.max(slow,TANGLE_SLOW);
    if(e.barbs)slow=Math.max(slow,e.barbs*BARB_SLOW);
    if(e.leechT>0)slow=Math.max(slow,LEECH_SLOW);
    /* Violet Husking: a Gibberer slows near a burning husk */
    if(e.type==='gibberer'&&F.hlights&&F.hlights.length&&huskLightAt(e.x,e.y,HUSKL_GIB_R))slow=Math.max(slow,HUSKL_SLOW);
    for(const t of F.bowls)if(t.st.slow&&dst(e.x,e.y,t.x,t.y)<=t.st.range)slow=Math.max(slow,t.st.slow);
    /* heavy: no stuns, and no slow deeper than 15%, whatever the source */
    if(e.def.heavy)slow=Math.min(slow,.15);

    let sp=e.def.spd*(1-slow)*(F.omen==='flooded'?.9:1)*(F.omen==='frenzied'?1.15:1)*(inWater(e)?currentOf(e):1)*(e.sightT>0?SIGHT_RUN:1)*(e.drunkRunT>0?DRUNK_RUN:1);
    for(const a of auras){if(a!==e&&!a.dead&&dst(a.x,a.y,e.x,e.y)<=1.6){sp*=1.3; break;}}
    /* Hollow Effigy: what it hexes walks a quarter slower (never past a Behemoth's 15%) */
    if(e.hex&&!e.def.heavy&&hasOff('holloweffigy'))sp*=EFFIGY_SLOW;
    /* Leaning hastens what climbs, but never a boss: dread can lean you in mid-wave, and a boss is all-or-nothing */
    if(leaning&&!e.def.boss)sp*=1.2;
    if(e.kindleT>0&&!e.def.boss)sp*=KINDLE_RUN;
    const d0=e.d;
    e.d+=sp*dt;
    /* choose only when walking across the fork. Anything born or dropped past it (a Wretch's brood, a horror broken loose)
       keeps the way it is on: the two ways differ past the fork, so switching there would teleport it */
    for(let fi=0;fi<F.forks.length;fi++){
      const fk=F.forks[fi];
      if(d0<fk.d&&e.d>=fk.d&&fk.opts.includes(e.gate))e.gate=fk.opts[forkPick(fk,e)];
    }
    const P=F.paths[e.gate], p=posAt(P,e.d);
    e.x=p[0]; e.y=p[1];
    const key=Math.floor(e.x)+','+Math.floor(e.y);
    if(key!==e.tile){
      const wasSpot=!!(F.spots&&F.spots.has(e.tile)), wasWet=!!(F.water&&F.water.has(e.tile));
      e.tile=key;
      if(hasOff('sundrunk'))sunDrunk(e,wasSpot);
      /* Gorger's Undertow: a Gorger stepping into her water raises it, twice a wave at most */
      if(e.type==='gorger'&&!wasWet&&hasOff('gorgedrag')&&inWater(e)&&F.phase==='wave'&&(F.gorgeRise||0)<DRAG_RISE){F.gorgeRise=(F.gorgeRise||0)+1; waterRise(true);}
      const s2=saltAt(key);
      /* Brine Pools: the pool drags each creature a tile back, once */
      if(s2&&!s2.dead&&!s2.dark&&hasOff('brine')&&!e.def.boss&&!e.def.heavy&&!(e.brined||(e.brined=[])).includes(s2.id)){
        e.brined.push(s2.id); e.d=Math.max(0,e.d-1); const q=posAt(P,e.d); e.x=q[0]; e.y=q[1]; e.tile=Math.floor(e.x)+','+Math.floor(e.y);
        F.fx.push({k:'ring',x:s2.x,y:s2.y,r0:.5,r1:.1,t:0,dur:.4,col:'106,169,159'});}
      if(s2&&!s2.dead&&!s2.dark){let wear=F.omen==='flooded'?2:1;
        /* Salted Teeth: salt beside a horror bites, and feeds the horror's next strike; it wears twice as fast */
        const sh=hasOff('bloodsalt')?nearHorror(s2.x,s2.y,SALT_R):null;
        if(sh){hurt(e,SALT_TEETH,'salt'); sh.cd=Math.max(0,(sh.cd||0)-SALT_SHAVE); wear*=2; F.fx.push({k:'bite',x:e.x,y:e.y,t:0,dur:.22});}
        s2.dur-=wear; if(s2.dur<=0){removeTower(s2); F.fx.push({k:'ring',x:s2.x,y:s2.y,r0:.1,r1:.6,t:0,dur:.4,col:'236,232,222'});}}
      if(e.dead)continue;
    }
    if(e.d>=P.len-.4){e.dead=true; lampHit(e);}
  }
}
function fireBolt(t,e,st,dmg,k){
  /* a Tether Harpoon lets go of its old catch the moment it fires at another (the twin bolt keeps the line it has) */
  if(st.tether&&!k&&t.tethered&&t.tethered!==e)t.tethered=null;
  const ang=Math.atan2(e.y-t.y,e.x-t.x), off=k?.13:0;
  const sx=t.x+Math.cos(ang)*.4-Math.sin(ang)*off, sy=t.y+Math.sin(ang)*.4+Math.cos(ang)*off;
  if(st.pierce)F.shots.push({k:'pierce',x:sx,y:sy,dx:Math.cos(ang),dy:Math.sin(ang),ang,spd:14,trav:0,max:st.range+.8,dmg,hit:[],w:t,flare:st.flare,fr:st.flareR,ft:st.flareT,from:st.tether?t:null,soul:st.soul,rodBy:st.rod?t:null,clap:st.clap});
  else F.shots.push({k:'bolt',x:sx,y:sy,tg:e,tx:e.x,ty:e.y,spd:13,dmg,ang,w:t,flare:st.flare,fr:st.flareR,ft:st.flareT,from:st.tether?t:null,soul:st.soul,rodBy:st.rod?t:null,clap:st.clap});
  /* Starshell: every fourth bolt from this harpoon lights a wide circle */
  if(st.star){t.shots=(t.shots||0)+1; if(t.shots%4===0){const sh=F.shots[F.shots.length-1]; sh.fr=STAR_R; sh.ft=STAR_T; sh.star=true;}}
}
/* a flare bolt burns where it strikes; the oldest flare gutters out if too many burn at once */
/* Undertow: a harpoon bolt holds what it strikes in water under for a second. Drowned Flares: a flare in water floats */
function undertow(e){if(hasOff('undertow')&&!e.dead&&!e.def.heavy&&inWater(e)){e.stunT=Math.max(e.stunT,e.def.boss?.3:1); F.fx.push({k:'ring',x:e.x,y:e.y,r0:.45,r1:.1,t:0,dur:.35,col:'106,169,159'});}}
function drownedFlare(x,y){return hasOff('drowned')&&waterAt(x,y)?3:1;}
function addGlint(x,y,r,t,star){
  if(F.glints.length>=GLINT_MAX)F.glints.shift();
  r=r||GLINT_R; t=t||GLINT_T;
  F.glints.push({x,y,r,t,max:t});
  if(star){F.fx.push({k:'ring',x,y,r0:.2,r1:r,t:0,dur:.6,col:'255,226,170'}); AUDIO.flare();}
}
/* the ring spreads thin: the nearest few take its full weight, the rest half. A boss it has stunned goes deaf to every chime for a while */
const CHIME_FULL=4, CHIME_FAR=.5, CHIME_DEAF=4;
function chimePulse(t,st){
  const es=allIn(t.x,t.y,st.range);
  /* Hymn Under the Water: whatever stands in water hears every ring, wherever it is */
  if(hasOff('hymn')&&F.water.size)for(const e of F.foes)if(!e.dead&&inWater(e)&&!es.includes(e)&&canSee(e)){es.push(e); F.fx.push({k:'ring',x:e.x,y:e.y,r0:.15,r1:.6,t:0,dur:.45,col:'106,169,159'});}
  if(!es.length)return false;
  const mult=wardMul(t);
  es.sort((a,b)=>dst(a.x,a.y,t.x,t.y)-dst(b.x,b.y,t.x,t.y));
  es.forEach((e,i)=>{
    if(!e.def.boss)e.stunT=Math.max(e.stunT,st.stun);
    else if(!(e.deafT>0)){e.stunT=Math.max(e.stunT,st.stun*.4); e.deafT=CHIME_DEAF;}
    else F.fx.push({k:'ring',x:e.x,y:e.y,r0:e.def.r+.1,r1:e.def.r+.3,t:0,dur:.4,col:'120,116,108'});
    hurt(e,st.dmg*mult*(i<CHIME_FULL?1:CHIME_FAR)); struck(t,e);
    if(e.dead&&st.shatter)burst(e.x,e.y,.9,10,'236,232,222',e);
  });
  thunder(t,es.find(e=>!e.def.heavy));
  F.fx.push({k:'ring',x:t.x,y:t.y,r0:.2,r1:st.range,t:0,dur:.5,col:'236,232,222'});
  t.ring=.4; AUDIO.chime();
  return true;
}
function updateTowers(dt){
  for(const t of F.towers.slice()){
    if(t.dead||t.dark||t.dazeT>0)continue;
    if(t.kind==='ward'){
      /* Borrowed Flesh: a phantom horror on a Corpse Candle strikes as it did, while the candle burns */
      if(t.ph){if(!(t.snuffT>0)&&HORRORS[t.ph])horrorAct(t,t.ph,dt); continue;}
      if(t.type==='candle'||t.type==='salt'||t.type==='tithe'||t.type==='effigy'||t.type==='weir'||t.type==='trypot'||t.type==='mirror'||t.type==='tocsin')continue;
      const st=wstat(t);
      /* Dead Reckoning: a ward beyond the lamp's own light reaches farther */
      if(st.range&&reckoned(t))st.range*=RECKON_RANGE;
      if(t.type==='harpoon'){
        t.st=st;
        t.cd-=dt;
        if(t.cd<=0){
          const e0=pickTarget(t.x,t.y,st.range,t.tgt,st.deep), e=guardAim(t,e0,st.range,st.deep,t.tgt);
          if(e){
            t.ang=Math.atan2(e.y-t.y,e.x-t.x);
            const dmg=st.dmg*wardMul(t);
            fireBolt(t,e,st,dmg,0);
            if(st.twin){const e2=guardAim(t,pickTarget(t.x,t.y,st.range,t.tgt,st.deep,e0)||e0,st.range,st.deep,t.tgt)||e; fireBolt(t,e2,st,dmg,1);}
            t.cd=sunCd(t)/st.rate; AUDIO.bolt();
          }else t.cd=.08;
        }
      }else if(t.type==='bellwire'){
        if(t.ring>0)t.ring-=dt;
        if(t.cut||F.phase!=='wave')continue;
        if((t.cd||0)>0){t.cd-=dt; continue;}
        const e=F.foes.find(e=>!e.dead&&!e.def.fly&&dst(e.x,e.y,t.x,t.y)<=.45);
        if(e)wireTrip(t,e,st);
      }else if(t.type==='chime'){
        if(t.echo>0){t.echo-=dt; if(t.echo<=0)chimePulse(t,st);}
        t.cd-=dt;
        if(t.cd<=0){
          if(chimePulse(t,st)){t.cd=st.period*sunCd(t); if(st.twice)t.echo=.35;}
          else t.cd=.1;
        }
      }else if(t.type==='risen'){
        /* the dead need no eyes: it bites in the dark too */
        t.cd-=dt;
        if(t.cd<=0){const e=pickTarget(t.x,t.y,st.range,t.tgt,true); if(e){t.ang=Math.atan2(e.y-t.y,e.x-t.x); hurt(e,st.dmg,'risen'); F.fx.push({k:'bite',x:e.x,y:e.y,t:0,dur:.28}); t.cd=sunCd(t)/st.rate; t.snap=.3; AUDIO.bite();} else t.cd=.1;}
      }else if(t.type==='grasp'){
        /* the dead take hold of each creature once, as it steps onto them */
        const key=t.c+','+t.r;
        for(let i=0;i<F.foes.length&&t.grips>0;i++){
          const e=F.foes[i]; if(e.dead||e.def.fly||e.tile!==key)continue;
          const seen=e.grasped||(e.grasped=[]); if(seen.includes(t.id))continue; seen.push(t.id);
          if(e.def.heavy)continue;
          e.stunT=Math.max(e.stunT,e.def.boss?GRASP_BOSS:GRASP_HOLD); t.grips--; t.snap=.6; thunder(t,e);
          F.fx.push({k:'ring',x:t.x,y:t.y,r0:.45,r1:.1,t:0,dur:.35,col:'222,214,192'}); AUDIO.trap();
        }
        if(t.grips<=0){removeTower(t); F.fx.push({k:'burst',x:t.x,y:t.y,col:'#D8CCAA',r:.4,t:0,dur:.5}); hint('The Grasping Dead crumble.');}
      }else if(t.type==='trap'){
        if(t.cd>0){t.cd-=dt; continue;}
        const key=t.c+','+t.r;
        let b1=null, b2=null;
        for(let i=0; i<F.foes.length; i++){
          const e=F.foes[i]; if(e.dead||e.def.fly||e.tile!==key)continue;
          if(!b1||e.d>b1.d){b2=b1; b1=e;} else if(st.twin&&(!b2||e.d>b2.d)){b2=e;}
        }
        const vs=st.twin&&b2?[b1,b2]:(b1?[b1]:[]);
        if(!vs.length)continue;
        /* Living Bait: a trap beside a horror is bait. It drags its catch back, and the horror strikes at once */
        const bait=hasOff('baited')?nearHorror(t.x,t.y,BAIT_R):null;
        for(const e of vs){
          hurt(e,st.dmg*wardMul(t));
          if(e.dead)continue;
          struck(t,e);
          if(!e.def.heavy){e.stunT=Math.max(e.stunT,e.def.boss?st.hold*.35:st.hold); thunder(t,e);}
          if(st.bleed)e.bleedT=4;
          if(st.drag&&!e.def.boss&&!e.def.heavy){e.d=Math.max(0,e.d-1.5); const q=posAt(F.paths[e.gate],e.d); e.x=q[0]; e.y=q[1]; e.tile=Math.floor(e.x)+','+Math.floor(e.y);}
          if(bait&&!e.def.boss&&!e.def.heavy){e.haulLeft=BAIT_BACK; e.haulT=HAUL_TIME;}
        }
        t.cd=st.reset*(bait?.5:1); t.snap=.4; AUDIO.trap();
        if(bait){bait.cd=0; if(F.phase==='wave')F.baitMad=Math.min(BAIT_DREAD_MAX,(F.baitMad||0)+1);
          F.fx.push({k:'tongue',x:bait.x,y:bait.y,tx:t.x,ty:t.y,t:0,dur:.35});}
        F.fx.push({k:'ring',x:t.x,y:t.y,r0:.1,r1:.55,t:0,dur:.3,col:'210,196,170'});
      }else if(t.type==='coil'){
        if(st.field)for(const e of allIn(t.x,t.y,st.range))hurt(e,st.field*dt);
        t.cd-=dt;
        if(t.cd<=0){
          const e=pickTarget(t.x,t.y,st.range,t.tgt,false);
          if(e){
            t.shots=(t.shots||0)+1;
            let d=st.dmg*wardMul(t); if(st.over&&t.shots%4===0)d*=3;
            const hit=[e], pts=[[t.x,t.y-.5],[e.x,e.y]];
            zap(e,d,st); struck(t,e); thunder(t,e);
            let cur=e;
            for(let j=0;j<st.jumps;j++){
              let nx=null, bd=1e9;
              for(const o of F.foes){if(o.dead||hit.includes(o)||!canSee(o))continue; const dd=dst(o.x,o.y,cur.x,cur.y); if(dd<=st.leap&&dd<bd){bd=dd; nx=o;}}
              if(!nx)break;
              d*=st.falloff; hit.push(nx); pts.push([nx.x,nx.y]); zap(nx,d,st); struck(t,nx); cur=nx;
            }
            F.fx.push({k:'arc',pts,t:0,dur:.24,seed:Math.random()*99,big:st.over&&t.shots%4===0});
            /* coil lightning leaps through any Lightning Rod in reach, to the nearest thing beside it */
            for(const r of F.rods){if(dst(t.x,t.y,r.x,r.y)>st.range+1)continue; let nx=null, bd=1.6;
              for(const o of F.foes){if(o.dead||hit.includes(o)||!canSee(o))continue; const dd=dst(o.x,o.y,r.x,r.y); if(dd<bd){bd=dd; nx=o;}}
              if(nx){hit.push(nx); zap(nx,d*.8,st); F.fx.push({k:'arc',pts:[[t.x,t.y-.5],[r.x,r.y-.3],[nx.x,nx.y]],t:0,dur:.24,seed:Math.random()*99});}}
            t.cd=sunCd(t)/st.rate; t.ring=.25; AUDIO.zap();
          }else t.cd=.1;
        }
      }else if(t.type==='lance'){
        t.cd-=dt;
        if(t.cd<=0){
          const e=guardAim(t,pickTarget(t.x,t.y,st.range,t.tgt,st.deep),st.range,st.deep,t.tgt);
          if(e){
            t.ang=Math.atan2(e.y-t.y,e.x-t.x);
            F.shots.push({k:'lance',x:t.x+Math.cos(t.ang)*.5,y:t.y-.12+Math.sin(t.ang)*.5,sx:t.x,sy:t.y-.12,tg:e,tx:e.x,ty:e.y,spd:15,dmg:st.dmg*wardMul(t),ang:t.ang,flense:st.flense,pin:st.pin,w:t});
            t.cd=sunCd(t)/st.rate; t.recoil=.3; AUDIO.boom(); F.shake=Math.max(F.shake,.08);
          }else t.cd=.1;
        }
      }else if(t.type==='censer'){
        t.cd-=dt;
        if(t.cd<=0){
          const e=pickTarget(t.x,t.y,st.range,t.tgt,false);
          if(e){
            const P=F.paths[e.gate], lead=e.d+e.def.spd*.45;
            const spots=[posAt(P,lead)];
            if(st.volley){spots.push(posAt(P,lead+.9)); spots.push(posAt(P,Math.max(0,lead-.9)));}
            const dmg=st.dmg*wardMul(t);
            spots.forEach((p,k)=>F.shots.push({k:'tar',sx:t.x,sy:t.y-.15,tx:p[0],ty:p[1],t:-k*.09,dur:.6,dmg,splash:st.splash,pool:st.pool,cluster:st.cluster,w:t}));
            t.cd=sunCd(t)/st.rate; AUDIO.lob();
          }else t.cd=.1;
        }
      }
    }else horrorAct(t,t.type,dt);
  }
}
function zap(e,d,st){
  hurt(e,d*(saltAt(e.tile)?2:1));
  if(st.storm&&!e.dead&&!e.def.heavy)e.stunT=Math.max(e.stunT,e.def.boss?.15:.4);
}
function tarLand(x,y,dmg,splash,pool,cluster,mini,w){
  for(let i=0,n=F.foes.length;i<n;i++){const e=F.foes[i]; if(!e.dead&&dst(e.x,e.y,x,y)<=splash){hurt(e,dmg); if(w)struck(w,e);}}
  F.fx.push({k:'splash',x,y,r:splash,t:0,dur:.45});
  if(pool)F.pools.push({x,y,r:splash*pool.r*(mini?.6:1),dps:pool.dps,t:pool.dur,max:pool.dur});
  if(cluster&&!mini){
    const a0=Math.random()*TAU;
    for(let k=0;k<3;k++){const a=a0+k/3*TAU; tarLand(x+Math.cos(a)*.75,y+Math.sin(a)*.75,dmg*.6,.6,pool,false,true);}
  }
  AUDIO.tar();
}
function updateShots(dt){
  for(const s of F.shots){
    if(s.k==='bolt'||s.k==='spit'||s.k==='lance'){
      if(s.tg&&!s.tg.dead){s.tx=s.tg.x; s.ty=s.tg.y;}
      const dx=s.tx-s.x, dy=s.ty-s.y, d=Math.hypot(dx,dy), step=s.spd*dt;
      s.ang=Math.atan2(dy,dx);
      if(d<=step||d<.12){
        s.done=true;
        if(s.tg&&!s.tg.dead){
          if(s.k==='spit'){s.tg.poisonT=3; s.tg.poisonDps=s.poison; s.tg.poisonH=true; if(s.deep&&hasOff('mouth_chime'))crack(s.tg,1);}
          if(s.k==='lance'){
            const big=s.tg.def.heavy||s.tg.def.elite||s.tg.def.boss;
            hurt(s.tg,s.dmg*(big?2:1),'lance'); struck(s.w,s.tg,s.dmg);
            F.fx.push({k:'burst',x:s.tx,y:s.ty,col:'#C9C2B2',r:.5,t:0,dur:.35}); F.shake=Math.max(F.shake,.12);
            if(!s.tg.dead){if(s.flense)s.tg.flenseT=5; if(s.pin)s.tg.pinT=s.tg.def.boss?.5:1.5;}
          }else
          {if(s.soul)s.tg.soulDrop=true; hurt(s.tg,s.dmg,s.k==='spit'?'horror':'harpoon'); struck(s.w,s.tg,s.dmg); if(!s.tg.dead)s.tg.soulDrop=false; if(s.k==='bolt')undertow(s.tg); if(s.clap)clapHit(s.tg,s.clap);}
          if(s.from&&!s.tg.dead){if(s.tg.tetherBy!==s.from){s.tg.tetherBy=s.from; s.tg.tetherT=0;} s.from.tethered=s.tg;}
        }
        if(s.flare)addGlint(s.tx,s.ty,s.fr,s.ft*drownedFlare(s.tx,s.ty),s.star);
        /* a Lightning Rod stays planted where it struck */
        if(s.rodBy&&!s.rodBy.dead)plantRod(s.tx,s.ty,s.rodBy);
      }else{s.x+=dx/d*step; s.y+=dy/d*step;}
    }else if(s.k==='pierce'){
      const step=s.spd*dt, ox=s.x, oy=s.y;
      s.x+=s.dx*step; s.y+=s.dy*step; s.trav+=step;
      for(let i=0,n=F.foes.length;i<n;i++){
        const e=F.foes[i];
        if(e.dead||s.hit.includes(e.id))continue;
        /* it passes through what a Pallbearer guards */
        if(guarder(e))continue;
        const u=clamp((e.x-ox)*s.dx+(e.y-oy)*s.dy,0,step);
        if(dst(e.x,e.y,ox+s.dx*u,oy+s.dy*u)<=e.def.r+.12){s.hit.push(e.id); if(s.flare)addGlint(e.x,e.y,s.fr,s.ft*drownedFlare(e.x,e.y),s.star&&!s.starDone); if(s.star)s.starDone=true; if(s.soul)e.soulDrop=true; hurt(e,s.dmg,'harpoon'); struck(s.w,e,s.dmg); if(!e.dead)e.soulDrop=false; undertow(e); if(s.clap)clapHit(e,s.clap); if(s.rodBy&&s.hit.length===1&&!s.rodBy.dead)plantRod(e.x,e.y,s.rodBy);
          /* a piercing line holds the first thing it runs through */
          if(s.from&&!e.dead&&s.hit.length===1){if(e.tetherBy!==s.from){e.tetherBy=s.from; e.tetherT=0;} s.from.tethered=e;}}
      }
      if(s.trav>=s.max||s.x<-1||s.y<-1||s.x>COLS+1||s.y>ROWS+1)s.done=true;
    }else if(s.k==='tocsin'){
      s.t+=dt; if(s.t>=s.dur){s.done=true; tocsinLand(s);}
    }else if(s.k==='tar'){
      s.t+=dt;
      if(s.t>=s.dur){s.done=true; tarLand(s.tx,s.ty,s.dmg,s.splash,s.pool,s.cluster,false,s.w);}
    }
  }
  
  let shotOut=0;
  for(let i=0; i<F.shots.length; i++){
    if(!F.shots[i].done) F.shots[shotOut++] = F.shots[i];
  }
  F.shots.length = shotOut;
}

