/* Expansion 5, step 1 (the Keeper's Ledger): trialsPassed and descentsWalked, the kinds ever passed and walked, and mastery,
   {kit: floors cleared} (mastLast: the run and floor last counted) */
function meta(){const m=store.get('ll-meta',null)||{}, ls=(v,T)=>Array.isArray(v)?[...new Set(v.filter(k=>typeof k==='string'&&T[k]))]:[], ms={};
  if(m.mastery&&typeof m.mastery==='object')for(const k in m.mastery)if(KITS[k]&&(m.mastery[k]|0)>0)ms[k]=m.mastery[k]|0;
  return {embers:m.embers||0,unlocked:m.unlocked||[],depth:m.depth||0,runs:m.runs||0,wins:m.wins||0,lastDepth:m.lastDepth||0,lastKit:m.lastKit||'lamplighter',deeds:m.deeds||0,
    trialsPassed:ls(m.trialsPassed,TRIALS),descentsWalked:ls(m.descentsWalked,DESCENTS),mastery:ms,mastLast:typeof m.mastLast==='string'?m.mastLast:''};}
/* the deeds' version: 2 is when the Occultist's deed got harder (binding three horrors was too easy, Criss). Every save stamps it */
const DEEDS_V=2;
function saveMeta(m){m.deeds=DEEDS_V; store.set('ll-meta',m);}
/* a save from before version 2 earned the Occultist the easy way, so it earns it again (only ever done once, never in dev mode) */
function deedsMigrate(){
  if(devOn)return;
  const m=meta(); if(m.deeds>=DEEDS_V||!m.unlocked.includes('kit_occultist'))return;
  m.unlocked=m.unlocked.filter(k=>k!=='kit_occultist'); if(m.lastKit==='occultist')m.lastKit='lamplighter'; saveMeta(m);
}
function unlockDeed(k){
  if(devOn)return;
  const K=KITS[k]; if(!K||!K.lock)return;
  const m=meta();
  if(m.unlocked.includes(K.lock))return;
  m.unlocked.push(K.lock);
  saveMeta(m);
  banner('Deed accomplished','relic',K.n+' is unlocked');
  AUDIO.buy();
  /* the tip waits for a quiet moment on a floor (coachPoll), like every other tip, and respects "No more tips" */
  if(run){run.deeds=run.deeds||[]; if(!run.deeds.includes(k))run.deeds.push(k);}
}
/* the Occultist's deed: break a wave with the dark already Slipping (checked as each wave breaks) */
function checkOccultistDeed(cleared){
  if(!cleared||!run||!F||devOn)return;
  if(boundMadTier()>=2)unlockDeed('occultist');
}
function kit(){return run&&run.kit;}
function depthLvl(){return (run&&run.depth)||0;}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(RNG()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a;}
/* a relic that needs a ward or rite is only offered to a run that has one (its kit's, or one bought, gifted or found).
   A relic with notKit is never offered to that kit: Dead Reckoning, whose curse falls on light, costs the Bellringer nothing,
   since she sees by her Toll (Criss, v18.5.2). A run that already carries it keeps it */
function relicFits(k){const R=RELICS[k], N=R.needs; if(R.notKit&&R.notKit.includes(kit()))return false; return !N||N.some(w=>run.wards.includes(w)||run.rites.includes(w));}
function relicPool(curses){
  const m=meta();
  return Object.keys(RELICS).filter(k=>!run.relics.includes(k)&&!resting(k)&&relicFits(k)&&(!RELICS[k].pack||m.unlocked.includes(RELICS[k].pack))&&(curses===undefined||!!RELICS[k].curse===curses));
}
function relicOpts(n){return unpawn(shuffle(relicPool(false))).slice(0,n);}
/* the Pawned Relic (Expansion 3, step 7): the one relic the Toothmonger holds this descent. It is never offered, and it is taken
   out of an offer only after the seeded roll (rule 11b), so the rest of the stair is what the seed made it. Off on a replayed
   stair and under a Trial, like every town gift */
