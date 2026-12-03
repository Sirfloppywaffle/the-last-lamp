/* ---------------- The Winch (Expansion 2, the fifth descent) ----------------
   expansion/SEEDS-AND-MINI-FLOORS.md §5.5. The cable snags and pays out in jerks as the lantern sinks down a shaft of black ribs,
   and arms reach across it out of slits in the stone on a rhythm, fingers first. Drag anywhere, left or right: the thumb's
   sideways travel (not the thumb itself) carries the lantern, a beat behind, on a cable fixed over the middle; let go and it swings back. Three purses are knocked loose above, one at a
   time; a glint at the top marks where each will fall a second before it does, and the hook takes it if the lantern is under it
   when it arrives. Touch a rib or an arm and you snag: the lantern is shoved clear and held still, its glow dims a step, and the
   lamp will lose an oil. Everything is paid when the shaft ends, so a reload costs nothing. Ribs, arms, purses and the drowned
   man's purse are one pure roll (sub 7); the arms move as a function of time and their rolled phase, so a reload replays the
   same shaft. x runs out from the middle of the shaft and d down it, in tiles; the lantern hangs at depth C.pos */
/* a purse: a tenth of what you arrive with, never under WINCH_PURSE_MIN (a poor or indebted run still finds a few) or over
   WINCH_PURSE_MAX (it lands after the toll, §2.5) */
function winchPurse(a){return clamp(Math.round(Math.max(0,a)*WINCH_PURSE),WINCH_PURSE_MIN,WINCH_PURSE_MAX);}
/* how far an arm is out at time t, 0 to 1: its fingers show for WINCH_FINGERS (out 0), then it reaches fast, holds, and draws
   back, WINCH_ARM_OUT in all; then it waits in its slit until the next beat. Only its rolled phase and t decide it */
function winchBeat(a,t){const c=t/WINCH_ARM_P+a.ph; return (c-Math.floor(c))*WINCH_ARM_P;}
function winchExt(a,t){const o=winchBeat(a,t)-WINCH_FINGERS; if(o<=0||o>=WINCH_ARM_OUT)return 0; return Math.min(1,o/.15,(WINCH_ARM_OUT-o)/.22);}
function winchFingers(a,t){return winchBeat(a,t)<WINCH_FINGERS;}
/* the rib or arm a lantern at x, at depth d and time t, would touch (with m to spare), or null */
function winchHit(L,x,d,t,m){
  const lo=x-WINCH_LR-m, hi=x+WINCH_LR+m;
  for(const r of L.rb){if(Math.abs(r.d-d)>=WINCH_RIB_H/2+WINCH_LH+m)continue;
    if(r.side<0?lo<-WINCH_W+r.jut:hi>WINCH_W-r.jut)return r;}
  for(const a of L.am){if(Math.abs(a.d-d)>=WINCH_ARM_H/2+WINCH_LH+m)continue; const e=winchExt(a,t)*(a.rch||WINCH_REACH); if(e<=0)continue;
    if(a.side<0?lo<-WINCH_W+e:hi>WINCH_W-e)return a;}
  return null;
}
/* can the lantern wait at x for a purse arriving at ta: clear of the walls by the catch radius, and of every rib and arm (with
   a little to spare) from 0.7 s before it arrives (time to get there round the last rib) to almost half a second after (so a
   catch is never a snag) */
function winchFree(L,x,ta){
  if(Math.abs(x)>WINCH_W-WINCH_CATCH+1e-9)return false;
  for(let tt=ta-.7;tt<=ta+.45+1e-9;tt+=.05)if(winchHit(L,x,tt*WINCH_SPEED,tt,.1))return false;
  return true;
}
/* the clear spot nearest x, for a purse no try could place (no draws: the stream's count never changes) */
function winchNear(L,x,ta){
  for(let s=0;s<=80;s++)for(const sg of [1,-1]){const c=x+sg*s*.05; if(winchFree(L,c,ta))return c;}
  return x;
}
/* where a lantern at x0 at time t0 can be at t1 without touching a rib or an arm (a tenth to spare), moving at half the top
   speed: a cell every 0.05 tiles, a step every 1/30 s. With the arms reaching across the middle there is no lane always open,
   so a purse is only hung where this says it can be reached. No draws */
const WINCH_CELL=.05;
function winchReach(L,x0,t0,t1){
  const m=WINCH_W-WINCH_LR, n=Math.round(2*m/WINCH_CELL)+1, X=i=>-m+i*WINCH_CELL;
  let cur=new Uint8Array(n); cur[clamp(Math.round((x0+m)/WINCH_CELL),0,n-1)]=1;
  for(let t=t0+1/30;t<=t1+1e-9;t+=1/30){const nx=new Uint8Array(n);
    for(let j=0;j<n;j++){if(!(cur[j]||cur[j-1]||cur[j+1]))continue; if(!winchHit(L,X(j),t*WINCH_SPEED,t,.1))nx[j]=1;}
    cur=nx;}
  return {has:x=>!!cur[clamp(Math.round((x+m)/WINCH_CELL),0,n-1)],near:(x,ok)=>{let b=null; for(let j=0;j<n;j++)if(cur[j]&&(b===null||Math.abs(X(j)-x)<Math.abs(b-x))&&ok(X(j)))b=X(j); return b;}};
}
function winchLayout(){
  /* the ribs: WINCH_RIBS-1 depths. One of the last two holds a pair, across from each other: the tightest gap in the shaft */
  const ds=[]; let y=WINCH_FIRST;
  for(let i=0;i<WINCH_RIBS-1;i++){ds.push(y); if(i<WINCH_RIBS-2)y+=rnd(WINCH_GAP[0],WINCH_GAP[1]);}
  const pr=WINCH_RIBS-3+Math.floor(RNG()*2), rb=[]; let side=RNG()<.5?-1:1;
  for(let i=0;i<ds.length;i++){
    if(i===pr){rb.push({side:-1,d:ds[i],jut:rnd(WINCH_PAIR[0],WINCH_PAIR[1]),pair:true},{side:1,d:ds[i],jut:rnd(WINCH_PAIR[0],WINCH_PAIR[1]),pair:true}); continue;}
    rb.push({side,d:ds[i],jut:rnd(WINCH_JUT[0],WINCH_JUT[1])}); if(RNG()<.7)side=-side;
  }
  /* the arms: a wall, a depth clear of the ribs and of each other, and a phase on the rhythm. They reach across the middle, so
     one that found no clear depth in its tries comes out of the same wall as the arm or the rib it is squeezed against, and the
     far side stays open; squeezed against the pair it reaches only WINCH_REACH_PAIR, or the tightest gap would shut. Decided
     after the draws, so their count never changes */
  const am=[], last=ds[ds.length-1];
  for(let i=0;i<WINCH_ARMS;i++){let s=RNG()<.5?-1:1, d=0, rch=WINCH_REACH;
    for(let k=0;k<4;k++){d=rnd(WINCH_FIRST+1,last+1); if(rb.every(r=>Math.abs(r.d-d)>=1)&&am.every(a=>Math.abs(a.d-d)>=1.5))break;}
    const na=am.find(a=>Math.abs(a.d-d)<1.5), nr=rb.filter(r=>Math.abs(r.d-d)<1.5);
    if(nr.some(r=>r.pair))rch=WINCH_REACH_PAIR; else if(na)s=na.side; else if(nr.length)s=nr[0].side;
    am.push({side:s,d,ph:RNG(),rch});}
  /* the purses: when each arrives at the lantern, and where. The last arrives as the lantern threads the pair. A purse must be
     catchable (winchFree, and no farther from the last than half the top speed allows); WINCH_REROLL tries, then where the last
     fell, then the clear spot nearest it */
  const L={rb,am}, t2=ds[pr]/WINCH_SPEED, t0=rnd(3.2,4.6), t1=rnd(t0+2.6,t2-2.6), ts=[t0,t1,t2], ps=[];
  const gl=-WINCH_W+rb.find(r=>r.pair&&r.side<0).jut, gr=WINCH_W-rb.find(r=>r.pair&&r.side>0).jut;
  let px=0, pt=0;
  for(let i=0;i<WINCH_PURSES;i++){
    const ta=ts[i], R=winchReach(L,px,pt,ta), tight=i===WINCH_PURSES-1; let x=null;
    /* the last hangs just inside one rib's tip, so a lantern idling in the middle of the gap misses it */
    for(let k=0;k<WINCH_REROLL;k++){const c=tight?(RNG()<.5?gl+WINCH_LR+.1+rnd(0,.15):gr-WINCH_LR-.1-rnd(0,.15)):rnd(-WINCH_W+WINCH_CATCH,WINCH_W-WINCH_CATCH);
      if(x===null&&R.has(c)&&winchFree(L,c,ta))x=c;}
    /* no try fits: where the last fell, if it can stay; else the nearest spot it can reach and wait at; else the clear spot nearest */
    if(x===null){const nr=R.near(px,c=>winchFree(L,c,ta)); x=R.has(px)&&winchFree(L,px,ta)?px:nr!==null?nr:winchNear(L,px,ta);}
    ps.push({ta,x}); px=x; pt=ta;
  }
  /* the drowned man's purse: both always drawn, so the count of draws never hangs on what you hold */
  const relP=RNG(), relI=RNG();
  /* the cable's jerks: which way each knocks the lantern, and how hard (0.4 to 1 of WINCH_KICK). Drawn last, a fixed count, so
     every draw before them stands as it was */
  const kk=[]; for(let i=0;i<WINCH_KICKS;i++)kk.push((RNG()<.5?-1:1)*(.4+.6*RNG()));
  return {rb,am,ps,relP,relI,kk,len:last+WINCH_TAIL};
}
/* the relic is chosen from what a landing could offer you now (your kit, your packs, never a curse); none left, and the last
   purse is an ordinary one */
