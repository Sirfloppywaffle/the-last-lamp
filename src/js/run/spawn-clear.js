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