function pawned(){return run&&!run.replay&&run.gift==='pawn'&&!(F&&F.trial)&&RELICS[run.pawn]&&!RELICS[run.pawn].curse?run.pawn:null;}
function unpawn(a){const p=pawned(); return p?a.filter(k=>k!==p):a;}
function relicOilMod(relics){
  if(!relics)return 0;
  let m=0;
  if(relics.includes('glass'))m-=6;
  if(relics.includes('hollow'))m-=4;
  return m;
}
function updateOilMax(){
  if(!run)return;
  if(run.baseOilMax==null){
    if(run.relicDeltas){
      const sum=Object.values(run.relicDeltas).reduce((a,b)=>a+b,0);
      run.baseOilMax=run.oilMax-sum;
      delete run.relicDeltas;
    }else{
      run.baseOilMax=run.oilMax-relicOilMod(run.relics);
    }
  }
  const mod=relicOilMod(run.relics);
  run.oilMax=Math.max(6,run.baseOilMax+mod);
  run.oil=Math.min(run.oil,run.oilMax);
}
/* Oil Reserve once raised the lamp's capacity by 4 (#89 took that away). A run saved with it keeps the 4 it had */
function reserveMigrate(){if(run.relics&&run.relics.includes('reserve')&&!run.spillV&&run.baseOilMax!=null)run.baseOilMax+=4; run.spillV=1;}
function addRelic(k){
  if(!k||run.relics.includes(k))return;
  codexSee('relics',k);
  if(run.relics.length===0)run.baseOilMax=run.oilMax;
  run.relics.push(k);
  updateOilMax();
  if(k==='reserve')addOil(RESERVE_OIL);
}
function removeRelic(k){
  if(!k||!run.relics.includes(k))return;
  if(run.baseOilMax==null){
    if(run.relicDeltas){
      const sum=Object.values(run.relicDeltas).reduce((a,b)=>a+b,0);
      run.baseOilMax=run.oilMax-sum;
      delete run.relicDeltas;
    }else{
      run.baseOilMax=run.oilMax-relicOilMod(run.relics);
    }
  }
  run.relics=run.relics.filter(x=>x!==k);
  updateOilMax();
  /* what a relic kept goes with it, or it would come back full if the relic were found again: Oil Reserve's spilled oil, the
     Leech Jar's count, the Ossuary Key's waves of collection (The Binding's pledge can take any of them) */
  if(k==='reserve')run.spill=0; else if(k==='leech')run.leech=0; else if(k==='key')run.keyLeft=0;
}
function addOil(n){spillIn(run.oil+n-run.oilMax); run.oil=Math.min(run.oilMax,run.oil+n);}
/* Oil Reserve: oil gained past the brim spills, to burn in a wave */
function spillIn(over){if(over>0&&has('reserve'))run.spill=Math.min(SPILL_MAX,(run.spill||0)+over);}
function loseOil(n){run.oil=Math.max(1,run.oil-n);}
function price(n){return Math.round(n*(run&&!run.replay&&run.gift==='ration'&&!(F&&F.trial)?1.1:1));}
function bindable(){return ['gnasher','watcher','wretch','shrieker'];}

/* patrons: offerings, Attention, and the water/bright spots it brings ---------------- */
function hasOff(k){return !!(run&&run.offs&&run.offs.includes(k));}
/* a black candle's one point is quiet on a floor under a Trial, like every town gift; Attention earned on the stair stays */
function attOf(p){const a=(run&&run.att&&run.att[p])||0; return a>0&&run.candle===p&&!run.replay&&F&&F.trial?a-1:a;}
function patTier(p){const a=attOf(p); return PATRONS[p]?PATRONS[p].tiers.filter(t=>a>=t.at).length:0;}
/* which patron reaches out: any of them, at even odds, every time (so one early gift never locks the run to one patron);
   if that one has nothing left to give, another. Returns {p, o} or null */
