/* ---------------- combat ---------------- */
function pickTarget(x,y,range,mode2,blind,exclude,reach,skip){
  let best=null, score=-Infinity;
  for(const e of F.foes){
    if(e.dead||e===exclude||dst(x,y,e.x,e.y)>range+(reach?reach(e):0))continue;
    if(!blind&&!canSee(e))continue;
    if(skip&&skip(e))continue;
    const prog=e.d/F.paths[e.gate].len;
    const sc=mode2==='last'?-prog:mode2==='strong'?e.hp+prog*.01:prog;
    if(sc>score){score=sc; best=e;}
  }
  return best;
}
/* the Pallbearer's guard: a Harpoon or a Whaling Gun never strikes an ordinary creature within GUARD_R of a Pallbearer you can see (Criss,
   3 Dec 2026, after playing it: the harpoons "still aimed at other creatures", because the first rule only pulled a shot when the ward could
   also reach the Pallbearer). It strikes the Pallbearer if it can reach it; if not, the best target outside every ring; if there is none, it
   waits, turned toward the Pallbearer, its ring flashing. A piercing bolt passes through what it guards (updateShots). Only a Pallbearer you
   can see guards (canSee: its ring is drawn only then), whatever the ward sees in the dark. It guards no boss, Herald, Choirmaster or
   Behemoth, and no other Pallbearer */
function guarder(e){
  if(!F.bearers||!F.bearers.length||e.def.guard||e.def.boss||e.def.herald||e.def.elite||e.def.heavy)return null;
  let best=null, bd=GUARD_R;
  for(let i=0,n=F.bearers.length;i<n;i++){const b=F.bearers[i];
    if(b.dead||!canSee(b))continue;
    const d=dst(b.x,b.y,e.x,e.y); if(d<=bd){bd=d; best=b;}}
  return best;
}
function guardSkip(e){return !!guarder(e);}
function guardAim(t,e,range,blind,mode2){
  if(!e)return e;
  const b=guarder(e); if(!b)return e;
  if(dst(t.x,t.y,b.x,b.y)<=range){knock(b); return b;}
  const o=pickTarget(t.x,t.y,range,mode2,blind,null,null,guardSkip);
  /* held: it turns toward the Pallbearer, and the ring flashes (with the knocks, twice a second at most), so the wait reads as the rule */
  if(!o){t.ang=Math.atan2(b.y-t.y,b.x-t.x); if(F.time>=(b.knockT||0)){b.knockT=F.time+.5; F.fx.push({k:'ring',x:b.x,y:b.y,r0:GUARD_R*.6,r1:GUARD_R,t:0,dur:.35,col:'232,222,190'});}}
  return o;
}
/* a shot pulled to it: a knock on the door, heard at most twice a second, and a flash of its ring */
function knock(b){F.knocks=(F.knocks||0)+1; if(F.time<(b.knockT||0))return; b.knockT=F.time+.5;
  F.fx.push({k:'ring',x:b.x,y:b.y,r0:.15,r1:GUARD_R*.8,t:0,dur:.3,col:'232,222,190'}); AUDIO.knock(); caption(b.x,b.y-.9,'KNOCK',.22);}
/* the Veinwalker. Below half its life it opens a tear, once: a second later it steps through to another road, as far from the lamp as it
   was. It takes the road with the least of your own light (the lamp's never counts) among those that reach that far, the next road round
   if they tie; with none that reaches yet, it waits. A stun, a pin or a haul stops the second from passing (updateFoes skips a creature so held) */
