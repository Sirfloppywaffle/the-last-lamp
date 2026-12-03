/* ---------------- entrances ---------------- */
const BOSS_INTRO={
  boss:{name:'The Keeper Below',sub:'It has waited a long time for your light',col:'#e8604c',glow:'rgba(232,96,76,.6)',rift:'230,90,70'},
  boss2:{name:'The Primordial',sub:'It was here before the dark had a name',col:'#c79bff',glow:'rgba(170,110,255,.65)',rift:'180,120,255'}
};
/* Heralds: each floor that has them sends one, in a wave drawn when the floor begins and named in the break before it.
   The Last Keeper carries a lamp of its own, and every candle it passes goes out */
/* every floor between the first and the last sends one Herald; a run never meets the same one twice */
const HERALDS={1:['lastkeeper','tithetaker','bellfather'],2:['lastkeeper','tithetaker','bellfather'],3:['lastkeeper','tithetaker','bellfather']},
  KEEPER_LIGHT=1.4, SNUFF_R=1.3, SNUFF_T=6.5,
  /* the Tithe-taker takes essence every second it lives, into its sack; killed, the sack bursts and pays it back with interest */
  TITHE_TAKE=2, TITHE_BACK=1.5,
  /* the Bellfather tolls its great bell every few seconds; wards near it reel and do nothing for a moment */
  BELLF_EVERY=5, BELLF_R=2.2, BELLF_DAZE=2,
  /* no Herald can be held forever: HELD_MAX seconds stunned or pinned (easing HELD_EASE a second while it walks) and it
     breaks free, and shrugs off every hold for HELD_FREE seconds */
  HELD_MAX=3, HELD_EASE=1, HELD_FREE=3;
