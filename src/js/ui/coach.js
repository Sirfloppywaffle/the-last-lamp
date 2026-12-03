/* where the walkthrough or a tip can appear: a floor being played, nothing else on top */
function coachFree(){return !!(F&&run&&performance.now()-(F.born||0)>1800&&(F.phase==='build'||F.phase==='wave')&&!F.intro&&!MAP_SYS.active&&$('#modal').hidden&&$('#title').hidden);}
function coachOffer(){
  showModal({kind:'coach',title:'First time down here?',body:'A short walkthrough shows you the lamp, the light and your first ward, by doing it. After that, a tip appears the first time you meet something new.',
    actions:[{label:'Show me',primary:true,fn:()=>{closeModal(); coachRun('walk','walk',coachWalkSteps());}},
             {label:'I know the way',fn:()=>{closeModal(); const t=tut(); t.walk='skipped'; tutSave(t); hint('Pick a ward below, then tap a lit tile. Tap the lamp or any ward to upgrade it.',5200);}}]});
}
function coachRun(kind,key,list){
  list=list.filter(s=>!(s.skip&&s.skip()));
  if(!list.length)return;
  Object.assign(COACH,{on:true,kind,key,list,i:0,held:false});
  tipHolds(true);
  /* a tip that turns up mid-wave holds the wave while it's read */
  if(kind==='tip'&&F.phase==='wave'&&!paused){paused=true; COACH.held=true;}
  coachEnter();
}
function coachEnter(){
  const s=COACH.list[COACH.i];
  if(s.enter)s.enter();
  /* a walkthrough step that teaches what a tip would counts as that tip, so it isn't told twice */
  if(s.teaches){const t=tut(); if(!t.seen.includes(s.teaches)){t.seen.push(s.teaches); tutSave(t);}}
  const n=COACH.list.length, last=COACH.i===n-1;
  $('#coachStep').textContent=COACH.kind==='walk'?'Walkthrough · '+(COACH.i+1)+' of '+n:'First time'+(n>1?' · '+(COACH.i+1)+' of '+n:'');
  /* a first-time tip leads with its first sentence or two; the rest waits behind More (playtesters: a lot to read while learning) */
  const full=s.text, lead=COACH.kind==='tip'?tipLead(full):full;
  $('#coachTitle').textContent=s.title; $('#coachText').textContent=lead;
  const next=s.until?'':'<button class="btn call" data-coach="next">'+(last?'Got it':'Next')+'</button>';
  $('#coachActs').innerHTML=next+(lead!==full?'<button class="btn" data-coach="more">More</button>':'')+'<button class="btn" data-coach="skip">'+(COACH.kind==='walk'?'Skip walkthrough':'No more tips')+'</button>';
  $('#coach').hidden=false;
  coachPlace(); coachArtDraw(performance.now()/1000);
  if(!COACH.raf)COACH.raf=requestAnimationFrame(coachFrame);
}
/* the opening of a tip: whole sentences, as many as fit in TIP_LEAD letters, and always the first */
const TIP_LEAD=130;
function tipLead(txt){
  if(txt.length<=TIP_LEAD+40)return txt;
  /* a sentence ends at its stop followed by a space: "3.5 tiles" is not an end */
  const re=/[.!?]+['"’”)]*\s+/g; let m, cut=0;
  while((m=re.exec(txt))){const end=m.index+m[0].length; if(cut&&end>TIP_LEAD)break; cut=end; if(end>TIP_LEAD)break;}
  return cut&&cut<txt.length?txt.slice(0,cut).trim():txt;
}
function coachDone(skip){
  const t=tut();
  if(COACH.kind==='walk')t.walk=skip?'skipped':'done';
  else{if(!t.seen.includes(COACH.key))t.seen.push(COACH.key); if(skip)t.off=true;}
  tutSave(t);
  if(COACH.held&&$('#modal').hidden)paused=false;
  Object.assign(COACH,{on:false,list:null,held:false});
  $('#coach').hidden=true; $('#coachRing').hidden=true;
  tipHolds(false);
}
/* leaving the floor (to the title, say) puts the coach away without counting it as seen */
function coachStop(){Object.assign(COACH,{on:false,list:null,held:false}); $('#coach').hidden=true; $('#coachRing').hidden=true; tipHolds(false);}
function coachNext(){
  if(!COACH.on)return;
  if(++COACH.i>=COACH.list.length){coachDone(false); return;}
  coachEnter();
}
/* the ring follows its target, and steps that wait for you move on by themselves; about ten checks a second */
function coachFrame(now){
  if(!COACH.on){COACH.raf=0; return;}
  COACH.raf=requestAnimationFrame(coachFrame);
  coachArtDraw(now/1000);
  if(now-COACH.last<100)return; COACH.last=now;
  if(!F||!run||!$('#title').hidden){coachStop(); return;}
  const s=COACH.list[COACH.i];
  try{
    if(s.until&&s.until()){coachNext(); return;}
    /* put the ward down mid-step, and the walkthrough goes back to choosing one */
    if(s.back&&s.back()&&COACH.i>0){COACH.i--; coachEnter(); return;}
  }catch(err){reportError(err);}
  coachPlace();
}
function coachPlace(){
  const s=COACH.list[COACH.i], box=$('#coach'), ring=$('#coachRing');
  let t=null; try{t=s.target?s.target():null;}catch(err){t=null;}
  if(t){
    const p=5; ring.hidden=false;
    ring.style.left=(t.left-p)+'px'; ring.style.top=(t.top-p)+'px'; ring.style.width=(t.width+2*p)+'px'; ring.style.height=(t.height+2*p)+'px';
    ring.style.borderRadius=t.round?'50%':'12px';
  }else ring.hidden=true;
  const hud=$('#hud').getBoundingClientRect(), bar=$('#cmdbar').getBoundingClientRect();
  const inHud=t&&t.left<hud.right&&t.left+t.width>hud.left&&t.top<hud.bottom&&t.top+t.height>hud.top;
  const D=inHud?bar:hud, w=Math.min(innerWidth-12,Math.max(240,Math.min(520,D.width-12)));
  box.style.width=w+'px';
  box.style.left=clamp(D.left+(D.width-w)/2,6,innerWidth-w-6)+'px';
  if(inHud){box.style.top='auto'; box.style.bottom=Math.max(6,innerHeight-D.bottom+4)+'px';}
  else{box.style.bottom='auto'; box.style.top=Math.max(6,D.top+4)+'px';}
}
/* checked with the HUD, five times a second: is there a tip to give? */
function coachPoll(){
  if(!F||!run)return;
  const t=tut(); if(t.off)return;
  /* a creature you meet keeps its tip in line, even if another tip is up or it dies before its turn */
  F.tipMet=F.tipMet||{};
  if(F.phase==='wave')for(const k in TIPS){const tip=TIPS[k];
    if(!tip.foe||F.tipMet[k]||t.seen.includes(k))continue;
    for(let i=0;i<F.foes.length;i++){const o=F.foes[i]; if(!o.dead&&o.d>1.2&&tip.foe(o)){F.tipMet[k]=o; break;}}}
  if(COACH.on||!coachFree())return;
  /* creature tips first: they are the ones that can't wait */
  for(const pass of [true,false])for(const k in TIPS){
    const tip=TIPS[k];
    if(tip.where||!!tip.foe!==pass||t.seen.includes(k))continue;
    let e=null;
    if(tip.foe){
      if(!F.tipMet[k])continue;
      e=F.tipMet[k];
      /* point at the one met if it still lives, otherwise at any other of its kind on the board */
      if(e.dead){e=null; for(let i=0;i<F.foes.length;i++){const o=F.foes[i]; if(!o.dead&&tip.foe(o)){e=o; break;}}}
    }
    else if(!tip.when())continue;
    const list=tip.steps?tip.steps(e):[{title:tip.title,text:tip.text,art:tip.art,target:e?(()=>e.dead?null:coachBoard(e.x,e.y,Math.max(.6,e.def.r*1.6))):tip.target}];
    coachRun('tip',k,list);
    return;
  }
}
$('#coachActs').addEventListener('click',ev=>{
  const b=ev.target.closest('[data-coach]'); if(!b||!COACH.on)return;
  if(b.dataset.coach==='more'){$('#coachText').textContent=COACH.list[COACH.i].text; b.remove(); coachPlace(); return;}
  if(b.dataset.coach==='next')coachNext(); else coachDone(true);
});
