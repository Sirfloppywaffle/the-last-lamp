/* ---------------- the Bellringer: she sees by sound ----------------
   A toll is a ring that sweeps out from where it rang. Whatever it touches is heard: outlined in the dark, and every ward can
   strike it, until the echo fades and leaves a ghost. The lamp's tolls, the Great Bell and Bell Wires hear veiled things too;
   the heartbeat of Peal, her chimes and her Clapper bolts hear only the ordinary dark. Tuning Forks ring again when a toll
   reaches them, carrying it outward. Tolling makes Noise, and at NOISE_MAX the dark answers. */
let tollUid=0;
function bellKit(){return kit()==='bellringer';}
/* a ward the stair can teach you (a gift, the merchant, Search the pack): not one you have, not a Weir, not another kit's own.
   The Bellringer builds no candles, so a plain Candle Ward is never offered to her (Criss: one turned up as a floor's gift) */
function learnable(w){return !run.wards.includes(w)&&!WARDS[w].fork&&!WARDS[w].kit&&!(w==='candle'&&bellKit());}
function hear(e,t,veil){if(!e||e.dead||(e.def.veiled&&!veil))return false; e.heardT=Math.max(e.heardT||0,t); return true;}
function addGhost(e){if(F.ghosts.length>=GHOST_MAX)F.ghosts.shift(); F.ghosts.push({x:e.x,y:e.y+(e.def.fly?-.14:0),type:e.type,r:e.def.r*foeScale(e),face:e.face||1,ph:e.wob,t:GHOST_T});}
function startToll(x,y,max,o){
  o=o||{};
  const id=o.id||++tollUid;
  /* rung: every fork that has passed this toll on, shared by all the rings it spawns, so a toll crosses each fork once.
     (A fork once remembered only the last toll; two tolls overlapping between two forks bounced back and forth forever, Criss) */
  F.tolls.push({id,x,y,r:0,max,spd:o.spd||RING_SPD,hear:o.hear||HEAR_T,veil:!!o.veil,stun:o.stun||0,relay:o.relay!==false,big:!!o.big,gold:!!o.gold,echo:!!o.echo,cracks:o.cracks===undefined?1:o.cracks,hit:new Set(),rung:o.rung||new Set()});
  /* a toll from the lamp comes back off the walls: each wall it can reach returns a fainter ring, as if rung from its mirror image */
  if(o.walls)for(const [ix,iy] of [[-x,y],[2*COLS-x,y],[x,-y],[x,2*ROWS-y]]){
    if(dst(ix,iy,x,y)/2>=max)continue;
    F.tolls.push({id,x:ix,y:iy,r:0,max,spd:o.spd||RING_SPD,hear:ECHO_HEAR,veil:!!o.veil,stun:0,relay:false,big:false,gold:!!o.gold,echo:true,cracks:0,hit:new Set()});
  }
}
/* a fork rings a toll on: the hum carries what reached it a little further */
function forkRing(t,R){
  const st=wstat(t); t.ring=.5; AUDIO.fork();
  if(R)R.rung.add(t);
  startToll(t.x,t.y,st.ring,{id:R?R.id:undefined,rung:R?R.rung:new Set([t]),veil:(R&&R.veil)||st.overtone,hear:(R?R.hear:HEAR_T)+st.hearPlus,stun:R?R.stun:0,gold:R&&R.gold,cracks:R&&!R.cracks?0:st.overtone?2:1});
}
/* the forks the lamp's sound reaches, hop by hop, and the hums she can build in */
function forkNet(){
  const forks=F.towers.filter(t=>t.type==='fork'&&!t.removed&&!(t.snuffT>0)), net=new Set(), hums=[];
  if(!bellKit()||!forks.length){F.forkNet=net; F.hums=hums; return;}
  const frontier=[{x:F.lx,y:F.ly,reach:FORK_LAMP}];
  /* a fork on the Hallowed Ground hums wherever it stands, and carries the sound on from there */
  for(const t of forks)if(hallowT(t)){net.add(t); const st=wstat(t); frontier.push({x:t.x,y:t.y,reach:st.reach}); hums.push({x:t.x,y:t.y,r:st.hum,t});}
  while(frontier.length){const a=frontier.shift();
    for(const t of forks){if(net.has(t)||dst(t.x,t.y,a.x,a.y)>a.reach+.01)continue; net.add(t); const st=wstat(t); frontier.push({x:t.x,y:t.y,reach:st.reach}); hums.push({x:t.x,y:t.y,r:st.hum,t});}}
  F.forkNet=net; F.hums=hums;
}
function inHum(x,y){if(!F.hums)return false; for(const h of F.hums)if(dst(x,y,h.x,h.y)<=h.r)return true; return false;}
/* where the next fork may stand: within reach of the lamp, or of a fork the sound already reaches */
function forkReach(x,y){if(dst(x,y,F.lx,F.ly)<=FORK_LAMP)return true; for(const t of (F.forkNet||[]))if(dst(x,y,t.x,t.y)<=wstat(t).reach)return true; return false;}
/* the lamp tolls: by her hand (Toll), by itself (Peal), or the Great Bell */
function lampToll(kind){
  const great=kind==='great', perfect=kind==='perfect', hand=kind==='toll'||perfect;
  const max=great?Math.hypot(COLS,ROWS):perfect?TOLL_R*1.5:hand?Math.max(2,TOLL_R-(hasOff('lullaby')?2:0)):PEAL_R;
  startToll(F.lx,F.ly,max,{veil:great||hand,hear:great?GREAT_HEAR:hand?HEAR_T:PEAL_HEAR,stun:great?GREAT_STUN:0,spd:great||perfect?RING_SPD*1.5:RING_SPD,big:great,gold:perfect,cracks:perfect?PERFECT_CRACKS:hand||great?1:0,walls:!great});
  if(perfect){F.fx.push({k:'float',x:F.lx,y:F.ly-.95,txt:'In time',col:PAL.tallow,t:0,dur:1.1,size:.3}); F.fx.push({k:'ring',x:F.lx,y:F.ly,r0:.2,r1:1.2,t:0,dur:.4,col:'255,214,140'});}
  if(lstat().cathedral){
    for(const e of F.foes){if(e.dead||e.def.heavy||dst(e.x,e.y,F.lx,F.ly)>CATH_R)continue; e.stunT=Math.max(e.stunT,e.def.boss?.2:CATH_STUN);}
    F.fx.push({k:'ring',x:F.lx,y:F.ly,r0:.3,r1:CATH_R,t:0,dur:.45,col:'226,196,140'});
  }
  /* Resonant Glare: each bright spot flashes as the lamp tolls (a Toll or the Great Bell; not Peal's heartbeat, which
     would hold what stands there for good); what stands in one is heard and stunned a moment */
  if(hasOff('sun_chime')&&(great||hand)&&F.spotPts&&F.spotPts.length){
    for(const e of F.foes)if(!e.dead&&inSpot(e)){hear(e,HEAR_T,true); if(!e.def.heavy)e.stunT=Math.max(e.stunT,e.def.boss?.3:.8);}
    for(let i=0;i<F.spotPts.length;i+=2)F.fx.push({k:'ring',x:F.spotPts[i],y:F.spotPts[i+1],r0:.15,r1:.7,t:0,dur:.45,col:'190,150,255'});
  }
  /* The Drowned Peal: her water carries the bell to everything standing in it */
  if(hasOff('drownedpeal')&&F.water.size)for(const e of F.foes)if(!e.dead&&inWater(e)&&hear(e,HEAR_T,true))F.fx.push({k:'ring',x:e.x,y:e.y,r0:.15,r1:.6,t:0,dur:.45,col:'106,169,159'});
  F.lampRing=1;
  if(great)AUDIO.greatbell(); else if(hand)AUDIO.toll(); else AUDIO.peal();
  if(perfect)AUDIO.perfect();
  caption(F.lx,F.ly-.75,great?'BOOOM':perfect?'DONG!':hand?'DONG':'dong',great?.44:hand?.34:.24);
}
/* how far the moment is from the lamp's own beat, if it keeps one (Peal) */
function beatOff(){const ls=lstat(); if(!bellKit()||!ls.peal||F.phase!=='wave')return null; const since=F.pealT||0; return Math.min(since,ls.peal-since);}
function addNoise(n){
  F.noise=(F.noise||0)+n;
  if(F.noise>=NOISE_MAX){F.noise=NOISE_AFTER; darkAnswers();}
}
/* too much noise, and the dark comes to see what is ringing */
function darkAnswers(){
  for(let i=0;i<NOISE_CALL;i++){const e=spawnFoe('stalker',i%F.paths.length,0); e.answered=true;}
  /* the Answering Choir's price: something comes up to feed on the horrors that answered */
  const gorge=hasOff('mouth_chime');
  if(gorge){const e=spawnFoe('gorger',NOISE_CALL%F.paths.length,0); e.answered=true;}
  banner('The dark answers','mad',gorge?'Two Stalkers and a Gorger climb toward the sound':'Two Stalkers climb toward the sound');
  AUDIO.answer(); F.shake=Math.max(F.shake,.2);
  for(const P of F.paths){const q=posAt(P,0); F.fx.push({k:'ring',x:q[0],y:q[1],r0:.9,r1:.1,t:0,dur:.8,col:'169,124,226'}); caption(q[0],q[1]-.5,'something answers',.24);}
}
function updateTolls(dt){
  if(F.noise>0)F.noise=Math.max(0,F.noise-dt/NOISE_FADE*(hasOff('lullaby')?2:1));
  if(F.lampRing>0)F.lampRing-=dt*1.4;
  for(const gh of F.ghosts)gh.t-=dt;
  if(F.ghosts.length&&F.ghosts[0].t<=0)F.ghosts=F.ghosts.filter(gh=>gh.t>0);
  if(!bellKit()&&!F.tolls.length){F.shatterQ.length=0; return;}
  /* Drone: a fork that rings by itself */
  if(bellKit()&&F.phase==='wave')for(const t of F.towers){if(t.type!=='fork'||t.dark||!(t.br&&t.br.sustain>=3))continue; t.droneT=(t.droneT||0)+dt; if(t.droneT>=FORK_DRONE){t.droneT=0; forkRing(t,null); AUDIO.fork();}}
  /* footsteps: what walks unseen in the dark, and is heavy enough to tread, ripples where it steps. Shades, Stalkers and fliers make none */
  if(bellKit()&&F.phase==='wave'){
    for(const e of F.foes){if(e.dead||e.def.veiled||e.def.fly||e.stunT>0||canSee(e))continue;
      e.stepT=(e.stepT===undefined?Math.random()*STEP_EVERY:e.stepT)-dt*Math.sqrt(e.def.spd||1);
      if(e.stepT<=0){e.stepT=STEP_EVERY*(e.def.heavy||e.def.boss?1.8:1); if(F.steps.length>=STEP_MAX)F.steps.shift(); F.steps.push({x:e.x,y:e.y,r:.18+e.def.r*.9,t:0,dur:e.def.heavy||e.def.boss?1.2:.8});}}
  }
  for(const st of F.steps)st.t+=dt;
  if(F.steps.length&&F.steps[0].t>=F.steps[0].dur)F.steps=F.steps.filter(st=>st.t<st.dur);
  /* Peal: the lamp's own heartbeat, with no Noise */
  const ls=lstat();
  if(bellKit()&&ls.peal&&F.phase==='wave'){F.pealT=(F.pealT||0)+dt; if(F.pealT>=ls.peal){F.pealT=0; lampToll('peal');}}
  let out=0;
  for(let i=0;i<F.tolls.length;i++){
    const R=F.tolls[i];
    R.r=Math.min(R.max,R.r+R.spd*dt);
    for(const e of F.foes){
      if(e.dead||R.hit.has(e.id)||dst(e.x,e.y,R.x,R.y)>R.r)continue;
      R.hit.add(e.id);
      if(hear(e,R.hear,R.veil)){if(R.stun&&!e.def.heavy)e.stunT=Math.max(e.stunT,e.def.boss?.2:R.stun); if(R.cracks)crack(e,R.cracks);}
    }
    /* a Tuning Fork the ring reaches rings again, once a toll, and carries the sound on into the dark */
    if(R.relay)for(const t of F.towers){
      if(t.type!=='fork'||t.dark||R.rung.has(t))continue;
      const d=dst(t.x,t.y,R.x,R.y); if(d>R.r)continue;
      if(d<.6){R.rung.add(t); continue;}
      forkRing(t,R);
    }
    /* the sigils of what died in the dark ring faintly as the toll passes them */
    for(const so of F.souls)if(so.rung!==R.id&&dst(so.x,so.y,R.x,R.y)<=R.r){so.rung=R.id; F.fx.push({k:'ring',x:so.x,y:so.y,r0:.1,r1:.55,t:0,dur:.55,col:'169,124,226'});}
    if(R.r<R.max)F.tolls[out++]=R;
  }
  F.tolls.length=out;
  updateTocsin(dt);
  shatterAll();
}
/* a Bell Wire jangles: what crossed it is heard, and so is whatever walks beside it */
function wireTrip(t,e,st){
  const near=F.foes.filter(o=>!o.dead&&dst(o.x,o.y,t.x,t.y)<=st.echo);
  if(!near.includes(e))near.push(e);
  for(const o of near){if(hear(o,st.hear,true)){if(st.marked)o.markT=st.hear; if(st.carillon&&!o.def.heavy)o.stunT=Math.max(o.stunT,o.def.boss?.2:.5); crack(o,1);}}
  tocsinCall(t.x,t.y);
  F.fx.push({k:'ring',x:t.x,y:t.y,r0:.15,r1:st.echo,t:0,dur:.5,col:'214,228,236'});
  t.ring=.6; t.cd=st.ring; AUDIO.wire(); buzz(22);
  caption(t.x,t.y-.45,'ting-a-ling',.2);
  if(e.type==='gnasher'&&!st.tarred){t.cut=true; F.fx.push({k:'burst',x:t.x,y:t.y,col:'#C9B896',r:.35,t:0,dur:.4}); hint('A Gnasher chews through a Bell Wire. It is restrung when the wave breaks.');}
}
/* a Clapper bolt rings what it strikes and knocks it back down the path */
function clapHit(e,c){
  if(c.peal)for(const o of F.foes)if(!o.dead&&dst(o.x,o.y,e.x,e.y)<=1.5)hear(o,c.hear,true);
  if(e.dead)return;
  hear(e,c.hear,false); crack(e,1);
  if(!e.def.boss&&!e.def.heavy&&!(e.haulT>0)){e.d=Math.max(0,e.d-c.knock); const q=posAt(F.paths[e.gate],e.d); e.x=q[0]; e.y=q[1]; e.tile=Math.floor(e.x)+','+Math.floor(e.y);}
  AUDIO.clapper();
}
/* Resonance: every ring she makes cracks what it strikes, and enough cracks shatter it like glass, hurting what stands beside it.
   That splash cracks them too, so a crowd can shatter in a chain. Bosses, Behemoths and elites take more cracks */