function winchFresh(lay){
  const a=run?run.ess:0, pool=run?relicPool(false):[], ri=Math.floor(lay.relI*pool.length), pw=pawned();
  /* a pawned relic lands on its neighbour in the pool, so the roll itself is untouched (rule 11b) */
  let rk=lay.relP<WINCH_RELIC&&pool.length?pool[ri]:null; if(rk&&rk===pw)rk=pool.length>1?pool[(ri+1)%pool.length]:null;
  return {rb:lay.rb,am:lay.am,ps:lay.ps.map((p,i)=>({ta:p.ta,x:p.x,st:'wait',ct:0,relic:!!rk&&i===lay.ps.length-1})),
    x:0,tx:0,rx:0,v:0,jk:0,kk:lay.kk,snags:0,caught:0,relic:false,grace:0,lurch:0,glow:WINCH_GLOW,hurt:0,jolt:0,
    arrive:a,purse:winchPurse(a),relicK:rk,steer:null,geo:null};
}
/* the swing (Criss, playing #111 and #112). The cable hangs from a fixed point at the top of the shaft, over its middle, and the
   lantern swings on it like a weight. Held, the thumb carries the lantern: it chases where the thumb has steered it, a beat
   behind (WINCH_LAG) and never faster than WINCH_TOP, but with weight (WINCH_HAND), so a quick steer runs on past and comes back.
   Let go, and it swings back down through the middle, a damped pendulum of period WINCH_SWAY_P (damping WINCH_SWAY_Z), settling
   there in a few swings: a swing never runs away. Every jerk of the cable, WINCH_JERK a second, knocks it sideways, a way and a
   strength rolled with the shaft (C.kk), up to WINCH_KICK. The middle is no refuge: the arms reach across it. The kicks are the
   layout's and the rest is time and the thumb: a reload swings the same */
function winchSway(C,dt){
  const jk=Math.floor(C.t*WINCH_JERK-WINCH_WARN); if(jk>C.jk){C.jk=jk; C.v+=(C.kk&&C.kk.length?C.kk[(jk-1)%C.kk.length]:0)*WINCH_KICK;}
  if(C.steer){const want=clamp((C.tx-C.x)/WINCH_LAG,-WINCH_TOP,WINCH_TOP); C.v+=(want-C.v)*Math.min(1,dt/WINCH_HAND);}
  else{const W=TAU/WINCH_SWAY_P; C.v+=(-W*W*C.x-2*WINCH_SWAY_Z*W*C.v)*dt;}
  C.x+=C.v*dt;
}
/* the tile in px: a narrow screen gives the shaft its width, a short one its height, so the lantern sits mid-stage on both. A
   short screen shows about three tiles above the lantern and three and a half below, more than the glow reaches either way */
function winchU(w,h){return Math.min(w/(WINCH_W*2+.8),h/6.6);}
/* a thumb anywhere takes the lantern where it hangs now; only its sideways travel counts, a step at a time, so pushing past a
   wall and coming back is no wait */
function winchDown(ev){const C=DESC; if(C.steer||C.phase!=='walk')return false; C.steer={id:ev.pointerId,lx:dscXY(ev)[0]}; C.tx=C.x; return true;}
function winchMove(ev){const C=DESC, S=C.steer; if(!S||ev.pointerId!==S.id)return; const o=$('#dscOverlay'), x=dscXY(ev)[0], m=WINCH_W-WINCH_LR;
  C.tx=clamp(C.tx+(x-S.lx)/winchU(o.clientWidth||innerWidth,o.clientHeight||innerHeight)*WINCH_GAIN,-m,m); S.lx=x;}
