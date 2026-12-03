/* ---------------- loop ---------------- */
let last=performance.now(), uiAcc=0;
/* Battery (10 Nov 2026). A board that is not moving (the pause menu, a landing, the dark held) was painted again every frame, 120
   times a second on the Fold: now it is painted when something changes (forceUI() marks it) and ten times a second besides.
   And Settings can hold the whole game to 60 frames a second on a faster screen (ll-fps: 'smooth' the screen's own, 'battery' 60). */
let boardDirty=true, stillAcc=0, fpsMode=store.get('ll-fps','smooth')==='battery'?'battery':'smooth', frameDue=0;
/* developer mode: what a frame costs on this device, in milliseconds (the simulation, the painting) and frames a second */
const PERF={sim:0,draw:0,fps:0,n:0,t0:0,on:false};
let slowT=0, frameEMA=16;
function watchPerf(rawMs){
  /* a wave, or a walk in Saltmouth with nothing open over it */
  const town=TWN.on&&$('#modal').hidden;
  if(gfxLite||document.hidden||(!town&&(!F||paused||F.phase!=='wave')))return;
  frameEMA=frameEMA*.95+Math.min(rawMs,100)*.05;
  slowT=frameEMA>30?slowT+rawMs/1000:Math.max(0,slowT-rawMs/2000);
  if(slowT>4&&!store.get('ll-gfx-auto',false)){
    gfxLite=true; store.set('ll-gfx-lite',true); store.set('ll-gfx-auto',true);
    hint('Visual effects switched to Lite so the game runs smoother. You can change this in Settings.',5200);
  }
}
function frame(now){
  requestAnimationFrame(frame);
  /* Battery: on a screen faster than 60 a second, every frame that comes less than 15 ms after the last one drawn is let go */
  if(fpsMode==='battery'){if(now<frameDue-3)return; frameDue=Math.max(frameDue+1000/60,now-4);}
  if(devOn){PERF.n++; if(now-PERF.t0>=1000){PERF.fps=Math.round(PERF.n*1000/(now-PERF.t0)); PERF.n=0; PERF.t0=now; perfShow();}}
  else if(PERF.on){PERF.on=false; $('#perfLine').hidden=true;}
  /* the grid hums while live current runs on a floor being played */
  try{AUDIO.hum(F&&run&&!paused&&$('#title').hidden&&F.grid&&F.grid.edges.some(e=>e.live)&&(F.phase==='wave'||F.phase==='build')?(F.phase==='wave'?.05:.025):0);}catch(e){}
  watchPerf(now-last);
  const raw=Math.min(.05,(now-last)/1000); last=now;
  try{
    if(DESC.active)descentFrame(raw);
    else if(TWN.on)townFrame(raw);
    else if(!$('#title').hidden)drawTitle(now/1000);
    /* REVIEW(Claude) 4: this frame() FIND was rebased onto v12's substep loop (update(raw*speed) is gone) */
    else if(MAP_SYS.active){
      if(MAP_SYS.anim){
        MAP_SYS.t += raw; 
        if(MAP_SYS.t >= MAP_SYS.dur){
          MAP_SYS.active = false;
          $('#mapOverlay').hidden = true;
          if(F) F.showHints();
        }
      }
      const mcv = $('#mapCv');
      const mw = $('#mapOverlay').clientWidth * DPR, mh = $('#mapOverlay').clientHeight * DPR;
      if(mcv.width !== mw || mcv.height !== mh) { mcv.width = mw; mcv.height = mh; }
      drawMap(mcv.getContext('2d'), mw, mh, now/1000);
    }
    else if(F&&run){
      if(artWarmQ.length)artWarmStep(F.phase==='wave'?1.5:4);
      {const bc=$('#bossCard'); if(!F.intro){if(!bc.hidden)bc.hidden=true;} else bc.classList.toggle('held',paused);}
      if(F.blocking&&$('#modal').hidden&&!F.peek)showModal(F.blocking);
      const p0=devOn?performance.now():0;
      {let sim=raw*speed; while(sim>1e-6&&!paused&&F&&F.phase!=='won'){const d=Math.min(.05,sim); update(d); sim-=d;}}
      const p1=devOn?performance.now():0;
      /* nothing moves on a paused board except what you do to it: paint on a change, and ten times a second for whatever is left */
      if(!paused||F.intro||F.shake>0){render(); boardDirty=false; stillAcc=0;}
      else{stillAcc+=raw; if(boardDirty||stillAcc>=.1){render(); boardDirty=false; stillAcc=0;}}
      if(devOn){const p2=performance.now(); PERF.sim+=(p1-p0-PERF.sim)*.1; PERF.draw+=(p2-p1-PERF.draw)*.1;}
      uiAcc+=raw;
      if(uiAcc>.2){uiAcc=0; tickUI(); coachPoll();}
    }
  }catch(err){reportError(err);}
}

