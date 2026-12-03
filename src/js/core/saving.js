/* ---------------- saving ---------------- */
function canonTower(t){
  const o=Object.assign({},t,{br:Object.assign({},t.br||{})});
  delete o.st;
  if(ORIENT==='land'){o.c=t.r; o.r=t.c; o.x=t.y; o.y=t.x; o.ang=Math.PI/2-(t.ang||0); if(t.rot!=null)o.rot=Math.PI/2-t.rot;}
  return o;
}
function checkpoint(){
  if(!F||!run)return;
  lastSave={v:2,run:JSON.parse(JSON.stringify(run)),wave:F.wave,
    towers:F.towers.map(canonTower),
    lamp:{br:Object.assign({},F.lamp.br),invested:F.lamp.invested},
    draft:(F.phase==='draft'&&F.draft)?JSON.parse(JSON.stringify(F.draft)):null};
  store.set(SAVEKEY,lastSave);
}
function clearSave(){lastSave=null; store.set(SAVEKEY,null);}
function resumeFrom(s){run=JSON.parse(JSON.stringify(s.run)); if(typeof run.hurtOn!=='number')run.hurtOn=run.floor; if(!Array.isArray(run.ledgerSeen))run.ledgerSeen=ledgerDue(run).map(f=>f.id); if(run.replay||!run.gift||!TOWN_GIFTS[run.gift])run.gift=null; run.haul=haulFix(run.haul); run.rescued=Array.isArray(run.rescued)?run.rescued.filter(k=>TOWN_SOULS[k]):[]; reserveMigrate(); if(!run.kit){run.wards=BASE_WARDS.concat(run.wards.filter(w=>!BASE_WARDS.includes(w)&&WARDS[w])); run.kit='legacy';} run.seenEvents=run.seenEvents||[]; if(run.leech>=LEECH_N)run.leech=LEECH_N-1; if(run.kit==='occultist'&&!run.wards.includes('grasp'))run.wards.splice(2,0,'grasp'); updateOilMax();
  descentStop();
  /* saved at the start of a descent: the toll is paid and the floor counted, so it plays again from the top, then the floor
     begins fresh (a descent this build doesn't know is skipped) */
  /* The Binding saved before its pledge was laid shows the pledge card again; with the pledge out, it plays again from the top
     and the pledge stays out (Criss, round 3) */
  if(run.descent){if(DESCENTS[run.descent.k]){if(run.descent.k==='binding'&&!(run.mini&&run.mini.kind)){pledgeCard(); return;} startDescent(); return;}
    const m=run.descent.msg; run.descent=null; pledgeBack(); MAP_SYS.pendingMsg=m||''; beginFloor(null); return;}
  /* a pledge with no descent to settle it (it should never happen): it comes back, so nothing vanishes */
  pledgeBack();
  beginFloor(s);}
/* the save made as a descent begins: the run as it stands, nothing on the board, no landing */
function descentSave(){lastSave={v:2,run:JSON.parse(JSON.stringify(run)),wave:0,towers:[],lamp:null,draft:null}; store.set(SAVEKEY,lastSave);}

