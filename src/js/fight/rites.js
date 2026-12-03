/* ---------------- rites ---------------- */
/* a rite charge (The Cast): a rite still cooling casts at once. Its wait is set aside while the cast is made, and chargeSettle()
   puts it back and spends the charge once the cast lands, or puts it back and keeps the charge if it never does */
function castRite(k){
  if(!F||paused||F.phase==='over'||F.phase==='won')return;
  if(F.chg&&F.chg.k!==k&&mode===F.chg.k){mode=null; chargeSettle();}
  if(!F.chg&&mode!==k&&chargeable(k)&&(F.cd[k]||0)>0&&chargesNow()>0&&!riteSilent(k)){F.chg={k,left:F.cd[k]}; F.cd[k]=0;}
  castRiteNow(k); chargeSettle();
}
function castRiteNow(k){
  if(!F||paused||F.phase==='over'||F.phase==='won')return;
  if(mode===k){mode=null; forceUI(); return;}
  if(riteSilent(k)){hint('Bare Hands: your rites are silent this floor.'); return;}
  if(k==='name'){if(F.nameUsed)return;}
  else if((F.cd[k]||0)>0)return;
  /* Quiet Mind: a rite ends stillness, but her Toll is how she sees, so it never does */
  if(k!=='toll')quietAct();
  if(k==='flare'){F.flareT=5; F.cd.flare=RITES.flare.cd; AUDIO.flare(); banner('Flare','rite','Everything is lit for five seconds'); sunBurst(0,0,null);}
  else if(k==='ebb'){if(!castEbb())return;}
  else if(k==='feed'){if(!castFeed())return;}
  else if(k==='overload'){if(!castOverload())return;}
  else if(k==='toll'||k==='greatbell'){
    if(F.phase!=='wave'){hint('The bell has nothing to hear until the dark comes.'); return;}
    if(k==='toll'){
      /* on the lamp's own beat it is a Perfect Toll: it takes the beat's place, and reaches half again as far */
      const pr=beatOff(); F.cd.toll=TOLL_SWING;
      if(pr!==null&&pr<=PERFECT_WIN){if(lstat().peal-(F.pealT||0)<=PERFECT_WIN)F.pealT=0; lampToll('perfect'); F.perfects=(F.perfects||0)+1; if(hasOff('mouth_chime'))choirAnswers(); addNoise(PERFECT_NOISE);}
      else{lampToll('toll'); addNoise(1);}
    }
    else{lampToll('great'); F.cd.greatbell=RITES.greatbell.cd; F.shake=Math.max(F.shake,.3); banner('The Great Bell','rite','Everything is heard'); addNoise(GREAT_NOISE);}
  }
  else if(k==='anchor'){mode=k; sel=null; selTower=null;}
  else if(k==='haul'){mode=k; sel=null; selTower=null;}
  else if(k==='raise'){if(!F.bodies.size){hint('There are no bones to raise.'); return;} mode=k; sel=null; selTower=null;}
  else if(k==='unbind'){if(!F.towers.some(t=>t.kind==='horror')){hint('None of your horrors stand on the board.'); return;} mode=k; sel=null; selTower=null;}
  else if(k==='bell'){
    for(let i=0,n=F.foes.length;i<n;i++)hurt(F.foes[i],25);
    F.fx.push({k:'ring',x:F.lx,y:F.ly,r0:.3,r1:9,t:0,dur:1.1,col:'106,169,159'});
    F.cd.bell=RITES.bell.cd; AUDIO.bell();
  }
  else{mode=k; sel=null; selTower=null;}
  forceUI();
}
function castPillar(x,y){
  for(let i=0,n=F.foes.length;i<n;i++){const e=F.foes[i];
    if(dst(e.x,e.y,x,y)<=1.6){e.stunT=Math.max(e.stunT,e.def.boss?1:2.5); hurt(e,10);}
  }
  F.fx.push({k:'pillar',x,y,t:0,dur:.9});
  F.fx.push({k:'ring',x,y,r0:.2,r1:1.6,t:0,dur:.5,col:'236,232,222'});
  F.cd.pillar=RITES.pillar.cd; mode=null; AUDIO.pillar(); forceUI();
}
/* the wisp: the tap picks the fork and the way whose path lies nearest it */
function castWisp(x,y){
  let best=null, bd=1.6;
  F.forks.forEach((fk,fi)=>fk.samples.forEach((sm,k)=>{for(let i=0;i<sm.length;i+=2){const d=dst(x,y,sm[i],sm[i+1]); if(d<bd){bd=d; best={fi,k};}}}));
  if(!best){hint('Tap one of the ways at a fork.'); return;}
  F.wisp={fi:best.fi,k:best.k,t:8};
  F.cd.wisp=RITES.wisp.cd; mode=null; AUDIO.bind();
  banner('Will-o’-Wisp','rite','They follow it, for a while');
  forceUI();
}
function castKindle(e){
  e.kindleT=KINDLE_T; F.cd.kindle=RITES.kindle.cd; mode=null;
  F.fx.push({k:'ring',x:e.x,y:e.y,r0:.1,r1:KINDLE_R,t:0,dur:.5,col:'255,150,60'});
  AUDIO.flare();
  banner('Kindled','rite',e.def.boss?'It burns':'It burns, and it runs');
  forceUI();
}
function castName(e){
  F.named=e.type; F.nameUsed=true; mode=null;
  AUDIO.bind();
  banner('Named','rite',e.def.n+' takes 60% more damage');
  forceUI();
}

