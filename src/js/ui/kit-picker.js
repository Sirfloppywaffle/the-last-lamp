/* the Roster: who each kit was the night Saltmouth drowned (expansion/ROSTER.md) */
const ROSTER={
  lamplighter:{line:'He kept the harbour lamps forty years. On the last night he kept one more.',plays:'Light passes hand to hand.'},
  whaler:{line:'Harpooner off the Patience. He has gutted worse than what climbs these stairs.',plays:'Hold them, haul them, render them.',reveal:'The line holds. He comes down after it.'},
  occultist:{line:'It gave its name to something below, and got this in return.',plays:'Madness is the price, and the weapon.',reveal:'Something below hears it ask, and answers.'},
  galvanist:{line:'Struck off the Royal Institution’s rolls. He came down to prove the lamp could run on lightning.',plays:'Wire the dark; don’t let it run hot.',reveal:'The circuit closes. Somewhere below, a man laughs.'},
  bellringer:{line:'She rang the bell of St. Agatha’s as the town went under, and came back up the stair blind.',plays:'Light lets you build; sound lets you see.',reveal:'A bell rings under the water. She heard you.'}
};
function hoodLine(){return 'Eyes in the hood: '+hoodEyes().length+' of '+HOOD_EYES.length;}
function kitLocked(k,m){const K=KITS[k]; return !devOn&&!!K.lock&&!(m||meta()).unlocked.includes(K.lock);}
function kitHow(k){const K=KITS[k], H=HALL.find(h=>h.k===K.lock); return K.deed?'Deed: '+K.deed:'The Ember Hall · '+(H?H.cost+' embers':'embers');}
/* the kit you carry down, written to ll-meta: the kit picker's Descend and a Keeper in Saltmouth (Take the lamp) both write it
   here, so the next Roster has them chosen. dp: the depth picked with it, when there is one */