function patronOffer(){
  for(const p of shuffle(Object.keys(PATRONS))){const o=offerSet(p); if(o)return {p,o};}
  return null;
}
/* she, or it */
function patShe(p){return p==='mother'?'her':'it';}
/* three offerings, at most one of them the kit's own; null when the patron has nothing left to give */
/* patronBreak draws its offers with this held, so the Grimoire learns only the three that open (see patronBreak) */
let OFFER_HOLD=false;
function offerSet(p,forceConj){
  p=p||'mother';
  const ok=k=>{const O=OFFERINGS[k]; return O.p===p&&!O.pair&&!hasOff(k)&&(!O.kit||O.kit===kit())&&(!O.need||O.need());};
  const keys=Object.keys(OFFERINGS).filter(ok), gen=shuffle(keys.filter(k=>!OFFERINGS[k].kit)), own=shuffle(keys.filter(k=>OFFERINGS[k].kit));
  const out=[];
  if(own.length&&(RNG()<.5||gen.length<3))out.push(own[0]);
  for(const k of gen){if(out.length>=3)break; out.push(k);}
  if(!out.length)return null;
  shuffle(out);
  /* a conjunction takes the third card, never the kit's own, and is always shown last */
  const cj=conjFor(p,forceConj);
  if(cj){if(out.length<3)out.push(cj); else{let i=2; while(i>0&&OFFERINGS[out[i]].kit)i--; out.splice(i,1); out.push(cj);}}
  if(!OFFER_HOLD)out.forEach(k=>codexSee('offs',k));
  return out;
}
/* conjunctions: a patron reaching out may bring another who has also noticed you. Both must be at Noticed or Watched, not
   Claimed; a run takes one a pair and two in all. Returns an offering key or null */
function isConj(k){return !!(OFFERINGS[k]&&OFFERINGS[k].pair);}
function conjOk(q){const n=patTier(q); return n>=1&&n<3;}
function conjFor(p,force){
  if(!run||!conjOk(p))return null;
  const mine=(run.offs||[]).filter(isConj);
  if(mine.length>=CONJ_MAX)return null;
  const ks=Object.keys(OFFERINGS).filter(k=>{const O=OFFERINGS[k];
    if(!O.pair||!O.pair.includes(p)||hasOff(k)||!O.pair.every(conjOk))return false;
    return !mine.some(m=>OFFERINGS[m].pair.every(q=>O.pair.includes(q)));});
  if(!ks.length)return null;
  const k=pick(ks), w=OFFERINGS[k].pair.filter(q=>patTier(q)>=2).length;
  return force||RNG()<CONJ_CHANCE[w]?k:null;
}
/* the Caller pays: the one of the pair whose Attention lags (the first of the pair on a tie) takes +1. The other is the
   Witness: it takes nothing, but the next wave it makes itself felt (conjWitness, from startWave) */
