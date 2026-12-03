/* ---------------- state ---------------- */
let run=null, F=null, lastSave=store.get(SAVEKEY,null);
let sel=null, selTower=null, mode=null, paused=true, speed=1, uid=0, pauseOpen=false, fsNote='';

function has(k){return run.relics.includes(k);}
function tiers(){const b=(stillNow()?STILL_MAD:0)-(F&&F.omen==='whispering'?3:0)-(run.madPen||0)-(has('eyes')?2:0); return [Math.max(2,6+b),Math.max(3,10+b),Math.max(4,14+b)];}
function horrorMad(type){if(has('choirwalls'))return 0; return HORRORS[type].mad;}
/* Choir in the Walls: a sung horror leaving the board leaves your roster too. Once only: the flag is cleared. Returns its name */
function wallsTake(t){if(!t||t.kind!=='horror'||!t.sung)return null; t.sung=false; if(t.townTether)run.tetherWatcher=false; run.roster[t.type]=Math.max(0,(run.roster[t.type]||0)-1); return HORRORS[t.type].n.replace('Bound ','');}
/* Quiet Mind: still, after STILL_T seconds of a wave with nothing built, upgraded or cast */
function stillNow(){return !!(F&&F.still&&has('quiet'));}
/* Sealing Wax: each sealed ward lowers the madness of your horrors by 1 (never below none) */
function waxN(){if(!F||!has('wax'))return 0; let n=0; for(const t of F.towers)if(t.sealed&&!t.dead)n++; return n;}
/* the Occultist's madness feeds its horrors */
/* the Occultist is fed by the madness of horrors he paid for, never by dread or a free horror (boundMadTier) */
function horrorBoost(){return kit()==='occultist'?1+HORROR_TIER*boundMadTier():1;}
/* everything that pushes you through the tiers: your horrors' madness and the Many-Mouthed's dread */
function madness(){if(!F)return 0; return Math.max(0,horrorMadness(false)-waxN())+dread();}
function madTier(){return tierOf(madness());}
function wardCost(type){if(run&&!run.replay&&run.gift==='dip'&&!(F&&F.trial)&&run.floor===0&&type==='candle'&&!run.dipUsed)return 0; if(type==='candle'&&kit()==='occultist')return 0; return stillCost(WARDS[type].cost*(reckonLight(type)?RECKON_COST:1));}
/* Dead Reckoning's price falls on the light that reaches out past the lamp: every light you build costs double */
function reckonLight(type){return !!run&&has('witchsalt')&&(TRIAL_SPARE.includes(type)||type==='mirror');}
/* the Occultist's Corpse Candles are free, so instead they shine less far past the lamp's own light */
function reckonDim(t){return !!F&&has('witchsalt')&&corpseKit()&&dst(t.x,t.y,F.lx,F.ly)>lampRadius();}
/* Quiet Mind: while you are still, the next ward or upgrade costs less */
function stillCost(c){return stillNow()?Math.round(c*STILL_DISC):c;}
function refillCost(){return 10;}
function avail(type){let n=(run.roster[type]||0)-F.towers.filter(t=>t.kind==='horror'&&t.type===type).length; if(run&&!run.replay&&run.gift==='tether'&&F&&F.trial&&type==='watcher'&&run.tetherWatcher)n=Math.max(0,n-1); return n;}

