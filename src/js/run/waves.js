function awardEmbers(won){
  const m=meta();
  const flr=run.floor+(won?1:0);
  const e=run.replay?0:Math.round((5 + Math.pow(flr,2)*6 + 15*(run.bosses||0) + 8*(run.elites||0) + (won?30:0))*(1+.25*(run.depth||0)));
  m.embers+=e; m.runs++;
  let opened=false;
  if(won){m.wins++; const nd=Math.min(5,(run.depth||0)+1); if(nd>m.depth){m.depth=nd; opened=true;}}
  saveMeta(m);
  return '<br><span class="statline">'+(run.replay?'A stair walked twice leaves no embers.':'+'+e+' embers. Spend them in the Ember Hall on the title screen.')+(opened?' The Deeper Dark opens to depth '+m.depth+'.':'')+'</span>';
}
function beginFloor(snap){
  /* a new floor draws its waves; a resumed one keeps its draw (an old save without one plays the classic waves) */
  if(!snap||!run.draw||run.draw.floor!==run.floor)run.draw={floor:run.floor,cards:snap?FLOORS[run.floor].waves.map(()=>'c'):seeded(SALT.waves,0,()=>drawWaves(run.floor)),herald:snap?null:seeded(SALT.herald,0,()=>heraldDraw(run.floor))};
  const drawn=drawnWaves(run.floor,run.draw.cards);
  /* the floor's map: drawn once as it begins; a resumed floor keeps its own, and an old save without one plays map 0 */
  if(!run.mapv||run.mapv.floor!==run.floor)run.mapv={floor:run.floor,v:snap?0:mapDraw(run.floor)};
  const def=Object.assign({},FLOORS[run.floor],mapOf(run.floor,run.mapv.v),{waves:drawn.map(d=>d.w),wnames:drawn.map(d=>d.n),walt:drawn.map(d=>d.alt)});
  if(!snap){
    let st=def.stipend;
    if(run.omen==='starved')st=Math.round(st*.5);
    if(depthLvl()>=3)st=Math.round(st*.75);
    st+=run.bonusStipend||0; run.bonusStipend=0;
    run.ess+=st;
  }
  $('#title').hidden=true; closeModal(); $('#peekBtn').hidden=true;
  F=null;
  setDims(bestOrient());
  F={def,time:0,towers:[],salt:new Map(),foes:[],shots:[],fx:[],souls:[],pools:[],glints:[],links:[],threads:[],cands:[],charges:[],rods:[],wireCd:new Map(),tolls:[],ghosts:[],noise:0,pealT:0,lampRing:0,shatterQ:[],tocsinCalls:[],steps:[],wireBroken:new Set(),heat:0,knell:false,wave:0,phase:'build',queue:[],waveT:0,
     flareT:0,cd:{},nameUsed:false,named:null,hurtFlash:0,shake:0,flickT:0,flickNext:6,lastTier:0,gibs:[],husks:[],feedT:0,feedMad:0,baitMad:0,omen:run.omen||null,elite:!!run.elite,trial:TRIALS[run.trial]?run.trial:null};
  F.born=performance.now();
  if(!snap&&!run.replay&&run.floor===0&&run.gift==='bone'&&!run.boneRoll&&!F.trial){const face=seeded(SALT.townGift,0,()=>1+Math.floor(RNG()*6)), dv=face>=4?15:-10; run.boneRoll=face; run.boneDelta=dv; run.ess=Math.max(0,run.ess+dv); }
  if(run.gift==='tune'&&!run.replay&&run.floor===0&&!F.trial)F.cd=wrapRiteCd(F.cd);
  F.lamp={isLamp:true,type:'lamp',x:0,y:0,br:newBranches('lamp'),invested:0,fresh:0};
  buildGeometry();
  /* the Drowned Mother's water: a floor she has noticed you on floods as it begins (a resumed one keeps its water) */
  F.under=patTier('mother')>=3;
  if(patTier('mother')>=1&&(!run.water||run.water.floor!==run.floor))floodSeed();
  /* The Wrong Sun's bright spots: a floor it has noticed you on burns with bright spots as it begins */
  if(patTier('sun')>=1&&(!run.spots||run.spots.floor!==run.floor))spotSeed();
  if(!snap&&run.floor===0&&corpseKit())corpseSeed();
  /* the Hallowed Ground is marked once, as the floor begins, and kept with the save */
  if(F.trial==='hallowed'&&(!run.hallow||run.hallow.floor!==run.floor))hallowSeed();
  hallowSync();
  if(F.trial==='sealed'&&(!run.seal||run.seal.floor!==run.floor))sealSeed();
  if(snap){
    F.wave=snap.wave||0;
    F.towers=(snap.towers||[]).map(t=>{
      const o=Object.assign({},t,{fresh:0,cd:.3,echo:0,ring:0,br:Object.assign({},t.br||{})});
      if(ORIENT==='land'){o.c=t.r; o.r=t.c; o.x=t.y; o.y=t.x; o.ang=Math.PI/2-(t.ang||0); if(t.rot!=null)o.rot=Math.PI/2-t.rot;}
      return o;
    });
    F.towers.forEach(t=>{uid=Math.max(uid,t.id||0); if(t.kind==='ward'&&t.type==='salt')F.salt.set(t.c+','+t.r,t);});
    if(snap.lamp){F.lamp.br=Object.assign(newBranches('lamp'),snap.lamp.br); F.lamp.invested=snap.lamp.invested||0;}
    if(snap.draft){F.phase='draft'; F.draft=JSON.parse(JSON.stringify(snap.draft)); F.wave=def.waves.length;}
  }
  F.L=lightsNow();
  sel=null; selTower=null; mode=null;
  paused=false;
  AUDIO.init(); 
  checkpoint();
  forceUI();
  layout();
  SPRITES.clear(); spriteBytes=0; artWarmQ.length=0;
  warmArt(floorTypes());
  if(F.phase==='draft'){
    paused=true;
    F.blocking=draftModal();
    showModal(F.blocking);
    return;
  }
  F.showHints = () => {
    banner(def.name,F.omen||F.elite||F.trial?'mad':'',snap&&F.wave?'Wave '+F.wave+' of '+def.waves.length+' held':'Floor '+(run.floor+1)+' of '+FLOORS.length+mapTag()+(F.elite?' · Elite':'')+(F.omen?' · '+OMENS[F.omen].n:'')+(F.trial?' · Trial: '+TRIALS[F.trial].short:''));
    /* a Trial speaks first, and everything after it waits its turn (tl) */
    const tr=F.trial&&!(snap&&F.wave)?TRIALS[F.trial]:null, tl=tr?5000:0;
    const sl=F.trial==='sealed'&&run.seal?' Locked: '+run.seal.w.map(w=>wdef(w).n).join(' and ')+'.':'';
    if(tr)setTimeout(()=>{if(F&&F.trial)hint('Trial: '+tr.n+'. '+tr.d+sl+' Pass it and take a relic.',5200);},1600);
    if(F.omen&&!(snap&&F.wave))setTimeout(()=>{if(F&&F.omen)hint('Omen: '+OMENS[F.omen].n+'. '+OMENS[F.omen].d+(F.elite?' This floor is elite, too.':''),5000);},1600+tl);
    else if(F.elite&&!(snap&&F.wave))setTimeout(()=>hint('An elite floor: tougher creatures, and more of them. A relic waits at the end.',4200),1600+tl);
    if(run.floor===0&&!snap){
      /* the first descent offers the walkthrough; afterwards (or skipped) the old one-line hint does */
      const walk=tut().walk;
      setTimeout(()=>{if(!F||run.floor!==0||F.phase!=='build'||F.wave||COACH.on)return; if(!walk&&coachFree())coachOffer(); else if(walk!=='done')hint('Pick a ward below, then tap a lit tile. Tap the lamp or any ward to upgrade it.',5200);},walk?2500:2000);
    }
    if(F.forks.length&&!(snap&&F.wave)&&(tut().off||tut().seen.includes('fork')))setTimeout(()=>{if(F&&F.forks.length)hint('The stair forks here. They take the darker way, and only your own light counts. The chevron shows where they will go.',6000);},(F.omen?6800:2600)+tl);
    /* REVIEW(Claude) 3: copy the message first; the timer used to read it after the next line had cleared it */
    /* a floor she has noticed you on says so as it begins, so the water never just appears (Gemini, #43) */
    const st=patTier('sun');
    if(st&&!(snap&&F.wave)){const T=PATRONS.sun.tiers[st-1];
      setTimeout(()=>{if(F&&F.spots&&F.spots.size&&F.phase==='build')hint(PATRONS.sun.n+' · '+T.n+'. '+T.d,5200);},(F.omen?11500:(F.forks.length?9000:4200))+(patTier('mother')?5600:0)+tl);}
    /* the Many-Mouthed speaks last, after the others */
    const mt=patTier('mouths');
    if(mt&&!(snap&&F.wave)){const T=PATRONS.mouths.tiers[mt-1];
      setTimeout(()=>{if(F&&F.phase==='build')hint(PATRONS.mouths.n+' · '+T.n+'. '+T.d,5200);},(F.omen?11500:(F.forks.length?9000:4200))+(patTier('mother')?5600:0)+(st?5600:0)+tl);}
    const pt=patTier('mother');
    if(pt&&!(snap&&F.wave)){const T=PATRONS.mother.tiers[pt-1];
      setTimeout(()=>{if(F&&F.water&&F.water.size&&F.phase==='build')hint(PATRONS.mother.n+' · '+T.n+'. '+T.d,5200);},(F.omen?11500:(F.forks.length?9000:4200))+tl);}
    const tollMsg = MAP_SYS.pendingMsg;
    if(tollMsg)setTimeout(()=>hint(tollMsg, 4600), (F.omen?5200:1400)+tl);
    MAP_SYS.pendingMsg = '';
    /* a feat fulfilled by reaching this floor (the Ledger, Expansion 5): its banner, while the floor is still quiet */
    setTimeout(()=>{if(F&&F.phase==='build')ledgerWatch();},2200+tl);
  };
  if(!MAP_SYS.active) F.showHints();
}
function earlyBonus(){const b=6+F.wave*2+Math.min(12,3+F.foes.length); if(run&&!run.replay&&run.gift==='echo'&&!(F&&F.trial)&&run.floor===0)return Math.floor(b/2); return b;}
function callWave(){
  if(F&&F.phase==='draft'&&F.blocking){showModal(F.blocking); return;}
  if(!F||paused)return;
  const n=F.def.waves.length;
  if(F.phase==='build'){
    startWave(); 
    return;
  }
  if(F.phase==='wave'&&!F.queue.length&&F.wave<n){
    const b=earlyBonus();
    run.ess+=b;
    /* the Ledger's bounty of a floor cleared without calling a wave early (Expansion 5, step 2) */
    run.earlyOn=run.floor;
    if(lstat().well)gainOil(1);
    startWave('Called early · +'+b+' essence');
  }
}
function startWave(sub){
  if(mode==='aim')mode=null;
  F.wave++; F.phase='wave'; F.waveT=0; F.queue=[];
  candWatchStart();
  if(F.wave===1&&has('wax'))waxSeal();
  /* the wave's own dread and the Teeth in the Stair begin again */
  F.feedMad=0; F.baitMad=0; F.ate=false; F.drunkMad=0; F.gorgeRise=0;
  const groups=F.def.waves[F.wave-1].slice();
  if(F.omen==='swarm')groups.push(['skitter',8,.35,2.5,Math.floor(dice(SALT.swarm,F.wave)()*F.nRoots)]);
  for(const raw of groups){
    const g=scaledGroup(raw);
    const n=F.elite&&g.count>1?Math.round(g.count*1.25):g.count;
    for(let i=0;i<n;i++)F.queue.push({t:g.delay+i*g.intv,type:g.type,gate:Math.min(g.gate,F.nRoots-1)});
  }
  /* the Herald walks in the middle of its wave */
  const hd=run.draw&&run.draw.herald;
  if(hd&&hd.wave===F.wave-1){heraldMet(hd.type); const mid=F.queue.reduce((m,q)=>Math.max(m,q.t),0)/2; F.queue.push({t:mid,type:hd.type,gate:heraldGate(hd)}); F.heraldWave=true;}
  queueMouths();
  waterRise();
  spotRise();
  conjWitness();
  blubberToll();
  if(run.oil>0&&has('blackwick')){run.oil-=1; F.fx.push({k:'float',x:F.lx,y:F.ly-.65,txt:'−1 oil',col:PAL.wound,t:0,dur:1,size:.3}); if(run.oil<=0){run.oil=0; defeat();}}
  F.queue.sort((a,b)=>a.t-b.t);
  for(const t of F.towers)t.fresh=0;
  F.lamp.fresh=0;
  AUDIO.wave();
  const last=F.wave===F.def.waves.length;
  F.peakTier=madTier();
  banner('Wave '+F.wave+' of '+F.def.waves.length,'',sub||(last&&run.floor===FLOORS.length-1?'Something enormous stirs below':(last?'The last wave of this floor':'They are coming')));
  slipCheck();
  forceUI();
}
/* Slipping: a binding may break as a wave begins (35%). Claimed by the Many-Mouthed, from Whispers (20%), and half the time
   at Slipping or deeper */
function slipChance(){
  const tier=madTier();
  if(patTier('mouths')>=3)return tier>=2?.5:tier>=1?.2:0;
  return tier>=2?.35:0;
}
function slipCheck(){
  const ch=slipChance(); if(!ch)return;
  const hs=F.towers.filter(t=>t.kind==='horror');
  if(!hs.length||Math.random()>=ch)return;
  const t=pick(hs);
  if(t.townTether)run.tetherWatcher=false;
  removeTower(t);
  run.roster[t.type]=Math.max(0,(run.roster[t.type]||0)-1);
  const near=nearestPathPoint(t.x,t.y);
  addHorrorCorpse(near.gate,near.d,t.type);
  spawnFoe(t.type,near.gate,near.d,1.5);
  F.fx.push({k:'ring',x:t.x,y:t.y,r0:.1,r1:1.6,t:0,dur:.7,col:'169,124,226'});
  AUDIO.slip();
  setTimeout(()=>banner('A binding broke','mad','The '+HORRORS[t.type].n.replace('Bound ','')+' is loose on the path'),900);
}