function veinRoad(e,rem){
  let best=-1, bl=1e9; const n=F.nRoots;
  /* on a fork's side way, its own road is the one it splits from */
  let root=e.gate; if(root>=n)for(const fk of F.forks)if(fk.opts.includes(e.gate))root=fk.opts[0];
  for(let k=1;k<=n;k++){const g=(root+k)%n, P=F.paths[g]; if(g===root||P.len<rem)continue;
    let l=0; for(let d=P.len-rem;d<P.len;d+=.5){const q=posAt(P,d); for(const L of F.L)if(!L.temp&&!L.lamp&&dst(q[0],q[1],L.x,L.y)<=L.r){l++; break;}}
    if(l<bl){bl=l; best=g;}}
  return best;
}
function veinTick(e,dt){
  if(e.torn||!(e.hp<e.max/2))return;
  const rem=F.paths[e.gate].len-e.d;
  if(!(e.tearT>0)){
    /* not unless it would still be past VEIN_NEAR when the tear is ready: no warning that always comes to nothing */
    if(rem<=VEIN_NEAR+e.def.spd*VEIN_T){e.torn=true; return;}
    const g=veinRoad(e,rem); if(g<0)return;
    e.tearGate=g; e.tearT=VEIN_T; AUDIO.tear(); caption(e.x,e.y-.9,'TEAR',.24); return;}
  e.tearT-=dt; if(e.tearT>0)return;
  /* it walked too near the lamp while the tear was open: it closes */
  if(rem<=VEIN_NEAR){e.torn=true; e.tearT=0; e.tearGate=undefined; return;}
  /* it was dragged back past where that road begins: the tear stays open until the road reaches, so it never lands nearer the lamp */
  if(F.paths[e.tearGate].len<rem){e.tearT=.001; return;}
  /* through: what is in the air for it misses, and a line on it lets go */
  F.fx.push({k:'ring',x:e.x,y:e.y,r0:.6,r1:.1,t:0,dur:.35,col:'190,140,255'});
  const P=F.paths[e.tearGate]; e.gate=e.tearGate; e.d=P.len-rem; e.torn=true; e.tearT=0; e.tearGate=undefined;
  const q=posAt(P,e.d); e.x=q[0]; e.y=q[1]; e.px=e.x; e.tile=Math.floor(e.x)+','+Math.floor(e.y);
  if(e.tetherBy){if(e.tetherBy.tethered===e)e.tetherBy.tethered=null; e.tetherBy=null; e.tetherT=0;}
  e.cIn=null; e.haulT=0; e.haulLeft=0;
  for(const s of F.shots)if(s.tg===e)s.tg=null;
  F.fx.push({k:'ring',x:e.x,y:e.y,r0:.1,r1:.8,t:0,dur:.4,col:'190,140,255'}); F.tears=(F.tears||0)+1; AUDIO.tear(1); caption(e.x,e.y-.9,'GULP',.24);
}
function allIn(x,y,range,blind){return F.foes.filter(e=>!e.dead&&dst(x,y,e.x,e.y)<=range&&(blind||canSee(e)));}
function hurt(e,amt,src,echo){
  if(typeof src==='boolean'){echo=src; src=undefined;}
  if(e.dead)return;
  if(e.type==='behemoth'&&amt>0){
    if(src!=='harpoon'&&src!=='lance')e.nonHarpoon=true;
  }
  if(F.named===e.type)amt*=1.6;
  if(F.knell&&(e.stunT>0||e.pinT>0))amt*=1.3;
  if(e.markT>0&&amt>0)amt*=1.15;
  if(e.waxT>0&&amt>0)amt*=WAX_MARK;
  if(e.hex)amt*=e.hex.mul;
  if(e.flenseT>0)amt*=1.25;
  if(e.tetherBy&&amt>0&&hasOff('sun_harpoon')&&inSpot(e))amt*=1.5;
  /* Phosphor Tide: a real blow in water near a bright spot lights the stretch; what stands in lit water takes a quarter more */
  if(hasOff('phosphor')&&amt>0){if(!echo&&amt>=2)phosphorHit(e); if(glowAt(e))amt*=PHOS_DMG;}
  /* a Gorger is made for your horrors; Teeth on the Thread lets them feed on what burns */
  if(src==='horror'){if(e.type==='gorger')amt*=GORGE_RESIST; if(e.kindleT>0&&hasOff('mouth_signal'))amt*=KINDLE_BITE;}
  if(amt>0)e.lastSrc=src;
  e.hp-=amt; if(amt>=2)e.hitT=.12;
  if(!echo&&amt>=2&&hasOff('brinechoir')&&inWater(e))brineEcho(e,amt,src);
  /* Voodoo: a real hit on a hexed creature echoes onto the nearest other hexed one */
  if(e.hex&&e.hex.voodoo&&!echo&&amt>=3){
    let o=null, bd=1e9;
    for(const f of F.foes){if(f===e||f.dead||!f.hex)continue; const d=dst(f.x,f.y,e.x,e.y); if(d<bd){bd=d; o=f;}}
    if(o){F.fx.push({k:'hexlink',x:e.x,y:e.y,tx:o.x,ty:o.y,t:0,dur:.3}); hurt(o,amt*.3,'hex',true);}
  }
  if(e.hp<=0)killFoe(e);
}
/* hexes come from effigies in range, or linger a few seconds after a Doom burst */
function applyHex(e,dt){
  let h=null;
  for(const t of F.effigies){
    if(dst(e.x,e.y,t.x,t.y)>t.st.range)continue;
    const s2=t.st;
    if(!h)h={mul:1,bleed:0,slow:0,doom:false,voodoo:false,unmask:false};
    h.mul=Math.max(h.mul,s2.mul); h.bleed=Math.max(h.bleed,s2.bleed); h.slow=Math.max(h.slow,s2.slow);
    h.doom=h.doom||s2.doom; h.voodoo=h.voodoo||s2.voodoo; h.unmask=h.unmask||s2.unmask;
  }
  /* a hex follows its victim down the path for a few seconds after it leaves the effigy */
  if(h){e.hexKeep=h; e.hexT=has('shadow')?10:5;}
  else if(e.hexT>0){e.hexT-=dt; h=e.hexKeep||{mul:1.4,bleed:0,slow:0,doom:false,voodoo:false,unmask:false};}
  e.hex=h;
  if(h&&h.bleed)hurt(e,h.bleed*dt);
}
/* Bounty of the Deep: the far half of the path (where they climb out) pays more, the near half less; water counts as far */
function bountyMul(e){if(!has('bounty'))return 1; const P=F.paths[e.gate]; return inWater(e)||!P||e.d<P.len*.5?BOUNTY_FAR:BOUNTY_NEAR;}
/* a ward's blow lands: Sealing Wax marks it, Whetted Barbs leave a barb (never in a boss) */
function struck(t,e,dmg){
  if(!t||!e||e.dead)return;
  if(t.sealed&&has('wax'))e.waxT=WAX_MARK_T;
  if(dmg&&has('whetted')&&(t.type==='harpoon'||t.type==='lance')&&!e.def.boss){e.barbs=Math.min(BARB_MAX,(e.barbs||0)+1); e.barbDmg=Math.max(e.barbDmg||0,dmg);}
}
/* Whetted Barbs: as it dies, its barbs tear free into the nearest thing you can see. A torn barb lodges in nothing */
function barbsTear(e){
  const n=e.barbs, dmg=(e.barbDmg||0)*BARB_HIT; e.barbs=0;
  let o=null, bd=BARB_R;
  for(let i=0,m=F.foes.length;i<m;i++){const f=F.foes[i]; if(f===e||f.dead||!canSee(f))continue; const d=dst(f.x,f.y,e.x,e.y); if(d<=bd){bd=d; o=f;}}
  if(!o||!(dmg>0))return;
  for(let k=0;k<n;k++){const a=Math.atan2(o.y-e.y,o.x-e.x)+(k-(n-1)/2)*.35; F.shots.push({k:'bolt',x:e.x+Math.cos(a)*.2,y:e.y+Math.sin(a)*.2,tg:o,tx:o.x,ty:o.y,spd:11,dmg,ang:a});}
}
/* Leech Jar: only blood that runs slow feeds it: held, stunned, on a line, tangled, in salt or in water */
function leechFed(e){return e.stunT>0||e.pinT>0||e.tangleT>0||(e.tetherBy&&e.tetherBy.tethered===e)||!!saltAt(e.tile)||inWater(e);}
function leechBurst(){
  gainOil(LEECH_OIL);
  const R=lampRadius();
  for(let i=0,n=F.foes.length;i<n;i++){const o=F.foes[i]; if(!o.dead&&dst(o.x,o.y,F.lx,F.ly)<=R)o.leechT=LEECH_T;}
  F.fx.push({k:'ring',x:F.lx,y:F.ly,r0:.3,r1:R,t:0,dur:.7,col:'150,40,48'});
  banner(RELICS.leech.n,'relic','The jar bursts');
}
/* Thunder Marrow: a stun, shock or hold leaps to your nearest striking ward within reach of the creature; it fires at once and hits
   harder. Each ward sends it once every few seconds. In the Wrong Sun's glare it leaps to two */