/* ---------------- stats from branches ---------------- */
const m2=n=>Math.min(n||0,2);
/* Alien Ash: an Occultist's Corpse Candle within reach of a bright spot's glare */
function ashLit(t){return corpseKit()&&hasOff('sun_corpse')&&!!F&&nearSpot(t.x,t.y);}
function wstat(t){
  const b=t.br||{};
  if(t.type==='harpoon')return {range:2.6+.4*m2(b.sight),dmg:(10+(b.strength>=1?6:0)+(b.strength>=2?8:0))*spearMul(b),spear:kit()==='occultist',soul:b.dread>=3,
    tether:kit()==='whaler',tMax:b.line>=1?.55:TETHER_MAX,clap:kit()==='bellringer'?{hear:CLAP_HEAR+(b.ring>=1?1:0),knock:CLAP_KNOCK+(b.ring>=2?.25:0),peal:b.ring>=3}:null,rod:kit()==='galvanist',rodT:ROD_T+(b.charge>=1?2:0),rodMax:ROD_MAX+(b.charge>=2?1:0),thunder:b.charge>=3,leash:b.line>=2?2:1,haul:b.line>=3,rate:1.1*Math.pow(1.25,m2(b.speed)),twin:b.speed>=3,pierce:b.strength>=3,deep:b.sight>=3,flare:kit()==='lamplighter',flareR:GLINT_R+(b.flare>=1?.5:0),flareT:GLINT_T+(b.flare>=2?1:0),star:b.flare>=3};
  if(t.type==='candle')return {arc:kit()==='galvanist',flare:ARC_DMG+4*m2(b.spark),steady:b.spark>=3,light:(2.3+(ashLit(t)?1:0)+.5*m2(b.glow)+(kit()==='whaler'?BLUBBER_LIGHT:0)+(kit()==='galvanist'?ARC_LIGHT:0)-(F&&F.omen==='thickdark'?.5:0))*(trialOn('night')?NIGHT_DIM:1)*(reckonDim(t)?RECKON_CORPSE:1),slow:[.2,.3,.4][m2(b.wax)],burn:[0,3,6][m2(b.ember)]+(ashLit(t)?ASH_BURN:0),alien:hasOff('aliencandle'),beacon:b.glow>=3,snare:b.wax>=3,pyre:b.ember>=3,thread:b.signal>=3,reek:b.reek>=2?4:b.reek>=1?2:0,lure:b.reek>=3};
  if(t.type==='chime')return {range:1.8+.25*m2(b.res),dmg:14+(b.marrow>=1?6:0)+(b.marrow>=2?8:0),stun:.6+.3*m2(b.toll),period:2,twice:b.res>=3,knell:b.toll>=3,shatter:b.marrow>=3};
  if(t.type==='censer')return {range:3.2,dmg:16,rate:.45*Math.pow(1.25,m2(b.swing)),splash:1+.25*m2(b.spread),volley:b.swing>=3,cluster:b.spread>=3,
    pool:b.pitch>=3?{dps:10,dur:4,r:1.4}:b.pitch>=1?{dps:b.pitch>=2?7:4,dur:b.pitch>=2?2.5:2,r:1}:null};
  if(t.type==='trap')return {dmg:60+(b.barbs>=1?20:0)+(b.barbs>=2?25:0),hold:1+.5*m2(b.chain),reset:3*Math.pow(.75,m2(b.spring)),bleed:b.barbs>=3,twin:b.spring>=3,drag:b.chain>=3};
  if(t.type==='fork')return {hum:(FORK_HUM+.5*m2(b.pitch))*(trialOn('night')?NIGHT_DIM:1),reach:FORK_REACH+(b.pitch>=3?2:0),ring:FORK_RING+.5*m2(b.overtone),hearPlus:[0,.5,1][m2(b.sustain)],drone:b.sustain>=3,overtone:b.overtone>=3};
  if(t.type==='tocsin')return {dmg:TOCSIN_DMG+(b.powder>=1?15:0)+(b.powder>=2?20:0),r:TOCSIN_R+(b.powder>=3?.6:0),reload:TOCSIN_RELOAD*Math.pow(.8,m2(b.breech)),ammo:b.breech>=3?2:1,hear:b.clang>=1?2:0,stagger:b.clang>=2,cracks:b.clang>=3?2:1};
  if(t.type==='bellwire')return {echo:WIRE_ECHO+.5*m2(b.chord),ring:WIRE_RING-.5*m2(b.rope),hear:WIRE_HEAR+m2(b.linger),carillon:b.chord>=3,tarred:b.rope>=3,marked:b.linger>=3};
  if(t.type==='trypot')return {range:POT_R,every:POT_MEASURE,max:POT_MAX};
  if(t.type==='grasp')return {hold:GRASP_HOLD,grips:GRASP_GRIPS};
  if(t.type==='pylon')return {dmg:WIRE_DMG+(b.volt>=1?6:0)+(b.volt>=2?8:0),stun:WIRE_STUN*(b.volt>=3?2:1),link:PYLON_LINK+.5*m2(b.span),links:PYLON_LINKS+(b.span>=3?2:0),recharge:WIRE_RECHARGE*Math.pow(.8,m2(b.cap))*dynamoMul(),insulated:b.cap>=3};
  if(t.type==='risen')return {dmg:RISEN_DMG*(t.bones?t.bones.length:1)*horrorBoost(),range:RISEN_RANGE,rate:RISEN_RATE};
  if(t.type==='tithe')return {range:2+.5*m2(b.reach),per:2+(b.greed>=1?2:0)+(b.greed>=2?3:0),tithe:b.greed>=3?18:6,oilEvery:b.blood>=3?8:b.blood>=2?14:b.blood>=1?20:0,slow:b.reach>=3?.2:0};
  if(t.type==='effigy')return {range:2.3,mul:[1.4,1.55,1.7][m2(b.malice)],bleed:[0,4,8][m2(b.pins)],slow:[0,.12,.24][m2(b.wither)],doom:b.malice>=3,voodoo:b.pins>=3,unmask:b.wither>=3};
  if(t.type==='coil')return {range:2.4,dmg:14+(b.cap>=1?6:0)+(b.cap>=2?8:0),rate:(1/1.5)*Math.pow(1.25,m2(b.freq)),jumps:2+m2(b.cond),falloff:b.cond>=2?1:.8,leap:b.cond>=3?2.6:1.6,storm:b.cond>=3,over:b.cap>=3,field:b.freq>=3?5:0};
  if(t.type==='lance')return {range:3.6+.6*m2(b.spy),dmg:60+(b.powder>=1?25:0)+(b.powder>=2?35:0),rate:(1/3)*Math.pow(1.25,m2(b.breech)),flense:b.powder>=3,pin:b.breech>=3,deep:b.spy>=3};
  return {slow:.5};
}
function dynamoMul(){const b=F&&F.lamp&&F.lamp.br||{}; return Math.pow(.8,m2(b.dynamo));}
function lstat(){
  const b=F.lamp.br;
  return {peal:b.peal>=2?PEAL_T-.5:b.peal>=1?PEAL_T:0,cathedral:b.peal>=3,staticBurst:b.dynamo>=3,wickR:.5*m2(b.wick)+(b.wick>=3?.5:0),sun:b.wick>=3,well:b.reservoir>=3,
    fire:b.fire>=3?{dps:16,r:2.2}:b.fire>=1?{dps:b.fire>=2?10:6,r:1.5}:null};
}
/* a Bone Spear hits harder with every tier of madness; its Dread branch adds more per tier */
function spearMul(b){return kit()==='occultist'?1+(SPEAR_TIER+DREAD_TIER*m2(b.dread))*(F?boundMadTier():0):1;}
function branchState(o,bi){
  const tree=treeOf(o.type), B=tree[bi], lvl=o.br[B.k]||0;
  if(lvl>=3)return {max:true};
  if(trialOn('unbranched'))return {lock:'Unbranched'};
  const active=tree.filter(b=>(o.br[b.k]||0)>0).length;
  if(lvl===0&&active>=2)return {lock:'Two branches already chosen'};
  if(lvl===2&&tree.some(b=>b.k!==B.k&&(o.br[b.k]||0)>=3))return {lock:'Another branch holds the capstone'};
  return {cost:stillCost(B.t[lvl][0]),desc:B.t[lvl][1],cap:lvl===2};
}
function newBranches(type){const o={}; (treeOf(type)||[]).forEach(b=>o[b.k]=0); return o;}

