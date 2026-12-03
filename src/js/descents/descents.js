/* ---------------- descents: the way down, played (Expansion 2) ----------------
   A descent door (DESCENTS, rolled by descentDoor) turns the drop between floors into a short touch game on the shaft.
   descend() pays the toll as always, then saves (descentSave) and calls startDescent(); the game runs on real time in
   #dscOverlay (rule 14), outside the floor; descentFinish() pays its reward after the toll, then beginFloor(). A reload
   in the middle plays it again from the top: run.descent marks it, and nothing about the game itself is saved (rule 15).
   DESC is visual and per-play state only. DESCENT_AUTO (tests) settles a descent at once with a given outcome. */
const DSC_GLYPH='<svg class="dsc-glyph" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6c1.7 2.1 2.5 3.6 2.5 5A2.5 2.5 0 0 1 8 9.1a2.5 2.5 0 0 1-2.5-2.5C5.5 5.2 6.3 3.7 8 1.6z" fill="currentColor"/><path d="M2.2 8.2c.7 3.3 3 5.3 5.8 5.3s5.1-2 5.8-5.3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
let DESC={active:false}, DESCENT_AUTO=null;
/* DSC_EDGE px at each side belong to the system's back swipe; the result card waits DSC_CARD s after the last lift (rule 5) */
const DSC_PTR=new Set(), DSC_EDGE=24, DSC_CARD=.6;
/* which door carries a descent, and which one. Three draws, always made in the same order, so the stair a seed names never
   depends on anything but the descents already walked this run */
function descentDoor(doors){
  const r=RNG(), rd=RNG(), rk=RNG();
  if(!DESCENT_LANDINGS.includes(run.floor)||r>=DESCENT_CHANCE)return;
  const pool=descentPool(), open=doors.filter(x=>!x.trial);
  if(!pool.length||!open.length)return;
  open[Math.floor(rd*open.length)].descent=pool[Math.floor(rk*pool.length)];
}
/* the descents this run may still be offered: none walked, none its kit can't use (a kit is fixed for the run, so the roll
   stays pure for a seed and kit) */
function descentPool(){return Object.keys(DESCENTS).filter(k=>!(run.descents||[]).includes(k)&&(!DESCENTS[k].fits||DESCENTS[k].fits()));}
/* rolled purely, then gated by what you hold (§5.7): The Binding asks a pledge, so with nothing to pledge (too little essence
   to arrive with and no relic the stone would take) its door carries the next descent still open instead, or none. A door
   that keeps it names the creature, a pure roll of its own */
function descentGate(d){
  const door=d.doors.find(x=>x.descent==='binding'); if(!door)return;
  if(!pledgeEss(tollKeep(run.ess,d.salvage))&&!pledgeRelics().length){const alt=descentPool().find(k=>k!=='binding');
    if(alt)door.descent=alt; else delete door.descent; return;}
  door.horror=seeded(SALT.descent,4,()=>RNG()<BIND_RARE_P?BIND_RARE:pick(BIND_COMMON));
}
function descentStop(){DESC.active=false; DSC_PTR.clear(); const o=$('#dscOverlay'); if(o)o.hidden=true;}
/* opt.practice (developer mode): a descent played over the floor you are on. It pays nothing and saves nothing */
function startDescent(opt){
  opt=opt||{};
  const practice=!!opt.practice, k=practice?opt.k:run.descent.k, G=DSC_GAME[k];
  closeModal(); relicTipHide(); $('#title').hidden=true; $('#peekBtn').hidden=true;
  MAP_SYS.active=false; $('#mapOverlay').hidden=true;
  paused=true; sel=null; selTower=null; mode=null; DSC_PTR.clear();
  /* the layout is a pure roll on this descent's own sub-stream of SALT.descent, so a reload lays out the same one */
  const lay=practice?G.layout():seeded(SALT.descent,G.sub,G.layout);
  DESC=Object.assign({active:true,k,practice,phase:'walk',t:0,pos:0,len:lay.len,held:false,heldEver:false,
    liftT:0,endAt:0,shake:0,flash:0,f1:Math.min(run.floor,FLOORS.length-1),hudKey:''},G.fresh(lay));
  if(DESCENT_AUTO){descentFinish(DESCENT_AUTO); return;}
  $('#dscOverlay').hidden=false; $('#dscCardWrap').hidden=true;
  $('#dscHud').innerHTML=G.hud; $('#dscPrompt').firstElementChild.textContent=G.prompt; $('#dscCv').setAttribute('aria-label',G.label);
  AUDIO.init(); AUDIO.rumble();
  /* the first time, the game waits behind its tip until it is read */
  if(tipFresh(G.tip)){DESC.phase='tip'; dscCard('tip');}
  dscHud();
}
/* the gallery: CARRY_N sleepers, the first CARRY_FIRST tiles down, set along both walls. One gap is a pair, across the stair
   from each other, too close to pass under one held breath */
