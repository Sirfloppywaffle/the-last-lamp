/* ---------------- dev mode ----------------
   Hidden: tap the "The Last Lamp" heading on the title screen 7 times quickly to switch it on or off.
   When on, the pause menu gains a Developer entry. Nothing in normal play can open it. */
let devOn=!!store.get('ll-dev',false);
const DEV_ACTS={
  dark(){window.devNoDark=!window.devNoDark; F.L=lightsNow(); forceUI(); return window.devNoDark?'Darkness off':'Darkness on';},
  cheat(){run.ess+=2000; run.baseOilMax=Math.max(run.baseOilMax||run.oilMax,99); updateOilMax(); run.oil=run.oilMax; forceUI(); return '+2000 essence, oil full';},
  unlock(){
    Object.keys(HORRORS).forEach(k=>run.roster[k]=Math.max(run.roster[k]||0,5));
    Object.keys(RELICS).forEach(k=>{if(!RELICS[k].curse)addRelic(k);});
    Object.keys(WARDS).forEach(k=>{if(!run.wards.includes(k)&&!WARDS[k].raised)run.wards.push(k);});
    Object.keys(RITES).forEach(k=>{if(!run.rites.includes(k))run.rites.push(k);});
    forceUI(); return 'Everything unlocked';
  },
  patron(){F.patronCalled=false; if(F.phase!=='build')return 'Only between waves'; closeModal(); paused=false; const po=patronOffer(); if(!po)return 'They have nothing left to give'; openOffer(po.o,po.p); return null;},
  /* a conjunction in the third card, from any patron who can bring one */
  conj(){F.patronCalled=false; if(F.phase!=='build')return 'Only between waves';
    for(const p of shuffle(Object.keys(PATRONS))){const o=offerSet(p,true); if(o&&o.some(isConj)){closeModal(); paused=false; openOffer(o,p); return null;}}
    return 'Two patrons must both have noticed you, neither claiming you';},
  attention(){addAtt('mother',1); relKey=''; forceUI(); return 'Her Attention is '+attOf('mother');},
  sunatt(){addAtt('sun',1); relKey=''; forceUI(); return 'Its Attention is '+attOf('sun');},
  mouthatt(){addAtt('mouths',1); relKey=''; forceUI(); return 'Its Attention is '+attOf('mouths');},
  kill(){F.foes.slice().forEach(e=>{if(!e.dead)hurt(e,99999);}); return 'Board cleared of creatures';},
  clear(){F.towers=[]; F.salt.clear(); F.L=lightsNow(); selTower=null; forceUI(); return 'All wards removed';},
  /* jump straight to a floor, keeping the run (relics, wards, essence); no landing, no toll. Returns null: the menu stays shut */
  floor(n){
    n=clamp(+n|0,0,FLOORS.length-1);
    run.floor=n; run.omen=null; run.elite=false; run.trial=null; run.next=null;
    MAP_SYS.active=false; $('#mapOverlay').hidden=true;
    beginFloor(null); return null;
  },
  /* win the floor you are on and go to the landing, as if the last wave had broken */
  skip(){
    if(F.phase!=='build'&&F.phase!=='wave')return 'Only while a floor is being fought';
    F.foes.forEach(e=>e.dead=true); F.queue=[]; F.intro=null; $('#bossCard').hidden=true;
    F.wave=F.def.waves.length;
    closeModal(); paused=false; floorCleared(); return null;
  },
  /* previews a kit's reveal; it shows, never saves (rule 24) */
  /* restart this floor under a Trial (or none), to try it without the doors. Nothing is saved but the run itself */
  trial(k){
    if(F.phase!=='build'&&F.phase!=='wave')return 'Only while a floor is being fought';
    run.trial=TRIALS[k]?k:null; run.hallow=null; run.seal=null;
    MAP_SYS.active=false; $('#mapOverlay').hidden=true;
    beginFloor(null); return null;
  },
  /* restart this floor on one of its maps; its water, bodies and chalk are drawn again for the new road */
  mapv(v){
    if(F.phase!=='build'&&F.phase!=='wave')return 'Only while a floor is being fought';
    run.mapv={floor:run.floor,v:clamp(+v|0,0,floorMaps(run.floor).length-1)}; run.hallow=null; run.water=null; run.corpses=null;
    MAP_SYS.active=false; $('#mapOverlay').hidden=true;
    beginFloor(null); return null;
  },
  /* take or drop any relic, cursed ones too (Unlock everything skips those). It shows, never saves: codexSee is silent in dev mode (rule 24) */
  relic(k){if(!RELICS[k])return 'No such relic'; if(run.relics.includes(k)){removeRelic(k); forceUI(); return RELICS[k].n+' dropped';} addRelic(k); forceUI(); return RELICS[k].n+' taken';},
  /* play a descent over this floor: it pays nothing and saves nothing (rule 24) */
  descent(k){if(!DESCENTS[k])return 'No such descent'; if(F.phase!=='build'&&F.phase!=='wave'&&F.phase!=='draft')return 'Not now'; startDescent({practice:true,k}); return null;},
  reveal(k){revealKit(k,KITS[k].deed?'deed':'hall',()=>openDevMode(),false); return null;},
  /* descend the stair a pasted code names, as this kit at this depth. Shows, never saves (rule 24): the code is not kept,
     and the run is a replay, so it leaves no embers */
  seed(){
    const el=$('#seedIn'), v=parseStair(el&&el.value);
    if(v==null)return 'No stair has that code. It reads like BRINE-HOLLOW-7F2A.';
    const k=run.kit, d=run.depth||0;
    MAP_SYS.active=false; $('#mapOverlay').hidden=true;
    closeModal(); clearSave(); newRun(k,d,{seed:v,replay:true}); return null;
  },
  spawn(k){
    if(F.phase==='build'){hint('Call the wave first, then spawn.',2200); return 'Spawns only during a wave';}
    spawnFoe(k,Math.floor(Math.random()*F.nRoots),0); return FOES[k].n+' spawned';
  }
};
function openDevMode(msg){
  if(!F||!run)return;
  paused=true;
  const btn=(act,label,arg,cls)=>'<button class="btn'+(cls?' '+cls:'')+'" data-dev="'+act+'"'+(arg?' data-arg="'+arg+'"':'')+' style="padding:6px 10px;font-size:.8rem">'+label+'</button>';
  const html='<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">'
    +btn('dark',window.devNoDark?'Darkness: off':'Darkness: on')+btn('cheat','Max essence & oil')+btn('unlock','Unlock everything')+btn('patron','A patron: offer now')+btn('conj','A conjunction: offer now')+btn('attention','Mother: Attention +1')+btn('sunatt','Wrong Sun: Attention +1')+btn('mouthatt','Many-Mouthed: Attention +1')+btn('kill','Kill all creatures')+btn('clear','Clear wards')+'</div>'
    +'<h3 style="margin:0 0 8px;font-family:var(--f-display);color:var(--bone)">Floors</h3>'
    +'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">'+FLOORS.map((f,i)=>btn('floor',(i===run.floor?'● ':'')+(i+1)+' · '+f.name,String(i))).join('')+btn('skip','Clear this floor →')+'</div>'
    +'<h3 style="margin:0 0 8px;font-family:var(--f-display);color:var(--bone)">Restart this floor under a Trial</h3>'
    +'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">'+Object.keys(TRIALS).map(k=>btn('trial',(F.trial===k?'● ':'')+TRIALS[k].n,k)).join('')+btn('trial',(F.trial?'':'● ')+'No Trial','none')+'</div>'
    +(floorMaps(run.floor).length>1?'<h3 style="margin:0 0 8px;font-family:var(--f-display);color:var(--bone)">Restart this floor on a map</h3>'
      +'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">'+floorMaps(run.floor).map((m,v)=>btn('mapv',(F.def.mapv===v?'● ':'')+m.n,String(v))).join('')+'</div>':'')
    +'<h3 style="margin:0 0 8px;font-family:var(--f-display);color:var(--bone)">Practise a descent (pays and saves nothing)</h3>'
    +'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">'+Object.keys(DESCENTS).map(k=>btn('descent',DESCENTS[k].n,k)).join('')+'</div>'
    +'<h3 style="margin:0 0 8px;font-family:var(--f-display);color:var(--bone)">Reveal a kit</h3>'
    +'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">'+Object.keys(KITS).filter(k=>k!=='lamplighter').map(k=>btn('reveal',KITS[k].who||KITS[k].n,k)).join('')+'</div>'
    +'<h3 style="margin:0 0 8px;font-family:var(--f-display);color:var(--bone)">Take or drop a relic (● held, † cursed)</h3>'
    +'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">'+Object.keys(RELICS).map(k=>btn('relic',(run.relics.includes(k)?'● ':'')+RELICS[k].n+(RELICS[k].curse?' †':''),k)).join('')+'</div>'
    +'<h3 style="margin:0 0 8px;font-family:var(--f-display);color:var(--bone)">Descend a stair by its code</h3>'
    +'<div class="seed-dev"><input id="seedIn" class="seed-in" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Stair code" placeholder="'+(seedOn()?stairCode(run.seed):'BRINE-HOLLOW-7F2A')+'">'+btn('seed','Descend it')+'</div>'
    +'<h3 style="margin:0 0 8px;font-family:var(--f-display);color:var(--bone)">Spawn on a random path</h3>'
    +'<div style="display:flex;flex-wrap:wrap;gap:6px">'+SPAWNABLE.map(k=>btn('spawn',FOES[k].n,k)).join('')+'</div>';
  showModal({kind:'dev',title:'Developer',body:msg?'<span class="note">'+msg+'</span>':'Test tools. Nothing here is saved as a normal run would be.',html,
    actions:[{label:'Resume',primary:true,fn:resumeGame},{label:'Back',fn:openPause}]});
  $('#mChoices').querySelectorAll('[data-dev]').forEach(b=>b.onclick=()=>{
    let m='';
    try{m=DEV_ACTS[b.dataset.dev](b.dataset.arg);}catch(err){reportError(err); return;}
    if(m!==null)openDevMode(m||'');
  });
}
(()=>{
  let taps=[];
  const h=document.querySelector('#title h1');
  if(!h)return;
  h.addEventListener('pointerdown',()=>{
    const now=performance.now();
    taps=taps.filter(t=>now-t<3000); taps.push(now);
    if(taps.length>=7){
      taps=[]; devOn=!devOn; store.set('ll-dev',devOn); $('#bonesBtn').hidden=!devOn;
      if(!devOn)window.devNoDark=false;
      const b=$('#bestLine'), keep=b.textContent;
      b.textContent=devOn?'Developer tools on. Find them in the pause menu.':'Developer tools off.';
      setTimeout(()=>{b.textContent=keep;},2600);
    }
  });
})();