function thunder(src,e){
  if(!has('marrow')||!src||!e||(src.marrowCd||0)>F.time)return;
  let a=null, ad=MARROW_R, b=null, bd=MARROW_R;
  for(const w of F.towers){
    if(w===src||w.dead||w.dark||w.kind!=='ward'||!STRIKERS.includes(w.type))continue;
    const d=dst(w.x,w.y,e.x,e.y);
    if(d<=ad){b=a; bd=ad; a=w; ad=d;} else if(d<=bd){b=w; bd=d;}
  }
  if(!a)return;
  src.marrowCd=F.time+MARROW_CD;
  const two=b&&(nearSpot(src.x,src.y)||nearSpot(a.x,a.y));
  for(const w of two?[a,b]:[a]){w.cd=0; w.marrowT=F.time+MARROW_T; F.fx.push({k:'arc',pts:[[e.x,e.y],[w.x,w.y-.3]],t:0,dur:.24,seed:Math.random()*99});}
}
function burst(x,y,r,dmg,col,except){
  F.fx.push({k:'ring',x,y,r0:.1,r1:r,t:0,dur:.35,col});
  for(let i=0,n=F.foes.length;i<n;i++){const o=F.foes[i]; if(o!==except&&!o.dead&&dst(o.x,o.y,x,y)<=r) hurt(o,dmg);}
}
function killFoe(e){
  if(e.dead)return;
  e.dead=true;
  /* bounties thin out the deeper you go; only the richest Tithe Bowl in reach takes its cut */
  let gain=Math.round(e.def.ess*[.9,.8,.7,.6,.5][Math.min(4,run.floor)]*bountyMul(e)*(F.omen==='ironhide'?1.3:1))+(has('gilded')?2:0);
  if(e.barbs)barbsTear(e);
  /* what the Many-Mouthed sends leaves nothing: no essence, no tithe, no render, no bones, no sigil */
  const none=e.def.patron==='mouths';
  let bowl=null; if(!none)for(const t of (F.bowls||[]))if(dst(e.x,e.y,t.x,t.y)<=t.st.range&&(!bowl||t.st.per>bowl.st.per))bowl=t;
  if(none)gain=0;
  if(bowl){gain+=bowl.st.per; bowl.ping=.6; AUDIO.coin(); if(bowl.st.oilEvery){bowl.kills=(bowl.kills||0)+1; if(bowl.kills>=bowl.st.oilEvery){bowl.kills=0; gainOil(1);}}}
  /* Ossuary Key: a debt collected at the bottom step */
  if(!none&&run.keyLeft>0&&F.phase==='wave'&&dst(e.x,e.y,F.lx,F.ly)<=KEY_R)gain+=KEY_ESS;
  if(F.omen==='hungering')gain=0;
  if(!none){potRender(e); addCorpse(e);}
  /* Blood in the Try-pot: a horror kills what a line holds, and the line snaps to the next */
  if(e.lastSrc==='horror'&&hasOff('mouth_harpoon')&&onLine(e))lineSnap(e);
  if(hasOff('gorgedrag')&&inWater(e))undertowDrag(e);
  if(hasOff('husking'))huskingKill(e);
  if(hasOff('milk')&&inWater(e)){run.milk=(run.milk||0)+1; if(run.milk>=4){run.milk=0; gainOil(1);}}
  if(e.def.boss){run.bosses=(run.bosses||0)+1; haulAdd(HAUL.boss); trophyFoe(e.type);}
  /* a Herald slain pays a relic */
  if(e.def.herald&&e.hp<=0&&e.sack){const back=Math.round(e.sack*TITHE_BACK); run.ess+=back; F.fx.push({k:'float',x:e.x,y:e.y-.5,txt:'+'+back+' back',col:PAL.tallow,t:0,dur:1.4,size:.3}); AUDIO.coin(); e.sack=0;}
  if(e.def.herald&&e.hp<=0){run.heralds=(run.heralds||0)+1; run.heraldKinds=Array.isArray(run.heraldKinds)?run.heraldKinds:[]; if(!run.heraldKinds.includes(e.type))run.heraldKinds.push(e.type); haulAdd(HAUL.herald); trophyFoe(e.type); const pool=unpawn(relicPool(false)), k=pool.length?pick(pool):null;
    if(k){addRelic(k); setTimeout(()=>banner(e.def.n+' falls','rite','You take '+RELICS[k].n),300);} else{run.ess+=60; setTimeout(()=>banner(e.def.n+' falls','rite','+60 essence'),300);}
    F.fx.push({k:'ring',x:e.x,y:e.y,r0:.2,r1:1.6,t:0,dur:.7,col:'237,180,90'});}
  if(has('leech')&&leechFed(e)){run.leech=(run.leech||0)+1; if(run.leech>=LEECH_N){run.leech=0; leechBurst();}}
  if(gain>0){run.ess+=gain; F.fx.push({k:'float',x:e.x,y:e.y-.3,txt:'+'+gain,col:PAL.tallow,t:0,dur:.8,size:.24});}
  if(e.hex&&e.hex.doom){
    F.fx.push({k:'ring',x:e.x,y:e.y,r0:.1,r1:1,t:0,dur:.4,col:'150,230,120'});
    for(let i=0,n=F.foes.length;i<n;i++){const o=F.foes[i]; if(o===e||o.dead||dst(o.x,o.y,e.x,e.y)>1)continue; if(!(o.hexT>0))o.hexKeep=null; o.hexT=Math.max(o.hexT||0,3); hurt(o,18);}
  }
  run.kills++;
  /* the Ledger's bounty to slay so many of a creature (Expansion 5, step 2) */
  btyTick('kill',b=>b.arg===e.type);
  AUDIO.kill();
  F.fx.push({k:'burst',x:e.x,y:e.y,col:e.def.col,r:e.def.r,t:0,dur:.45});
  if(!gfxLite)stainFloor(e.x,e.y,e.def.col,e.def.r);
  if(e.def.split)for(let i=0;i<e.def.split;i++){const s=spawnFoe('skitter',e.gate,Math.max(0,e.d-.25-i*.3)); s.forkPref=i;}
  
  const key=e.def.elite?'elite':(e.def.bind?e.type:null);
  if(key&&gridKit())cageCatch(e,key);
  else if(key){
    /* Soul Spear and Drowned Souls make the sigil certain */
    const ch=e.def.elite||e.soulDrop||(hasOff('souls')&&inWater(e))?1:Math.min(1,(has('binder')?.64:.32)*(hasOff('famine')?2:1));
    if(Math.random()<ch)F.souls.push({x:e.x,y:e.y,type:key,t:5.5,max:5.5});
  }
  if(e.type==='boss' && !run.roster.keeper && !F.towers.some(t=>t.type==='keeper')){
    if(gridKit()){
      /* the Keeper's core lingers; a man of science has 15 seconds to wire a cage round it, and its fall readies the Anchor */
      F.souls.push({x:e.x,y:e.y,type:'keeper',t:15,max:15,big:true,core:true}); F.cd.anchor=0;
      setTimeout(()=>{banner('The Keeper falls','rite','Its death grounds the grid. Anchor ready'); hint('The Keeper’s core lingers. Drop the Anchor so its cage closes round the core, then tap it.',5200);},900);
    }else{
      F.souls.push({x:e.x,y:e.y,type:'keeper',t:15,max:15,big:true});
      setTimeout(()=>hint('The Keeper’s soul lingers where it fell. Tap it to bind it.',4200),900);
    }
  }
  for(const c of F.cands){
    if(c.st.pyre&&dst(e.x,e.y,c.x,c.y)<=c.st.light){burst(e.x,e.y,1,12,'224,102,46',e); break;}
  }
  if(e.def.boss)F.fx.push({k:'ring',x:e.x,y:e.y,r0:.2,r1:4,t:0,dur:1.2,col:'237,180,90'});
  if(e.type==='behemoth'&&!e.nonHarpoon&&!devOn)unlockDeed('whaler');
}
/* the nearest working Try-pot takes what the dead would have drained; a full one pours into the lamp */
function potRender(e){
  let pot=null, bd=1e9;
  for(const t of F.towers){if(t.type!=='trypot'||t.dark||t.dead)continue; const d=dst(e.x,e.y,t.x,t.y); if(d<=POT_R&&d<bd){bd=d; pot=t;}}
  if(!pot)return;
  pot.render=(pot.render||0)+Math.min(e.def.oil,POT_MEASURE)*(e.lastSrc==='horror'&&hasOff('mouth_harpoon')?POT_BLOOD:1); pot.ping=.5;
  while(pot.render>=POT_MEASURE){
    pot.render-=POT_MEASURE;
    if((pot.meas||0)<POT_MAX){pot.meas=(pot.meas||0)+1; F.fx.push({k:'float',x:pot.x,y:pot.y-.5,txt:'a measure',col:PAL.tallow,t:0,dur:1.2,size:.24});}
    else{gainOil(1); F.fx.push({k:'float',x:pot.x,y:pot.y-.5,txt:'+1 oil',col:PAL.tallow,t:0,dur:1.2,size:.26});}
  }
}
/* as a wave begins, every lit Blubber Lamp drinks: a measure from a Try-pot if one has it, else 1 oil from the lamp */
function blubberDue(){
  if(kit()!=='whaler')return {lamps:0,fed:0,oil:0};
  let lamps=0, meas=0;
  const fat=hasOff('fat');
  for(const t of F.towers){if(t.kind==='ward'&&t.type==='candle'&&!t.dark){if(!(fat&&nearWater(t.x,t.y)))lamps++;} else if(t.type==='trypot'&&!t.dark)meas+=t.meas||0;}
  const fed=Math.min(lamps,meas); return {lamps,fed,oil:lamps-fed};
}
function blubberToll(){
  const due=blubberDue(); if(!due.lamps)return;
  let left=due.fed;
  for(const t of F.towers){if(!left)break; if(t.type!=='trypot'||t.dark)continue; const k=Math.min(left,t.meas||0); if(k){t.meas-=k; left-=k; t.ping=.6; F.fx.push({k:'float',x:t.x,y:t.y-.5,txt:'−'+k+' measure'+(k>1?'s':''),col:PAL.tallow,t:0,dur:1.3,size:.22});}}
  if(!due.oil)return;
  run.oil-=due.oil; F.blubberHit=(F.blubberHit||0)+due.oil;
  F.fx.push({k:'float',x:F.lx,y:F.ly-.65,txt:'−'+due.oil+' oil · the lamps drink',col:PAL.wound,t:0,dur:1.5,size:.26});
  if(run.oil<=0){run.oil=0; defeat();}
}
/* what is left in the pots when a floor ends pours into the lamp */
function potsPour(){
  let n=0; for(const t of F.towers)if(t.type==='trypot'&&!t.dark){n+=t.meas||0; t.meas=0;}
  if(n)gainOil(n); return n;
}
function lampHit(e){
  F.candOnly=false;
  /* Teeth in the Stair: the first to reach the lamp each wave is eaten whole; every one after costs 1 more */
  const teeth=hasOff('teeth');
  if(teeth&&!F.ate&&!e.def.boss&&!e.def.herald){F.ate=true;
    F.fx.push({k:'ring',x:F.lx,y:F.ly,r0:.2,r1:1.2,t:0,dur:.6,col:'150,60,60'}); F.fx.push({k:'float',x:F.lx,y:F.ly-.65,txt:'eaten whole',col:PAL.mad,t:0,dur:1.2,size:.28});
    AUDIO.bite(); F.shake=Math.max(F.shake,.15); return;}
  const oil=e.def.oil+(teeth&&F.ate&&!e.def.boss?1:0);
  run.oil-=oil;
  /* the Ledger: this floor is no longer untouched */
  run.hurtOn=run.floor;
  F.hurtFlash=.6; F.shake=.35;
  AUDIO.hurt();
  F.fx.push({k:'float',x:F.lx,y:F.ly-.65,txt:'−'+Math.min(oil,99)+' oil',col:PAL.wound,t:0,dur:1,size:.3});
  /* The Cradle: once, she catches a lamp a creature would put out. Never a boss's */
  if(run.oil<=0&&hasOff('cradle')&&!run.cradled&&!e.def.boss){
    run.cradled=true; run.oil=Math.min(5,run.oilMax);
    F.fx.push({k:'ring',x:F.lx,y:F.ly,r0:2.5,r1:.3,t:0,dur:1.1,col:'106,169,159'});
    banner('She catches the lamp','rite','5 oil, and her Attention');
    addAtt('mother',2); return;
  }
  /* the creature that put the lamp out is named on its headstone in Saltmouth (Expansion 3) */
  if(run.oil<=0){run.oil=0; F.taker=e.type; defeat();}
}
function bindSoul(s){
  s.t=0; s.taken=true;
  run.roster[s.type]=(run.roster[s.type]||0)+1; run.bound++;
  /* every kind ever bound or caught adds its eyes to the Nameless's hood on the roster, for good */
  if(!devOn&&!codex().bound.has(s.type)&&HOOD_EYES.includes(s.type))run.newEye=s.type;
  codexSee('bound',s.type);
  /* the Ledger's bounty to bind (or capture) a horror of a kind (Expansion 5, step 2) */
  btyTick('bind',b=>b.arg===s.type);
  checkOccultistDeed();
  /* a capture: the specimen soaks up the grid's charge, and a core's Anchor burns out on it */
  if(s.cage||s.core){F.heat=Math.max(0,(F.heat||0)-CAPTURE_VENT); if(s.core)F.anchor=null; F.L=lightsNow();
    F.fx.push({k:'static',x:s.x,y:s.y,r:1,t:0,dur:.5,seed:Math.random()*99}); AUDIO.capture();
    banner('Captured','rite',HORRORS[s.type].n.replace('Bound ','')+' joins your specimens · −'+CAPTURE_VENT+' heat'); forceUI(); return;}
  F.fx.push({k:'ring',x:s.x,y:s.y,r0:.1,r1:1,t:0,dur:.6,col:'169,124,226'});
  AUDIO.bind();
  banner('Bound','mad',HORRORS[s.type].n+' joins your roster');
  forceUI();
}