function conjCaller(k){const [a,b]=OFFERINGS[k].pair; return attOf(b)<attOf(a)?b:a;}
function takeOffer(k){
  const O=OFFERINGS[k]; if(!O||hasOff(k))return;
  run.offs=(run.offs||[]).concat(k);
  if(k==='ebb'&&!run.rites.includes('ebb'))run.rites.push('ebb');
  if(k==='feed'&&!run.rites.includes('feed'))run.rites.push('feed');
  if(k==='phosphor'&&F)phosSpot();
  if(O.pair){const c=conjCaller(k); run.witness=O.pair[0]===c?O.pair[1]:O.pair[0]; addAtt(c,1);}
  else addAtt(O.p,1);
}
/* the Witness's next wave: her water rises a tile, the Sun opens another spot, or one more Gibberer climbs */
function conjWitness(){
  const w=run.witness; if(!w)return;
  run.witness=null;
  if(w==='mother')waterRise(true);
  else if(w==='sun')spotRise(true);
  else if(w==='mouths'){warmArt(['gibberer']); const mid=F.queue.reduce((m,q)=>Math.max(m,q.t),0)/2||4; F.queue.push({t:mid,type:'gibberer',gate:F.wave%F.nRoots});}
}
/* a threshold crossed mid-floor takes hold at once; one crossed at the landing waits for the floor below */
function addAtt(p,n){
  p=p||'mother';
  run.att=Object.assign({},run.att); const before=patTier(p);
  run.att[p]=(run.att[p]||0)+n;
  const now=patTier(p);
  if(now<=before)return;
  const T=PATRONS[p].tiers[now-1];
  if(F&&(F.phase==='build'||F.phase==='wave')){
    if(p==='mother'){
      if(before<1&&now>=1)floodSeed();
      if(now>=3)F.under=true;
    }else if(p==='sun'){
      if(before<1&&now>=1)spotSeed(); else spotSync();
    }else if(p==='mouths')warmArt(mouthTypes());
  }
  setTimeout(()=>{if(F&&(F.phase==='build'||F.phase==='wave'))banner(T.n,'rite',T.d.split('. ')[0].replace(/\.$/,''));},1100);
}
/* a patron's own pixel icon (art/ui/pt-*), where its sign, its offerings and its Grimoire page show it */
function patIc(p){return '<i class="ui-ic ui-ic-'+PATRONS[p].ic+'" aria-hidden="true"></i>';}
function offerNote(p){
  p=p||'mother';
  const a=attOf(p), T=PATRONS[p].tiers, n=patTier(p), nx=T[n], name=PATRONS[p].n;
  return (p==='mother'?'Her':'Its')+' Attention: <b>'+a+'</b>'+(n?' · '+T[n-1].n:'')+'. '+(nx?'At '+nx.at+', <b>'+nx.n+'</b>: '+nx.d:(p==='mother'?'She':'It')+' has claimed you.');
}
function offerChoice(k,fn){
  const O=OFFERINGS[k];
  if(O.pair){const c=conjCaller(k), w=O.pair.find(q=>q!==c);
    return {cls:'patron',ic:PATRONS[c].ic,ics:[PATRONS[w].ic],tag:'Conjunction · '+PATRONS[c].n.replace(/^The /,'')+' +1 · '+PATRONS[w].n.replace(/^The /,'')+' watches',title:O.n,sub:O.d,fn};}
  return {cls:'patron',ic:PATRONS[O.p].ic,tag:(O.kit?KITS[O.kit].n.replace(/^The /,'')+'’s own':'Offering')+' · Attention +1',title:O.n,sub:O.d,fn};
}
/* mid-floor, at about one break in seven (once a floor), a patron reaches out: three offerings, take one or refuse */
function patronBreak(force){
  if(!F||F.phase!=='build'||F.patronCalled)return;
  const quiet=(COACH.on&&COACH.kind==='walk')||tut().walk===''&&run.floor===0;
  /* a black candle's patron reaches out at the first break of floor 1, once (step 8). Its offer is drawn here, inside the same
     seeded stream and after the ordinary draws, so the stair's rolls are spent exactly as without the candle and the same stair
     with the same candle always offers the same three */
  const due=!!(run.candle&&!run.replay&&!run.candleSeen&&run.floor===0&&!F.trial&&!quiet&&PATRONS[run.candle]);
  OFFER_HOLD=true;
  let sd; try{sd=seeded(SALT.patronBreak,F.wave,()=>{
    let po=null;
    if(force||!(RNG()>=PATRON_BREAK||quiet))po=patronOffer();
    let co=null;
    if(due&&(!po||po.p!==run.candle)){const o=offerSet(run.candle); if(o)co={p:run.candle,o};}
    return {po,co};});}finally{OFFER_HOLD=false;}
  const pick=due&&sd.po&&sd.po.p===run.candle?Object.assign({candle:true},sd.po):due&&sd.co?Object.assign({candle:true},sd.co):sd.po;
  if(!pick)return;
  const p=pick.p, opts=pick.o;
  F.patronCalled=true;
  const myF=F; let tries=0;
  /* the candle is spent only when its offer opens: if the next wave is called first, or the delay runs out, it waits for the next break */
  const lapse=()=>{if(pick.candle&&F===myF)F.patronCalled=false;};
  const go=()=>{
    if(F!==myF||F.phase!=='build'){lapse(); return;}
    if(!$('#modal').hidden||COACH.on||F.intro||MAP_SYS.active||!$('#title').hidden){if(++tries<40)setTimeout(go,250); else lapse(); return;}
    if(pick.candle)run.candleSeen=true;
    opts.forEach(k=>codexSee('offs',k));
    openOffer(opts,p);
  };
  setTimeout(go,force?0:900);
}
function openOffer(opts,p){
  p=p||(opts[0]&&OFFERINGS[opts[0]]?OFFERINGS[opts[0]].p:'mother');
  paused=true;
  let done=false;
  const close=()=>{closeModal(); paused=false; forceUI();};
  const P=PATRONS[p];
  const body=p==='mouths'?'Mouths open in the dark beside the stair, and speak in your own voice. Something below them is offering. Take one gift, or refuse it.':p==='sun'?'A light opens over the stair where no light should be, the wrong colour, and holds still on you. Something in it is offering. Take one gift, or refuse it.':'The water at the edge of the path goes still, then leans toward the lamp. Something under it is offering. Take one gift, or refuse her.';
  showModal({kind:'patron',wide:true,title:P.n,
    body:body,
    note:offerNote(p),
    choices:opts.map(k=>offerChoice(k,()=>{if(done)return; done=true; takeOffer(k); close(); banner(OFFERINGS[k].n,'rite',P.n+' is watching'); checkpoint();})),
    actions:[{label:'Refuse '+patShe(p),fn:()=>{if(done)return; done=true; close();}}]});
}
/* her water: stretches of path, [path, from, to] in tiles along it. They live in the run, so a resumed floor or a
   turned board keeps the same water; the tiles are worked out again from them each time */