function crackNeed(e){return e.def.boss?RES_BOSS:(e.def.heavy||e.def.elite)?RES_BIG:RES_SHATTER;}
function crack(e,n){
  if(!bellKit()||!e||e.dead||e.shatterT>0)return;
  e.cracks=(e.cracks||0)+(n||1); e.crackT=RES_FADE;
  if(e.cracks>=crackNeed(e)){e.cracks=0; e.shatterT=.4; F.shatterQ.push(e);}
}
function shatterAll(){
  for(let guard=0;F.shatterQ.length&&guard<200;guard++){
    const e=F.shatterQ.shift(); if(e.dead&&e.hp<=0)continue;
    hurt(e,e.def.boss?SHATTER_BOSS:SHATTER_DMG+SHATTER_PCT*e.max,'shatter');
    F.fx.push({k:'shatter',x:e.x,y:e.y,r:Math.max(.35,e.def.r*1.6),t:0,dur:.55,seed:Math.random()*99});
    F.fx.push({k:'ring',x:e.x,y:e.y,r0:.15,r1:SHATTER_R,t:0,dur:.35,col:'214,228,236'});
    for(let fI=0,fN=F.foes.length;fI<fN;fI++){const o=F.foes[fI]; if(o===e||o.dead||dst(o.x,o.y,e.x,e.y)>SHATTER_R)continue; hurt(o,SHATTER_SPLASH,'shatter'); crack(o,1);}
    AUDIO.shatter(); caption(e.x,e.y-.4,'CRACK',.22);
  }
}
/* the Tocsin answers a Bell Wire: after a breath of silence, the nearest loaded Tocsin shells the wire */
function tocsinCall(x,y){if(F.towers.some(t=>t.type==='tocsin'))F.tocsinCalls.push({x,y,t:TOCSIN_DELAY});}
function updateTocsin(dt){
  for(const t of F.towers)if(t.type==='tocsin'&&!t.dark){const st=wstat(t); if(t.ammo===undefined)t.ammo=st.ammo; if(t.ammo<st.ammo){t.cd=(t.cd||st.reload)-dt; if(t.cd<=0){t.ammo++; t.cd=st.reload;}} if(t.recoil>0)t.recoil-=dt;}
  for(const c of F.tocsinCalls)c.t-=dt;
  while(F.tocsinCalls.length&&F.tocsinCalls[0].t<=0){
    const c=F.tocsinCalls.shift();
    const guns=F.towers.filter(t=>t.type==='tocsin'&&!t.dark&&!(t.dazeT>0)&&t.ammo>0).sort((a,b)=>dst(a.x,a.y,c.x,c.y)-dst(b.x,b.y,c.x,c.y));
    if(!guns.length)continue;
    const t=guns[0], st=wstat(t); if(t.ammo>=st.ammo)t.cd=st.reload; t.ammo--;
    t.ang=Math.atan2(c.y-t.y,c.x-t.x); t.recoil=.35;
    const fl=TOCSIN_FLIGHT+dst(t.x,t.y,c.x,c.y)*.04;
    F.shots.push({k:'tocsin',sx:t.x,sy:t.y-.3,tx:c.x,ty:c.y,t:0,dur:fl,dmg:st.dmg*wardMul(t),r:st.r,hear:st.hear,stagger:st.stagger,cracks:st.cracks});
    AUDIO.tocsin(); F.fx.push({k:'ring',x:t.x,y:t.y-.3,r0:.1,r1:.6,t:0,dur:.3,col:'226,196,140'}); caption(t.x,t.y-.7,'BOOM',.26);
  }
}
function tocsinLand(s){
  for(let fI=0,fN=F.foes.length;fI<fN;fI++){const e=F.foes[fI]; if(e.dead||dst(e.x,e.y,s.tx,s.ty)>s.r)continue;
    if(s.hear)hear(e,s.hear,true); if(s.stagger&&!e.def.heavy)e.stunT=Math.max(e.stunT,e.def.boss?.2:.5);
    hurt(e,s.dmg,'tocsin'); crack(e,s.cracks);}
  F.fx.push({k:'burst',x:s.tx,y:s.ty,col:'#D4A462',r:s.r*.8,t:0,dur:.45}); F.fx.push({k:'ring',x:s.tx,y:s.ty,r0:.2,r1:s.r,t:0,dur:.4,col:'255,214,140'});
  F.shake=Math.max(F.shake,.14); AUDIO.blast();
}
/* phones that can buzz do, when a Bell Wire trips, so it can be felt as well as heard */
function buzz(ms){if(!store.get('ll-haptic',true)||!AUDIO.gate('buzz',120))return; try{if(navigator.vibrate)navigator.vibrate(ms);}catch(e){}}
/* sound you can see: with captions on (or the sound muted), every bell writes what it says where it rings */
function capLabel(){const c=store.get('ll-captions',null); return 'Show sounds: '+(c===null?'Auto':c?'On':'Off');}
function captionsOn(){const c=store.get('ll-captions',null); return c===null?(VOL.master===0||VOL.sfx===0):!!c;}
function caption(x,y,txt,size){if(!captionsOn())return; F.fx.push({k:'float',x,y,txt,col:'#D6E4EC',t:0,dur:1.1,size:size||.22,cap:true});}
/* The Last Keeper snuffs every candle it passes, and stills every Tuning Fork (a hush, for the Bellringer, who lights nothing);
   they stay out for a while, and what they held up goes dark */