/* ---------------- orientation ---------------- */
function setDims(o){ORIENT=o; if(o==='land'){COLS=14; ROWS=12;}else{COLS=12; ROWS=14;}}
const flipPt=p=>ORIENT==='land'?[p[1],p[0]]:[p[0],p[1]];
function stageSize(){const st=$('#stage'); return {W:st.clientWidth,H:st.clientHeight};}
function bestOrient(){
  const {W,H}=stageSize();
  if(W<40||H<40)return ORIENT;
  const tl=Math.min(W/14,H/12), tp=Math.min(W/12,H/14);
  if(Math.abs(tl-tp)<.6)return ORIENT;
  return tl>tp?'land':'port';
}
function swapXY(o){const x=o.x; o.x=o.y; o.y=x;}
function buildGeometry(){
  const def=F.def, L=flipPt(def.lamp);
  F.lampC=L[0]; F.lampR=L[1]; F.lx=L[0]+.5; F.ly=L[1]+.5;
  F.lamp.x=F.lx; F.lamp.y=F.ly;
  const flipped=def.paths.map(pts=>pts.map(flipPt));
  F.paths=flipped.map(buildPath);
  F.nRoots=F.paths.length;
  F.forks=[];
  /* each branch is a whole path: the root up to the fork, the detour, then the root again.
     The prefix is identical, so a creature can switch e.gate at the fork and keep its e.d. */
  for(const fd of def.forks||[]){
    const root=flipped[fd.gate], from=flipPt(fd.from), to=flipPt(fd.to), via=fd.via.map(flipPt);
    const i=segIndex(root,from), j=segIndex(root,to);
    const pts=dedupe(root.slice(0,i+1).concat([from],via,[to],root.slice(j+1)));
    flipped.push(pts);
    const P=buildPath(pts), M=F.paths[fd.gate], d=distAlong(root,from);
    F.paths.push(P);
    const ends=[distAlong(root,to),distAlong(pts,to)], opts=[fd.gate,F.paths.length-1];
    const fk={c:from[0],r:from[1],x:from[0]+.5,y:from[1]+.5,d,opts,dirs:[],samples:[]};
    opts.forEach((pi,k)=>{
      const Q=F.paths[pi], a=posAt(Q,d+.6), s=[];
      fk.dirs.push([Math.sign(Math.round(a[0]-fk.x)),Math.sign(Math.round(a[1]-fk.y))]);
      for(let dd=d+.5;dd<ends[k]-.25;dd+=.5){const q=posAt(Q,dd); s.push(q[0],q[1]);}
      fk.samples.push(s);
    });
    F.forks.push(fk);
  }
  F.pathTiles=new Set();
  flipped.forEach(pts=>{
    for(let i=0;i<pts.length-1;i++){
      const a=pts[i], b=pts[i+1], dx=Math.sign(b[0]-a[0]), dy=Math.sign(b[1]-a[1]);
      let c=a[0], r=a[1];
      F.pathTiles.add(c+','+r);
      while(c!==b[0]||r!==b[1]){c+=dx; r+=dy; F.pathTiles.add(c+','+r);}
    }
  });
  waterSync();
  spotSync();
  corpseSync();
  hallowSync();
}
function setOrient(o){
  if(o===ORIENT)return;
  setDims(o);
  if(!F)return;
  buildGeometry();
  F.salt=new Map();
  for(const t of F.towers){
    const c=t.c; t.c=t.r; t.r=c; swapXY(t); t.ang=Math.PI/2-(t.ang||0); if(t.rot!=null)t.rot=Math.PI/2-t.rot;
    if(t.kind==='ward'&&t.type==='salt')F.salt.set(t.c+','+t.r,t);
  }
  for(const e of F.foes){const p=posAt(F.paths[e.gate],e.d); e.x=p[0]; e.y=p[1]; e.tile=Math.floor(e.x)+','+Math.floor(e.y);}
  for(const s of F.souls)swapXY(s);
  for(const r of F.rods)swapXY(r);
  for(const p of F.pools)swapXY(p);
  for(const f of F.fx){swapXY(f); if(f.tx!=null){const a=f.tx; f.tx=f.ty; f.ty=a;}}
  F.shots=[];
  F.L=lightsNow();
}