function heraldDraw(fi){
  const pool=HERALDS[fi]; if(!pool)return null;
  const slots=FLOORS[fi].waves.map((w,i)=>i).filter(i=>!fixedWave(FLOORS[fi].waves[i])&&i>0);
  if(!slots.length)return null;
  const met=run.heraldsMet||[], fresh=pool.filter(k=>!met.includes(k));
  return {type:pick(fresh.length?fresh:pool),wave:pick(slots)};
}
function heraldMet(k){run.heraldsMet=(run.heraldsMet||[]).concat(run.heraldsMet&&run.heraldsMet.includes(k)?[]:[k]);}
/* which rift the Herald climbs out of, chosen once the floor is laid out, so you can prepare for it */
function heraldGate(h){if(h&&h.gate===undefined&&F&&F.nRoots)h.gate=Math.floor(dice(SALT.heraldGate,0)()*F.nRoots); return h&&h.gate!==undefined?Math.min(h.gate,F.nRoots-1):0;}
/* the rifts to mark: a Herald's, and a boss's (named in the wave table, so known before it comes), from the break before until it climbs out */
function riftDue(){
  const out=[]; if(!F||!F.nRoots||!F.def)return out;
  const hd=run.draw&&run.draw.herald;
  if(hd&&((F.phase==='build'&&hd.wave===F.wave)||(F.phase==='wave'&&hd.wave===F.wave-1&&F.queue.some(q=>q.type===hd.type))))out.push({gate:heraldGate(hd)});
  const nx=F.phase==='build'?F.def.waves[F.wave]:null;
  if(nx)for(const gq of nx){if(FOES[gq[0]]&&FOES[gq[0]].boss)out.push({gate:Math.min(gq[4]||0,F.nRoots-1),boss:true});}
  else if(F.phase==='wave')for(const q of F.queue){if(FOES[q.type]&&FOES[q.type].boss)out.push({gate:q.gate,boss:true});}
  return out;
}
function heraldNext(){const h=run.draw&&run.draw.herald; return h&&F&&h.wave===F.wave?h:null;}
const BIG_INTRO={
  lastkeeper:{name:'The Last Keeper',sub:'It tends the only lamp it will allow'},
  tithetaker:{name:'The Tithe-taker',sub:'Every breath you take here is owed'},
  bellfather:{name:'The Bellfather',sub:'It carries the bell that rang the town under'},
  elite:{name:'The Drowned Choirmaster',sub:'A hymn rises out of the water'},
  behemoth:{name:'A Trench Behemoth',sub:'Something heavy drags itself up'}
};
function startIntro(e){
  const I=BOSS_INTRO[e.type];
  F.intro={e,t:0,dur:3.8,info:I};
  sel=null; mode=null; selTower=null;
  const card=$('#bossCard');
  card.querySelector('b').textContent=I.name; card.querySelector('span').textContent=I.sub;
  card.style.setProperty('--bc',I.col); card.style.setProperty('--bcg',I.glow);
  card.classList.remove('go'); card.hidden=false; void card.offsetWidth; card.classList.add('go');
  $('#banner').classList.remove('show');
  AUDIO.roar(); forceUI();
}
function bigEntrance(type,e){
  const I=BIG_INTRO[type], P=F.paths[e.gate];
  banner(I.name,'mad',I.sub); F.shake=Math.max(F.shake,.3); AUDIO.rumble();
  F.fx.push({k:'ring',x:P.start[0],y:P.start[1],r0:.2,r1:1.8,t:0,dur:.9,col:'190,140,255'});
}
function renderBossBar(){
  const el=$('#bossBar');
  let b=null; for(const e of F.foes)if(!e.dead&&e.def.boss){b=e; break;}
  if(!b||F.intro||!$('#modebar').hidden){if(!el.hidden)el.hidden=true; return;}
  if(el.hidden||el.dataset.id!==String(b.id)){el.hidden=false; el.dataset.id=b.id; el.querySelector('b').textContent=b.def.n;}
  const p=(clamp(b.hp/b.max,0,1)*100).toFixed(1)+'%';
  const bar=el.querySelector('.bb i'); if(bar.style.width!==p) bar.style.width=p;
}
function spawnFoe(type,gate,d,hpMul){
  const def=FOES[type];
  let fm=def.boss?(depthLvl()>=4?1.3:1):(1.15+.35*run.floor)*(hpMul||1);
  if(!def.boss){if(F.elite)fm*=1.3; if(F.omen==='ironhide')fm*=1.25; if(depthLvl()>=1)fm*=1.15;}
  const hp=Math.round(def.hp*fm);
  const e={id:++uid,type,def,gate,d:d||0,hp,max:hp,stunT:0,poisonT:0,poisonDps:0,spawnT:4,hitT:0,x:0,y:0,tile:'',wob:Math.random()*6};
  const p=posAt(F.paths[gate],e.d); e.x=p[0]; e.y=p[1]; e.tile=Math.floor(e.x)+','+Math.floor(e.y);
  F.foes.push(e);
  codexSee('foes',type);
  if(!(d>0)&&F.phase==='wave'){
    if(BOSS_INTRO[type]&&!F.intro)startIntro(e);
    else if(BIG_INTRO[type]){F.seenBig=F.seenBig||{}; if(!F.seenBig[type]){F.seenBig[type]=1; bigEntrance(type,e);}}
  }
  return e;
}
function gainOil(n){
  const before=run.oil;
  spillIn(run.oil+n-run.oilMax);
  run.oil=Math.min(run.oilMax,run.oil+n);
  if(run.oil>before)F.fx.push({k:'float',x:F.lx,y:F.ly-.65,txt:'+'+(run.oil-before)+' oil',col:PAL.tallow,t:0,dur:1,size:.3});
}
function waveCleared(){
  checkOccultistDeed(true);
  /* the Ledger (Expansion 5): a wave broken at Leaning madness */
  const mt=madTier(); if(mt>=3)run.leaned=true;
  /* and its bounty of a wave broken at Slipping or deeper (Expansion 5, step 2) */
  btyTick('slip',b=>mt>=b.arg);
  candWatchEnd();
  /* the light (or the dark) the sconces of The Mirror Stair sent down lasts the floor's first wave */
  if(run.glow){const gl=sconceGlow(); run.glow=null; if(gl){F.L=lightsNow(); hint(gl>0?'The sconces’ light leaves the lamp. It burns as it did.':'The dark from the shaft lets go of the lamp.');}}
  if(run.keyLeft>0)run.keyLeft--;
  F.feedMad=0; F.baitMad=0; F.drunkMad=0;
  /* Salted Teeth: the salt beside your horrors dissolves when the wave breaks */
  if(hasOff('bloodsalt'))for(const t of F.towers.slice())if(t.kind==='ward'&&t.type==='salt'&&nearHorror(t.x,t.y,SALT_R)){removeTower(t); F.fx.push({k:'ring',x:t.x,y:t.y,r0:.1,r1:.6,t:0,dur:.4,col:'236,232,222'});}
  F.wireBroken.clear(); F.rods=[]; F.anchor=null;
  for(const t of F.towers)if(t.type==='bellwire')t.cut=false;
  const gutter=F.wave<F.def.waves.length?corpseBurnOut():0;
  const bonus=8+F.wave*2;
  run.ess+=bonus;
  let tithe=0;
  for(const t of F.towers){if(t.kind!=='ward'||t.type!=='tithe'||t.dark)continue; const n=wstat(t).tithe; tithe+=n; t.ping=1; F.fx.push({k:'float',x:t.x,y:t.y-.5,txt:'+'+n+' tithe',col:PAL.tallow,t:0,dur:1.4,size:.26});}
  if(tithe){run.ess+=tithe; AUDIO.coin();}
  if(lstat().well)gainOil(1);
  if(F.wave>=F.def.waves.length){floorCleared(); return;}
  F.phase='build'; AUDIO.waveClear();
  /* a feat fulfilled during the wave (a Herald or the Keeper Below slain, Leaning held) is told now it has broken, never mid-wave */
  ledgerWatch();
  banner('The wave breaks','','+'+bonus+' essence. '+(gutter?'The Corpse Candles go out':'Build, then call the dark'));
  checkpoint();
  forceUI();
  patronBreak();
}
function floorCleared(){
  F.phase='cleared';
  if(F.elite)run.elites=(run.elites||0)+1;
  haulAdd(HAUL.floor); choreWork();
  /* the Ledger (Expansion 5, step 1): a floor cleared, untouched if the lamp lost no oil to anything on it; a Trial passed; and the
     Keeper's mastery */
  run.floorsClr=runClr(run)+1;
  if(run.hurtOn!==run.floor)run.untouched=(run.untouched|0)+1;
  if(F.trial)metaListAdd('trialsPassed',F.trial);
  masteryCount();
  /* the Ledger's bounties (step 2): a floor cleared with few wards beside the path, and one without a wave called early */
  {const nw=btyWards(); btyTick('wards',b=>nw<=b.arg);}
  btyTick('calm',()=>run.earlyOn!==run.floor);
  ledgerWatch();
  selTower=null; sel=null; mode=null;
  if(run.floor>=FLOORS.length-1){setTimeout(victory,1400); return;}
  let salvage=0;
  for(const t of F.towers) if(t.kind==='ward') salvage+=t.invested;
  salvage=Math.floor(salvage*.5);
  run.ess+=salvage;
  const poured=potsPour();
  const healed=Math.min(2,run.oilMax-run.oil);
  run.oil+=healed;
  banner('Floor cleared','',poured?'The pots pour '+poured+' oil into the lamp':'The stair below is open');
  AUDIO.win();
  forceUI();
  /* souls still on the board (the Keeper's above all) can be bound before the gift screen opens */
  const myF=F, lingering=()=>F.souls.some(s=>s.t>0);
  if(lingering())setTimeout(()=>hint('A soul still lingers. Bind it before you descend.',3000),1600);
  const go=()=>{
    if(F!==myF||F.phase!=='cleared')return;
    if(lingering()||!$('#title').hidden){setTimeout(go,250); return;}
    openDraft(salvage,healed);
  };
  setTimeout(go,1500);
}

