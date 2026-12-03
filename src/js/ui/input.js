/* ---------------- input ---------------- */
cv.addEventListener('pointerdown',ev=>{
  hideHint();
  /* held still (the hourglass), the board still takes your hands: place, upgrade, dismantle. A full pause takes nothing */
  if(!F||(paused&&!held)||F.intro||F.phase==='over'||F.phase==='won')return;
  const rect=cv.getBoundingClientRect();
  const x=(ev.clientX-rect.left)/rect.width*COLS, y=(ev.clientY-rect.top)/rect.height*ROWS;
  if(mode==='pillar'){castPillar(x,y); return;}
  if(mode==='wisp'){castWisp(x,y); return;}
  if(mode==='raise'){castRaise(x,y); return;}
  if(mode==='haul'){castHaul(x,y); return;}
  if(mode==='anchor'){castAnchor(x,y); return;}
  if(mode==='aim'){const t=F.aimT; if(t&&!t.dead&&aimMirror(t,x,y)){mode=null; selTower=t;} forceUI(); return;}
  if(mode==='unbind'){
    let best=null, bd=.8;
    for(const t of F.towers){if(t.kind!=='horror')continue; const d=dst(t.x,t.y,x,y); if(d<bd){bd=d; best=t;}}
    if(best)castUnbind(best); else hint('Tap one of your horrors.');
    return;
  }
  if(mode==='name'||mode==='kindle'){
    let best=null, bd=.75;
    for(const e of F.foes){if(e.dead||!canSee(e))continue; const d=dst(e.x,e.y,x,y); if(d<bd){bd=d; best=e;}}
    if(best){if(mode==='kindle')castKindle(best); else castName(best);} else hint('Tap a creature you can see.');
    return;
  }
  /* a soul is bound against its own clock, so never while the clock is stopped */
  if(!held)for(const so of F.souls){if(so.t>0&&dst(so.x,so.y,x,y)<(so.big?.95:so.cage?1.1:.65)){
    if(so.core&&!(F.anchor&&inCage(so.x,so.y))){hint('The core needs a cage: drop the Anchor so a triangle of live wire closes round it.'); return;}
    bindSoul(so); return;}}
  const c=Math.floor(x), r=Math.floor(y);
  if(c===F.lampC&&r===F.lampR){selTower=selTower===F.lamp?null:F.lamp; sel=null; forceUI(); return;}
  if(sel){tryPlace(c,r); return;}
  const t=towerAt(c,r);
  selTower=t?(selTower===t?null:t):null;
  forceUI();
});

