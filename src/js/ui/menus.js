/* ---------------- settings, modal, pause & title ---------------- */
let modalShownAt = 0;
let lastInputStart = 0;
['pointerdown', 'touchstart'].forEach(type => {
  window.addEventListener(type, () => { lastInputStart = performance.now(); }, { passive: true, capture: true });
});
window.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') lastInputStart = performance.now();
}, { passive: true, capture: true });

function allowModalInput(e) {
  if (!e || !e.isTrusted || !lastInputStart || e.detail === 0) return true;
  return (lastInputStart >= modalShownAt + 150);
}

/* ---------------- install and offline (10 Nov 2026) ----------------
   Two small files stand beside the game, with Criss's leave (the game itself is still this one file): manifest.webmanifest, which
   lets a phone install it to the home screen and open it with no browser bars, and sw.js, a service worker that keeps the page, the
   icons and the fonts on the device so it plays with no signal. The worker always asks the network for the page first, so an
   installed game is today's game whenever it is opened with a signal; when the network is too slow to wait for, it opens the kept
   one and tells the page a newer one has arrived ('ll-update'), and the title offers it (#updBtn).
   None of this runs for a file opened from disk (the tests) or for a pull request's preview (LL_STORE_NS): a preview must never be
   kept in place of the real game. */
const INSTALL={evt:null,web:false,update:false};
(function(){
  const h=location.hostname;
  INSTALL.web=(location.protocol==='https:'||h==='localhost'||h==='127.0.0.1')&&!window.LL_STORE_NS;
  if(!INSTALL.web)return;
  const l=document.createElement('link'); l.rel='manifest'; l.href='manifest.webmanifest'; document.head.appendChild(l);
  window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault(); INSTALL.evt=ev;});
  window.addEventListener('appinstalled',()=>{INSTALL.evt=null;});
  if(!('serviceWorker' in navigator))return;
  navigator.serviceWorker.addEventListener('message',ev=>{if(ev.data&&ev.data.type==='ll-update'){INSTALL.update=true; $('#updBtn').hidden=false;}});
  window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});});
})();
function installed(){try{return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;}catch(e){return false;}}
function installRow(){
  if(!INSTALL.web)return '';
  const note=t=>'<p class="note" style="margin:6px 0 0;font-size:.78rem;color:var(--ash)">'+t+'</p>';
  if(installed())return '<p class="note" style="margin:14px 0 0;font-size:.86rem;color:var(--bone)">Installed on this device.</p>'+note('It plays with no signal, and loads the newest version whenever it opens with one.');
  if(INSTALL.evt)return '<button class="btn" id="installBtn" style="width:100%;margin-top:14px">Install the game on this device</button>'+note('It opens from your home screen with no browser bars, plays with no signal, and keeps itself up to date. Your save comes with it.');
  return '<p class="note" style="margin:14px 0 0;font-size:.86rem;color:var(--bone)">Install: open your browser’s menu and choose Add to Home screen.</p>'+note('It then plays with no signal and keeps itself up to date.');
}
function artLabel(){return 'Board art: '+(boardArt==='pixel'?'Pixel':'Painted');}
function fpsLabel(){return 'Frame rate: '+(fpsMode==='battery'?'Battery (60)':'Smooth (the screen’s own)');}
function openSettings(fromPause){
  paused=true;
  const row=(id,lbl,val)=>`<label style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px;color:var(--bone);font-weight:500;">${lbl} <input type="range" id="${id}" min="0" max="1" step="0.05" value="${val}"></label>`;
  showModal({
    kind:'settings', title:'Settings',
    html: row('vMast','Master Volume', VOL.master) + row('vMus','Music Volume', VOL.bgm) + row('vSfx','SFX Volume', VOL.sfx)
      + '<button class="btn" id="gfxBtn" style="width:100%;margin-top:4px">Visual effects: '+(gfxLite?'Lite':'Full')+'</button><p class="note" style="margin:6px 0 0;font-size:.78rem;color:var(--ash)">Lite drops fog, drifting dust, stains and rim light, for slower phones.</p>'
      + '<button class="btn" id="capBtn" style="width:100%;margin-top:14px">'+capLabel()+'</button><p class="note" style="margin:6px 0 0;font-size:.78rem;color:var(--ash)">Writes every bell and toll on the board where it rings, for playing without sound. Auto turns it on whenever the sound is muted.</p>'
      + '<button class="btn" id="artBtn" style="width:100%;margin-top:14px">'+artLabel()+'</button><p class="note" style="margin:6px 0 0;font-size:.78rem;color:var(--ash)">Pixel is how the stair looks now, like the town above it. Painted is how it looked before. Nothing about play changes.</p>'
      + '<button class="btn" id="fpsBtn" style="width:100%;margin-top:14px">'+fpsLabel()+'</button><p class="note" style="margin:6px 0 0;font-size:.78rem;color:var(--ash)">Battery holds the game to 60 frames a second on a faster screen. It looks the same and runs cooler.</p>'
      + '<button class="btn" id="hapBtn" style="width:100%;margin-top:10px">Vibration: '+(store.get('ll-haptic',true)?'On':'Off')+'</button>'
      + '<button class="btn" id="townSetBtn" style="width:100%;margin-top:14px">'+townSetLabel()+'</button><p class="note" style="margin:6px 0 0;font-size:.78rem;color:var(--ash)">Opens the game in Saltmouth, the town above the stair, instead of on the title.'+(devOn?' Developer mode: not kept.':'')+'</p>'
      + installRow()
      + '<button class="btn" id="tutBtn" style="width:100%;margin-top:14px">Replay the walkthrough and tips</button>',
    actions:[{label:fromPause?'Back':'Close', primary:true, fn:()=>{if(fromPause)openPause(); else closeModal();}}]
  });
  ['vMast','vMus','vSfx'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.oninput = (e) => {
      const v = parseFloat(e.target.value);
      if(id==='vMast') VOL.master = v;
      if(id==='vMus') VOL.bgm = v;
      if(id==='vSfx') VOL.sfx = v;
      store.set('ll-vol', VOL);
      AUDIO.updateVols();
      if(id==='vSfx') AUDIO.place(); 
    };
  });
  const ib=document.getElementById('installBtn');
  if(ib)ib.onclick=()=>{const e=INSTALL.evt; if(!e)return; INSTALL.evt=null; ib.disabled=true; try{e.prompt();}catch(_){}};
  const tb=document.getElementById('tutBtn');
  if(tb)tb.onclick=()=>{tutSave({walk:'',seen:[],off:false}); tb.textContent='They return on your next descent';};
  const cb=document.getElementById('capBtn');
  if(cb)cb.onclick=()=>{const c=store.get('ll-captions',null); store.set('ll-captions',c===null?true:c===true?false:null); cb.textContent=capLabel();};
  const ab=document.getElementById('artBtn');
  if(ab)ab.onclick=()=>{boardArtSet(boardArt==='pixel'?'painted':'pixel'); ab.textContent=artLabel();};
  const fb=document.getElementById('fpsBtn');
  if(fb)fb.onclick=()=>{fpsMode=fpsMode==='battery'?'smooth':'battery'; store.set('ll-fps',fpsMode); frameDue=0; fb.textContent=fpsLabel();};
  const hb=document.getElementById('hapBtn');
  if(hb)hb.onclick=()=>{const v=!store.get('ll-haptic',true); store.set('ll-haptic',v); hb.textContent='Vibration: '+(v?'On':'Off'); if(v)buzz(30);};
  const sb=document.getElementById('townSetBtn');
  if(sb)sb.onclick=()=>{const T=townData(); T.startInTown=!T.startInTown; townSave(); sb.textContent=townSetLabel();};
  const gb=document.getElementById('gfxBtn');
  if(gb)gb.onclick=()=>{gfxLite=!gfxLite; store.set('ll-gfx-lite',gfxLite); gb.textContent='Visual effects: '+(gfxLite?'Lite':'Full');};
}