function saveCarried(k,dp){const mm=store.get('ll-meta',{})||{}; if(dp!==undefined)mm.lastDepth=dp; mm.lastKit=k; saveMeta(Object.assign(meta(),mm));}
let rostTimer=0;
/* the cards that move: the Nameless's eyes drift and glance toward the card you are choosing, Voss's pylons spark, Agathe's bell swings */
function rosterPaint(pick,f){
  const ks=Object.keys(KITS), look=Math.sign(ks.indexOf(pick)-ks.indexOf('occultist'));
  document.querySelectorAll('#rostRow canvas[data-port]').forEach(cv=>{const k=cv.dataset.port; /* a pixel portrait moves whoever it is; of the painted ones only these three did */
    if(f!==undefined&&!(PORT_PX[k]&&PORT_PX[k].img)&&k!=='occultist'&&k!=='galvanist'&&k!=='bellringer')return;
    paintPortrait(cv,k,kitLocked(k),f||0,look);});
}
function rosterAnim(getPick){
  clearInterval(rostTimer); if(gfxLite||reduceMotion)return;
  let f=0;
  rostTimer=setInterval(()=>{if(!document.getElementById('rostRow')||$('#modal').hidden){clearInterval(rostTimer); return;} f=(f+1)%720; rosterPaint(getPick(),f);},PORT_DT);
}
function openKitPicker(note){
  const m=meta(); let dp=Math.min(m.lastDepth||0,m.depth);
  const ks=Object.keys(KITS);
  /* the last kit carried is chosen already, so one tap on it descends */
  const car=carriedKit();
  let pick=ks.includes(car)&&!kitLocked(car,m)?car:'lamplighter';
  const go=()=>{
    if(!devOn)saveCarried(pick,dp);
    clearInterval(rostTimer); closeModal(); if(lastSave&&lastSave.run)haulCredit(lastSave.run); clearSave(); newRun(pick,dp);
  };
  const info=(k,msg)=>{const K=KITS[k], R=ROSTER[k]||{};
    if(kitLocked(k,m))return '<b class="rost-who">'+K.n+'</b><p class="rost-how">'+kitHow(k)+'</p><p>'+(msg||'Not yet earned. Every descent, won or lost, leaves embers for the Ember Hall.')+'</p>';
    const ws=K.wards.map(w=>wdef(w,k).short||wdef(w,k).n).join(' · '), rs=K.rites.map(r=>RITES[r].n).join(' · ');
    return '<b class="rost-who">'+(K.who||K.n)+'</b> <span class="rost-kitn">'+K.n+'</span><p class="rost-line">'+(R.line||'')+'</p><p>'+K.d+'</p><p class="rost-st">Builds '+ws+' · Casts '+rs+(k==='occultist'?' · '+hoodLine():'')+'</p>';};
  const card=k=>{const K=KITS[k], lk=kitLocked(k,m);
    return '<button class="choice rost-card'+(k===pick?' on':'')+(lk?' off kit-locked':'')+'" data-kit="'+k+'"><canvas class="rost-port" width="'+PORT_W+'" height="'+PORT_H+'" data-port="'+k+'"></canvas>'
      +'<span class="tg">'+(lk?'Locked':K.n)+'</span><b>'+(lk?K.n:(K.who||K.n))+'</b><span class="rost-sub">'+(lk?kitHow(k):(ROSTER[k]||{}).plays||'')+'</span></button>';};
  const draw=(msg)=>{
    const acts=[];
    if(m.depth>0)for(let i=0;i<=m.depth;i++)acts.push({label:(i===dp?'● ':'')+'Depth '+i,fn:()=>{dp=i; draw();}});
    acts.push({label:'Descend as '+(KITS[pick].who||KITS[pick].n),primary:true,fn:go});
    acts.push({label:'Back',fn:()=>{clearInterval(rostTimer); closeModal();}});
    const deeper=dp?' <span class="mad">The Deeper Dark, depth '+dp+': '+DEPTHS.slice(1,dp+1).join(' ')+'</span>':'';
    showModal({title:'Who carries the lamp?',wide:true,body:'Five went down the stair the night Saltmouth drowned. Tap one to see who they were; tap them again, or Descend, to go down.'+deeper,note:note||'',
      html:'<div class="rost-row" id="rostRow">'+ks.map(card).join('')+'</div><div class="rost-info" id="rostInfo">'+info(pick,msg)+'</div>',actions:acts});
    rosterPaint(pick);
    document.querySelectorAll('#rostRow .rost-card').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.kit;
      if(kitLocked(k,m)){$('#rostInfo').innerHTML=info(k,KITS[k].deed?'Do the deed on any descent and they are yours.':'Unlock it in the Ember Hall with embers from your descents.'); moreCue(); return;}
      if(k===pick){go(); return;}
      pick=k; AUDIO.click&&AUDIO.click();
      document.querySelectorAll('#rostRow .rost-card').forEach(x=>x.classList.toggle('on',x.dataset.kit===pick));
      $('#rostInfo').innerHTML=info(pick);
      const d=[...document.querySelectorAll('#mActions button')].find(x=>x.classList.contains('call')); if(d)d.textContent='Descend as '+(KITS[pick].who||KITS[pick].n);
      rosterPaint(pick); moreCue();}));
    const on=document.querySelector('#rostRow .rost-card.on'); if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest',inline:'nearest'});
    rosterAnim(()=>pick);
  };
  draw();
}
/* the reveal (#36): a kit just earned rises out of the dark. Its portrait shows as the locked silhouette, then the lit one floods out from its own light (a ring for Agathe, who has none);
   then the name, how it was earned, and a line. A tap snaps it to the end, a second tap goes on. Shown whatever the tip setting says: it is a reward. Reduce motion: a plain fade. */