/* ---------------- paths ---------------- */
function segIndex(pts,q){
  for(let i=0;i<pts.length-1;i++){const a=pts[i], b=pts[i+1];
    if(Math.min(a[0],b[0])<=q[0]&&q[0]<=Math.max(a[0],b[0])&&Math.min(a[1],b[1])<=q[1]&&q[1]<=Math.max(a[1],b[1]))return i;}
  throw new Error('fork point '+q+' is not on its path');
}
function distAlong(pts,q){
  let s=0;
  for(let i=0;i<pts.length-1;i++){const a=pts[i], b=pts[i+1];
    if(Math.min(a[0],b[0])<=q[0]&&q[0]<=Math.max(a[0],b[0])&&Math.min(a[1],b[1])<=q[1]&&q[1]<=Math.max(a[1],b[1]))return s+Math.abs(q[0]-a[0])+Math.abs(q[1]-a[1]);
    s+=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);}
  return s;
}
function dedupe(pts){return pts.filter((p,i)=>!i||p[0]!==pts[i-1][0]||p[1]!==pts[i-1][1]);}
/* how much of a branch your own light covers (the lamp's light never counts, so an untouched floor plays as before) */
function castLight(fk,k,lamp){
  const s=fk.samples[k]; let n=0;
  for(let i=0;i<s.length;i+=2){for(const L of F.L){if(!L.temp&&(lamp||!L.lamp)&&dst(s[i],s[i+1],L.x,L.y)<=L.r){n++; break;}}}
  return n;
}
function lureOn(fk,k){
  const sm=fk.samples[k];
  for(const c of F.cands){if(!c.st.lure)continue; for(let i=0;i<sm.length;i+=2)if(dst(sm[i],sm[i+1],c.x,c.y)<=c.st.light)return true;}
  return false;
}
function weirAt(fk){const t=towerAt(fk.c,fk.r); return t&&t.type==='weir'&&!t.dead&&!t.dark&&!t.smashed?t:null;}
/* which way a creature goes at a fork: the weir, then its instinct, then the dark. Ties take the main way (0). */
function forkPick(fk,e){
  const w=weirAt(fk);
  if(w&&!(e&&(e.def.fly||e.def.boss))){
    /* smashed now, cleared after the creature loop (update) so no tower is removed mid-iteration */
    if(e&&e.def.heavy){w.smashed=true; F.fx.push({k:'ring',x:w.x,y:w.y,r0:.1,r1:.9,t:0,dur:.5,col:'139,146,148'}); F.shake=Math.max(F.shake,.25); hint('A Behemoth smashes the weir.'); return 0;}
    return w.open||0;
  }
  /* the wisp outranks every instinct, but not a shut gate, and not a boss */
  if(F.wisp&&F.forks[F.wisp.fi]===fk&&!(e&&e.def.boss))return F.wisp.k;
  /* Lure: the reek of a Blubber Lamp's capstone draws everything but a boss down the way it lights */
  if(!(e&&e.def.boss)&&F.cands.length)for(let k=0;k<fk.opts.length;k++)if(lureOn(fk,k))return k;
  if(e){
    if(e.def.boss||e.type==='gnasher')return 0;
    if(e.forkPref!=null)return e.forkPref%fk.opts.length;
  }
  if(F.flareT>0)return 0;
  /* Shades and Stalkers hunt your light; everything else shies from it */
  const toward=!!(e&&e.def.veiled);
  let best=0, bv=castLight(fk,0);
  for(let k=1;k<fk.opts.length;k++){const v=castLight(fk,k); if(toward?v>bv:v<bv){bv=v; best=k;}}
  return best;
}
function buildPath(pts){
  const segs=[]; let len=0;
  for(let i=0;i<pts.length-1;i++){
    const a=pts[i], b=pts[i+1], l=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);
    segs.push({ax:a[0]+.5,ay:a[1]+.5,bx:b[0]+.5,by:b[1]+.5,l,s:len}); len+=l;
  }
  return {segs,len,start:[pts[0][0]+.5,pts[0][1]+.5]};
}
function posAt(p,d){
  d=clamp(d,0,p.len);
  for(const s of p.segs){
    if(d<=s.s+s.l){const t=s.l?(d-s.s)/s.l:0; return [s.ax+(s.bx-s.ax)*t, s.ay+(s.by-s.ay)*t];}
  }
  const s=p.segs[p.segs.length-1]; return [s.bx,s.by];
}
function nearestPathPoint(x,y){
  let best={gate:0,d:0,dd:1e9};
  F.paths.forEach((p,gi)=>{for(let d=0;d<=p.len;d+=.25){const q=posAt(p,d), dd=dst(x,y,q[0],q[1]); if(dd<best.dd)best={gate:gi,d,dd};}});
  return best;
}