/* a lift or a cancel (a palm, a fold) lets go: the lantern swings back to the middle on its cable. Nothing is lost by it */
function winchUp(ev,cancel){const C=DESC, S=C.steer; if(!S||(ev&&ev.pointerId!==S.id))return; C.steer=null;}
function winchSnag(){
  const C=DESC; C.snags++; C.grace=WINCH_GRACE; C.lurch=WINCH_LURCH; C.glow=Math.max(WINCH_GLOW_MIN,C.glow-WINCH_DIM);
  C.hurt=1; C.jolt=1; C.shake=reduceMotion?0:.8; AUDIO.trap(); try{if(navigator.vibrate)navigator.vibrate(50);}catch(e){}
}
/* one step of The Winch, dt ≤ 0.05 of real time */
function winchStep(dt){
  const C=DESC; if(!C.active||(C.phase!=='walk'&&C.phase!=='out'))return;
  C.t+=dt; C.flash=Math.max(0,C.flash-dt*2.5); C.hurt=Math.max(0,C.hurt-dt*2.5); C.shake=Math.max(0,C.shake-dt*3); C.jolt=Math.max(0,C.jolt-dt/WINCH_LURCH);
  C.rx+=(C.x-C.rx)*Math.min(1,dt/.05);
  if(C.phase==='out'){C.pos+=WINCH_SPEED*dt*.6; return;}
  C.pos=WINCH_SPEED*C.t; C.grace=Math.max(0,C.grace-dt);
  /* the lantern swings on its cable from a fixed point over the middle (winchSway): carried by the thumb, or swinging back to
     the middle when let go. A snag holds it still; the walls stop it dead */
  const m=WINCH_W-WINCH_LR;
  if(C.lurch>0){C.lurch=Math.max(0,C.lurch-dt); C.v=0;}
  else winchSway(C,dt);
  if(Math.abs(C.x)>m){C.x=clamp(C.x,-m,m); C.v=0;}
  /* a rib or an arm is stone and bone: it shoves the lantern clear and knocks the swing back, and it is a snag unless one has
     just been */
  const hit=winchHit(C,C.x,C.pos,C.t,0);
  if(hit){const e=hit.jut!=null?hit.jut:winchExt(hit,C.t)*(hit.rch||WINCH_REACH);
    C.x=hit.side<0?-WINCH_W+e+WINCH_LR+1e-3:WINCH_W-e-WINCH_LR-1e-3;
    if(C.v*hit.side>0)C.v=-C.v*WINCH_BOUNCE;
    if(C.grace<=0)winchSnag();}
  /* the purses: glint, fall, and the hook takes one the lantern is under when it arrives */
  for(const p of C.ps){
    if(p.st==='wait'&&C.t>=p.ta-WINCH_DROP-WINCH_GLINT)p.st='glint';
    if(p.st==='glint'&&C.t>=p.ta-WINCH_DROP)p.st='fall';
    if(p.st==='fall'&&C.t>=p.ta){p.ct=C.t;
      if(Math.abs(C.x-p.x)<=WINCH_CATCH){p.st='hook'; C.caught++; if(p.relic)C.relic=true; C.flash=1; AUDIO.perfect(); try{if(navigator.vibrate)navigator.vibrate(30);}catch(e){}}
      else{p.st='miss'; AUDIO.snuff();}}
  }
  if(C.pos>=C.len||C.t>=WINCH_CAP){C.phase='out'; C.endAt=C.t; C.steer=null;}
}
/* what it comes to. o (tests) gives the purses caught (the pale one among them if o.relic), and the snags; DESCENT_AUTO's walk,
   with none given, catches every purse and snags on nothing. Snags past WINCH_SNAG_MAX cost nothing more */
function winchResult(o){
  const C=DESC, rk=C.relicK||null, def=o.caught==null, caught=def?WINCH_PURSES:clamp(o.caught|0,0,WINCH_PURSES);
  const relic=!!rk&&caught>0&&(def||!!o.relic), snags=Math.max(0,o.snags|0), n=caught-(relic?1:0);
  return {caught,purses:n,ess:n*(C.purse|0),relic:relic?rk:null,lost:!!rk&&!relic,snags,oil:Math.min(snags,WINCH_SNAG_MAX)*WINCH_SNAG,fail:caught<=0};
}
function winchTitle(r){
  if(r.fail)return 'Nothing caught'; if(r.relic)return 'The drowned man’s purse';
  return r.caught===WINCH_PURSES?'Every purse caught':(r.caught===1?'One purse':'Two purses')+' caught';
}
function winchLine(r,long){
  const W=MIR_WORDS, rn=r.relic?RELICS[r.relic].n:'', times=r.snags===1?'once':r.snags===2?'twice':(W[r.snags]||r.snags)+' times';
  const oil=r.oil?(long?' You snagged '+times+': the lamp gives up '+r.oil+' oil.':' The snags cost the lamp '+r.oil+' oil.'):(long?' Nothing snagged.':'');
  if(!long){
    if(r.fail)return 'Every purse fell past you.'+oil;
    return 'You bring '+(r.ess?r.ess+' essence':'')+(r.ess&&rn?' and ':'')+rn+' down.'+oil;
  }
  if(r.fail)return 'Every purse fell past you'+(r.lost?', the pale one too':'')+'.'+oil;
  return 'You caught '+(r.caught===1?'one purse':W[r.caught]+' purses')+(r.ess?': '+r.ess+' essence':'')+'.'
    +(rn?' The drowned man’s purse held '+rn+'.':r.lost?' The pale purse sank past you.':'')+oil;
}
/* the essence and the relic are yours now, and the lamp pays for the snags, never its last oil (loseOil) */
function winchPay(r){if(r.ess>0)run.ess+=r.ess; if(r.relic)addRelic(r.relic); if(r.oil>0)loseOil(r.oil);}
function winchCounts(C){
  const oil=Math.min(C.snags,WINCH_SNAG_MAX)*WINCH_SNAG, key=C.caught+'|'+oil+'|'+C.phase; if(key===C.hudKey)return; C.hudKey=key;
  $('#dscPurse').textContent=C.caught; $('#dscSnag').textContent=oil; $('#dscStatS').classList.toggle('is-bad',oil>0);
}
/* where the glints hang, in CSS px: just under the counts, so a star (0.26 of a tile across each way) never touches them on any
   screen, and well above the lantern. The halo round it may spill; the star is what you read */
function winchGlintY(h,w){const hb=$('#dscHud').getBoundingClientRect().bottom||28, u=winchU(w||innerWidth,h);
  return Math.min(hb+6+u*.3,h*WINCH_FY-u*2);}

/* ---- The Winch, painted: the shaft, its ribs (black, a bone rim where the light falls) and the slits the arms come out of, the
   lantern on its cable with its hook below. The dark is one mask holed at the lantern, WINCH_GLOW across, smaller with every
   snag, so a rib shows only as it comes into the light. The glints, the falling purses and the caught ones are drawn over the
   dark: gold for essence, pale and cold for the drowned man's (a ring and drips, not a star, so it reads without colour too).
   Lite drops the stone joints, the rims and the glows; reduceMotion stills the flicker, the jerks and the shake (never the arms:
   their rhythm is the game) */
