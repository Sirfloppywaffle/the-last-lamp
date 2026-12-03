/* ---------------- the landing: gift, then the fork, then whatever is behind the door ---------------- */
function draftOptions(n,elite){
  n=n||3;
  const pool=[];
  Object.keys(WARDS).forEach(w=>{if(learnable(w))pool.push({kind:'ward',key:w});});
  if(run.rites.length<4)Object.keys(RITES).forEach(k=>{if(!run.rites.includes(k)&&!RITES[k].fork&&!RITES[k].patron&&!RITES[k].kit)pool.push({kind:'rite',key:k});});
  relicPool(false).forEach(k=>pool.push({kind:'relic',key:k}));
  pool.push({kind:'bind',key:pick(bindable())});
  shuffle(pool);
  /* the Pawned Relic (a town gift) is taken out after the roll, so everything else on this stair stays where its seed put it */
  const pw=pawned(); if(pw)for(let i=pool.length-1;i>=0;i--)if(pool[i].kind==='relic'&&pool[i].key===pw)pool.splice(i,1);
  let out=pool.slice(0,n);
  if(elite){/* an elite floor's gift leans toward relics */
    const rel=pool.filter(o=>o.kind==='relic').slice(0,2), rest=pool.filter(o=>o.kind!=='relic');
    out=rel.concat(rest).slice(0,n);
  }else if(out.length>1&&out.every(o=>o.kind==='relic')){const alt=pool.find(o=>o.kind!=='relic'); if(alt)out[out.length-1]=alt;}
  return out;
}
function openDraft(salvage,healed){
  if(!F||F.phase!=='cleared')return;
  paused=true;
  F.phase='draft';
  const n=3+(F.omen==='starved'?1:0)+(has('hollow')?1:0)+(F.elite?1:0);
  F.draft={step:'gift',salvage,healed,opts:seeded(SALT.gift,0,()=>draftOptions(n,F.elite)),relics:(F.elite?1:0)+(F.omen==='hungering'?1:0)+(F.trial?1:0)};
  /* half the time the gift is a patron's offering instead; a quarter, if she already reached out on this floor */
  seeded(SALT.giftPatron,0,()=>{if(RNG()<(F.patronCalled?.25:.5)){const po=patronOffer(); F.draft.patron=po&&po.o;}});
  showLanding();
}
function showLanding(){F.blocking=landingModal(); checkpoint(); showModal(F.blocking); forceUI();}
function applyGift(o){
  if(o.kind==='ward'){if(!run.wards.includes(o.key))run.wards.push(o.key);}
  else if(o.kind==='rite'){if(!run.rites.includes(o.key))run.rites.push(o.key);}
  else if(o.kind==='relic')addRelic(o.key);
  else{run.roster[o.key]=(run.roster[o.key]||0)+1; run.bound++; checkOccultistDeed();}
}
function giftChoice(o,fn){
  if(o.kind==='ward')return {cls:'',ic:'ward',tag:'New ward',title:wdef(o.key).n,sub:wdef(o.key).d,fn};
  if(o.kind==='rite')return {cls:'',ic:'rite',tag:'New rite',title:RITES[o.key].n,sub:RITES[o.key].d,fn};
  if(o.kind==='relic')return relicChoice(o.key,fn);
  return {cls:'bind',ic:'binding',tag:gridKit()?'Specimen':'Binding',title:gridKit()?'A specimen jar':'A soul in a jar',sub:'Gain a '+HORRORS[o.key].n+' without catching it. '+HORRORS[o.key].d,fn};
}
function relicChoice(k,fn,tagExtra){const R=RELICS[k]; return {cls:R.curse?'curse':'relic',ic:'relic',tag:(R.curse?'Cursed relic':'Relic')+(tagExtra||''),title:R.n,sub:R.d,fn};}
/* each choice only counts once, even if tapped twice while the next screen loads */
function step(expect,fn){return ()=>{if(!F||!F.draft||F.draft.done)return; const d=F.draft; if((d.pick?'pick':d.step)!==expect)return; try{fn(d);}catch(err){reportError(err);}};}
/* the cage is hung after the descent doors are rolled and before the Binding's gate, which reads your essence: so where a seed
   puts a cage depends only on the seed and on who is still caged, never on what you hold */
function toFork(d){d.step='fork'; d.doors=seeded(SALT.doors,0,makeDoors); seeded(SALT.descent,0,()=>descentDoor(d.doors)); seeded(SALT.cage,0,()=>cageDoor(d.doors)); descentGate(d); showLanding();}
function afterGift(d){if(d.relics>0){d.step='relic'; d.ropts=seeded(SALT.relics,d.relics,()=>relicOpts(3)); if(!d.ropts.length){d.relics=0; toFork(d); return;} showLanding();} else toFork(d);}
function makeDoors(){
  const n=has('compass')?4:3;
  const w={merchant:3,event:3,shrine:2,rest:run.oil<run.oilMax*.6?3:2,reliquary:2,deep:2,bones:2};
  const pool=Object.keys(w), out=[];
  while(out.length<n&&pool.length){
    let tot=0; for(const k of pool)tot+=w[k];
    let r=RNG()*tot, ix=0;
    for(;ix<pool.length;ix++){r-=w[pool[ix]]; if(r<=0)break;}
    out.push(pool.splice(Math.min(ix,pool.length-1),1)[0]);
  }
  const doors=out.map(room=>({room,omen:(depthLvl()>=2||RNG()<.5)?pick(Object.keys(OMENS)):null}));
  /* a Trial on one door (never the Deep Stair's: an elite floor under a Trial is two cruelties behind one choice) */
  const tk=Object.keys(TRIALS).filter(k=>TRIALS[k].fits(kit())), open=doors.filter(d=>d.room!=='deep');
  if(TRIAL_FLOORS.includes(run.floor+1)&&tk.length&&open.length){const d=pick(open); d.trial=pick(tk);
    /* the Long Night already dims the lamp and the candles: no Moonless or Thick Dark on top of it */
    if(d.trial==='night'&&(d.omen==='moonless'||d.omen==='thickdark'))d.omen=pick(Object.keys(OMENS).filter(k=>k!=='moonless'&&k!=='thickdark'));}
  return doors;
}
function makeRoom(type){
  if(type==='merchant')return {type,stock:seeded(SALT.merchant,0,makeStock)};
  if(type==='shrine')return {type,pacts:seeded(SALT.shrine,0,()=>shuffle(Object.keys(PACTS)).slice(0,3))};
  if(type==='event'){
    const m=meta(), seen=run.seenEvents||(run.seenEvents=[]);
    let pool=Object.keys(EVENTS).filter(k=>(!EVENTS[k].pack||m.unlocked.includes(EVENTS[k].pack))&&!seen.includes(k));
    if(!pool.length)pool=Object.keys(EVENTS).filter(k=>!EVENTS[k].pack||m.unlocked.includes(EVENTS[k].pack));
    const ev=seeded(SALT.event,0,()=>pick(pool)); seen.push(ev);
    return {type,ev,res:null};
  }
  if(type==='reliquary')return {type,opts:seeded(SALT.reliquary,0,()=>draftOptions(3,false))};
  if(type==='bones')return {type,stake:Math.min(run.ess,40+run.floor*20),you:[[],[],[]],them:[[],[],[]],die:0,started:false,done:null,res:''};
  if(type==='cage')return {type,who:cagePool()[0]||'croupier',res:null};
  return {type};
}
