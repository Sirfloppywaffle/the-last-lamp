function trayItems(){
  const it=[];
  run.wards.forEach(w=>it.push({kind:'ward',type:w}));
  if(F&&F.forks&&F.forks.length&&!run.wards.includes('weir'))it.push({kind:'ward',type:'weir'});
  Object.keys(HORRORS).forEach(h=>{if((run.roster[h]||0)>0)it.push({kind:'horror',type:h});});
  it.push({kind:'lamp',type:'lamp'});
  return it;
}
function itemCost(i){return i.kind==='ward'?wardCost(i.type):i.kind==='horror'?horrorCost(i.type):0;}
function isSel(i){return i.kind==='lamp'?selTower===F.lamp:(!!sel&&sel.kind===i.kind&&sel.type===i.type);}
function itemName(i){return i.kind==='ward'?wdef(i.type).short:i.kind==='horror'?(FOES[i.type]||HORRORS[i.type]).n.replace('Drowned ','').replace('Ichor ','').replace('Bound ',''):'Lamp';}
function costLabel(i){
  if(i.kind==='lamp'){const n=brSum(F.lamp); return n?n+' up':'Upgrade';}
  if(i.kind==='horror')return itemCost(i)+' <i>+'+horrorMad(i.type)+'</i>';
  return itemCost(i)+'';
}
let trayKey='', TRAY_LAST=null;
/* a slot you can newly afford brightens once (visual only; a new floor starts it over, so a floor's purse never flashes the tray) */
const TRAY_FLASH=[{filter:'brightness(1.9) drop-shadow(0 0 6px rgba(237,180,90,.9))'},{filter:'none'}];
function renderTray(){
  const items=trayItems();
  /* a ward a Trial bars (Rationed full, Sealed, One of Each) is dashed and dim, with a lock on its icon, so it never reads as "can't afford" */
  const bar=items.map(trialBarred);
  const key=items.map((i,ix)=>i.kind+i.type+':'+costLabel(i)+':'+(i.kind==='horror'?avail(i.type):'')+':'+(run.ess>=itemCost(i)?1:0)+':'+(isSel(i)?1:0)+':'+(bar[ix]?1:0)).join('|');
  if(key===trayKey)return; trayKey=key;
  /* an icon is 30 CSS px: as many canvas pixels as it has on the screen, so a sprite is scaled once, not twice */
  const el=$('#tray'), ic=Math.max(72,Math.round(30*(window.devicePixelRatio||1)));
  /* what you can afford, apart from what a Trial bars: a ward the sixth ward of Rationed bars is not one you can newly afford */
  const poor=items.map(i=>run.ess<itemCost(i)||(i.kind==='horror'&&avail(i.type)<=0));
  el.innerHTML=items.map((i,ix)=>'<button class="titem '+i.kind+(isSel(i)?' on':'')+(bar[ix]?' is-barred':poor[ix]?' poor':'')+'" data-ix="'+ix+'" aria-pressed="'+isSel(i)+'"><canvas width="'+ic+'" height="'+ic+'"></canvas><span class="nm">'+itemName(i)+'</span><span class="ct">'+costLabel(i)+'</span>'
    +(i.kind==='horror'?'<b class="tray-cnt" aria-label="'+avail(i.type)+' ready">×'+avail(i.type)+'</b>':'')+(bar[ix]?'<i class="ui-ic ui-ic-lock tray-lock" aria-hidden="true"></i>':'')+'</button>').join('');
  const L=TRAY_LAST, now={}; items.forEach((i,ix)=>now[i.kind+i.type]=poor[ix]); TRAY_LAST={F,poor:now};
  if(L&&L.F===F&&!reduceMotion&&!gfxLite)el.querySelectorAll('.titem').forEach(b=>{const ix=+b.dataset.ix, i=items[ix], k=i.kind+i.type; if(L.poor[k]&&!now[k]&&!bar[ix])b.animate(TRAY_FLASH,{duration:600,easing:'ease-out'});});
  el.querySelectorAll('.titem').forEach(b=>{
    const i=items[+b.dataset.ix];
    b.onclick=()=>{
      if(i.kind==='lamp'){selTower=selTower===F.lamp?null:F.lamp; sel=null;}
      else{sel=isSel(i)?null:{kind:i.kind,type:i.type}; selTower=null;}
      mode=null; forceUI();
    };
    drawIcon(b.querySelector('canvas'),i);
  });
}
/* a ward's or the lamp's picture from its board sheet (Criss, 2 Dec 2026: the tray must match the new looks), once Pixel is
   chosen and the art is in, whatever the floor: drawn once by the board's own painter at four device pixels an art pixel, then measured by
   what it fills (its glow left to spill inside the icon's disc) and kept at the icon's own size n until the board art changes. The sprite
   fills the icon; a small one is never blown up past its neighbours (ICON_MIN board units across). Null when there is no sheet: painted */