function floodSeed(){
  if(!F||!run)return;
  seeded(SALT.water,0,floodDraw);
  waterSync();
}
function floodDraw(){
  const str=[], used=new Set();
  for(let n=0;n<40&&str.length<FLOOD_N;n++){
    const g=Math.floor(RNG()*F.paths.length), P=F.paths[g], hi=Math.floor(P.len)-FLOOD_LEN-3;
    if(hi<2)continue;
    const d0=2+Math.floor(RNG()*(hi-1)), d1=d0+FLOOD_LEN-1, keys=[];
    for(let d=d0;d<=d1;d++){const p=posAt(P,d); keys.push(Math.floor(p[0])+','+Math.floor(p[1]));}
    if(keys.some(k=>used.has(k)))continue;
    keys.forEach(k=>used.add(k)); str.push([g,d0,d1]);
  }
  run.water={floor:run.floor,str};
}
function waterSync(){
  /* waterStr: which stretch each wet tile belongs to (Phosphor Tide and Brine-Choir work a stretch at a time) */
  F.water=new Map(); F.waterStr=new Map(); F.waterPts=[]; F.waterLines=[];
  const W=run&&run.water; if(!W||W.floor!==run.floor)return;
  for(let si=0;si<W.str.length;si++){const [g,d0,d1]=W.str[si], P=F.paths[g]; if(!P)continue;
    /* the channel it is drawn along: the path's centre line, and a lane either side of it */
    const c=[], l=[], r=[], a0=Math.max(0,d0-.1), a1=Math.min(P.len-.6,d1+.1);
    for(let d=a0;d<=a1+1e-6;d+=.25){const p=posAt(P,d), q=posAt(P,Math.min(P.len,d+.2)), o=posAt(P,Math.max(0,d-.2)), dx=q[0]-o[0], dy=q[1]-o[1], n=Math.hypot(dx,dy)||1;
      c.push(p[0],p[1]); l.push(p[0]-dy/n*.24,p[1]+dx/n*.24); r.push(p[0]+dy/n*.24,p[1]-dx/n*.24);}
    if(c.length>=4)F.waterLines.push({c,l,r,si,seed:g*7.3+d0*1.7,n:Math.max(1,Math.round((d1-d0+1)/2))});
    for(let d=d0;d<=d1;d++){
      const p=posAt(P,d), q=posAt(P,Math.min(P.len,d+.5)), c=Math.floor(p[0]), r=Math.floor(p[1]), key=c+','+r;
      if(F.water.has(key)||(c===F.lampC&&r===F.lampR))continue;
      F.water.set(key,[Math.sign(Math.round((q[0]-p[0])*2)),Math.sign(Math.round((q[1]-p[1])*2))]); F.waterStr.set(key,si);
      F.waterPts.push(c+.5,r+.5);
    }}
}
/* Watched: as each wave begins the flood creeps one tile further up the path, until FLOOD_MAX tiles stand in water.
   A stretch may only grow into a tile that is still dry. Two stretches can stand end to end, and growing one into the
   other's tile used to add nothing, so about one rise in 25 did nothing at all */