function carryLayout(){
  const gaps=[]; for(let i=0;i<CARRY_N-2;i++)gaps.push(rnd(CARRY_GAP[0],CARRY_GAP[1]));
  gaps.push(rnd(CARRY_PAIR[0],CARRY_PAIR[1])); shuffle(gaps);
  const sl=[]; let y=CARRY_FIRST, side=RNG()<.5?-1:1;
  for(let i=0;i<CARRY_N;i++){
    sl.push({x:side*CARRY_X,y,stir:0,woke:false,wt:0,v:Math.floor(RNG()*3)});
    if(i<gaps.length){const g=gaps[i]; y+=g; side=g<CARRY_GAP[0]||RNG()<.6?-side:side;}
  }
  return {sl,len:y+CARRY_TAIL};
}
/* one step of The Carry, dt ≤ 0.05 of real time */
function carryStep(dt){
  const C=DESC; if(!C.active||(C.phase!=='walk'&&C.phase!=='out'))return;
  C.t+=dt; C.flash=Math.max(0,C.flash-dt*2.5); C.shake=Math.max(0,C.shake-dt*3);
  if(C.phase==='out'){C.pos=Math.min(C.len+.6,C.pos+CARRY_SPEED*dt*.6); C.cup=Math.max(0,C.cup-dt*6); C.stumble=0; C.blind=Math.max(0,C.blind-dt*CARRY_BREATHE); return;}
  const cupped=C.held&&C.stumble<=0;
  C.cup=clamp(C.cup+(cupped?dt*8:-dt*6),0,1);
  if(C.stumble>0)C.stumble-=dt; else C.pos+=CARRY_SPEED*dt;
  if(cupped){C.blind+=dt/CARRY_HOLD; if(C.blind>=1)carryStumble();}
  else C.blind=Math.max(0,C.blind-dt*CARRY_BREATHE);
  const flare=C.stumble>0, R=flare?CARRY_FLARE_R:CARRY_R, rate=CARRY_STIR*(flare?CARRY_FLARE_MUL:1), lit=!(C.held&&!flare);
  for(const s of C.sl){
    if(s.woke){s.wt+=dt; continue;}
    if(lit&&Math.hypot(s.x,s.y-C.pos)<R)s.stir+=rate*dt; else s.stir=Math.max(0,s.stir-CARRY_CALM*dt);
    if(s.stir>=1){s.stir=1; s.woke=true; s.wt=0; C.woke++; AUDIO.wake();}
  }
  if(C.pos>=C.len||C.t>=CARRY_CAP){C.phase='out'; C.endAt=C.t;}
}
function carryStumble(){
  const C=DESC; C.blind=0; C.stumble=CARRY_STUMBLE_T; C.spilt++; C.flash=1; C.shake=reduceMotion?0:1; AUDIO.snuff();
  try{if(navigator.vibrate)navigator.vibrate(60);}catch(e){}
}
/* what a Carry comes to: woken sleepers and stumbles in, oil and dread out */
function carryResult(o){
  const woke=Math.max(0,o.woke|0), spilt=Math.max(0,o.spilt|0), fail=woke>=CARRY_FAIL;
  return {woke,spilt,fail,oil:fail?0:Math.max(0,CARRY_OIL-spilt*CARRY_SPILL),mad:woke*CARRY_MAD};
}
function carryLine(r,long){
  const n=r.woke===1?'One sleeper':r.woke+' sleepers', they=r.woke===1?'It follows':'They follow';
  if(!long){
    if(r.fail)return 'The gallery woke, and the flask is lost. '+r.mad+' dread follows you down to this floor.';
    return 'You carry '+r.oil+' oil down.'+(r.woke?' '+n.replace(' sleeper',' woken sleeper').replace(' sleepers',' woken sleepers')+' '+(r.woke===1?'follows':'follow')+' you: '+r.mad+' dread on this floor.':'');
  }
  if(r.fail)return n+' opened their eyes, and then all of them did. You drop the flask and run. '+they+' you down: '+r.mad+' dread on the next floor.';
  return 'You bring '+r.oil+' oil down to the lamp.'+(r.spilt?' You stumbled '+(r.spilt===1?'once':r.spilt+' times')+', and the flask spilt '+(r.spilt*CARRY_SPILL)+'.':'')
    +(r.woke?' '+n+' woke. '+they+' you down: '+r.mad+' dread on the next floor.':' Nothing woke.');
}
/* The Carry pays its oil, and the woken follow you down */
function carryPay(r){if(r.oil>0)addOil(r.oil); run.woke=r.mad>0?{floor:run.floor,n:r.mad}:null;}
/* the woken follow you down: their dread lasts the floor below the gallery */
function wokeDread(){return run&&run.woke&&run.woke.floor===run.floor?run.woke.n|0:0;}
/* the descent is over: its reward lands after the toll, and the floor begins. o (tests, DESCENT_AUTO) sets the outcome */
function descentFinish(o){
  const C=DESC; if(!C.active)return;
  const k=C.k, G=DSC_GAME[k], r=G.result(o||C);
  descentStop();
  if(C.practice){openDevMode(DESCENTS[k].n+', practised. '+G.line(r,true)+' Nothing was kept.'); return;}
  G.pay(r);
  metaListAdd('descentsWalked',k);
  btyTick('descent');
  const m=[run.descent&&run.descent.msg,G.line(r,false)].filter(Boolean).join(' ');
  run.descent=null;
  MAP_SYS.pendingMsg=m;
  beginFloor(null);
}
/* the card over the shaft: a descent's first-time tip, or what it came to */
function dscCard(kind){
  const el=$('#dscCard'), C=DESC, G=DSC_GAME[C.k];
  if(kind==='tip')el.innerHTML='<span class="dsc-ctag">'+DSC_GLYPH+'Descent</span><b>'+TIPS[G.tip].title+'</b><span>'+TIPS[G.tip].text+'</span><i>'+G.go+'</i>';
  else{const r=G.result(C), nf=FLOORS[C.f1];
    el.innerHTML='<span class="dsc-ctag">'+DSC_GLYPH+DESCENTS[C.k].n+'</span><b>'+G.title(r)+'</b><span>'+G.line(r,true)+'</span><i>'+(C.practice?'Tap to go back':'Tap to go down to '+nf.name)+'</i>';}
  el.dataset.kind=kind; $('#dscCardWrap').hidden=false;
}
/* the counts at the top: fixed widths, so nothing moves as they change (rule 2) */
function dscHud(){
  const C=DESC; DSC_GAME[C.k].counts(C);
  const pk=(C.heldEver?'h':'')+C.phase; if(pk!==C.pKey){C.pKey=pk; $('#dscPrompt').classList.toggle('is-gone',C.heldEver||C.phase!=='walk');}
}
function carryCounts(C){
  const r=carryResult(C), key=r.oil+'|'+C.woke+'|'+C.phase;
  if(key===C.hudKey)return; C.hudKey=key;
  $('#dscOil').textContent=r.oil; $('#dscWoke').textContent=C.woke; $('#dscFail').textContent=CARRY_FAIL;
  $('#dscStatW').classList.toggle('is-bad',C.woke>=CARRY_FAIL-1);
}
function descentFrame(raw){
  const C=DESC, G=DSC_GAME[C.k];
  G.step(Math.min(.05,raw));
  if(C.phase==='out'&&!C.held&&C.t-Math.max(C.liftT,C.endAt)>=DSC_CARD){C.phase='card'; dscCard('result');}
  dscHud();
  const o=$('#dscOverlay'), cv=$('#dscCv'), w=Math.round(o.clientWidth*DPR), h=Math.round(o.clientHeight*DPR);
  if(cv.width!==w||cv.height!==h){cv.width=w; cv.height=h;}
  C.geo=null;
  G.draw(cv.getContext('2d'),w,h,performance.now()/1000);
}
/* one thumb, anywhere but the very edges, which belong to the system's back swipe. A cancelled touch is only a lift: it never
   stumbles, wakes, drops or fails anything. A descent's down() may refuse a touch (nothing there to take) */