/* ---------------- light ---------------- */
function lampBase(){
  let r=3.7+lstat().wickR-(has('witchsalt')?RECKON_LAMP:0)+(has('blackwick')?1.2:0)+(run.lampBonus||0)-(F&&F.omen==='moonless'?1:0)-(trialOn('night')?NIGHT_LAMP:0)-(hasOff('first_bite')?BITE_LAMP:0)+sconceGlow();
  if(run&&!run.replay&&run.gift==='dip'&&!(F&&F.trial)&&run.floor===0)r-=.5;
  if(madTier()>=3)r-=1;
  return Math.max(1.6,r);
}
function flickering(){return F.arcOff||F.feedT>0||(madTier()>=1&&F.flickT>0);}
function lampRadius(){
  let r=lampBase();
  if(madTier()>=1&&F.flickT>0)r-=.6;
  /* Feed the Dark: the lamp gutters */
  if(F.feedT>0)r-=FEED_LIGHT;
  return Math.max(1.6,r);
}
function isLightTower(t){return (t.kind==='ward'&&t.type==='candle')||(t.kind==='horror'&&t.type==='watcher');}
function towerLightR(t){return t.type==='candle'?wstat(t).light:HORRORS.watcher.range;}
/* a Signal Candle (the Lamplighter's) takes its light from another lit one up to LEAP tiles away, dark between or not */
const NO_THREADS=[];
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax, dy=by-ay, l=dx*dx+dy*dy||1, u=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1); return dst(px,py,ax+dx*u,ay+dy*u);}
function signalKit(){return kit()==='lamplighter';}
/* how far one Signal Candle's light leaps: its Signal branch adds a tile per tier (read straight from branches: this runs every tick) */
function candleLeap(t){const n=t.br&&t.br.signal||0; return LEAP+Math.min(n,2)+(hasOff('sun_signal')?2:0);}
function connectedLights(exclude){
  const src=[{x:F.lx,y:F.ly,r:lampBase()}], conn=new Set(), links=[];
  /* a kindled creature is a light of its own: what stands in it is lit, for as long as it burns */
  for(const e of F.foes)if(e.kindleT>0&&!e.dead)src.push({x:e.x,y:e.y,r:KINDLE_R});
  /* a Signal Mirror's beam is the lamp's own light, thrown further: what stands in it is lit */
  const beams=mirrorBeams(exclude); for(const b of beams)for(const p of b.pts)src.push({x:p[0],y:p[1],r:MIRROR_R});
  /* an Arc Lamp mid-flicker gives no light at all */
  const cands=F.towers.filter(t=>isLightTower(t)&&t!==exclude&&!t.dead&&!(t.type==='candle'&&arcOff(t))&&!(t.snuffT>0));
  const leap=signalKit(), still=leap&&hasOff('still')&&F.waterPts&&F.waterPts.length>0;
  let grew=true;
  while(grew){
    grew=false;
    for(const t of cands){
      if(conn.has(t))continue;
      /* a Corpse Candle burns on the dead, not on the lamp; a candle (or Watcher) on the Hallowed Ground burns on the ground */
      let ok=!!t.corpse||hallowT(t)||src.some(s=>dst(t.x,t.y,s.x,s.y)<=s.r);
      if(!ok&&leap&&t.type==='candle')for(const o of conn)if(o.type==='candle'&&(dst(t.x,t.y,o.x,o.y)<=Math.max(candleLeap(o),candleLeap(t))||still&&nearWater(t.x,t.y)&&nearWater(o.x,o.y))){links.push([o,t]); ok=true; break;}
      if(ok){conn.add(t); src.push({x:t.x,y:t.y,r:towerLightR(t)}); grew=true;}
    }
  }
  return {conn,src,links,beams};
}
/* turning a Signal Mirror: by a step, or toward a tapped point. Only between waves; the dark locks it */
const MIRROR_STEP=Math.PI/12, MIRROR_STRAIGHT=.985;
/* would the glass, turned to rot, send the lamp's light straight on? It stands edge-on to the light then, and a mirror can't */
function mirrorStraight(t,rot){const d=mirrorIn(t), o=mirrorOut(d[0],d[1],rot); return d[0]*o[0]+d[1]*o[1]>MIRROR_STRAIGHT;}
/* the beam a mirror standing at (x,y) would catch: a first beam (one thrown from the lamp's light) passing within MIRROR_HIT of it.
   A bounced beam catches nothing: the light bounces twice at most (Criss, 13 Nov 2026) */