function updateHeralds(dt){
  for(const t of F.towers){if(t.snuffT>0)t.snuffT-=dt; if(t.dazeT>0)t.dazeT-=dt;}
  for(const e of F.foes){if(e.dead||!e.def.herald||e.type==='lastkeeper')continue;
    /* it collects only on what it can see: while it walks in your light */
    if(e.type==='tithetaker'&&F.phase==='wave'&&litAt(e.x,e.y)){
      /* it takes what you have, a little every second, into its sack */
      e.titheT=(e.titheT||0)+dt; if(e.titheT>=1){e.titheT-=1; const n=Math.min(run.ess,TITHE_TAKE); if(n>0){run.ess-=n; e.sack=(e.sack||0)+n; F.fx.push({k:'float',x:e.x,y:e.y-.75,txt:'−'+n,col:PAL.wound,t:0,dur:.7,size:.22}); AUDIO.coin();}}
    }else if(e.type==='bellfather'){
      /* it tolls: the wards around it reel and do nothing for a moment. For the Bellringer, its toll is a ring like her own */
      e.bellT=(e.bellT===undefined?BELLF_EVERY*.6:e.bellT)-dt;
      if(e.bellT<=0&&!(e.stunT>0)){e.bellT=BELLF_EVERY;
        for(const t of F.towers){if(t.isLamp||dst(t.x,t.y,e.x,e.y)>BELLF_R)continue; t.dazeT=Math.max(t.dazeT||0,BELLF_DAZE);}
        F.fx.push({k:'ring',x:e.x,y:e.y,r0:.3,r1:BELLF_R,t:0,dur:.6,col:'186,120,70'}); F.fx.push({k:'ring',x:e.x,y:e.y,r0:.2,r1:BELLF_R*.7,t:0,dur:.45,col:'226,170,110'});
        F.shake=Math.max(F.shake,.12); AUDIO.bellfather(); caption(e.x,e.y-.9,'BONG',.3); e.tollT=.5;
        if(bellKit())startToll(e.x,e.y,BELLF_R+1,{relay:false,cracks:0,hear:HEAR_T});}
      if(e.tollT>0)e.tollT-=dt;
    }
  }
  for(const e of F.foes){if(e.dead||e.type!=='lastkeeper')continue;
    for(const t of F.towers){if(t.kind!=='ward'||(t.type!=='candle'&&t.type!=='fork')||t.snuffT>0||dst(t.x,t.y,e.x,e.y)>SNUFF_R)continue;
      t.snuffT=SNUFF_T; F.fx.push({k:'snuff',x:t.x,y:t.y-.35,t:0,dur:1.4}); AUDIO.snuff(); F.L=lightsNow();}}
}
/* a Herald held too long breaks free: it shrugs off stuns and pins for a while, then can be held again.
   Called before the stun and pin checks, so a Herald that breaks free walks on this same frame */