const WINCH_SPR={};
function winchSprites(){
  if(!WINCH_SPR.cold)WINCH_SPR.cold=dscMk(128,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2); r.addColorStop(0,'rgba(226,240,240,.9)'); r.addColorStop(.35,'rgba(170,200,205,.32)'); r.addColorStop(1,'rgba(150,185,190,0)'); g.fillStyle=r; g.fillRect(0,0,n,n);});
  return WINCH_SPR;
}
/* a purse, s px across: a sack cinched at the neck. Pale: waterlogged, a dark tide line, a drip */
function paintPurse(c,x,y,s,pale,alpha){
  c.save(); c.translate(x,y); c.globalAlpha=alpha==null?1:alpha;
  c.fillStyle=pale?'#a3b0ac':'#6b5234';
  c.beginPath(); c.moveTo(-s*.14,-s*.18); c.bezierCurveTo(-s*.5,-s*.05,-s*.52,s*.42,0,s*.44); c.bezierCurveTo(s*.52,s*.42,s*.5,-s*.05,s*.14,-s*.18); c.closePath(); c.fill();
  if(pale){c.fillStyle='rgba(60,74,72,.7)'; c.beginPath(); c.moveTo(-s*.42,s*.2); c.bezierCurveTo(-s*.4,s*.44,s*.4,s*.44,s*.42,s*.2); c.quadraticCurveTo(0,s*.3,-s*.42,s*.2); c.fill();}
  c.fillStyle=pale?'#dfe9e6':'#c99a52'; c.beginPath(); c.ellipse(-s*.16,s*.06,s*.08,s*.13,-.4,0,TAU); c.fill();
  c.fillStyle=pale?'#7d8a87':'#3e2f1e'; c.fillRect(-s*.17,-s*.24,s*.34,s*.08);
  c.beginPath(); c.moveTo(-s*.12,-s*.24); c.lineTo(-s*.2,-s*.4); c.lineTo(s*.2,-s*.4); c.lineTo(s*.12,-s*.24); c.fill();
  c.restore();
}
/* a rib, jutting from its wall: thick at the stone, curving down to a point */
function paintRib(c,X,Y,u,r,lite){
  const sd=r.side, x0=X(sd*WINCH_W), x1=X(sd*(WINCH_W-r.jut)), y=Y(r.d), th=WINCH_RIB_H*u;
  c.fillStyle='#07090a'; c.beginPath(); c.moveTo(x0,y-th*.62);
  c.quadraticCurveTo((x0+x1)/2,y-th*.75,x1,y-th*.12); c.quadraticCurveTo(x1-sd*th*.28,y+th*.2,x1+sd*th*.12,y+th*.42);
  c.quadraticCurveTo((x0+x1)/2,y+th*.3,x0,y+th*.62); c.closePath(); c.fill();
  if(!lite){c.strokeStyle='rgba(120,112,98,.75)'; c.lineWidth=Math.max(1,u*.03); c.beginPath(); c.moveTo(x0,y-th*.6); c.quadraticCurveTo((x0+x1)/2,y-th*.73,x1,y-th*.12); c.stroke();}
}
/* an arm from its slit: fingers curled over the lip first, then a long grey limb reaching for the light, hand splayed */
function paintArm(c,X,Y,u,a,t,lit,still){
  const sd=a.side, wx=X(sd*WINCH_W), y=Y(a.d), e=winchExt(a,t), lip=u*.05;
  c.fillStyle='#000'; c.beginPath(); c.ellipse(wx,y,u*.09,u*.17,0,0,TAU); c.fill();
  c.strokeStyle='rgba(70,76,78,.9)'; c.lineWidth=Math.max(1,u*.025); c.beginPath(); c.ellipse(wx,y,u*.09,u*.17,0,0,TAU); c.stroke();
  if(e>0){const tx=wx-sd*e*(a.rch||WINCH_REACH)*u, ty=y+clamp(-a.d+DESC.pos,-.3,.3)*u*.5*e, th=WINCH_ARM_H*u;
    c.fillStyle='#4a463f'; c.beginPath(); c.moveTo(wx,y-th*.42); c.quadraticCurveTo((wx+tx)/2,y-th*.55+(ty-y)*.5,tx,ty-th*.25); c.lineTo(tx,ty+th*.25); c.quadraticCurveTo((wx+tx)/2,y+th*.45+(ty-y)*.5,wx,y+th*.42); c.closePath(); c.fill();
    c.strokeStyle=lit; c.lineWidth=Math.max(1,u*.02); c.beginPath(); c.moveTo(wx,y-th*.42); c.quadraticCurveTo((wx+tx)/2,y-th*.55+(ty-y)*.5,tx,ty-th*.25); c.stroke();
    c.lineWidth=Math.max(1,u*.035); c.lineCap='round';
    for(let f=0;f<4;f++){const a2=(f-1.5)*.42, l=u*(.2+(f===1||f===2?.06:0))*Math.min(1,e*1.6);
      c.beginPath(); c.moveTo(tx,ty+(f-1.5)*th*.16); c.quadraticCurveTo(tx-sd*l*.7,ty+(f-1.5)*th*.2+Math.sin(a2)*l*.3,tx-sd*l*Math.cos(a2),ty+Math.sin(a2)*l); c.stroke();}
    c.lineCap='butt';
  }else if(winchFingers(a,t)){const k=Math.min(1,winchBeat(a,t)/WINCH_FINGERS), cr=still?0:Math.sin(t*9+a.ph*20)*.08;
    c.strokeStyle=lit; c.lineWidth=Math.max(1,u*.035); c.lineCap='round';
    for(let f=0;f<4;f++){const fy=y+(f-1.5)*u*.07, l=u*(.06+.08*k+cr);
      c.beginPath(); c.moveTo(wx+sd*lip,fy); c.quadraticCurveTo(wx-sd*l,fy-u*.03,wx-sd*l*.8,fy+u*.05); c.stroke();}
    c.lineCap='butt';
  }
}
/* the pixel Winch's pieces at this size, made only when the size changes (Criss: C, the prison, A's arm and ribs): the shaft as one band
   PER units tall (courses in running bond, the side walls in shadow behind their corner stones, shackles hung here and there), the arm
   at three bends in each of its hand's poses, the lantern leant nine ways about its middle and the same gone dim, the glint's star at two
   sizes, and the sprites */