/* force: a conjunction's Witness or a Gorger (Gorger's Undertow) raises it whatever her tier */
function waterRise(force){
  if((!force&&patTier('mother')<2)||!run.water||run.water.floor!==run.floor||!run.water.str.length||F.water.size>=FLOOD_MAX)return;
  const dry=(P,d)=>{const p=posAt(P,d), c=Math.floor(p[0]), r=Math.floor(p[1]); return !F.water.has(c+','+r)&&!(c===F.lampC&&r===F.lampR);};
  /* a random stretch first, then the others; each tries its far end, then its near end */
  const first=pick(run.water.str), order=[first].concat(run.water.str.filter(x=>x!==first));
  let grew=false;
  for(const s of order){const P=F.paths[s[0]]; if(!P)continue;
    if(s[2]+1<=Math.floor(P.len)-3&&dry(P,s[2]+1)){s[2]++; grew=true; break;}
    if(s[1]>1&&dry(P,s[1]-1)){s[1]--; grew=true; break;}}
  if(!grew)return;
  const before=new Set(F.water.keys());
  waterSync();
  for(const k of F.water.keys())if(!before.has(k)){const [c,r]=k.split(',').map(Number); F.fx.push({k:'ring',x:c+.5,y:r+.5,r0:.1,r1:.7,t:0,dur:.8,col:'106,169,159'});
    /* Brine-Choir counts each tile the water gains on this floor; it lives with the water, so a resume keeps it */
    run.water.gain=(run.water.gain||0)+1;}
}
function waterAt(x,y){return !!(F.water&&F.water.size&&F.water.has(Math.floor(x)+','+Math.floor(y)));}
function inWater(e){return !e.def.fly&&!!(F.water&&F.water.size&&F.water.has(e.tile));}
function nearWater(x,y){const w=F.waterPts; if(!w)return false; for(let i=0;i<w.length;i+=2)if(dst(x,y,w[i],w[i+1])<=NEAR_WATER)return true; return false;}

/* the Wrong Sun's bright spots: tiles of the path, kept in the run as [path, tiles along it] like her water, so a resumed
   floor or a turned board keeps the same spots; buildGeometry() works the tiles out again each time */
function spotPick(used){
  for(let n=0;n<40;n++){
    const g=Math.floor(RNG()*F.paths.length), P=F.paths[g]; if(!P||P.len<6)continue;
    /* never the first two tiles (where they climb out) or the last three (the lamp's doorstep) */
    const d=2+Math.floor(RNG()*(Math.floor(P.len)-4)), p=posAt(P,d), c=Math.floor(p[0]), r=Math.floor(p[1]), key=c+','+r;
    if(used.has(key)||(c===F.lampC&&r===F.lampR))continue;
    return {g,d,key};
  }
  return null;
}
function spotSeed(){
  if(!F||!run)return;
  const tiles=[], used=new Set();
  seeded(SALT.spots,0,()=>{for(let i=0;i<SPOT_N;i++){const s=spotPick(used); if(!s)break; used.add(s.key); tiles.push([s.g,s.d]);}});
  run.spots={floor:run.floor,tiles};
  spotSync();
  phosSpot();
}
/* Phosphor Tide: one bright spot always burns in her water. Water and spots are drawn apart, and only about half of floors
   would bring them within reach of each other, so the first spot is moved onto a stretch of her water */
function phosSpot(){
  if(!hasOff('phosphor')||!run.spots||run.spots.floor!==run.floor||!run.water||run.water.floor!==run.floor||!run.water.str.length)return;
  for(const k of F.spots)if(F.water.has(k))return;
  const [g,d]=seeded(SALT.phos,0,()=>{const s=pick(run.water.str); return [s[0],s[1]+Math.floor(RNG()*(s[2]-s[1]+1))];});
  if(run.spots.tiles.length)run.spots.tiles[0]=[g,d]; else run.spots.tiles.push([g,d]);
  spotSync();
}
function spotSync(){
  if(!F)return;
  F.spots=new Set(); F.spotPts=[];
  const S=run&&run.spots; if(!S||S.floor!==run.floor)return;
  for(const [g,d] of S.tiles){
    const P=F.paths[g]; if(!P)continue;
    const p=posAt(P,d), c=Math.floor(p[0]), r=Math.floor(p[1]), key=c+','+r;
    if(F.spots.has(key)||(c===F.lampC&&r===F.lampR))continue;
    F.spots.add(key); F.spotPts.push(c+.5,r+.5);
  }
}
/* Watched: another spot opens as each wave begins, up to SPOT_MAX */
function spotRise(force){
  if((!force&&patTier('sun')<2)||!run.spots||run.spots.floor!==run.floor||!F.spots||F.spots.size>=SPOT_MAX)return;
  const s=spotPick(F.spots); if(!s)return;
  run.spots.tiles.push([s.g,s.d]);
  spotSync();
  const [c,r]=s.key.split(',').map(Number);
  F.fx.push({k:'ring',x:c+.5,y:r+.5,r0:.1,r1:.8,t:0,dur:.8,col:'190,150,255'});
}
/* a Stalker that has seen the lamp: it runs faster for a while, and a ring says so the moment it first sees */
function sighted(e){if(!(e.sightT>0))F.fx.push({k:'ring',x:e.x,y:e.y,r0:.1,r1:.55,t:0,dur:.35,col:'190,150,255'}); e.sightT=SIGHT_T;}
function inSpot(e){return !!(F.spots&&F.spots.size&&!e.def.fly&&F.spots.has(e.tile));}
/* within reach of a spot's glare (a tile and a half): what a ward or a Corpse Candle beside the path stands in */
function nearSpot(x,y){const s=F.spotPts; if(!s||!s.length)return false; for(let i=0;i<s.length;i+=2)if(dst(x,y,s[i],s[i+1])<=SPOT_GLARE)return true; return false;}
/* how much longer a ward waits between shots: Claimed, in the glare; or Alien Spectrum, in a candle's light (never both);
   then a Gibberer's chatter nearby, and Open Your Ears from Whispers, on top */
