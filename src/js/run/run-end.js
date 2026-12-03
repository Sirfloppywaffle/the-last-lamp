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