function townSetLabel(){return 'Start in Saltmouth: '+(townData().startInTown?'On':'Off');}
function showModal(o){
  modalShownAt = performance.now();
  $('#modal .box').classList.toggle('wide',!!o.wide);
  $('#mTitle').textContent=o.title;
  $('#mTitle').className=o.bad?'bad':'';
  $('#mBody').innerHTML=(o.body||'')+(o.note?'<br><span class="note">'+o.note+'</span>':'');
  const ch=$('#mChoices'); ch.innerHTML=''; ch.className=o.html?'':'choices'+(o.doors?' is-doors':'')+(o.bones?' is-bones':'');
  (o.choices||[]).forEach(c=>{
    const b=document.createElement('button'); b.className='choice '+(c.cls||'')+(c.ic?' has-ic':'');
    /* the descent's pixel UI: a picture of what the choice is (c.ic), and the small ones that ride on it (c.ics); no text, so
       what a card says is unchanged */
    const ic=c.ic?'<i class="ch-ics" aria-hidden="true"><i class="ui-ic ui-ic-'+c.ic+'"></i>'+(c.ics||[]).map(k=>'<i class="ui-ic ui-ic-'+k+' ch-sm"></i>').join('')+'</i>':'';
    b.innerHTML=ic+'<span class="tg">'+c.tag+'</span><b>'+c.title+'</b><span>'+c.sub+'</span>';
    b.onclick=()=>{try{c.fn();}catch(err){reportError(err);}};
    ch.appendChild(b);
  });
  if(o.html)ch.innerHTML=o.html;
  const ac=$('#mActions'); ac.innerHTML=''; ac.className='mactions'+(o.stack?' stack':'');
  (o.actions||[]).forEach(a=>{
    const b=document.createElement('button'); b.className='btn'+(a.primary?' call':''); b.textContent=a.label; b.onclick=a.fn; ac.appendChild(b);
  });
  $('#modal').hidden=false;
  pauseOpen=o.kind==='pause';
  const first=ac.querySelector('button.call')||ac.querySelector('button')||ch.querySelector('button'); if(first)first.focus({preventScroll:true});
  moreCue();
}
/* when a box holds more than the screen shows, say so (Criss tapped the rules, saw nothing new, and thought it was broken) */
function moreCue(){
  const b=$('#modal .box'), more=!$('#modal').hidden&&b.scrollHeight-b.scrollTop-b.clientHeight>8;
  $('#mMore').hidden=!more;
}
$('#modal .box').addEventListener('scroll',moreCue,{passive:true});
/* tapping the cue jumps straight to the bottom (on click, never pointerdown: rule 5); the cue hides itself once there. A jump,
   not a glide: a long glide outlived a closed box and dragged the next one opened away from its top */