function dscXY(ev){const r=$('#dscOverlay').getBoundingClientRect(); return [ev.clientX-r.left,ev.clientY-r.top];}
$('#dscCv').addEventListener('pointerdown',ev=>{
  if(!DESC.active)return; ev.preventDefault();
  if(DESC.phase!=='walk'&&DESC.phase!=='out')return;
  if(ev.pointerType!=='mouse'&&(ev.clientX<DSC_EDGE||ev.clientX>innerWidth-DSC_EDGE))return;
  const G=DSC_GAME[DESC.k]; if(G.down&&G.down(ev)===false)return;
  DSC_PTR.add(ev.pointerId); DESC.held=true; DESC.heldEver=true;
});
window.addEventListener('pointermove',ev=>{if(DESC.active&&DSC_PTR.has(ev.pointerId)){const G=DSC_GAME[DESC.k]; if(G.move)G.move(ev);}});
function dscLift(ev){if(!DSC_PTR.delete(ev.pointerId))return;
  if(DESC.active){const G=DSC_GAME[DESC.k]; if(G.up)G.up(ev,ev.type==='pointercancel');}
  if(!DSC_PTR.size&&DESC.active){DESC.held=false; DESC.liftT=DESC.t;}}
window.addEventListener('pointerup',dscLift); window.addEventListener('pointercancel',dscLift);
/* the page loses focus mid-touch: as a cancel */
function dscLetGo(){if(!DESC.active||!DSC_PTR.size)return; const G=DSC_GAME[DESC.k]; if(G.up)G.up(null,true); DSC_PTR.clear(); DESC.held=false; DESC.liftT=DESC.t;}
window.addEventListener('blur',dscLetGo);
$('#dscOverlay').addEventListener('contextmenu',ev=>ev.preventDefault());
/* the card goes on click, never on pointerdown (rule 5): it shows only once the thumb has been up a while anyway */
$('#dscCard').addEventListener('click',()=>{
  if(!DESC.active)return;
  const k=$('#dscCard').dataset.kind;
  if(k==='tip'&&DESC.phase==='tip'){tipSeen(DSC_GAME[DESC.k].tip); $('#dscCardWrap').hidden=true; DESC.phase='walk'; DESC.hudKey='';}
  else if(k==='result'&&DESC.phase==='card')descentFinish();
});