const WLEAN=.045;
function winchBig(u,w){
  const A=DSC_PX.winch, k=u/64; if(A.big&&A.big.u===u&&A.big.w===w)return A.big;
  const at=A.at, PER=8, H=PER*64, AW=Math.ceil(w/k)+1, cv=(a,b)=>{const t=document.createElement('canvas'); t.width=a; t.height=b; const g=t.getContext('2d'); g.imageSmoothingEnabled=false; return g;};
  const g=cv(AW,H), cA=Math.round(w/2/k), s0=cA-WINCH_W*64, s1=cA+WINCH_W*64, put=(c,q,x,y)=>c.drawImage(A.img,q[0],q[1],q[2],q[3],x,y,q[2],q[3]);
  for(let r=0;r<PER*2;r++)for(let x=s0-64*Math.ceil(s0/64)-(r&1?32:0),j=0;x<AW;x+=64,j++){
    const v=hash(j,r,101), L=v<.2?at.two:v<.36?at.odd:at.one; put(g,L[Math.floor(hash(j,r,102)*L.length)],x,r*32);}
  for(let r=0;r<PER;r++)if(hash(r,3,103)<.35)put(g,at.shk[0],Math.round(cA-100+hash(r,4,104)*170),r*64+10);
  g.fillStyle='rgba(2,4,6,.55)'; g.fillRect(0,0,s0,H); g.fillRect(s1,0,AW-s1,H);
  for(let y=0;y<H;y+=128){put(g,at.jamb[0],s0-30,y); g.save(); g.translate(s1+30,y); g.scale(-1,1); put(g,at.jamb[0],0,0); g.restore();}
  g.fillStyle='rgba(2,4,6,.5)'; g.fillRect(s0+2,0,7,H); g.fillRect(s1-9,0,7,H);
  const sp=(L,q)=>L.map(r=>pxUp(A.img,r[0],r[1],r[2],r[3],q||k)), up=t=>pxUp(t.canvas,0,0,t.canvas.width,t.canvas.height,k);
  const arm=[-1,0,1].map(n=>at.arm.map(r=>{const t=cv(r[2],r[3]+16); for(let x=0;x<r[2];x++)t.drawImage(A.img,r[0]+x,r[1],1,r[3],x,8+Math.round(n*7*(1-x/r[2])),1,r[3]); return up(t);}));
  const lean=col=>[-4,-3,-2,-1,0,1,2,3,4].map(n=>at.lantern.map(r=>{const t=cv(64,r[3]); for(let y=0;y<r[3];y++)t.drawImage(A.img,r[0],r[1]+y,r[2],1,8+Math.round((A.body-y)*n*WLEAN),y,r[2],1);
    if(col){t.globalCompositeOperation='source-atop'; t.fillStyle=col; t.fillRect(0,0,64,r[3]);} return up(t);}));
  const star=[12,16].map(R=>{const t=cv(R*2+1,R*2+1); t.fillStyle='#ffecbe'; for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++)if(Math.pow(Math.abs(x)/R,.45)+Math.pow(Math.abs(y)/R,.45)<=1)t.fillRect(x+R,y+R,1,1); return up(t);});
  const rq=at.rope[0], rope=[0,8,16].map(y=>{const t=cv(rq[2],8); t.drawImage(A.img,rq[0],rq[1]+y,rq[2],8,0,0,rq[2],8); t.globalCompositeOperation='source-atop'; t.fillStyle='rgba(4,5,6,.45)'; t.fillRect(0,0,rq[2],8); return up(t);});
  A.big={u,w,k,per:PER,band:pxUp(g.canvas,0,0,AW,H,k),rib:sp(at.rib),arm,lan:lean(''),dim:lean('rgba(5,6,7,.8)'),star,rope,fin:sp(at.fin)[0],win:sp(at.win)[0],
    purse:[sp(at.purse)[0],sp(at.pale)[0]],small:[sp(at.purse,k*.7)[0],sp(at.pale,k*.7)[0]]};
  return A.big;
}
function pxMid(c,im,x,y){c.drawImage(im,Math.round(x-im.width/2),Math.round(y-im.height/2));}
/* rib n, its point at its own jut, running back into the wall (clipped to the shaft by the caller); where it goes in, a line of dark */
function pxRib(c,P,r,n,x0,x1,y){
  const A=DSC_PX.winch, k=P.k, v=n%P.rib.length, im=P.rib[v];
  c.save(); c.translate(Math.round(x1),Math.round(y-A.ribY[v]*k)); if(r.side>0)c.scale(-1,1); c.drawImage(im,-im.width,0); c.restore();
  c.fillStyle='rgba(3,4,5,.75)'; c.fillRect(Math.round(r.side<0?x0:x0-4*k),Math.round(y-15*k),Math.round(4*k),Math.round(30*k));
}
/* an arm out of its barred window at the wall: the fingers round a bar first, then the arm, its hand opening as it comes and closing on
   what it finds. What snags is where it was: its reach is at the palm, the fingers past it */