function heraldHeld(e,dt){
  if(e.freeT>0){e.freeT-=dt; e.stunT=0; e.pinT=0; return;}
  if(e.stunT>0||e.pinT>0){e.heldT=(e.heldT||0)+dt;
    if(e.heldT>=HELD_MAX){e.heldT=0; e.freeT=HELD_FREE; e.stunT=0; e.pinT=0;
      F.fx.push({k:'ring',x:e.x,y:e.y,r0:.2,r1:1.1,t:0,dur:.5,col:'200,80,70'}); F.fx.push({k:'float',x:e.x,y:e.y-.8,txt:'breaks free',col:'#E0A090',t:0,dur:1.2,size:.24}); F.shake=Math.max(F.shake,.08);}
    return;}
  e.heldT=Math.max(0,(e.heldT||0)-HELD_EASE*dt);
}
/* an Arc Lamp shocks everything in its light each time it comes back on */
function updateArcLamps(){
  if(kit()!=='galvanist')return;
  for(const t of F.towers){if(t.type!=='candle'||t.dead)continue;
    const ph=(F.time+hash(t.id,3,7)*ARC_PERIOD)%ARC_PERIOD;
    if(F.phase==='wave'&&t.arcPh!=null&&t.arcPh<ARC_OFF&&ph>=ARC_OFF&&!t.dark){const st=wstat(t);
      for(let fI=0,fN=F.foes.length;fI<fN;fI++){const e=F.foes[fI]; if(e.dead||dst(e.x,e.y,t.x,t.y)>st.light)continue; hurt(e,st.flare,'arc'); if(!e.dead&&!e.def.heavy&&!e.def.boss){e.stunT=Math.max(e.stunT,ARC_STUN); if(hasOff('sun_arc')&&!e.def.herald&&!e.lost){e.lost=true; e.disorientT=2;}}}
      sunBurst(t.x,t.y,st.light);
      F.fx.push({k:'ring',x:t.x,y:t.y-.3,r0:.2,r1:st.light,t:0,dur:.35,col:'150,200,255'}); t.ping=.3; AUDIO.arcflare();}
    t.arcPh=ph;}
}
/* each Signal Mirror standing in the lamp's own light throws a beam straight out, away from the lamp. A beam that strikes another
   mirror stops at its glass; if that mirror stands outside the lamp's own light it throws the beam on once more (bounce 1), burning
   half as hard (MIRROR_BOUNCE). That is the last bounce: a bounced beam stops at any glass it meets, and the mirror there stays dark */