$('#mMoreBtn').addEventListener('click',()=>{const b=$('#modal .box'); b.scrollTop=b.scrollHeight; moreCue();});
function closeModal(){$('#modal').hidden=true; pauseOpen=false;}
function canPause(){return !!(F&&run&&!DESC.active&&$('#title').hidden&&(F.phase==='build'||F.phase==='wave'||F.phase==='draft'));}
function isFull(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
async function toggleFull(){
  const el=document.documentElement;
  try{
    if(isFull()){
      if(document.exitFullscreen)await document.exitFullscreen(); else if(document.webkitExitFullscreen)document.webkitExitFullscreen();
      fsNote='';
    }else{
      if(el.requestFullscreen)await el.requestFullscreen({navigationUI:'hide'});
      else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen();
      else throw new Error('no fullscreen');
      try{if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape');}catch(e){}
      fsNote='';
    }
  }catch(e){
    fsNote='This viewer will not go full screen. Turn the device sideways for the wide map, or open the link in your browser where full screen is allowed.';
  }
}
function openPause(){
  if(!canPause())return;
  paused=true;
  const rel=run.relics.length?'Relics: '+run.relics.map(k=>RELICS[k].n).join(', ')+'. ':'';
  const named=F.named?'Named this floor: '+FOES[F.named].n+'. ':'';
  const om=(F.trial?'Trial: '+TRIALS[F.trial].n+'. '+TRIALS[F.trial].d+' ':'')+(F.omen?'Omen: '+OMENS[F.omen].n+'. '+OMENS[F.omen].d+' ':'');
  const kt=KITS[kit()]?KITS[kit()].n+'. ':'';
  const mp=mapTag()?'The stair here: '+F.def.mapN+'. ':'';
  showModal({kind:'pause',title:'Paused',body:'The dark waits with you. '+kt+mp+om+rel+named+seedLine(false),stack:true,
    note:(fsNote?fsNote+' ':'')+(F.phase==='wave'?'Quitting now resumes from just before this wave.':F.phase==='draft'?'The stair is still waiting for you. Resume to go on.':'Your run is saved at every break between waves.'),
    actions:[
      {label:'Resume',primary:true,fn:resumeGame},
      ...(IS_IPHONE?[]:[{label:isFull()?'Leave full screen':'Full screen',fn:async()=>{await toggleFull(); setTimeout(()=>{layout(); forceUI(); if(fsNote)openPause(); else resumeGame();},250);}}]),
      {label:'Settings',fn:()=>openSettings(true)},
      {label:'Speed: '+speed+'×',fn:()=>{toggleSpeed(); openPause();}},
      {label:'Rules',fn:()=>showRules(true)},
      {label:'The Grimoire',fn:()=>openBook('pause')},
      {label:'View map',fn:()=>{closeModal(); showMap(false, run.floor, run.floor, '');}},
      ...(devOn?[{label:'Developer',fn:()=>openDevMode('')}]:[]),
      {label:'Save and quit to title',fn:()=>{closeModal(); showTitle();}}
    ]});
}
function resumeGame(){
  closeModal();
  if(F&&F.blocking){showModal(F.blocking); return;}
  paused=false;
}
function showRules(fromPause){
  paused=true;
  $('#modal .box').scrollTop=0;
  showModal({title:'How the dark works',html:'<ul>'+$('#rulesList').innerHTML+'</ul>',
    actions:[{label:fromPause?'Back':'Close',primary:true,fn:()=>{if(fromPause)openPause(); else closeModal();}}]});
}
/* hold the dark: everything on the stair stops, and you go on building (Criss, 10 Nov 2026: it only paused, and it wore the
   pause menu's sign). The board takes taps while it is held (the input handler asks held): place, upgrade, dismantle, at a wave's
   prices, so nothing set down here comes back whole as it would between waves (fresh only counts in the build phase). Rites wait
   (castRite asks paused) and souls cannot be bound: both are played against the clock, and the clock is stopped. */
let held=false;
function toggleHold(){
  if(!F||F.phase==='over'||F.phase==='won'||!$('#modal').hidden)return;
  if(held){held=false; paused=false;} else if(!paused){held=true; paused=true; mode=null;}
  syncHold(); forceUI();
}
const HOLD_ICON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 3h12v2h-1.2v2.6c0 1.5-.8 2.9-2.1 3.7l-.9.7.9.7c1.3.8 2.1 2.2 2.1 3.7V19H18v2H6v-2h1.2v-2.6c0-1.5.8-2.9 2.1-3.7l.9-.7-.9-.7C8 10.500 7.2 9.100 7.2 7.600V5H6z" fill="currentColor"/><path d="M9.200 5h5.600v2.400c0 .9-.5 1.700-1.300 2.200L12 10.600l-1.500-1c-.8-.5-1.300-1.300-1.300-2.200z" fill="#0b0d0f"/></svg>', PLAY_ICON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>';
function syncHold(){if(held&&!paused)held=false; const b=$('#holdBtn'), ic=held?PLAY_ICON:HOLD_ICON; if(b.dataset.ic!==ic){b.innerHTML=ic; b.dataset.ic=ic;} b.classList.toggle('on',held); b.setAttribute('aria-label',held?'Let the dark move again':'Hold the dark and build'); $('#heldPill').hidden=!held;}
function toggleSpeed(){speed=speed===1?2:speed===2?3:1; $('#speedBtn').textContent=speed+'×';}
function showTitleLine(){
  const b=store.get('ll-best',{floor:0,wins:0})||{floor:0,wins:0}, m=meta();
  $('#bestLine').textContent=(b.floor?'Deepest so far: floor '+b.floor+' of 5'+(b.wins?' · Lamps carried to morning: '+b.wins:'')+' · ':'')+'Embers: '+m.embers+(m.depth?' · Deeper Dark '+m.depth:'');
}
function showTitle(){
  paused=true;
  lastSave=store.get(SAVEKEY,null)||lastSave;
  const b=store.get('ll-best',{floor:0,wins:0})||{floor:0,wins:0};
  showTitleLine();
  const cb=$('#continueBtn');
  if(lastSave&&lastSave.run){
    cb.hidden=false;
    $('#contSub').textContent=lastSave.draft?FLOORS[lastSave.run.floor].name+' cleared · on the stair':FLOORS[lastSave.run.floor].name+' · wave '+(lastSave.wave+1)+' next';
    $('#descendBtn').classList.remove('call');
  }else{cb.hidden=true; $('#descendBtn').classList.add('call');}
  $('#bonesBtn').hidden=!devOn;
  titleSubs();
  /* the light is struck once; a title come back to with the sound already awake is already lit */
  if(!TITLE.lit&&AUDIO.ctx)titleStrike(true);
  $('#titleStrike').hidden=TITLE.lit; $('#title .title-inner').hidden=!TITLE.lit;
  $('#title').hidden=false;
}
/* the menu says what it knows: the run you left, what Saltmouth holds, how much of the Grimoire is found, the embers to spend.
   The town is read as it is stored, never through townData(), so looking at the title changes nothing */
function titleSubs(){
  const r=lastSave&&lastSave.run, K=r&&KITS[r.kit];
  $('#contRun').textContent=r?[K&&K.n,r.oilMax?'oil '+Math.max(0,Math.round(r.oil))+' of '+r.oilMax:'',Array.isArray(r.relics)&&r.relics.length?r.relics.length+(r.relics.length===1?' relic':' relics'):''].filter(Boolean).join(' \u00b7 '):'';
  $('#descSub').textContent=r?'A new stair':'Five floors down';
  const T=store.get('ll-town',null), res=T&&T.res, have=[];
  if(res)for(const [k,one,many] of [['timber','timber','timber'],['iron','iron','iron'],['tallow','tallow','tallow'],['curios','curio','curios']])if(res[k]>0)have.push(res[k]+' '+(res[k]===1?one:many));
  $('#townSub').textContent=have.length?have.slice(0,3).join(' \u00b7 '):'The town above the stair';
  const C=codex(); $('#bookSub').textContent=(C.foes.size+C.relics.size)+' of '+(SPAWNABLE.length+Object.keys(RELICS).length)+' found';
  $('#hallSub').textContent=meta().embers+' embers';
}