function pxCellArm(c,P,a,t,wx,y,u,w,h,still){
  const A=DSC_PX.winch, k=P.k, sd=a.side, wm=wx-sd*A.win[2]*k, e=winchExt(a,t);
  c.drawImage(P.win,Math.round(wm-A.win[0]*k),Math.round(y-A.win[1]*k));
  if(e<=0&&!winchFingers(a,t))return;
  c.save(); c.beginPath(); if(sd>0)c.rect(0,0,Math.max(0,Math.round(wm+12*k)),h); else c.rect(Math.round(wm-12*k),0,w,h); c.clip();
  if(e>0){const o=(winchBeat(a,t)-WINCH_FINGERS)/WINCH_ARM_OUT, f=still?3:o<.12?2:o<.4?4:o<.52?3:o<.64?2:o<.76?1:0, b=clamp(Math.round(clamp(DESC.pos-a.d,-.3,.3)*32*e/7),-1,1), im=P.arm[b+1][f];
    c.translate(Math.round(wx-sd*e*(a.rch||WINCH_REACH)*u),Math.round(y-(A.armY+8)*k)); if(sd<0)c.scale(-1,1); c.drawImage(im,-Math.round(A.palm*k),0);}
  else{const q=Math.min(1,winchBeat(a,t)/WINCH_FINGERS), cr=still?0:Math.round(Math.sin(t*9+a.ph*20))*k;
    c.translate(Math.round(wm+sd*(9-4*q)*k+cr),Math.round(y-16*k)); if(sd<0)c.scale(-1,1); c.drawImage(P.fin,-P.fin.width+Math.round(3*k),0);}
  c.restore();
  /* the window's outer bars, over it: it comes from behind them */
  const b0=Math.round((sd>0?29:0)*k), b1=Math.round((sd>0?48:19)*k); c.drawImage(P.win,b0,0,b1-b0,P.win.height,Math.round(wm-A.win[0]*k)+b0,Math.round(y-A.win[1]*k),b1-b0,P.win.height);
}
function drawWinch(c,w,h,tm){
  const C=DESC, u=winchU(w,h), cx=w/2, fy=h*WINCH_FY, still=reduceMotion, lite=gfxLite, sp=dscSprites(u), WS=winchSprites();
  const X=x=>cx+x*u, Y=d=>fy+(d-C.pos)*u, wallX=WINCH_W*u, px=Math.max(1,u*.03);
  /* the cable pays out in jerks: the lantern hitches down and is drawn back up, a little, about once a second */
  const hk=(C.t*.85)%1, hitch=still?0:(hk<.12?hk/.12:Math.max(0,1-(hk-.12)/.3))*u*.06+C.jolt*u*.12;
  const lx=X(C.rx), ly=fy+hitch, gy=winchGlintY(h/DPR,w/DPR)*DPR;
  /* Pixel chosen: the prison's sheet (Criss: C, with A's arm and ribs); the dark, the glow and everything that moves are where they were */
  const P=dscPix('winch')?winchBig(u,w):null, A=DSC_PX.winch;
  c.setTransform(1,0,0,1,0,0); c.globalAlpha=1; c.globalCompositeOperation='source-over';
  c.fillStyle='#050607'; c.fillRect(0,0,w,h);
  if(C.shake>0&&!still){const a=C.shake*u*.05; c.translate(Math.sin(tm*61)*a,Math.cos(tm*47)*a);}
  /* the shaft: courses on its back wall and blocks in its sides, rising as the lantern sinks */
  const y0=-fy/u-1, y1=(h-fy)/u+1, crs=.62;
  if(P){c.imageSmoothingEnabled=false;
    for(let n=Math.floor((y0+C.pos)/P.per);n*P.per<y1+C.pos;n++){const a=Math.round(Y(n*P.per)), b=Math.round(Y((n+1)*P.per)); c.drawImage(P.band,0,0,P.band.width,P.band.height,0,a,P.band.width,b-a);}
    c.imageSmoothingEnabled=true;}
  else{
  c.fillStyle='#161b1e'; c.fillRect(cx-wallX,0,wallX*2,h);
  c.fillStyle='rgba(0,0,0,.42)';
  for(let k=Math.floor((y0+C.pos)/crs);k*crs<y1+C.pos;k++){const yy=Y(k*crs); c.fillRect(cx-wallX,yy,wallX*2,px);
    if(!lite){const off=(k&1)?.5:0; for(let j=-3;j<=3;j++){const xx=cx+(j+off)*1.15*u; if(xx>cx-wallX&&xx<cx+wallX)c.fillRect(xx,yy,px,crs*u);}}}
  c.fillStyle='#1d2225'; c.fillRect(0,0,cx-wallX,h); c.fillRect(cx+wallX,0,w-cx-wallX,h);
  c.fillStyle='rgba(0,0,0,.4)'; c.fillRect(cx-wallX,0,u*.14,h); c.fillRect(cx+wallX-u*.14,0,u*.14,h);
  if(!lite){c.fillStyle='rgba(6,8,9,.7)'; const blk=.7;
    for(let k=Math.floor((y0+C.pos)/blk);k*blk<y1+C.pos;k++){const yy=Y(k*blk); c.fillRect(0,yy,cx-wallX,px); c.fillRect(cx+wallX,yy,w-cx-wallX,px);}}
  }
  /* the ribs and the arms, black in the dark: only the light will show them */
  if(P){c.save(); c.beginPath(); c.rect(cx-wallX,-u,wallX*2,h+u*2); c.clip();
    for(let i=0;i<C.rb.length;i++){const r=C.rb[i], ry=Y(r.d); if(ry<-u||ry>h+u)continue; pxRib(c,P,r,i,X(r.side*WINCH_W),X(r.side*(WINCH_W-r.jut)),ry);}
    for(const a of C.am){const ay=Y(a.d); if(ay<-u*2||ay>h+u*2)continue; pxCellArm(c,P,a,C.t,X(a.side*WINCH_W),ay,u,w,h,still);}
    c.restore();}
  else{
  for(const r of C.rb){const ry=Y(r.d); if(ry<-u||ry>h+u)continue; paintRib(c,X,Y,u,r,lite);}
  for(const a of C.am){const ay=Y(a.d); if(ay<-u*2||ay>h+u*2)continue; paintArm(c,X,Y,u,a,C.t,'#8a8476',still);}
  }
  /* the dark, holed at the lantern: WINCH_GLOW across, a step less for every snag */
  const Rv=C.glow*u*(still?1:1+Math.sin(tm*7)*.02), Rm=Rv*1.15, mL=Math.floor(lx-Rm), mT=Math.floor(ly-Rm), mS=Math.ceil(Rm*2)+1;
  c.drawImage(sp.dark,mL,mT,mS,mS); c.fillStyle=P?'rgba(3,4,5,.995)':'rgba(3,4,5,.97)'; /* pale bone would show through the painted dark */
  c.fillRect(-w,-h,w*3,mT+h); c.fillRect(-w,mT+mS,w*3,h*2); c.fillRect(-w,mT,mL+w,mS); c.fillRect(mL+mS,mT,w*2,mS);
  if(!lite){c.save(); c.globalCompositeOperation='lighter'; const gw=u*1.5*C.glow/WINCH_GLOW; c.globalAlpha=P?.4:.5; c.drawImage(sp.warm,lx-gw,ly-gw,gw*2,gw*2); c.restore();}
  /* over the dark: the glints at the top, the purses falling, a missed one dropping away past the lantern */
  const ps=Math.max(10,u*.42);
  for(const p of C.ps){const x=X(p.x);
    if(p.st==='glint'){const k=(C.t-(p.ta-WINCH_DROP-WINCH_GLINT))/WINCH_GLINT, pul=still?1:.85+.15*Math.sin(tm*9), gr=u*.55*pul;
      c.save(); c.globalCompositeOperation=lite?'source-over':'lighter'; c.globalAlpha=Math.min(1,k*4)*(lite?.6:.95);
      c.drawImage(p.relic?WS.cold:sp.warm,x-gr,gy-gr,gr*2,gr*2); c.restore();
      if(P&&p.relic){c.globalAlpha=Math.min(1,k*4)*.3; c.fillStyle='#deecec'; pixEll(c,x,gy,u*.15,u*.15,2*P.k); c.globalAlpha=Math.min(1,k*4); pxRound(c,x,gy,u*.17,2*P.k,'#deecec');
        c.fillStyle='#deecec'; for(let q=0;q<2;q++){const dk=((still?.4:tm*.9)+q*.5)%1, z=Math.round(2*P.k); c.globalAlpha=Math.min(1,k*4)*(1-dk)*.85; c.fillRect(Math.round(x-z/2),Math.round(gy+u*.22+dk*u*.5),z,z);} c.globalAlpha=1;}
      else if(P){c.globalAlpha=Math.min(1,k*4); pxMid(c,P.star[pul>.85?1:0],x,gy); c.globalAlpha=1;}
      else if(p.relic){c.strokeStyle='rgba(222,236,236,'+Math.min(1,k*4)+')'; c.lineWidth=Math.max(1.5,u*.04); c.beginPath(); c.arc(x,gy,u*.17,0,TAU); c.stroke();
        c.fillStyle='rgba(222,236,236,.85)'; for(let q=0;q<2;q++){const dk=((still?.4:tm*.9)+q*.5)%1; c.globalAlpha=Math.min(1,k*4)*(1-dk); c.beginPath(); c.arc(x,gy+u*.22+dk*u*.5,Math.max(1.2,u*.035),0,TAU); c.fill();} c.globalAlpha=1;}
      else{c.fillStyle='rgba(255,236,190,'+Math.min(1,k*4)+')'; const a=u*.26*pul, b=u*.04;
        c.beginPath(); c.moveTo(x,gy-a); c.lineTo(x+b,gy-b); c.lineTo(x+a,gy); c.lineTo(x+b,gy+b); c.lineTo(x,gy+a); c.lineTo(x-b,gy+b); c.lineTo(x-a,gy); c.lineTo(x-b,gy-b); c.closePath(); c.fill();}}
    else if(p.st==='fall'){const k=clamp((C.t-(p.ta-WINCH_DROP))/WINCH_DROP,0,1), yy=gy+(fy-gy)*k*k;
      if(!lite){c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=.45; const gr=u*.38; c.drawImage(p.relic?WS.cold:sp.warm,x-gr,yy-gr,gr*2,gr*2); c.restore();}
      if(P)pxMid(c,P.purse[p.relic?1:0],x,yy); else paintPurse(c,x,yy,ps,p.relic,1);}
    else if(p.st==='miss'){const a=C.t-p.ct; if(a<.9){const v=2*(fy-gy)/WINCH_DROP, yy=fy+v*a+u*4*a*a; if(P){c.globalAlpha=1-a/.9; pxMid(c,P.purse[p.relic?1:0],x,yy); c.globalAlpha=1;} else paintPurse(c,x,yy,ps,p.relic,1-a/.9);}}}
  /* the floor below, near the end */
  const fl=FLOORS[C.f1], ey=Y(C.len+2);
  if(ey<h+u&&fl){c.save(); c.globalAlpha=clamp(1-(ey-fy)/(h*.5),0,1)*.9; c.textAlign='center'; c.textBaseline='middle';
    c.font='700 '+Math.round(u*.42)+'px "Grenze Gotisch", Georgia, serif'; c.fillStyle='#EDB45A'; c.fillText(fl.name,cx,ey);
    c.font='500 '+Math.round(u*.2)+'px "DM Mono", monospace'; c.fillStyle='#8B9294'; c.fillText(('Floor '+(C.f1+1)+' of '+FLOORS.length).toUpperCase(),cx,ey+u*.4); c.restore();}
  /* the cable, from its fixed point over the middle, the lantern swinging on it, and the hook with what it has taken */
  if(!P){c.strokeStyle='#3a342e'; c.lineWidth=Math.max(1,u*.04); c.beginPath(); c.moveTo(cx,-u);}
  /* each knock shows first: the cable kinks the way it will push, WINCH_WARN of a jerk before it lands (it is the game: Reduce Motion keeps it) */
  const kn=Math.floor(C.t*WINCH_JERK), kf=C.t*WINCH_JERK-kn, kv=kn>=1&&C.kk&&C.kk.length?C.kk[(kn-1)%C.kk.length]:0,
    kb=kv*u*.3*(kf<WINCH_WARN?kf/WINCH_WARN:Math.max(0,1-(kf-WINCH_WARN)/.25)), my=(ly-u*1.24)/2-u*.1;
  if(P){const k=P.k, an=Math.atan2(cx-lx,ly+u)*.6, n=clamp(Math.round(Math.tan(an)/WLEAN),-4,4), tx=lx+(A.body-5)*n*WLEAN*k, ty=ly-(A.body-5)*k, f=still?0:Math.floor(tm*7)%5, m=Math.max(1,Math.ceil((ty+u)/(6*k)));
    /* the cable, length by length along its kink */
    for(let q=0;q<m;q++){const t=(q+.5)/m, a=(1-t)*(1-t), b=2*(1-t)*t, d2=t*t, im=P.rope[q%3]; c.drawImage(im,Math.round(a*cx+b*((cx+lx)/2+kb)+d2*tx-im.width/2),Math.round(a*-u+b*my+d2*ty-im.height/2));}
    const x0=Math.round(lx-32*k), y2=Math.round(ly-A.body*k); c.drawImage(P.lan[n+4][f],x0,y2);
    c.globalAlpha=.7*(1-(C.glow-WINCH_GLOW_MIN)/(WINCH_GLOW-WINCH_GLOW_MIN)); if(c.globalAlpha>.01)c.drawImage(P.dim[n+4][f],x0,y2); c.globalAlpha=1;
    let hn=0; for(const p of C.ps)if(p.st==='hook'){pxMid(c,P.small[p.relic?1:0],lx-n*WLEAN*u*.48+(hn-.5*(C.caught-1))*u*.2,ly+u*.48); hn++;}}
  else{
  c.quadraticCurveTo((cx+lx)/2+kb,my,lx,ly-u*.24); c.stroke();
  c.save(); c.translate(lx,ly); c.rotate(Math.atan2(cx-lx,ly+u)*.6);
  c.fillStyle='#1c1814'; c.fillRect(-u*.16,-u*.24,u*.32,u*.06); c.fillStyle='#e8b464'; c.fillRect(-u*.11,-u*.18,u*.22,u*.3);
  c.fillStyle='#fff3d6'; c.fillRect(-u*.04,-u*.1,u*.08,u*.14); c.fillStyle='#211b16'; for(const bx of [-.11,-.02,.07])c.fillRect(bx*u,-u*.18,u*.03,u*.3);
  c.fillStyle='rgba(5,6,7,'+(.55*(1-(C.glow-WINCH_GLOW_MIN)/(WINCH_GLOW-WINCH_GLOW_MIN)))+')'; c.fillRect(-u*.11,-u*.18,u*.22,u*.3);
  c.fillStyle='#1c1814'; c.fillRect(-u*.16,u*.12,u*.32,u*.06);
  c.strokeStyle='#4a423a'; c.lineWidth=Math.max(1.5,u*.035); c.beginPath(); c.moveTo(0,u*.18); c.lineTo(0,u*.3); c.arc(-u*.05,u*.3,u*.05,0,Math.PI*.9); c.stroke();
  let hn=0; for(const p of C.ps)if(p.st==='hook'){paintPurse(c,(hn-.5*(C.caught-1))*u*.2,u*.48,ps*.7,p.relic,1); hn++;}
  c.restore();
  }
  c.setTransform(1,0,0,1,0,0);
  if(lite){const vw=Math.max(w,h)*1.1; c.globalAlpha=.5; c.drawImage(sp.vig,cx-vw,fy-vw,vw*2,vw*2); c.globalAlpha=1;}
  if(C.flash>0){c.fillStyle='rgba(255,200,120,'+(.14*C.flash)+')'; c.fillRect(0,0,w,h);}
  if(C.hurt>0){c.fillStyle='rgba(218,90,75,'+(.13*C.hurt)+')'; c.fillRect(0,0,w,h);}
}
/* the Grimoire's picture of The Winch: a rib from the wall, the lantern below it, and a pale purse falling to its hook */
function winchIcon(c,n){
  const sp=dscSprites(n/2), WS=winchSprites(), lx=n*.56, ly=n*.64;
  c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=.55; c.drawImage(sp.warm,lx-n*.3,ly-n*.3,n*.6,n*.6);
  c.globalAlpha=.7; c.drawImage(WS.cold,n*.62-n*.16,n*.24-n*.16,n*.32,n*.32); c.restore();
  c.fillStyle='#07090a'; c.strokeStyle='rgba(150,140,122,.8)'; c.lineWidth=Math.max(1,n*.015);
  c.beginPath(); c.moveTo(n*.06,n*.38); c.quadraticCurveTo(n*.24,n*.36,n*.4,n*.5); c.quadraticCurveTo(n*.24,n*.48,n*.06,n*.5); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(n*.06,n*.38); c.quadraticCurveTo(n*.24,n*.36,n*.4,n*.5); c.stroke();
  c.strokeStyle='#3a342e'; c.beginPath(); c.moveTo(lx,0); c.lineTo(lx,ly-n*.06); c.stroke();
  c.fillStyle='#e8b464'; c.fillRect(lx-n*.05,ly-n*.06,n*.1,n*.12); c.fillStyle='#1c1814'; c.fillRect(lx-n*.07,ly-n*.09,n*.14,n*.03); c.fillRect(lx-n*.07,ly+n*.06,n*.14,n*.03);
  paintPurse(c,n*.62,n*.28,n*.14,true,1);
}