function mirrorBeams(ex){
  const out=[], R=lampBase(), M=[];
  for(const t of F.towers)if(t.type==='mirror'&&!t.dead&&t!==ex)M.push(t);
  const cast=(t,ix,iy,bounce)=>{
    const rot=t.rot!=null?t.rot:Math.atan2(iy,ix)+Math.PI/4, r=mirrorOut(ix,iy,rot), ux=r[0], uy=r[1], pts=[];
    /* edge-on to the light (a save from before the turn buttons skipped it) the glass catches none: no beam */
    if(ix*ux+iy*uy>MIRROR_STRAIGHT)return null;
    /* the nearest glass in its way stops it (glass standing at its very tip, within MIRROR_HIT, catches it too, as mirrorCatch says) */
    let end=MIRROR_LEN, hit=null;
    for(const m of M){if(m===t)continue; const px=m.x-t.x, py=m.y-t.y, s2=px*ux+py*uy; if(s2<=.3||s2>(hit?end:MIRROR_LEN+MIRROR_HIT)||Math.abs(px*uy-py*ux)>MIRROR_HIT)continue; end=s2; hit=m;}
    for(let s2=.5;s2<=end+1e-6;s2+=.7){const x=t.x+ux*s2, y=t.y+uy*s2; if(x<0||y<0||x>COLS||y>ROWS){end=s2; hit=null; break;} pts.push([x,y]);}
    const b={t,ux,uy,ix,iy,x0:t.x,y0:t.y,x1:t.x+ux*end,y1:t.y+uy*end,pts,hit,bounce}; out.push(b); return b;};
  /* the lamp's light strikes the glass and leaves it reflected (mirrorOut) */
  for(const t of M){if(dst(t.x,t.y,F.lx,F.ly)>R)continue; const dx=t.x-F.lx, dy=t.y-F.ly, l=Math.hypot(dx,dy)||1; cast(t,dx/l,dy/l,0);}
  const first=out.length;
  for(let i=0;i<first;i++){const b=out[i], m=b.hit; if(!m||dst(m.x,m.y,F.lx,F.ly)<=R||out.some(o=>o.t===m))continue; cast(m,b.ux,b.uy,1);}
  return out;
}
/* where a Signal Candle could stand in the dark: within reach of one that is lit now */
function signalReach(x,y){
  if(!signalKit())return false;
  for(const t of F.towers)if(t.kind==='ward'&&t.type==='candle'&&!t.dark&&!t.dead&&dst(x,y,t.x,t.y)<=candleLeap(t))return true;
  return false;
}
function supported(t,C){
  if(C.conn.has(t))return true;
  /* nothing on the Hallowed Ground goes dark */
  if(hallowT(t))return true;
  /* the Grasping Dead need no light; a Signal Mirror needs the lamp's own */
  if(t.type==='grasp'||t.type==='risen'||t.type==='pylon'||t.type==='bellwire'||t.type==='weir')return true;
  /* a Tuning Fork works while the lamp's sound reaches it; a ward in a fork's hum works in the dark, blind but for what is heard */
  if(t.type==='fork')return !!(F.forkNet&&F.forkNet.has(t));
  if(bellKit()&&inHum(t.x,t.y))return true;
  /* a mirror outside it, while a beam strikes its glass */
  if(t.type==='mirror')return dst(t.x,t.y,F.lx,F.ly)<=lampBase()||C.beams.some(b=>b.hit===t);
  if(isLightTower(t))return false;
  return C.src.some(s=>dst(t.x,t.y,s.x,s.y)<=s.r);
}
function lightsNow(){
  const C=connectedLights(null);
  const L=[{x:F.lx,y:F.ly,r:lampRadius(),reveal:lstat().sun,lamp:true}];
  for(const t of C.conn)L.push({x:t.x,y:t.y,r:towerLightR(t),reveal:true,gaze:t.type==='watcher',alien:t.type==='candle'&&hasOff('aliencandle')});
  /* passing lights: they show what is there, but you can't build in them and they never steer the crowd at a fork */
  for(const e of F.foes)if(e.kindleT>0&&!e.dead)L.push({x:e.x,y:e.y,r:KINDLE_R,reveal:true,temp:true,kindle:true});
  /* the Last Keeper's own lamp: you can see it coming, and what walks with it */
  for(const e of F.foes)if(e.type==='lastkeeper'&&!e.dead)L.push({x:e.x,y:e.y-.2,r:KEEPER_LIGHT,reveal:true,temp:true,kindle:true,corrupt:true});
  for(const gl of F.glints)L.push({x:gl.x,y:gl.y,r:gl.r*(.6+.4*gl.t/gl.max),reveal:true,temp:true,glint:true});
  for(const b of C.beams)for(const p of b.pts)L.push({x:p[0],y:p[1],r:MIRROR_R,beam:true});
  F.beams=C.beams;
  forkNet();
  for(const t of F.towers)t.dark = window.devNoDark ? false : !supported(t,C);
  F.arcOff=F.towers.some(t=>t.type==='candle'&&arcOff(t));
  gridSync();
  F.links=C.links;
  /* threads from a Fire Thread candle burn whatever crosses them */
  F.threads=C.links.length?C.links.filter(([a,b])=>(a.br&&a.br.signal>=3)||(b.br&&b.br.signal>=3)):NO_THREADS;
  return L;
}
function cutVictims(t){
  /* a pylon carries power, not light: what loses the mains without it is what it cuts */
  if(t.type==='pylon'){const pow=g=>{const o=new Set(); for(const n of g.on)if(n.t)o.add(n.t); return o;}, before=pow(gridBuild(null)), after=pow(gridBuild(t)); return [...before].filter(o=>o!==t&&!after.has(o));}
  if(!isLightTower(t)&&t.type!=='mirror')return [];
  const before=connectedLights(null), after=connectedLights(t);
  return F.towers.filter(o=>o!==t&&supported(o,before)&&!supported(o,after));
}
function litAt(x,y){if(F.flareT>0)return true; for(const L of F.L) if(dst(x,y,L.x,L.y)<=L.r) return true; return false;}
function revealedAt(x,y){if(F.flareT>0)return true; for(const L of F.L) if(L.reveal&&dst(x,y,L.x,L.y)<=L.r) return true; return false;}
function canSee(e){if(window.devNoDark)return true; if(e.hex&&e.hex.unmask)return true;
  /* a live wire lights what crosses it, for a moment */
  if(e.revealT>0)return true;
  /* the Bellringer hears it: outlined in the dark, veiled or not, for as long as the echo lasts */
  if(e.heardT>0)return true;
  /* Phosphor Tide's glowing water and Violet Husking's burning husks show what stands in them, veiled or not */
  if(glowAt(e)||(F.hlights&&F.hlights.length&&huskLightAt(e.x,e.y,HUSKL_R)))return true;
  /* Claimed: what walks in her water has gone under, and only something that unveils can find it there */
  if(F.under&&inWater(e))return revealedAt(e.x,e.y);
  /* the Wrong Sun: whatever stands in a bright spot is seen, veiled or not */
  if(inSpot(e))return true;
  /* a Choir-Husk veils what walks near it, like a Shade */
  return (e.def.veiled||(F.husks&&F.husks.length&&huskVeiled(e)))&&!has('veil')&&!has('eyes')?revealedAt(e.x,e.y):litAt(e.x,e.y);}
function buildLit(c,r){if(window.devNoDark)return true; const x=c+.5,y=r+.5; for(const L of F.L) if(!L.temp&&dst(x,y,L.x,L.y)<=L.r) return true; return bellKit()&&inHum(x,y);}