const REVEAL_MS=1200;
function revealKit(k,how,done,more){
  const K=KITS[k], R=ROSTER[k]||{}, P=PORTRAIT_ART[k], lock=portraitCanvas(k,true,0,0), lit=portraitCanvas(k,false,0,0);
  if(!K||!P||!lock||!lit){done(); return;}
  showModal({title:how==='hall'?'The Ember Hall':'A deed is done',
    html:'<div class="urv" id="urvBox"><canvas class="urv-port" id="urvCv" width="'+PORT_W+'" height="'+PORT_H+'"></canvas><div class="urv-txt" id="urvTxt"><span class="urv-kit">'+K.n+'</span><b class="urv-who">'+(K.who||K.n)+'</b><span class="urv-how">'+(how==='hall'?'Bought in the Ember Hall':K.deed||'')+'</span><i class="urv-line">'+(R.reveal||'')+'</i></div></div>',
    actions:[{label:'Skip',primary:true,fn:()=>{}}]});
  const cv=$('#urvCv'), c=cv.getContext('2d'), off=document.createElement('canvas'); off.width=PORT_W; off.height=PORT_H; const o=off.getContext('2d');
  const u=PORT_W/2, px=PORT_W/2+P.light[0]*u, py=PORT_H/2+P.light[1]*u, rmax=Math.hypot(Math.max(px,PORT_W-px),Math.max(py,PORT_H-py))*1.1, ms=reduceMotion?600:REVEAL_MS;
  const paint=p=>{
    c.clearRect(0,0,PORT_W,PORT_H); c.drawImage(lock,0,0);
    if(p>=1){c.drawImage(lit,0,0); return;}
    if(reduceMotion){c.globalAlpha=p; c.drawImage(lit,0,0); c.globalAlpha=1; return;}
    const r=rmax*(1-Math.pow(1-p,3));
    o.globalCompositeOperation='source-over'; o.clearRect(0,0,PORT_W,PORT_H); o.drawImage(lit,0,0);
    o.globalCompositeOperation='destination-in'; const g=o.createRadialGradient(px,py,r*.55,px,py,r+1); g.addColorStop(0,'#000'); g.addColorStop(1,'rgba(0,0,0,0)'); o.fillStyle=g; o.fillRect(0,0,PORT_W,PORT_H);
    c.drawImage(off,0,0);
    if(P.echo){c.strokeStyle='rgba(214,228,240,'+(.7*(1-p)).toFixed(2)+')'; c.lineWidth=PORT_W*.012; c.beginPath(); c.arc(px,py,r,0,Math.PI*2); c.stroke();}
  };
  let state='play', raf=0, snapAt=0, t0=performance.now();
  const finish=()=>{
    cancelAnimationFrame(raf); state='done'; paint(1);
    const t=$('#urvTxt'); if(t)t.classList.add('on');
    const b=$('#mActions button'); if(b)b.textContent=more?'Next':'Continue';
  };
  /* a tap snaps to the finished card; the next one goes on (and a hasty double tap is not read as both) */
  function step(){
    if(state==='play'){snapAt=performance.now(); finish(); return;}
    if(performance.now()-snapAt<350)return;
    state='gone'; box.removeEventListener('click',onTap); done();
  }
  const tick=now=>{
    if(state!=='play')return;
    if(!document.getElementById('urvCv')){state='gone'; return;}
    const p=Math.max(0,Math.min(1,(now-t0)/ms)); paint(p); if(p>=.55){const t=$('#urvTxt'); if(t)t.classList.add('on');}
    if(p<1)raf=requestAnimationFrame(tick); else finish();
  };
  const box=$('#modal .box'), onTap=ev=>{if(!document.getElementById('urvBox')){box.removeEventListener('click',onTap); return;} if(ev.timeStamp<t0)return; /* the click that opened the reveal (a Hall purchase) is still bubbling */ if(state!=='gone')step();};
  box.addEventListener('click',onTap);
  paint(0); raf=requestAnimationFrame(tick);
}
function revealKits(list,how,done){
  if(!list.length){done(); return;}
  revealKit(list[0],how,()=>revealKits(list.slice(1),how,done),list.length>1);
}
/* kits earned by a deed on this run rise before the end screen */
function revealThenShow(blk){
  const ks=((run&&run.deeds)||[]).filter(k=>KITS[k]&&PORTRAIT_ART[k]);
  revealKits(ks,'deed',()=>showModal(blk));
}
function openHall(msg){
  const m=meta();
  showModal({title:'The Ember Hall',wide:true,
    body:'Embers <b>'+m.embers+'</b>. Every descent leaves some behind. What you unlock here stays unlocked for every run after.'+(m.depth?' The Deeper Dark is open to depth '+m.depth+'.':' Carry the lamp to morning once to open the Deeper Dark.'),
    note:msg||'',
    choices:HALL.map(h=>{const own=m.unlocked.includes(h.k);
      return {cls:own?'relic owned':(m.embers<h.cost?'off':''),tag:own?'Unlocked':h.cost+' embers',title:h.n,sub:h.d,
        fn:()=>{if(own)return; if(m.embers<h.cost){openHall('Not enough embers yet.'); return;} m.embers-=h.cost; m.unlocked.push(h.k); saveMeta(m); AUDIO.buy(); showTitleLine();
          /* a kit bought here gets the same reveal as one earned by a deed */
          const kit=Object.keys(KITS).find(q=>KITS[q].lock===h.k), won=h.n+' is yours.';
          if(kit&&PORTRAIT_ART[kit])revealKit(kit,'hall',()=>openHall(won)); else openHall(won);}};}),
    actions:[{label:'Close',primary:true,fn:closeModal}]});
}