/* each descent's game, for the frame: its layout (a pure roll on sub-stream sub of SALT.descent), its per-play state, a step on
   real time, what it comes to and pays, its counts, its painter and its touch. A new descent adds a row, and a new sub */
const DSC_GAME={
  carry:{sub:1,tip:'carry',layout:carryLayout,fresh:lay=>({sl:lay.sl,blind:0,stumble:0,spilt:0,woke:0,cup:0}),step:carryStep,result:carryResult,line:carryLine,
    title:r=>r.fail?'The gallery wakes':'Carried down',pay:carryPay,counts:carryCounts,draw:drawCarry,go:'Tap to walk on',
    hud:'<span class="dsc-stat">Flask <b id="dscOil">5</b> oil</span><span class="dsc-stat" id="dscStatW">Woken <b id="dscWoke">0</b> of <b id="dscFail">3</b></span>',
    get prompt(){return dscPix('carry')?'Hold anywhere to shutter the lantern':'Hold anywhere to cup the flame';},
    get label(){return 'The Carry: hold your thumb down to '+(dscPix('carry')?'shutter the lantern':'cup the flame')+' as you pass the sleepers';}},
  mirror:{sub:2,tip:'mirrorstair',layout:mirrorLayout,fresh:mirrorFresh,step:mirrorStep,result:mirrorResult,line:mirrorLine,
    title:r=>r.fail?'The shaft stays dark':r.dark?'The beam crosses':'Every sconce burns',pay:mirrorPay,counts:mirrorCounts,draw:drawMirror,
    down:mirrorDown,move:mirrorMove,up:mirrorUp,go:'Tap to sink',
    hud:'<span class="dsc-stat">Lit <b id="dscLit">0</b> of <b>'+MIR_N+'</b></span><span class="dsc-stat" id="dscStatD">Dark <b id="dscDark">0</b></span>',
    prompt:'Hold a side, drag up or down to swing its mirror',label:'The Mirror Stair: drag up or down on either side to swing that mirror and throw the lantern’s light onto the sconces'},
  binding:{sub:3,tip:'binding',layout:bindLayout,fresh:bindFresh,step:bindStep,result:bindResult,line:bindLine,
    title:r=>r.fail?'It slips away':'Bound',pay:bindPay,counts:bindCounts,draw:drawBinding,down:bindDown,move:bindMove,up:bindUp,go:'Tap to begin',
    /* the pledge stays in sight while you draw: what the stone holds */
    get hud(){const P=DESC.pledge; return '<span class="dsc-stat">Sigils <b id="dscSig">0</b> of <b>'+BIND_N+'</b></span><span class="dsc-stat dsc-pledge">'+(P?'Pledged <b>'+pledgeName(P)+'</b>':'Practice')+'</span>';},
    prompt:'Trace the sigil from its bright dot',label:'The Binding: trace each sigil dot to dot, from its bright dot, before the lantern sinks past the creature'},
  cast:{sub:6,tip:'cast',layout:castLayout,fresh:castFresh,step:castStep,result:castResult,line:castLine,
    title:r=>r.fail?(r.lines?'Nothing caught':'The rings go by'):r.caught>CAST_MAX?'Every line rang':r.caught>1?(r.caught===2?'Two':'Three')+' rings caught':'One ring caught',pay:castPay,counts:castCounts,draw:drawCast,
    down:castDown,move:castMove,up:castUp,go:'Tap to sink',
    /* what each line weighs stays in sight while you aim */
    get hud(){return '<span class="dsc-stat">Rings <b id="dscRing">0</b> of <b>'+CAST_MAX+'</b></span><span class="dsc-stat" id="dscStatL">Lines <b id="dscLines">'+CAST_LINES+'</b> · <b>'+(DESC.tithe|0)+'</b> each</span>';},
    prompt:'Drag back and let go to cast',label:'The Cast: drag back and let go to cast a weighted line at the iron rings as the lantern swings and sinks'},
  smother:{sub:8,tip:'smothering',layout:smotherLayout,fresh:smotherFresh,step:smotherStep,result:smotherResult,line:smotherLine,
    title:r=>r.fail?'The smoke comes down':r.clean===SMO_PLUMES&&!r.mad?'Every wick in order':'The smoke thins',pay:smotherPay,counts:smotherCounts,draw:drawSmother,
    down:smotherDown,move:smotherMove,up:smotherUp,go:'Tap to sink',
    hud:'<span class="dsc-stat">Clean <b id="dscClean">0</b> of <b>'+SMO_PLUMES+'</b></span><span class="dsc-stat" id="dscStatF">Dread <b id="dscFume">0</b> of <b>'+SMO_MAD_MAX+'</b></span>',
    prompt:'Tap the dimmest wick first',label:'The Smothering: tap the four wicks out, dimmest first, before the fumes reach them'},
  winch:{sub:7,tip:'winch',layout:winchLayout,fresh:winchFresh,step:winchStep,result:winchResult,line:winchLine,title:winchTitle,pay:winchPay,counts:winchCounts,draw:drawWinch,
    down:winchDown,move:winchMove,up:winchUp,go:'Tap to sink',
    hud:'<span class="dsc-stat">Purses <b id="dscPurse">0</b> of <b>'+WINCH_PURSES+'</b></span><span class="dsc-stat" id="dscStatS">Oil lost <b id="dscSnag">0</b> of <b>'+WINCH_SNAG_MAX+'</b></span>',
    prompt:'Drag left or right to steer',label:'The Winch: drag left or right to steer the lantern past the ribs and arms, under each purse as it falls'}
};