/* Tallow of Saints: a ward in the outermost tile of the lamp's own light. Dead Reckoning: a ward outside it */
/* the salt under a tile: a circle there, or (Salt Flats) the bridge between two circles, which wears the nearer one */
function saltAt(key){
  const s=F.salt.get(key); if(s&&!s.dead&&!s.dark)return s;
  if(F.bridge){const b=F.bridge.get(key); if(b&&!b.dead&&!b.dark)return b;}
  return null;
}
function bridgeSync(){
  F.bridgeT=.25;
  if(!has('saltflats')){F.bridge=null; F.bridgePairs=null; return;}
  const ss=[], m=new Map(), pairs=[];
  for(const t of F.towers)if(t.kind==='ward'&&t.type==='salt'&&!t.dead&&!t.dark)ss.push(t);
  for(let i=0;i<ss.length;i++)for(let j=i+1;j<ss.length;j++){
    const a=ss[i], b=ss[j], d=dst(a.x,a.y,b.x,b.y); if(d>BRIDGE_R)continue;
    pairs.push([a,b]);
    const n=Math.ceil(d/.2);
    for(let k=1;k<n;k++){const x=a.x+(b.x-a.x)*k/n, y=a.y+(b.y-a.y)*k/n, c=Math.floor(x), r=Math.floor(y), key=c+','+r;
      if(!F.pathTiles.has(key)||F.salt.has(key)||m.has(key))continue;
      m.set(key,dst(c+.5,r+.5,a.x,a.y)<=dst(c+.5,r+.5,b.x,b.y)?a:b);}
  }
  F.bridge=m; F.bridgePairs=pairs;
}
function onRim(t){const d=dst(t.x,t.y,F.lx,F.ly), R=lampRadius(); return d<=R&&d>R-TALLOW_RIM;}
function reckoned(t){return has('witchsalt')&&dst(t.x,t.y,F.lx,F.ly)>lampRadius();}
/* what a ward's blow is worth beyond its own stats: a beacon's light, Thunder Marrow's thunder, Dead Reckoning */
function wardMul(t){return beaconAt(t.x,t.y)*(t.marrowT>F.time?MARROW_DMG:1)*(reckoned(t)?RECKON_DMG:1);}
function sunCd(t){
  let m=1;
  if(patTier('sun')>=3&&nearSpot(t.x,t.y))m=SUN_SLOW;
  else if(hasOff('aliencandle'))for(const c of F.cands)if(c!==t&&dst(t.x,t.y,c.x,c.y)<=c.st.light){m=SPEC_SLOW; break;}
  if(F.gibs&&F.gibs.length)for(const g of F.gibs)if(!g.dead&&dst(t.x,t.y,g.x,g.y)<=GIB_R){m*=GIB_SLOW; break;}
  if(hasOff('openears')&&madTier()>=1)m*=EARS_FAST;
  /* Tallow of Saints blesses the lamp's edge; Sealing Wax slows what it seals */
  if(has('tallow')&&onRim(t))m*=TALLOW_CD;
  if(t.sealed&&has('wax'))m*=WAX_CD;
  return m;
}