const PIX_ICONS={}, ICON_MIN=.72;
function wardIcon(i,n){
  if(boardArt!=='pixel'||!PIX.ready)return null;
  const kt=i.kit||kit(), key=i.kind+':'+i.type+':'+kt+':'+n; if(PIX_ICONS[key]!==undefined)return PIX_ICONS[key];
  const U=4/WARD_U, W=Math.round(U*2.4), H=Math.round(U*2.6), cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d',{willReadFrequently:true}); c.setTransform(U,0,0,U,W/2,U*1.7);
  let ok=false;
  if(i.kind==='ward'){
    if(i.type==='weir'){const A=WEIR_PX; if(A.ready){c.imageSmoothingEnabled=false; c.drawImage(A.img,0,0,A.cell,A.h,-.5,-1.4,1,A.h/A.cell); ok=true;}}
    else ok=pixWard(c,{kind:'ward',type:i.type,kit:i.kit,x:0,y:0,ang:-.7,rot:.5,wireAng:0,dur:1,max:1,ring:0,ammo:1,meas:2,cd:0,br:{},icon:true},.4)!==false;
  }else ok=pixLamp(c,0,0,.4,1,kt)!==false;
  let out=null;
  if(ok){const im=c.getImageData(0,0,W,H), d=im.data; let x0=W, y0=H, x1=-1, y1=-1;
    for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(d[(y*W+x)*4+3]>150){if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;}
    /* hard: the sprite alone, its glow off: what may reach past the icon's disc */
    for(let q=3;q<d.length;q+=4)if(d[q]<=150)d[q]=0; const hard=document.createElement('canvas'); hard.width=W; hard.height=H; hard.getContext('2d').putImageData(im,0,0);
    if(x1>x0){out=document.createElement('canvas'); out.width=out.height=n; const g=out.getContext('2d'), k=n*.96/Math.max(Math.max(x1-x0,y1-y0)+2,ICON_MIN*U), dx=n/2-(x0+x1+2)/2*k, dy=n/2-(y0+y1+2)/2*k;
      g.imageSmoothingQuality='high'; g.save(); g.beginPath(); g.arc(n/2,n/2,n*.48,0,TAU); g.clip(); g.drawImage(cv,dx,dy,W*k,H*k); g.restore(); g.drawImage(hard,dx,dy,W*k,H*k);}}
  return (PIX_ICONS[key]=out);
}
function drawIcon(cvs,i){
  const c=cvs.getContext('2d');
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cvs.width,cvs.height);
  c.setTransform(cvs.width,0,0,cvs.height,0,0);
  c.fillStyle='#0c0f11'; c.beginPath(); c.arc(.5,.5,.48,0,TAU); c.fill();
  const P=i.kind==='ward'||i.kind==='lamp'?wardIcon(i,cvs.width):null;
  if(P){c.setTransform(1,0,0,1,0,0); c.drawImage(P,0,0);}
  else if(i.kind==='ward')drawWard(c,{kind:'ward',type:i.type,kit:i.kit,x:.5,y:.52,ang:-.7,dur:1,max:1,ring:0,br:{}},.4,true);
  else if(i.kind==='horror')drawHorror(c,{type:i.type,x:.5,y:.5},.4);
  else if(i.kind==='foe')foeShape(c,i.type,.5,.5,Math.min(.33,FOES[i.type].r*1.05),.4,false);
  else drawLamp(c,.5,.56,.4,.9,kit());
}
function statLine(o){
  if(o.isLamp){
    const ls=lstat();
    return 'Light <b>'+lampRadius().toFixed(1)+'</b> · Oil <b>'+Math.ceil(run.oil)+'/'+run.oilMax+'</b>'+(ls.fire?' · Scorch <b>'+ls.fire.dps+' damage/s</b>':'')+(ls.sun?' · Unveils Shades':'')+(ls.well?' · +1 oil per wave':'');
  }
  if(o.kind==='horror'){
    const H=HORRORS[o.type];
    if(o.type==='gnasher')return 'Damage <b>'+H.dmg+'</b> · Range <b>'+H.range+'</b>';
    if(o.type==='watcher')return 'Lights and unveils · Damage <b>'+H.dmg+'</b> · Range <b>'+H.range+'</b>';
    if(o.type==='wretch')return 'Poison <b>18 damage</b> over 3s · Range <b>'+H.range+'</b>';
    if(o.type==='shrieker')return 'Pushes back <b>'+H.push+'</b> every 3s (Choirmasters and Heralds a third as far, once in 3s) · Range <b>'+H.range+'</b>';
    if(o.type==='keeper')return 'Damage <b>'+H.dmg+'</b> · Slows <b>45%</b> · Range <b>'+H.range+'</b>';
    return 'Slows <b>35%</b> · <b>6 damage</b> per second · Range <b>'+H.range+'</b>';
  }
  const st=wstat(o);
  if(o.type==='candle')return 'Light <b>'+st.light.toFixed(1)+'</b> · Slows <b>'+Math.round(st.slow*100)+'%</b>'+(st.burn||st.alien?' · Burns <b>'+(st.burn+(st.alien?ALIEN_BURN:0))+' damage/s</b>':'')+(o.corpse?(hasOff('graves')&&nearWater(o.x,o.y)?' · Beside water: it stays lit':' · Goes out when this wave ends'):'');
  if(o.type==='harpoon')return 'Damage <b>'+Math.round(st.dmg)+'</b> · Range <b>'+st.range.toFixed(1)+'</b> · <b>'+st.rate.toFixed(2)+'</b>/s'+(st.twin?' · Twin':'')+(st.pierce?' · Pierce':'')+(st.deep?' · Sees in the dark':'')+(st.spear?' · Madness <b>+'+Math.round((spearMul(o.br||{})-1)*100)+'%</b>':'')+(st.soul?' · Its kills leave sigils':'')+(st.tether?' · Line slows up to <b>'+Math.round(st.tMax*100)+'%</b>'+(st.haul?' · Reels in':''):'');
  if(o.type==='trypot'){const d=blubberDue();
    return 'Holds <b>'+(o.meas||0)+' of '+st.max+'</b> measures · the next is <b>'+Math.round((o.render||0)/st.every*100)+'%</b> rendered'
      +'<br>Your lamps drink <b>'+d.lamps+'</b> a wave'+(d.lamps?(d.oil?' · <b>'+d.oil+'</b> will drink oil':' · all fed'):'')+' · Reach <b>'+st.range.toFixed(1)+'</b>';}
  if(o.type==='chime')return 'Damage <b>'+st.dmg+'</b> · Stun <b>'+st.stun.toFixed(1)+'s</b> · Range <b>'+st.range.toFixed(2)+'</b>';
  if(o.type==='censer')return 'Damage <b>'+st.dmg+'</b> · Splash <b>'+st.splash.toFixed(2)+'</b> · <b>'+st.rate.toFixed(2)+'</b>/s'+(st.pool?' · Burning ground <b>'+st.pool.dps+' damage/s</b>':'');
  if(o.type==='mirror'){const bn=F.beams&&F.beams.some(b=>b.t===o&&b.bounce)||dst(o.x,o.y,F.lx,F.ly)>lampBase();
    return 'Beam <b>'+MIRROR_LEN+'</b> tiles · Burns <b>'+(bn?MIRROR_DPS*MIRROR_BOUNCE:MIRROR_DPS)+' damage/s</b>'+(bn?' (bounced: half)':'')+' · Its light lets you build · '+(o.dark?(bn?'<b>No beam strikes it: dark</b>':'<b>Out of the lamp’s light: no beam</b>'):F.phase==='wave'?'Locked while the wave comes':'Turn it to aim the beam');}
  if(o.type==='risen')return 'Bites <b>'+Math.round(st.dmg)+'</b> · Range <b>'+st.range+'</b> · Risen from <b>'+(o.bones?o.bones.length:1)+'</b> · Falls when the wave breaks';
  if(o.type==='grasp')return 'Holds <b>'+GRASP_HOLD+'s</b> (bosses <b>'+GRASP_BOSS+'s</b>) · <b>'+(o.grips!=null?o.grips:GRASP_GRIPS)+'</b> grips left · Needs no light';
  if(o.type==='trap')return 'Damage <b>'+st.dmg+'</b> · Holds <b>'+st.hold.toFixed(1)+'s</b> · Resets <b>'+st.reset.toFixed(1)+'s</b> · Catches unseen things, never fliers';
  if(o.type==='tithe')return '<b>+'+st.per+'</b> essence per death within <b>'+st.range.toFixed(1)+'</b> · Tithe <b>+'+st.tithe+'</b> each break'+(st.oilEvery?' · 1 oil per <b>'+st.oilEvery+'</b> deaths':'');
  if(o.type==='effigy')return 'Hexed take <b>+'+Math.round((st.mul-1)*100)+'%</b> damage · Range <b>'+st.range.toFixed(1)+'</b>'+(st.bleed?' · Bleed <b>'+st.bleed+'/s</b>':'')+(st.slow?' · Slow <b>'+Math.round(st.slow*100)+'%</b>':'')+(st.unmask?' · Unmasks':'');
  if(o.type==='weir')return 'Open: <b>'+(o.open?'the long way':'the main stair')+'</b> · Watchers fly over · A Behemoth breaks it';
  if(o.type==='coil')return 'Damage <b>'+st.dmg+'</b> · Leaps <b>'+st.jumps+'</b> · <b>'+st.rate.toFixed(2)+'</b>/s · Double on salt';
  if(o.type==='lance')return 'Damage <b>'+st.dmg+'</b> (<b>×2</b> on heavy, elite, boss) · Range <b>'+st.range.toFixed(1)+'</b> · <b>'+st.rate.toFixed(2)+'</b>/s';
  return (hasOff('brine')?'Brine: drags each creature <b>1</b> tile back, once':'Slows <b>50%</b>')+' · Holds <b>'+(o.dur!=null?o.dur:14)+'</b> crossings';
}
function treeHTML(o,B){
  return '<p class="rulenote">'+(trialOn('unbranched')?'Trial: Unbranched. Nothing grows this floor.':'Two branches per '+(o.isLamp?'lamp':'ward')+'. Only one can reach its capstone.')+'</p><div class="tree">'+treeOf(o.type).map((br,bi)=>{
    const lvl=o.br[br.k]||0, s=branchState(o,bi);
    const pips='<span class="pips" aria-label="'+lvl+' of 3">'+[0,1,2].map(i=>'<i class="'+(i<lvl?'on':'')+(i===2?' cap':'')+'"></i>').join('')+'</span>';
    let body, btn='';
    if(s.max)body='<p>'+br.t[2][1]+'</p>';
    else if(s.lock)body='<p>'+s.lock+'</p>';
    else{body='<p>'+(s.cap?'<em>Capstone.</em> ':'')+s.desc+'</p>'; btn=B(s.cost+'',()=>buyBranch(o,bi),{cls:'buy',disabled:run.ess<s.cost});}
    return '<div class="br'+(lvl>=3?' capped':'')+(s.lock?' locked':'')+'"><div class="bh"><b>'+br.n+'</b>'+pips+'</div>'+btn+body+'</div>';
  }).join('')+'</div>';
}
function segHTML(t,B){
  return '<div class="seg" role="group" aria-label="Targeting"><span>Target</span>'+TARGETS.map(([k,l])=>B(l,()=>{t.tgt=k; forceUI();},{cls:'sg'+(t.tgt===k?' on':''),pressed:t.tgt===k})).join('')+'</div>';
}
function sheetSide(o){
  const {W,H}=stageSize();
  if(W>=H)return o.x<COLS/2?'right':'left';
  return o.y<ROWS/2?'bottom':'top';
}
let sheetKey='';
function renderSheet(){
  const el=$('#sheet');
  if(!selTower||mode||!F||F.phase==='cleared'||F.phase==='draft'){
    if(!el.hidden){el.hidden=true; sheetKey='';}
    return;
  }
  const fns=[];
  const B=(label,fn,o)=>{o=o||{}; fns.push(fn); return '<button class="btn'+(o.cls?' '+o.cls:'')+'" data-ib="'+(fns.length-1)+'"'+(o.disabled?' disabled':'')+(o.pressed!=null?' aria-pressed="'+o.pressed+'"':'')+'>'+label+'</button>';};
  const closeB=B('Close',()=>{selTower=null; forceUI();});
  let html='';
  const t=selTower;
  if(t.isLamp){
    html='<div class="shead"><h3>The Lamp<small>'+F.lamp.invested+' spent this floor</small></h3>'+closeB+'</div><p>Its oil is your life. Upgrades here last until the floor ends.</p><div class="st">'+statLine(F.lamp)+'</div>'+treeHTML(F.lamp,B);
  }else if(t.kind==='ward'){
    const W=wdef(t.type), back=refund(t), full=t.fresh>0&&t.fresh>=t.invested, cut=cutVictims(t).length;
    html='<div class="shead"><h3>'+W.n+'<small>'+t.invested+' spent</small></h3>'+closeB+'</div>'
      +(t.dark?'<p class="darknote">Cut off from the lamp. It does nothing until light reaches it again.</p>':'')
      +'<div class="st">'+statLine(t)+(has('witchsalt')&&wstat(t).range?(reckoned(t)?' · <b>Dead Reckoning</b>: past the lamp\'s light, '+Math.round((RECKON_RANGE-1)*100)+'% farther, '+Math.round((RECKON_DMG-1)*100)+'% harder':' · Dead Reckoning: inside the lamp\'s light, no gain'):'')+'</div>';
    if(W.aim)html+=segHTML(t,B);
    if((treeOf(t.type)||[]).length)html+=treeHTML(t,B);
    html+='<div class="ibtns">';
    if(t.type==='salt')html+=B('Refill · '+refillCost(),()=>refillSalt(t),{cls:'call',disabled:t.dur>=t.max||run.ess<refillCost()});
    if(t.type==='mirror'){
      if(F.phase==='wave')html+=B('Locked until the wave ends',()=>{},{cls:'call',disabled:true});
      else html+=B('Aim the beam',()=>{mode='aim'; F.aimT=t; forceUI();},{cls:'call'})+B('⟲',()=>turnMirror(t,-MIRROR_STEP))+B('⟳',()=>turnMirror(t,MIRROR_STEP));
    }
    if(t.type==='weir')html+=B(F.phase==='wave'?'Locked until the wave ends':'Flip the weir',()=>{t.open=t.open?0:1; forceUI();},{cls:'call',disabled:F.phase==='wave'});
    html+=(t.sealed&&has('wax')?B('Sealed with wax',()=>{},{disabled:true}):B('Dismantle · +'+back+(full?' (full refund)':'')+(cut?' · cuts light to '+cut:''),()=>sellTower(t)))+'</div>';
  }else{
    const H=HORRORS[t.type], back=refund(t), full=t.fresh>0&&t.fresh>=t.invested, cut=cutVictims(t).length;
    html='<div class="shead"><h3>'+H.n+'<small>'+t.invested+' spent</small></h3>'+closeB+'</div>'
      +(t.dark?'<p class="darknote">Cut off from the lamp. It does nothing until light reaches it again.</p>':'')
      +(t.sung?'<p class="darknote">Choir in the Walls: recalled, or carried to the stair, it goes into the walls.</p>':'')
      +'<p>'+H.d+'</p><div class="st">'+statLine(t)+' · <span class="mad">+'+horrorMad(t.type)+' madness while fielded</span></div>';
    if(H.aim)html+=segHTML(t,B);
    html+='<div class="ibtns">'+B((t.sung?'Give to the walls · +':'Recall to roster · +')+back+(full?' (full refund)':'')+(cut?' · cuts light to '+cut:''),()=>sellTower(t))+'</div>';
  }
  const side=sheetSide(t);
  const key=side+html;
  if(key===sheetKey)return; sheetKey=key;
  el.className='sheet '+side;
  el.innerHTML=html;
  el.hidden=false;
  el.querySelectorAll('[data-ib]').forEach(x=>x.onclick=()=>fns[+x.dataset.ib]());
}
let modeKey='', modeTitle='';
function renderModebar(){
  const el=$('#modebar');
  let title='', sub='';
  if(mode==='pillar'){title='Pillar of Salt'; sub='Tap the board where the salt should fall.';}
  else if(mode==='wisp'){title='Will-o’-Wisp'; sub='Tap one of the ways at a fork. For 8 seconds, everything that reaches it goes that way.';}
  else if(mode==='name'){title='Name the Thing'; sub='Tap a creature you can see. Its kind takes 60% more damage for the rest of the floor.';}
  else if(mode==='anchor'){title='Grounding Anchor'; sub='Tap where the spike should go. Every powered pylon within 3.5 tiles links to it, and its triangles become a cage.';}
  else if(mode==='haul'){title='Haul Away'; sub='Tap the path where the net should land. Whatever is on your lines comes too.';}
  else if(mode==='aim'){title='Aim the mirror'; sub='Tap where the beam should go. It turns to reflect the lamp there.';}
  else if(mode==='raise'){title='Raise the Dead'; sub='Tap a pile of bones. Its dead stand up beside the path and bite until the wave breaks.';}
  else if(mode==='unbind'){title='Unbind'; sub='Tap one of your horrors. It charges down the stair through everything in its way, and is gone for good.';}
  else if(mode==='kindle'){title='Kindle'; sub='Tap a creature you can see. It burns and lights the dark around it for 8 seconds, and it runs.';}
  else if(sel&&sel.kind==='ward'){const W=wdef(sel.type); title=W.n+' · <i>'+wardCost(sel.type)+'</i>'; sub=W.d+(sel.type==='pylon'?' Tap a lit tile. One pylon must stand in the lamp’s own light to power the rest.':sel.type==='mirror'?' Tap a tile in the lamp’s own light, then tap the mirror to aim it.':sel.type==='grasp'?' Tap a full pile of bones on the path.':sel.type==='bellwire'?' Tap the path, lit or dark.':sel.type==='weir'?' Tap the fork, lit or dark.':sel.type==='fork'?' Tap a tile within reach of the lamp or a fork, lit or dark.':W.path?' Tap a lit path tile.':sel.type==='candle'&&corpseKit()?' Tap a marked tile beside a body.':sel.type==='candle'&&signalKit()?' Tap a lit tile beside the path, or a dark one near a lit Signal Candle.':' Tap a lit tile beside the path.');}
  else if(sel&&sel.kind==='horror'){const H=HORRORS[sel.type], hc=horrorCost(sel.type); title=H.n+' · <i>'+(hc?hc:'free')+'</i> · <em>+'+horrorMad(sel.type)+' madness</em>'; sub=avail(sel.type)+' ready. '+(hc?'':'Unpaid Teeth: this one costs nothing. ')+(has('choirwalls')?'Choir in the Walls: once fielded, it is lost at the stair. ':'')+H.d;}
  if(!title||!F||F.phase==='cleared'||F.phase==='draft'){if(!el.hidden){el.hidden=true; modeKey=''; modeTitle=''; $('#cmdbar').classList.remove('placing');} return;}
  const key=title+sub;
  if(key===modeKey)return;
  const fresh=title!==modeTitle; modeKey=key; modeTitle=title;
  el.innerHTML='<div class="mt"><b>'+title+'</b><span>'+sub+'</span></div><button class="btn" id="mbCancel">Cancel</button>';
  /* take exactly the room the rites had, so nothing in the bar shifts */
  if(el.hidden){const rt=$('#rites'), rb=rt.getBoundingClientRect(), rw=rb.width, rh=rb.height;
    if(rw)el.style.setProperty('--mbw',Math.max(rw,150)+'px');
    if(rh)el.style.setProperty('--mbh',rh+'px'); else el.style.removeProperty('--mbh');}
  el.hidden=false; $('#cmdbar').classList.add('placing');
  $('#mbCancel').onclick=()=>{sel=null; mode=null; forceUI();};
  /* on narrow screens the card shortens the description; it shows in full once, and again on a tap */
  const sp=el.querySelector('span'), full=()=>hint(sub,4200);
  el.querySelector('.mt').onclick=full;
  const dk=sel?sel.kind+':'+sel.type:'mode:'+mode;
  if(fresh&&sp.scrollWidth>sp.clientWidth+2&&!descSeen.includes(dk)){descSeen.push(dk); store.set('ll-desc',descSeen); full();}
}
let previewKey='';
/* the strip sits at the top of the board, centred; if it would hide a rift, it moves to the bottom (Criss: it hid an entrance) */
function placePreview(){
  const el=$('#preview'); if(!el||!F||!F.paths)return;
  const b=cv.getBoundingClientRect(), sx=b.width/COLS, sy=b.height/ROWS, pad=Math.max(sx,sy)*.7;
  /* on a tall, narrow screen (a folded Fold) the board is as wide as it can be and leaves room above it: the strip, at its
     usual top, is already clear of the board and hides no rift, so it stays there (Criss, 28 Nov 2026). The floor's banner
     sits just under that spot, so the strip is not moved further down into the room */
  if(b.top-$('#stage').getBoundingClientRect().top>=el.offsetHeight+8){el.classList.remove('low'); return;}
  const hits=()=>{const r=el.getBoundingClientRect(); for(let i=0;i<F.nRoots;i++){const [x,y]=F.paths[i].start, px=b.left+x*sx, py=b.top+y*sy; if(px>r.left-pad&&px<r.right+pad&&py>r.top-pad&&py<r.bottom+pad)return true;} return false;};
  el.classList.remove('low');
  if(hits()){el.classList.add('low'); if(hits())el.classList.remove('low');}
}
function renderPreview(){
  const n=F.def.waves.length;
  let idx=-1, label='';
  if(F.phase==='build'&&F.wave<n){idx=F.wave; label='Next · wave '+(idx+1)+' of '+n;}
  else if(F.phase==='wave'&&!F.queue.length&&F.wave<n){idx=F.wave; label='After this · wave '+(idx+1);}
  else if(F.phase==='wave')label='Wave '+F.wave+' · '+F.queue.length+' still coming';
  else label=F.phase==='draft'?'Floor cleared · on the stair':'The floor is quiet';
  const groups={};
  if(idx>=0)for(const raw of F.def.waves[idx]){const sg=scaledGroup(raw); groups[sg.type]=(groups[sg.type]||0)+sg.count;}
  /* the card the dark drew for that wave, by name */
  const wn=idx>=0&&F.def.wnames?F.def.wnames[idx]:'';
  /* the Whaler sees what the next wave will cost before calling it */
  const due=idx>=0?blubberDue():null, drink=due&&due.lamps?'<span class="pv-oil'+(due.oil?'':' is-fed')+'">Lamps drink '+due.lamps+(due.oil?' · −'+due.oil+' oil':' · fed')+'</span>':'';
  const hd=run.draw&&run.draw.herald, herald=idx>=0&&hd&&hd.wave===idx?'<span class="pv-herald">Herald · '+FOES[hd.type].n+'</span><span class="chip" title="'+FOES[hd.type].n+'"><canvas width="44" height="44" data-f="'+hd.type+'"></canvas></span>':'';
  let echoHtml='';
  if(run&&!run.replay&&run.gift==='echo'&&!(F&&F.trial)&&run.floor===0&&idx===0&&F.def.waves[1]){
    const g2={}, wn2=F.def.wnames?F.def.wnames[1]:'';
    for(const raw of F.def.waves[1]){const sg=scaledGroup(raw); g2[sg.type]=(g2[sg.type]||0)+sg.count;}
    echoHtml='<span class="pl pv-echo">Wave 2 of '+n+'</span>'+(wn2?'<span class="pv-n">'+wn2+'</span>':'')+Object.keys(g2).map(k=>'<span class="chip" title="'+FOES[k].n+'"><canvas width="44" height="44" data-f="'+k+'"></canvas>×'+g2[k]+'</span>').join('');
  }
  const key=label+'|'+wn+'|'+drink+'|'+herald+'|'+JSON.stringify(groups)+'|'+echoHtml;
  if(key===previewKey)return; previewKey=key;
  const el=$('#preview');
  el.innerHTML='<span class="pl">'+label+'</span>'+(wn?'<span class="pv-n">'+wn+'</span>':'')+drink+herald+Object.keys(groups).map(k=>'<span class="chip" title="'+FOES[k].n+'"><canvas width="44" height="44" data-f="'+k+'"></canvas>×'+groups[k]+'</span>').join('')+echoHtml;
  el.querySelectorAll('canvas').forEach(c=>drawIcon(c,{kind:'foe',type:c.dataset.f}));
}
/* the rites you hold, plus the wisp on floors that fork (it is never a gift) */
function ritesNow(){return F&&F.forks&&F.forks.length?run.rites.concat(['wisp']):run.rites;}
let ritesKey='';
const RITE_FLASH=[{filter:'brightness(1.8) drop-shadow(0 0 8px rgba(181,224,216,.95))'},{filter:'none'}];
const RITE_LEAP=[{transform:'scale(1.35)'},{transform:'scale(1)'}];
function renderRites(){
  const el=$('#rites');
  const rs=ritesNow(), key=rs.join(',');
  if(key!==ritesKey){
    ritesKey=key;
    $('#cmdbar').style.setProperty('--rn',rs.length);
    el.innerHTML=rs.map(k=>'<button class="rite" data-r="'+k+'" title="'+RITES[k].d.replace(/"/g,'')+'"><i class="ui-ic ui-ic-rt-'+k+' rite-ic" aria-hidden="true"></i><b>'+RITES[k].n+'</b><span></span></button>').join('');
    el.querySelectorAll('.rite').forEach(b=>b.onclick=()=>castRite(b.dataset.r));
  }
  el.querySelectorAll('.rite').forEach(b=>{
    const k=b.dataset.r, R=RITES[k];
    let frac=0, txt='Ready';
    const mute=riteSilent(k); b.classList.toggle('is-silent',mute);
    if(mute){frac=1; txt='Silent';}
    else if(k==='name'){if(F.nameUsed){frac=1; txt=F.named?FOES[F.named].n:'Spent';}}
    else if(k==='toll'){const c=F.cd.toll||0, nz=Math.floor(F.noise||0), bo=beatOff(); b.classList.toggle('onbeat',c<=0&&bo!==null&&bo<=PERFECT_WIN+.1); frac=c/TOLL_SWING; txt=c>0?Math.ceil(c)+'s':nz+1>=NOISE_MAX?'Noise '+nz+' · calls them':'Noise '+nz+' of '+NOISE_MAX; b.classList.toggle('warn',c<=0&&nz+1>=NOISE_MAX);}
    else if(k==='greatbell'){const c=F.cd.greatbell||0; frac=c/R.cd; txt=c>0?Math.ceil(c)+'s':'+'+GREAT_NOISE+' Noise';}
    else if(k==='overload'){const n=overloadFry(); txt=run.oil<=OVER_OIL?'Too little oil':OVER_OIL+' oil · '+(n?'fries '+n:'heat '+Math.floor(F.heat||0)); if(run.oil<=OVER_OIL)frac=1;}
    else{const c=F.cd[k]||0; frac=R.cd?c/R.cd:0; if(c>0)txt=Math.ceil(c)+'s';}
    /* a rite charge from The Cast: a rite still cooling can be cast at once */
    const chg=frac>0&&!mute&&chargeable(k)&&chargesNow()>0;
    if(chg)txt='Charge · '+txt;
    if(mode===k)txt='Choose a target';
    b.style.setProperty('--cd',frac);
    b.querySelector('span').textContent=txt;
    b.classList.toggle('ready',frac===0&&mode!==k);
    /* the moment a rite's cooldown (F.cd) runs out, it flashes and its sigil leaps. Not when its button is first drawn, nor
       when you put down a target you were choosing, nor when a charge arms it (that zeroes F.cd while you aim), nor when a
       silent rite speaks again or Overload has its oil back, nor as a new floor (a new F) starts every cooldown over */
    /* a charged cast (F.chg) sets the rite's own wait, then gives back what was left of the old one; neither is a cooldown ending */
    const cooling=(F.cd[k]||0)>0&&!(F.chg&&F.chg.k===k);
    if(b._cool===F&&!cooling&&frac===0&&mode!==k&&!reduceMotion&&!gfxLite){b.animate(RITE_FLASH,{duration:650,easing:'ease-out'}); b.firstChild.animate(RITE_LEAP,{duration:500,easing:'ease-out'});}
    b._cool=cooling?F:null;
    b.classList.toggle('armed',mode===k);
    b.classList.toggle('is-charged',chg&&mode!==k);
    b.disabled=frac>0&&mode!==k&&!chg;
  });
}
function renderHUD(){
  renderRelics();
  $('#floorNo').textContent='Floor '+(run.floor+1)+' of '+FLOORS.length+(F.elite?' · Elite':'')+(F.omen?' · '+OMENS[F.omen].n:'')+(F.trial?' · '+TRIALS[F.trial].short+(F.trial==='rationed'?' '+rationN()+'/'+RATION_MAX:''):'')+(depthLvl()?' · Depth '+depthLvl():'');
  $('#floorName').textContent=F.def.name;
  $('#waveV').textContent=F.wave+' / '+F.def.waves.length;
  $('#oilV').textContent=Math.max(0,Math.ceil(run.oil));
  $('#oilMax').textContent='/'+run.oilMax;
  $('#oilBar').style.width=clamp(run.oil/run.oilMax*100,0,100)+'%';
  $('#oilMeter').classList.toggle('low',run.oil<=6);
  $('#essV').textContent=run.ess;
  /* the dread the Many-Mouthed adds is striped onto the end of the madness bar */
  const m=madness(), dr=dread(), Tt=tiers(), cap=Tt[2]+6;
  $('#madV').textContent=m;
  $('#madBar').style.width=Math.min(100,(m-dr)/cap*100)+'%';
  $('#dreadBar').style.left=Math.min(100,(m-dr)/cap*100)+'%'; $('#dreadBar').style.width=Math.max(0,Math.min(100,m/cap*100)-Math.min(100,(m-dr)/cap*100))+'%';
  ['#t1','#t2','#t3'].forEach((id,i)=>$(id).style.left=(Tt[i]/cap*100)+'%');
  $('#madTier').textContent=TIERNAMES[madTier()];
  $('#madBar').parentElement.classList.toggle('is-still',stillNow());
  const cb=$('#callBtn'), n=F.def.waves.length;
  if(F.phase==='build'){cb.disabled=false; cb.textContent='Call the dark';}
  else if(F.phase==='wave'&&!F.queue.length&&F.wave<n){cb.disabled=false; cb.textContent='Call early · +'+earlyBonus();}
  else if(F.phase==='wave'){cb.disabled=true; cb.textContent='Wave '+F.wave+' under way';}
  else if(F.phase==='draft'){cb.disabled=false; cb.textContent='The stair';}
  else{cb.disabled=true; cb.textContent='The floor is quiet';}
  $('#speedBtn').textContent=speed+'×';
  hudFx();
}
/* the HUD's motion (the descent's pixel UI): the madness eye opens a tier at a time, the lamp gutters when oil runs low, a number
   rises off a count that moved, the lamp shakes when it is hit, and the eye flares when madness climbs. HUD_LAST is what the HUD
   showed last (visual only, never saved); a new floor (a new F, so a new run too) starts it over, so a stipend or the stair's
   toll never floats */
let HUD_LAST=null;
const HUD_SHAKE=[{transform:'none'},{transform:'translateX(-3px) rotate(-9deg)',filter:'drop-shadow(0 0 5px #DA5A4B)'},{transform:'translateX(3px) rotate(7deg)'},{transform:'translateX(-2px) rotate(-3deg)'},{transform:'none'}];
const HUD_FLARE=[{transform:'scale(1.5)',filter:'drop-shadow(0 0 8px #A97CE2) brightness(1.7)'},{transform:'scale(1)',filter:'none'}];
const HUD_POP=[{transform:'scale(1.22)',color:'#FFE2A0'},{transform:'scale(1)'}];
function hudFloat(stat,n){
  if(reduceMotion||!n||!stat)return;
  const el=document.createElement('span'); el.className='hud-float'+(n<0?' is-down':''); el.textContent=(n>0?'+':'−')+Math.abs(n);
  stat.appendChild(el); setTimeout(()=>el.remove(),1000);
}
function hudFx(){
  const oil=Math.max(0,Math.ceil(run.oil)), ess=run.ess, t=Math.min(3,madTier()), L=HUD_LAST, ic=$('#madIc');
  HUD_LAST={F,oil,ess,t};
  const cls='ui-ic hud-ic ui-ic-mad'+t; if(ic.className!==cls){ic.className=cls; ic.parentElement.style.setProperty('--mt',t);}
  $('#oilIc').parentElement.classList.toggle('is-low',run.oil<=6);
  if(!L||L.F!==F||reduceMotion)return;
  if(ess!==L.ess){hudFloat($('#essIc').parentElement,ess-L.ess); if(ess>L.ess)$('#essV').animate(HUD_POP,{duration:320,easing:'ease-out'});}
  if(oil!==L.oil){hudFloat($('#oilIc').parentElement,oil-L.oil); if(oil<L.oil)$('#oilIc').animate(HUD_SHAKE,{duration:380});}
  if(t>L.t)ic.animate(HUD_FLARE,{duration:700,easing:'ease-out'});
}
function tickUI(){if(!F||!run)return; document.body.classList.toggle('is-lite',gfxLite); syncHold(); renderHUD(); renderPreview(); placePreview(); renderTray(); renderSheet(); renderModebar(); renderRites(); renderBossBar();}
function forceUI(){trayKey=''; sheetKey=''; modeKey=''; previewKey=''; boardDirty=true; tickUI();}
function perfShow(){let e=$('#perfLine'); if(!e){e=document.createElement('div'); e.id='perfLine'; e.className='perf-line'; document.body.appendChild(e);} e.hidden=!devOn; PERF.on=devOn; if(devOn)e.textContent='sim '+PERF.sim.toFixed(1)+' · draw '+PERF.draw.toFixed(1)+' ms · '+PERF.fps+' fps'+(fpsMode==='battery'?' (60 cap)':'');}