function saveBest(won){
  const b=store.get('ll-best',{floor:0,wins:0})||{floor:0,wins:0};
  b.floor=Math.max(b.floor||0,run.floor+1);
  if(won)b.wins=(b.wins||0)+1;
  store.set('ll-best',b);
}
function summary(){return '<span class="statline">Creatures put down: '+run.kills+' · Horrors bound: '+run.bound+' · Peak madness: '+run.peakMad+'</span>';}
function victory(){
  F.phase='won'; paused=true; saveBest(true); run.morning=true; const hLine=haulLine(run&&run.haul)+choreLine(run)+soulLine(run)+ledgerLine(run); townTrip(); tideRun(true); haulCredit(); clearSave(); AUDIO.morning();
  F.blocking={kind:'end',title:'Morning',body:'The Primordial is still. Five floors of dark lie quiet over it, and the lamp is still burning. '+summary()+hLine+awardEmbers(true)+seedLine(false),
    actions:[{label:'Descend again',primary:true,fn:()=>{closeModal(); openKitPicker();}},{label:'Title',fn:()=>{closeModal(); showTitle();}}]};
  revealThenShow(F.blocking);
}
function defeat(){
  if(F.phase==='over')return;
  F.phase='over'; saveBest(false); const hLine=haulLine(run&&run.haul)+choreLine(run)+soulLine(run)+ledgerLine(run); townTrip(); tideRun(false); haulCredit(); graveAdd(); clearSave(); AUDIO.lose();
  const embers=awardEmbers(false);
  selTower=null; sel=null; mode=null;
  const here=F;
  /* copied now: the run may be gone by the time the screen shows (rule 10) */
  const again=seedOn()?{kit:run.kit,depth:run.depth||0,seed:run.seed}:null, line=seedLine(!!again);
  setTimeout(()=>{
    if(F!==here)return;
    paused=true;
    F.blocking={kind:'end',title:'The lamp is out',bad:true,
      body:'It gutters on '+F.def.name+', wave '+F.wave+'. The dark closes over the flame. '+summary()+hLine+embers+line,
      actions:[{label:'Descend again',primary:true,fn:()=>{closeModal(); openKitPicker();}},
        ...(again?[{label:'Descend the same stair',fn:()=>{closeModal(); if(lastSave&&lastSave.run)haulCredit(lastSave.run); clearSave(); newRun(again.kit,again.depth,{seed:again.seed,replay:true});}}]:[]),
        {label:'Title',fn:()=>{closeModal(); showTitle();}}]};
    revealThenShow(F.blocking);
  },900);
}
let errShown=false;
function reportError(err){
  try{console.error(err);}catch(e){}
  if(errShown)return;
  errShown=true;
  paused=true;
  descentStop();
  if(F)F.blocking=null;
  showModal({title:'Something broke',bad:true,
    body:'The game hit an error ('+String((err&&err.message)||err).slice(0,140)+'). Your run is saved at the last break between waves, so Continue on the title screen picks it back up.',
    actions:[{label:'Back to title',primary:true,fn:()=>{errShown=false; closeModal(); showTitle();}}]});
}