/* REVIEW(Claude) 8: listen for click, not pointerdown. On a touchscreen the tap's click arrives after the finger lifts;
   if the overlay is already gone it lands on whatever is underneath (a skip-tap over Call the dark started the wave).
   REVIEW(Claude) 7: closing the still map goes back to the pause menu; on the landing, the landing comes back by itself. */
$('#mapOverlay').addEventListener('click', ev => {
  if (MAP_SYS.anim) { MAP_SYS.t = MAP_SYS.dur; return; }
  MAP_SYS.active = false; $('#mapOverlay').hidden = true;
  if (F && !F.blocking) { if (canPause()) openPause(); else paused = false; }
});

$('#modal').addEventListener('click', ev => {
  if (!allowModalInput(ev)) {
    ev.stopPropagation();
    ev.preventDefault();
  }
}, true);

/* ---------------- wiring ---------------- */
$('#verLine').textContent='Version '+GAME_VERSION+(window.LL_STORE_NS?' · preview build':'');
$('#callBtn').onclick=callWave;
$('#bookTitleBtn').onclick=()=>openBook('title');
$('#bonesBtn').onclick=()=>{AUDIO.init(); bonesPractice();};
$('#speedBtn').onclick=toggleSpeed;
$('#holdBtn').onclick=toggleHold;
$('#peekBtn').onclick=peekBack;
$('#pauseBtn').onclick=openPause;
$('#settingsBtn').onclick=()=>openSettings(false);
$('#descendBtn').onclick=()=>{
  AUDIO.init();
  if(lastSave&&lastSave.run){
    showModal({title:'Start a new descent?',body:'Your saved run on '+FLOORS[lastSave.run.floor].name+' will be lost.',
      actions:[{label:'Start fresh',primary:true,fn:()=>{closeModal(); openKitPicker();}},{label:'Keep my run',fn:closeModal}]});
  }else openKitPicker();
};
$('#hallBtn').onclick=()=>{AUDIO.init(); openHall();};
$('#townBtn').onclick=()=>{AUDIO.init(); townOpen();};
$('#continueBtn').onclick=()=>{AUDIO.init(); if(lastSave&&lastSave.run)resumeFrom(lastSave);};
/* the rules open on top, where they can be seen, instead of unfolding below the fold of the title screen */
$('#rulesBtn').onclick=()=>showRules(false);
document.addEventListener('keydown',e=>{
  if(DESC.active)return;
  if(e.key==='Escape'||e.key==='p'||e.key==='P'){
    if(pauseOpen){resumeGame(); return;}
    if($('#modal').hidden||(F&&F.phase==='draft'))openPause();
  }else if(e.key===' '&&$('#modal').hidden&&$('#title').hidden&&!paused){e.preventDefault(); callWave();}
});
/* screen off or tab hidden mid-wave: stop and show the pause menu */
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)dscLetGo();
  if(document.hidden&&F&&!paused&&$('#modal').hidden&&canPause())openPause();
  /* the music sleeps with the screen and wakes with it */
  const c=AUDIO.ctx;
  if(c){try{if(document.hidden){if(c.state==='running')c.suspend();}else if(c.state==='suspended')c.resume();}catch(e){}}
});
window.addEventListener('pagehide',()=>{try{if(AUDIO.ctx&&AUDIO.ctx.state==='running')AUDIO.ctx.suspend();}catch(e){}});
let rzPending=false;
function queueLayout(){if(rzPending)return; rzPending=true; requestAnimationFrame(()=>{rzPending=false; layout(); if(F)forceUI(); moreCue();});}
window.addEventListener('resize',queueLayout);
document.addEventListener('fullscreenchange',queueLayout);
if(window.ResizeObserver){try{new ResizeObserver(queueLayout).observe($('#stage'));}catch(e){}}

const hot=window.claude&&window.claude.hot;
if(hot&&typeof hot.snapshot==='function'){
  try{hot.snapshot(()=>({save:(F&&run&&F.phase!=='over'&&F.phase!=='won'&&$('#title').hidden)?lastSave:null}));}catch(e){}
}
function start(data){
  deedsMigrate();
  warmPortraits();
  layout();
  if(data&&data.save&&data.save.run)resumeFrom(data.save);
  else{showTitle(); if(townData().startInTown)townOpen();}
  requestAnimationFrame(frame);
}
if(hot&&typeof hot.ready==='function')hot.ready(start); else start((hot&&hot.data)||{});
})();