function mirrorCatch(x,y,self){if(!F.beams)return null; for(const b of F.beams){if(b.bounce||b.t===self)continue;
  const s=(x-b.x0)*b.ux+(y-b.y0)*b.uy; if(s>.3&&segDist(x,y,b.x0,b.y0,b.x1,b.y1)<=MIRROR_HIT)return b;} return null;}
/* which way the light comes at a mirror: from the lamp, if it stands in the lamp's own light; else along the beam it catches */
function mirrorIn(t){
  if(dst(t.x,t.y,F.lx,F.ly)>lampBase()){const b=mirrorCatch(t.x,t.y,t); if(b)return [b.ux,b.uy];}
  const dx=t.x-F.lx, dy=t.y-F.ly, l=Math.hypot(dx,dy)||1; return [dx/l,dy/l];}
/* a step that would leave it edge-on turns it a step further, so the buttons can't do what aiming refuses */
function turnMirror(t,da){if(F.phase==='wave')return; t.rot=(t.rot||0)+da; if(mirrorStraight(t,t.rot))t.rot+=da; F.L=lightsNow(); forceUI();}
function aimMirror(t,x,y){
  if(F.phase==='wave'){hint('The mirror is locked until the wave ends.'); return false;}
  const d=mirrorIn(t), ix=d[0], iy=d[1], ox0=x-t.x, oy0=y-t.y, lo=Math.hypot(ox0,oy0);
  if(lo<.3)return false;
  const ox=ox0/lo, oy=oy0/lo;
  if(ix*ox+iy*oy>MIRROR_STRAIGHT){hint('A mirror can’t send the light straight on. Aim it to one side.'); return false;}
  t.rot=mirrorTurn(ix,iy,ox,oy); F.L=lightsNow(); return true;
}
/* a mirror turned to rot sends light arriving along (ix,iy) away along r = d - 2(d·n)n, n being the mirror's normal; and the
   turn that sends it along (ox,oy) lays the normal along (incoming − outgoing). The Signal Mirror and The Mirror Stair share
   these two, so a mirror bends light the same way wherever it stands */
function mirrorOut(ix,iy,rot){const nx=-Math.sin(rot), ny=Math.cos(rot), dn=ix*nx+iy*ny; return [ix-2*dn*nx,iy-2*dn*ny];}
function mirrorTurn(ix,iy,ox,oy){return Math.atan2(iy-oy,ix-ox)-Math.PI/2;}
