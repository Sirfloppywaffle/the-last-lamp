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

/* ---------------- UI ---------------- */
let bannerTimer=0, hintTimer=0;
function banner(title,cls,sub){
  const b=$('#banner');
  $('#bannerB').textContent=title; $('#bannerS').textContent=sub||'';
  b.className='banner show'+(cls?' is-'+cls:''); /* prefixed so a banner never borrows another element's styles */
  clearTimeout(bannerTimer); if(!tipUp)bannerTimer=setTimeout(()=>b.classList.remove('show'),2300);
}
function hint(txt,ms){
  const h=$('#hint'); h.textContent=txt; h.classList.add('show'); hintMs=ms||1800;
  /* with room under the board (a folded Fold), the hint sits there, as low as it goes, not over the tiles it asks you to tap */
  const room=$('#stage').getBoundingClientRect().bottom-cv.getBoundingClientRect().bottom, hh=h.offsetHeight;
  h.style.bottom=room>=24?Math.max(4,Math.round((room-hh)/2))+'px':'';
  clearTimeout(hintTimer); if(!tipUp)hintTimer=setTimeout(()=>h.classList.remove('show'),hintMs);
}
/* while a tip is being read, a hint or a banner stays where it is and its clock does not run: playtesters read the tip first and
   found the line under it gone (Criss, 10 Nov 2026). It starts counting when the tip is put away, and gets a fair time then */
let tipUp=false, hintMs=1800;
function tipHolds(on){
  if(tipUp===on)return; tipUp=on;
  clearTimeout(hintTimer); clearTimeout(bannerTimer);
  if(on)return;
  const h=$('#hint'), b=$('#banner');
  if(h.classList.contains('show'))hintTimer=setTimeout(()=>h.classList.remove('show'),Math.max(hintMs,2600));
  if(b.classList.contains('show'))bannerTimer=setTimeout(()=>b.classList.remove('show'),2300);
}
/* any tap on the board puts a hint away at once, so it never stands between you and a tile */
function hideHint(){clearTimeout(hintTimer); $('#hint').classList.remove('show');}
/* a ward's full description shows by itself only the first time you pick it; tap the card for it again */
let descSeen=store.get('ll-desc',[]); if(!Array.isArray(descSeen))descSeen=[];
