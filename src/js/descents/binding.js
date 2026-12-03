/* ---------------- The Binding (Expansion 2, the third descent) and its pledge ----------------
   expansion/SEEDS-AND-MINI-FLOORS.md §5.1, §5.2, §5.4. The lantern sinks past a creature held in its light; trace three sigils,
   one at a time, on a 3×3 field of dots that snap, before it passes. The door names the creature (descentGate). Before it
   starts, the stone asks a pledge from what the toll left: an essence share, or one relic picked from a pull of non-cursed
   ones. The pledge is kept in run.mini {k,horror,kind,n,relic,pull,pick}, saved, and settled by bindPay(): a binding that
   holds gives the essence back (a pledged relic never left run.relics, and keeps working), one that breaks keeps it.
   Every way out settles it: a win, a failure, the plain stair (nothing was laid yet), a reload (it plays again, pledge
   still out) and, for a stray pledge with no descent, pledgeBack() */
/* the share of what you arrive with, never under BIND_MIN, and nothing at all under BIND_MIN or in debt */
function pledgeEss(a){a=a==null?run.ess:a; return a>=BIND_MIN?Math.min(a,Math.max(BIND_MIN,Math.round(a*BIND_SHARE))):0;}
/* the relics the stone takes: never a cursed one, or a failure would shed a curse */
function pledgeRelics(){return (run.relics||[]).filter(k=>RELICS[k]&&!RELICS[k].curse);}
/* the pull is a pure roll, drawn the first time you reach for a relic and kept, so a reload or a step back shows the same */
function pullRelics(){const m=run.mini; if(!m.pull||!m.pull.length)m.pull=seeded(SALT.descent,5,()=>shuffle(pledgeRelics().slice()).slice(0,BIND_PULL)); return m.pull;}
function pledgeBack(){if(run&&run.mini){if(run.mini.kind==='ess')run.ess+=run.mini.n|0; run.mini=null;}}
/* the card: which kind to pledge, or (after A relic) which relic. A kind you can't pay is greyed and says why */
function pledgeCard(){
  const m=run.mini; if(!m)return;
  closeModal(); relicTipHide(); $('#title').hidden=true; $('#peekBtn').hidden=true; MAP_SYS.active=false; $('#mapOverlay').hidden=true; paused=true;
  const n=pledgeEss(), rel=pledgeRelics();
  if(!n&&!rel.length){plainStair('The stone wants a pledge you cannot make. You take the plain stair.'); return;}
  /* tests: pledge what can be pledged, essence first, and walk on */
  if(DESCENT_AUTO){if(n)layEss(); else layRelic(pullRelics()[0]); return;}
  const back={label:'Take the plain stair',fn:()=>plainStair('')};
  let o;
  if(m.pick){
    const pull=pullRelics().filter(k=>run.relics.includes(k));
    o={kind:'pledge',wide:true,title:'Lay one on the stone',
      body:'The stone draws '+(pull.length===1?'the one relic it would take':'these from what you carry')+'. The one you lay down stays with you, and keeps working, until the binding holds or breaks. If it breaks, the stone keeps it.',
      choices:pull.map(k=>relicChoice(k,()=>layRelic(k),' · Lay it down')),
      actions:[{label:'Back',fn:()=>{m.pick=false; descentSave(); pledgeCard();}},back]};
  }else{
    const tip=tipFresh('pledge')?'<span class="dsc-tip"><b>'+TIPS.pledge.title+'.</b> '+TIPS.pledge.text+'</span>':'';
    o={kind:'pledge',wide:true,title:'The Binding',
      body:'Below, the lantern’s light holds a '+FOES[m.horror].n+'. Draw the three sigils that hold it, and it is bound to you. First the stone asks a pledge.'+tip,
      note:'Essence <b>'+run.ess+'</b>, after the toll.',
      choices:[
        {cls:'bind dsc-pl'+(n?'':' off'),tag:'Pledge',title:'Essence'+(n?' ('+n+')':''),
          sub:n?'You lay '+n+' essence on the stone. It comes back if the binding holds.':run.ess<0?'You arrive in debt. The stone will not take it.':'You arrive with under '+BIND_MIN+' essence. The stone wants more.',
          fn:()=>{if(pledgeEss())layEss();}},
        {cls:'relic dsc-pl'+(rel.length?'':' off'),tag:'Pledge',title:'A relic',
          sub:rel.length?(rel.length===1?'The stone takes only one of your relics. You may lay it down.':'The stone draws '+(['','','two','three','four'][Math.min(rel.length,BIND_PULL)]||Math.min(rel.length,BIND_PULL))+' of your relics, and you lay one down.'):run.relics.length?'Only cursed relics. The stone won’t take them.':'You carry no relic.',
          fn:()=>{if(!pledgeRelics().length)return; tipSeen('pledge'); pullRelics(); m.pick=true; descentSave(); pledgeCard();}}],
      actions:[back]};
  }
  if(F)F.blocking=o; showModal(o); if(F)forceUI();
}
function layEss(){const m=run.mini, n=pledgeEss(); if(!m||!n)return; tipSeen('pledge'); run.ess-=n; m.kind='ess'; m.n=n; m.pick=false; descentSave(); AUDIO.coin(); startDescent();}
function layRelic(k){const m=run.mini; if(!m||!k||!run.relics.includes(k)||RELICS[k].curse)return; tipSeen('pledge'); m.kind='relic'; m.relic=k; m.pick=false; descentSave(); startDescent();}
/* back out: nothing was laid, the descent is not walked, and the stair goes down as it always did */
function plainStair(extra){
  const d=run.descent; run.mini=null; run.descent=null; run.descents=(run.descents||[]).filter(k=>k!=='binding');
  closeModal(); if(F)F.blocking=null;
  showMap(true,d?d.f0:run.floor-1,run.floor,[d&&d.msg,extra].filter(Boolean).join(' ')); beginFloor(null);
}
/* a sigil: n dots of the 3×3 field, each once, each stroke straight to its next dot without crossing another (a step whose
   two sides are both even, like corner to corner, would pass through a dot) */
function bindPath(n){
  for(let tries=0;tries<300;tries++){
    const p=[Math.floor(RNG()*9)];
    while(p.length<n){const a=p[p.length-1], nx=[];
      for(let b=0;b<9;b++){if(p.includes(b))continue; const dx=Math.abs(b%3-a%3), dy=Math.abs((b/3|0)-(a/3|0)); if(dx%2||dy%2)nx.push(b);}
      if(!nx.length)break; p.push(nx[Math.floor(RNG()*nx.length)]);}
    if(p.length===n)return p;
  }
  return [0,1,2,5,4,3].slice(0,n);
}
/* the three sigils, longer each time, never the same twice */
function bindLayout(){
  const sig=[];
  for(let i=0;i<BIND_N;i++){let p; for(let k=0;k<20;k++){p=bindPath(BIND_SEGS[i]+1); const s=p.join(); if(!sig.some(q=>q.join()===s))break;} sig.push(p);}
  return {sig,len:BIND_TIME};
}
function bindFresh(lay){
  const m=run&&run.descent&&run.descent.k==='binding'?run.mini:null;
  /* practice (developer mode) has no door: any creature will do */
  return {sig:lay.sig,done:0,prog:0,stroke:null,fp:null,last:-1,wrong:0,bad:0,hint:0,ring:0,geo:null,
    horror:m&&HORRORS[m.horror]?m.horror:BIND_COMMON[Math.floor(Math.random()*BIND_COMMON.length)],
    pledge:m&&m.kind?{kind:m.kind,n:m.n|0,relic:m.relic||null}:null};
}
/* where the field lies, in CSS px: g between dots, r the snap. Upright, the sigils stand in a strip under the counts, the
   creature below them and the field at the bottom, under the thumb. Sideways (a short screen), the field stands on the right
   and the strip and creature on the left. Dots keep DSC_EDGE clear of the screen's sides and stay above the bottom bar */
function bindGeo(){
  const C=DESC; if(C.geo)return C.geo;
  const o=$('#dscOverlay'), w=o.clientWidth||innerWidth, h=o.clientHeight||innerHeight;
  /* worked out again only when the screen changes size (the frame clears C.geo every frame) */
  if(C.bg&&C.bg.w===w&&C.bg.h===h)return (C.geo=C.bg);
  const hud=$('#dscHud'), cs=getComputedStyle(hud);
  const padL=parseFloat(cs.paddingLeft)||16, padR=parseFloat(cs.paddingRight)||16, top=(hud.offsetHeight||30)+12;
  const pr=$('#dscPrompt'), bot=Math.max(44,(pr.offsetHeight||40)+6), side=w>h*1.15;
  let g,cx,cy,sx,sw,sh,mx,my,mu;
  if(side){
    const av=h-top-bot; g=Math.min(av/2.75,w*.14,104); const r=g*BIND_SNAP;
    cx=w-padR-g-r-Math.max(12,w*.05); cy=top+av/2;
    const L=padL+8, R=cx-g-r-16; sh=clamp(av*.27,36,70); sw=Math.min(R-L,sh*3.4);
    sx=L+(R-L-sw)/2; mx=L+(R-L)/2; my=top+sh+(h-bot-top-sh)/2; mu=Math.min((R-L)/5,(h-bot-top-sh)/2.6);
  }else{
    sh=clamp(w*.16,40,76); sw=sh*3.4; sx=(w-sw)/2;
    g=Math.min(w*.26,(h-top-sh-bot)*.5/2.7,104); const r=g*BIND_SNAP;
    cx=w/2; cy=h-bot-g-r-6;
    const bT=top+sh, bB=cy-g-r; mx=w/2; my=(bT+bB)/2; mu=Math.min(w/6,(bB-bT)/2.8);
  }
  return (C.geo=C.bg={w,h,g,r:Math.max(18,g*BIND_SNAP),cx,cy,top,bot,padL,padR,sx,sy:top,sw,sh,mx,my,mu});
}
function bindDotXY(i,G){return [G.cx+(i%3-1)*G.g,G.cy+((i/3|0)-1)*G.g];}
function bindDot(xy,G){G=G||bindGeo(); for(let i=0;i<9;i++){const d=bindDotXY(i,G); if(Math.hypot(xy[0]-d[0],xy[1]-d[1])<=G.r)return i;} return -1;}
/* the thumb reaches dot i: the next dot of the sigil joins it; a dot already drawn is passed over; the sigil's first dot
   starts it; any other dot is a stroke that wanders, and it resets this sigil only (the ones bound stay bound) */
function bindVisit(i){
  const C=DESC, s=C.sig[C.done]; if(!s)return;
  if(C.prog===0){if(i===s[0]){C.prog=1; AUDIO.place();} else C.hint=1; return;}
  if(i===s[C.prog]){C.prog++;
    if(C.prog<s.length){AUDIO.place(); return;}
    C.done++; C.prog=0; C.stroke=null; C.fp=null; C.flash=1; C.ring=1; AUDIO.bind(); try{if(navigator.vibrate)navigator.vibrate(30);}catch(e){}
    if(C.done>=BIND_N){C.phase='out'; C.endAt=C.t;}
    return;}
  const k=s.indexOf(i); if(k>=0&&k<C.prog)return;
  C.prog=0; C.bad=1; C.wrong++; C.shake=reduceMotion?0:.6; AUDIO.snuff();
}
function bindDown(ev){
  const C=DESC; if(C.phase!=='walk'||C.done>=BIND_N||C.stroke!=null)return false;
  const xy=dscXY(ev), i=bindDot(xy);
  C.stroke=ev.pointerId; C.fp=xy; C.prog=0; C.last=i;
  if(i>=0)bindVisit(i);
  return true;
}
/* the stroke is walked in short steps, so a quick flick never jumps over a dot it crossed */
function bindMove(ev){
  const C=DESC; if(C.stroke!==ev.pointerId||C.phase!=='walk')return;
  const G=bindGeo(), xy=dscXY(ev), p=C.fp||xy, n=Math.max(1,Math.ceil(Math.hypot(xy[0]-p[0],xy[1]-p[1])/(G.r*.5)));
  for(let k=1;k<=n&&C.stroke!=null;k++){const i=bindDot([p[0]+(xy[0]-p[0])*k/n,p[1]+(xy[1]-p[1])*k/n],G); if(i>=0&&i!==C.last)bindVisit(i); C.last=i;}
  if(C.stroke!=null)C.fp=xy;
}
/* a lift (or a cancel: a palm, a fold) before the sigil closes lets it go; it never fails anything */
function bindUp(ev){const C=DESC; if(ev&&ev.pointerId!==C.stroke)return; if(C.stroke!=null&&C.prog>0&&C.phase==='walk')C.prog=0; C.stroke=null; C.fp=null; C.last=-1;}
/* one step of The Binding, dt ≤ 0.05 of real time: the lantern sinks past the creature, and at BIND_TIME it is gone */
function bindStep(dt){
  const C=DESC; if(!C.active||(C.phase!=='walk'&&C.phase!=='out'))return;
  C.t+=dt; C.flash=Math.max(0,C.flash-dt*2); C.bad=Math.max(0,C.bad-dt*2.5); C.hint=Math.max(0,C.hint-dt*1.6); C.ring=Math.max(0,C.ring-dt*1.2); C.shake=Math.max(0,C.shake-dt*3);
  C.pos+=dt*(C.phase==='out'?.6:1);
  if(C.phase==='walk'&&C.t>=BIND_TIME){C.phase='out'; C.endAt=C.t; C.stroke=null; C.prog=0; AUDIO.snuff();}
}
/* what it comes to. o (tests) gives the sigils drawn; DESCENT_AUTO's walk, with none given, binds it */
function bindResult(o){const done=o.done==null?BIND_N:clamp(o.done|0,0,BIND_N), C=DESC;
  return {done,fail:done<BIND_N,horror:C.horror||BIND_KINDS[0],pledge:C.pledge||null};}
function pledgeName(P){return !P?'':P.kind==='ess'?P.n+' essence':RELICS[P.relic]?RELICS[P.relic].n:'your relic';}
function bindLine(r,long){
  const f=FOES[r.horror].n, H=HORRORS[r.horror].n, pt=pledgeName(r.pledge), N=['none','one','two','three'][r.done]||r.done;
  if(!long){
    if(r.fail)return 'The binding broke, and the '+f+' slipped away.'+(pt?' The stone kept '+pt+'.':'');
    return 'A '+H+' follows you down.'+(pt?' The stone gave back '+pt+'.':'');
  }
  if(r.fail)return 'The lantern sinks past it with '+N+' of the three sigils drawn, and the '+f+' slips back into the dark.'+(pt?' The stone keeps '+pt+'.':'');
  return 'The third sigil closes, and the '+f+' goes still in the light. It follows you down: a '+H+', yours to field.'+(pt?' The stone gives back '+pt+'.':'');
}
/* settled: a binding that holds pays the horror and gives the pledge back; one that breaks keeps it (a relic only now leaves
   run.relics, through removeRelic, which takes what it kept with it). Either way, run.mini is done */
function bindPay(r){
  const m=run.mini;
  if(!r.fail){const h=r.horror; run.roster[h]=(run.roster[h]||0)+1; run.bound++;
    if(!devOn&&!codex().bound.has(h)&&HOOD_EYES.includes(h))run.newEye=h;
    codexSee('bound',h); checkOccultistDeed();
    if(m&&m.kind==='ess')run.ess+=m.n|0;}
  else if(m&&m.kind==='relic')removeRelic(m.relic);
  run.mini=null;
}
function bindCounts(C){const key=C.done+'|'+C.phase; if(key===C.hudKey)return; C.hudKey=key; $('#dscSig').textContent=C.done;}

/* ---- The Binding, painted: the shaft, the lantern and the creature it holds, rising past it as the lantern sinks; a thin bar
   for the time left; the three sigils in a strip; the field of dots under the thumb, with the sigil to draw as a ghost on it
   and what you have drawn in violet. Each sigil bound wraps a violet band round the creature. Lite drops the glows */
const BIND_VIO='169,124,226';
function bindPaint(c,s,G,x0,y0,sz,lw,a,n){
  c.strokeStyle='rgba('+BIND_VIO+','+a+')'; c.lineWidth=lw; c.lineCap='round'; c.lineJoin='round'; c.beginPath();
  n=n==null?s.length:n; for(let k=0;k<n;k++){const i=s[k], x=x0+(i%3)*sz, y=y0+(i/3|0)*sz; if(k)c.lineTo(x,y); else c.moveTo(x,y);} c.stroke();
}
/* the pixel Binding's well (Criss: A, the rune well), seen from above past the lantern, down into the dark. Its wall is the sheet's stone
   laid flat, BWELL.W art pixels round and BWELL.H deep (four squares of courses, then a course of runes), wrapped round in perspective:
   an art pixel r units from the well's middle shows the wall FR/r units below the eye, so as the lantern sinks the courses slide out
   toward you. The wall at each lighting level, and where each art pixel falls on it, are worked out once (the levels once, the places
   once per size; past the light's reach, nothing); a frame only looks them up into one canvas. The wall is drawn at A art pixels a unit, the lantern and bands at AS */
const BWELL={A:48,AS:64,FR:3.4,ZL:2,TD:41,W:448,H:144,LV:8,R:2.3,BX:26,BY:6,BG:[6,13,20],BO:{gnasher:-18},ZMIN:1.4,DZ:.9,CK:1.9,UY:30};
function bindWellTex(){
  const A=DSC_PX.binding; if(A.tex)return A;
  const W=BWELL.W, H=BWELL.H, LV=BWELL.LV, WH=W*H, at=A.at, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d');
  for(let r=0;r<4;r++)for(let x=0;x<W/32;x++){const q=at.wall[Math.floor(hash(x,r,81)*at.wall.length)]; g.drawImage(A.img,q[0],q[1],32,32,x*32,r*32,32,32);}
  const pick=[]; for(let x=0;x<W/16;x++){const n=Math.floor(hash(x,9,82)*at.rune.length), q=at.rune[n]; pick.push(n); g.drawImage(A.img,q[0],q[1],16,16,x*16,128,16,16);}
  const px=g.getImageData(0,0,W,H).data; g.clearRect(0,0,W,H);
  for(let x=0;x<W/16;x++){const q=at.glow[pick[x]]; g.drawImage(A.img,q[0],q[1],16,16,x*16,128,16,16);}
  const gp=g.getImageData(0,0,W,H).data, tex=new Uint32Array((LV+1)*WH), glw=new Uint8Array(WH), vio=new Uint32Array(4*LV), V=BIND_VIO.split(',').map(Number);
  const rgb=(r,g2,b)=>(255<<24|Math.min(255,b|0)<<16|Math.min(255,g2|0)<<8|Math.min(255,r|0))>>>0;
  /* each level a little warmer as the lantern nears: the stone it lights takes its colour */
  for(let l=0;l<LV;l++){const f=l/(LV-1), fr=f*(1+.22*f), fg=f*(1+.1*f), fb=f*(1-.05*f);
    for(let i=0;i<WH;i++){const o=i*4; tex[l*WH+i]=rgb(px[o]*fr+3,px[o+1]*fg+4,px[o+2]*fb+5);}}
  for(let i=0;i<WH;i++)glw[i]=gp[i*4+3]>0?1:0;
  /* a rune's carving, lit violet: brighter for each sigil drawn, and nearer the lantern */
  for(let d=1;d<4;d++)for(let l=0;l<LV;l++){const s=(.35+.25*d)*(.45+.55*l/(LV-1)); vio[d*LV+l]=rgb(V[0]*s*1.15,V[1]*s*1.15,V[2]*s*1.15);}
  A.tex=tex; A.glw=glw; A.vio=vio; return A;
}
function bindWell(u){
  const A=bindWellTex(); if(A.big&&A.big.u===u)return A.big;
  const AP=BWELL.A, FR=BWELL.FR, ZL=BWELL.ZL, TD=BWELL.TD, W=BWELL.W, H=BWELL.H, LV=BWELL.LV, S=Math.ceil(BWELL.R*2*AP), n=S*S;
  const iu=new Int32Array(n), iz=new Int32Array(n), lv=new Uint8Array(n);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const dx=(x+.5-S/2)/AP, dy=(y+.5-S/2)/AP, r=Math.max(1e-3,Math.hypot(dx,dy)), z=FR/r, i=y*S+x, b=z>ZL?1.1-.34*(z-ZL):1-.25*(ZL-z);
    iu[i]=((Math.floor((Math.atan2(dy,dx)/TAU+.5)*W))%W+W)%W; iz[i]=Math.floor(z*TD)%H; lv[i]=r>BWELL.R?LV:Math.round(clamp(b,0,1)*(LV-1));}
  const art=document.createElement('canvas'); art.width=art.height=S; const ag=art.getContext('2d'), img=ag.createImageData(S,S);
  const k=u/AP, up=Math.max(1,Math.ceil(k-.01)), big=document.createElement('canvas'); big.width=big.height=S*up;
  const bg=big.getContext('2d'); bg.imageSmoothingEnabled=false;
  /* a band round the creature's body, in art pixels, in two halves: the far one (behind its body) and the near one (over it, with a
     pale edge): a dark rim, then the violet */
  const ks=u/BWELL.AS, rx=BWELL.BX, ry=BWELL.BY, half=far=>{const rc=document.createElement('canvas'); rc.width=2*rx+6; rc.height=2*ry+6; const rg=rc.getContext('2d');
    for(const [col,s] of [['#2a1d45',4],['#8c62c8',2],['#cdb4f4',1]])for(let i=0;i<360;i++){const a=i/360*TAU, sn=Math.sin(a); if(far?sn>=0:sn<0)continue; if(s===1&&(far||sn<.2))continue;
      rg.fillStyle=col; rg.fillRect(Math.round(rx+3+Math.cos(a)*rx-s/2),Math.round(ry+3+Math.sin(a)*ry-s/2),s,s);}
    return pxUp(rc,0,0,rc.width,rc.height,ks);};
  A.big={u,S,k,up,ks,iu,iz,lv,art,ag,img,buf:new Uint32Array(img.data.buffer),big,bg,off:-1,done:-1,top:A.at.top.map(q=>pxUp(A.img,q[0],q[1],q[2],q[3],ks)),bandF:half(true),bandN:half(false),cl:{k:1,y:0,bo:0,ks}};
  return A.big;
}
/* the well with the lantern sunk off art pixels of wall and done sigils drawn: painted again only when either changes */
function bindWellPaint(P,off,done){
  if(off===P.off&&done===P.done)return; P.off=off; P.done=done;
  const A=DSC_PX.binding, W=BWELL.W, H=BWELL.H, LV=BWELL.LV, WH=W*H, T=A.tex, G=A.glw, V=A.vio, iu=P.iu, iz=P.iz, lv=P.lv, buf=P.buf, n=buf.length;
  for(let i=0;i<n;i++){const t=((iz[i]+off)%H)*W+iu[i], l=lv[i]; buf[i]=done&&l&&l<LV&&G[t]?V[done*LV+l]:T[l*WH+t];}
  P.ag.putImageData(P.img,0,0); P.bg.drawImage(P.art,0,0,P.S*P.up,P.S*P.up);
}
/* where the rising creature is on the pixel well (one object, reused): the painted rise, cy below the lantern's ly, taken as its depth
   below the eye, so it grows as it comes up; k device pixels an art pixel of it (CK times the well's own at the lantern's depth), y its
   middle, a little under the lantern so its face shows below it; bo moves its bands along its body (the Gnasher, turned round, has its jaws low, so its bands go round its back) */
function bindClimb(P,C,cy,ly,u){
  const o=P.cl, zc=Math.max(BWELL.ZMIN,BWELL.ZL+(cy-ly)/u*BWELL.DZ);
  o.k=P.ks*BWELL.CK*BWELL.ZL/zc; o.y=ly+o.k*BWELL.UY; o.bo=BWELL.BO[C.horror]||0; return o;
}
/* one half of band b round the rising creature, about its middle, the newest one swelling as it binds */
function bindBand(c,im,bs,b,C){
  const e=b===C.done-1?1+C.ring*.25:1, s=bs.k/bs.ks*e, w=Math.round(im.width*s), h=Math.round(im.height*s);
  c.drawImage(im,-Math.round(w/2),Math.round((BWELL.BG[b]+bs.bo)*bs.k*e-h/2),w,h);
}
function drawBinding(c,w,h,tm){
  const C=DESC, G=bindGeo(), d=DPR, still=reduceMotion, lite=gfxLite, u=G.mu*d, mx=G.mx*d, my=G.my*d;
  c.setTransform(1,0,0,1,0,0); c.fillStyle='#050607'; c.fillRect(0,0,w,h);
  if(C.shake>0&&!still){const a=C.shake*d*3; c.translate(Math.sin(tm*61)*a,Math.cos(tm*47)*a);}
  /* the creature, rising past the lantern; the nearer the flame, the brighter it shows */
  const k=clamp(C.t/BIND_TIME,0,1), ly=my-u*.35, cy=my+u*(1.25-2.5*k), near=clamp(1-Math.abs(cy-ly)/(u*1.9),0,1);
  const won=C.done>=BIND_N, gone=C.phase!=='walk'&&!won?clamp((C.t-C.endAt)*1.5,0,1):0;
  /* Pixel chosen: the rune well, seen from above round the lantern, its courses sliding out toward you as the lantern sinks (held still
     under Reduce Motion; in Lite, three art pixels at a time) and its runes lit violet for each sigil drawn */
  const P=dscPix('binding')?bindWell(u):null;
  if(P){const st=lite?3:1, off=still?0:Math.floor(C.pos*BWELL.TD/st)*st%BWELL.H, sz=Math.round(P.S*P.k);
    bindWellPaint(P,off,Math.min(C.done,BIND_N));
    c.imageSmoothingEnabled=P.up!==P.k; c.imageSmoothingQuality='high'; c.drawImage(P.big,Math.round(mx-sz/2),Math.round(ly-sz/2),sz,sz); c.imageSmoothingEnabled=true;}
  else{
  /* the shaft: its walls and their seams, rising as the lantern sinks */
  const sw=Math.min(w*.5,u*3.4); c.fillStyle='#14171a'; c.fillRect(mx-sw/2,0,sw,h);
  c.fillStyle='#1d2225'; c.fillRect(0,0,mx-sw/2,h); c.fillRect(mx+sw/2,0,w-mx-sw/2,h);
  if(!lite){c.fillStyle='rgba(5,6,7,.7)'; const blk=u*.7, off=(C.pos*u)%blk;
    for(let y=-off;y<h;y+=blk){c.fillRect(0,y,mx-sw/2,Math.max(1,d)); c.fillRect(mx+sw/2,y,w-mx-sw/2,Math.max(1,d));}}}
  const sp=dscSprites(u);
  const Rm=u*2.3, mL=Math.floor(mx-Rm), mT=Math.floor(ly-Rm), mS=Math.ceil(Rm*2)+1;
  c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=P?.35:.55; c.drawImage(sp.warm,mx-u*1.6,ly-u*1.6,u*3.2,u*3.2); c.restore();
  const bob=still?0:Math.sin(tm*1.7)*u*.03;
  /* on the pixel well the creature comes up the shaft toward you under the lantern (Criss, 1 Dec 2026: "face the player and looks like
     they're crawling towards the player"), face up and reaching: the painted rise is its depth below the eye, so it grows out of the
     dark as the lantern nears it. Its bands go round its body, the far half behind it (Criss: "the back shouldn't be visible") */
  const bs=P?bindClimb(P,C,cy,ly,u):null;
  if(P){const A=DSC_PX.binding, fr=A.at[C.horror]||A.at.gnasher, q=fr[still?0:Math.floor(tm*8)%fr.length], n=Math.round(64*bs.k);
    c.setTransform(1,0,0,1,Math.round(mx),Math.round(bs.y)); c.globalAlpha=(won?1:.55+.45*near)*(1-gone); c.imageSmoothingEnabled=false;
    for(let b=0;b<C.done;b++)bindBand(c,P.bandF,bs,b,C);
    c.drawImage(A.img,q[0],q[1],q[2],q[3],-n/2,-n/2,n,n);
    for(let b=0;b<C.done;b++)bindBand(c,P.bandN,bs,b,C);
    c.imageSmoothingEnabled=true; c.globalAlpha=1; c.setTransform(1,0,0,1,0,0);}
  else{
  c.setTransform(u,0,0,u,mx,cy+bob);
  drawCreature(c,C.horror,0,0,.6,tm,{face:1,look:[0,-1],alpha:(won?1:.35+.65*near)*(1-gone)});
  c.setTransform(1,0,0,1,0,0);}
  /* the dark, holed at the lantern */
  c.drawImage(sp.dark,mL,mT,mS,mS); c.fillStyle='rgba(3,4,5,.97)';
  c.fillRect(0,0,w,Math.max(0,mT)); c.fillRect(0,mT+mS,w,h); c.fillRect(0,mT,Math.max(0,mL),mS); c.fillRect(mL+mS,mT,w,mS);
  if(P){
    /* the bands' glow over the dark, round the creature's body */
    if(!lite&&C.done){c.save(); c.setTransform(1,0,0,1,Math.round(mx),Math.round(bs.y)); c.globalCompositeOperation='lighter'; c.strokeStyle='rgba('+BIND_VIO+',.25)'; c.lineWidth=bs.k*6;
      for(let b=0;b<C.done;b++){const e=(b===C.done-1?1+C.ring*.25:1)*bs.k; c.beginPath(); c.ellipse(0,(BWELL.BG[b]+bs.bo)*e,BWELL.BX*e,BWELL.BY*e,0,0,TAU); c.stroke();}
      c.restore();}
    /* the lantern seen from above, on the well's middle, its light flickering at its edges (still under Reduce Motion) */
    const L=P.top[still?0:Math.floor(tm*7)%P.top.length]; c.drawImage(L,Math.round(mx-L.width/2),Math.round(ly-L.height/2));}
  else{
  /* its eyes over the dark: the held thing watches the lantern */
  if(!gone){c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=.35*(1-near*.5); c.drawImage(sp.eye,mx-u*.35,cy-u*.55,u*.7,u*.5); c.restore();}
  /* the bands: one for each sigil bound */
  for(let b=0;b<C.done;b++){const e=b===C.done-1?1+C.ring*.25:1, ry=cy+bob+u*(-.25+b*.28);
    if(!lite){c.save(); c.globalCompositeOperation='lighter'; c.strokeStyle='rgba('+BIND_VIO+',.25)'; c.lineWidth=u*.14; c.beginPath(); c.ellipse(mx,ry,u*.95*e,u*.22*e,0,0,TAU); c.stroke(); c.restore();}
    c.strokeStyle='rgba('+BIND_VIO+',.95)'; c.lineWidth=Math.max(1.5,u*.045); c.beginPath(); c.ellipse(mx,ry,u*.95*e,u*.22*e,0,0,TAU); c.stroke();}
  /* the lantern on its chain */
  c.strokeStyle='#3a342e'; c.lineWidth=Math.max(1,u*.04); c.beginPath(); c.moveTo(mx,0); c.lineTo(mx,ly-u*.22); c.stroke();
  c.fillStyle='#1c1814'; c.fillRect(mx-u*.16,ly-u*.24,u*.32,u*.06); c.fillStyle='#e8b464'; c.fillRect(mx-u*.11,ly-u*.18,u*.22,u*.3);
  c.fillStyle='#fff3d6'; c.fillRect(mx-u*.04,ly-u*.1,u*.08,u*.14); c.fillStyle='#1c1814'; c.fillRect(mx-u*.16,ly+u*.12,u*.32,u*.05);}
  c.setTransform(1,0,0,1,0,0);
  /* the time left: a thin bar under the counts */
  const bx=G.padL*d, bw=(G.w-G.padL-G.padR)*d, by=(G.top-7)*d, left=C.phase==='walk'?1-k:won?1-C.endAt/BIND_TIME:0;
  c.fillStyle='rgba(228,221,204,.12)'; c.fillRect(bx,by,bw,Math.max(2,2*d));
  c.fillStyle=left<.25?'#DA5A4B':'#EDB45A'; c.fillRect(bx,by,bw*left,Math.max(2,2*d));
  /* the strip: the three sigils, the one to draw bright, the bound ones violet */
  const pw=G.sw/3.4*d, gap=pw*.2;
  for(let q=0;q<BIND_N;q++){
    const px=G.sx*d+q*(pw+gap), py=G.sy*d, cur=q===C.done&&C.phase==='walk', dn=q<C.done;
    c.fillStyle=cur?'rgba(30,26,40,.92)':'rgba(14,17,19,.85)'; c.fillRect(px,py,pw,pw);
    c.strokeStyle=cur?'rgba(237,180,90,.85)':dn?'rgba('+BIND_VIO+',.6)':'rgba(139,146,148,.35)'; c.lineWidth=Math.max(1,d); c.strokeRect(px+.5,py+.5,pw-1,pw-1);
    const sz=pw*.3, x0=px+pw*.2, y0=py+pw*.2;
    c.fillStyle='rgba(228,221,204,'+(cur?.55:.25)+')'; for(let i=0;i<9;i++){c.beginPath(); c.arc(x0+(i%3)*sz,y0+(i/3|0)*sz,Math.max(1.2,pw*.03),0,TAU); c.fill();}
    bindPaint(c,C.sig[q],G,x0,y0,sz,Math.max(1.5,pw*.05),dn?.95:cur?.9:.3);
    const s0=C.sig[q][0]; c.fillStyle=dn?'rgba('+BIND_VIO+',1)':cur?'#EDB45A':'rgba(139,146,148,.5)'; c.beginPath(); c.arc(x0+(s0%3)*sz,y0+(s0/3|0)*sz,Math.max(2.5,pw*.07),0,TAU); c.fill();
  }
  /* the field: its dots, the sigil to draw as a ghost, the bright first dot, what is drawn, and the stroke to the thumb */
  const s=C.sig[Math.min(C.done,BIND_N-1)], g=G.g*d, fx=(G.cx-G.g)*d, fy=(G.cy-G.g)*d, live=C.phase==='walk'&&C.done<BIND_N;
  c.fillStyle='rgba(10,12,14,.55)'; c.beginPath(); c.arc(G.cx*d,G.cy*d,(G.g*1.55)*d,0,TAU); c.fill();
  if(live)bindPaint(c,s,G,fx,fy,g,Math.max(3,g*.11),.2);
  if(won)bindPaint(c,s,G,fx,fy,g,Math.max(3,g*.07),.95*(1-clamp((C.t-C.endAt)*.8,0,.6)));
  for(let i=0;i<9;i++){
    const dx=fx+(i%3)*g, dy=fy+(i/3|0)*g, k2=s.indexOf(i), on=live&&k2>=0&&k2<C.prog;
    c.strokeStyle='rgba(228,221,204,.1)'; c.lineWidth=Math.max(1,d); c.beginPath(); c.arc(dx,dy,G.r*d,0,TAU); c.stroke();
    c.fillStyle=C.bad>0?'rgba(218,90,75,'+(.4+.5*C.bad)+')':on?'rgba('+BIND_VIO+',1)':'rgba(228,221,204,.7)';
    c.beginPath(); c.arc(dx,dy,Math.max(4,g*.085)*(on?1.3:1),0,TAU); c.fill();
  }
  if(live){
    const s0=s[0], ax=fx+(s0%3)*g, ay=fy+(s0/3|0)*g, pul=still?.5:.5+.5*Math.sin(tm*5);
    c.strokeStyle='rgba(237,180,90,'+(.55+.45*Math.max(C.hint,C.prog?0:pul*.6))+')'; c.lineWidth=Math.max(2,g*.035);
    c.beginPath(); c.arc(ax,ay,g*(.2+.06*C.hint),0,TAU); c.stroke();
    /* the second dot: which way the sigil goes from the first */
    if(!C.prog){const s1=s[1], bx2=fx+(s1%3)*g, by2=fy+(s1/3|0)*g, an=Math.atan2(by2-ay,bx2-ax), rr=g*.34;
      c.fillStyle='rgba(237,180,90,.6)'; c.beginPath(); c.moveTo(ax+Math.cos(an)*rr*1.25,ay+Math.sin(an)*rr*1.25);
      c.lineTo(ax+Math.cos(an+.45)*rr,ay+Math.sin(an+.45)*rr); c.lineTo(ax+Math.cos(an-.45)*rr,ay+Math.sin(an-.45)*rr); c.fill();}
    if(C.prog>0){
      if(!lite){c.save(); c.globalCompositeOperation='lighter'; bindPaint(c,s,G,fx,fy,g,Math.max(6,g*.2),.25,C.prog); c.restore();}
      bindPaint(c,s,G,fx,fy,g,Math.max(3,g*.07),.95,C.prog);
      if(C.fp){const la=s[C.prog-1]; c.strokeStyle='rgba('+BIND_VIO+',.6)'; c.lineWidth=Math.max(2,g*.05); c.beginPath(); c.moveTo(fx+(la%3)*g,fy+(la/3|0)*g); c.lineTo(C.fp[0]*d,C.fp[1]*d); c.stroke();}
    }
  }
  if(C.flash>0){c.fillStyle='rgba('+BIND_VIO+','+(.16*C.flash)+')'; c.fillRect(0,0,w,h);}
}
/* the Grimoire's picture of The Binding: a sigil drawn on its dots, violet, over a field */
function bindIcon(c,n){
  const sz=n*.24, x0=n*.26, y0=n*.26;
  c.fillStyle='rgba(228,221,204,.6)'; for(let i=0;i<9;i++){c.beginPath(); c.arc(x0+(i%3)*sz,y0+(i/3|0)*sz,n*.03,0,TAU); c.fill();}
  c.save(); c.globalCompositeOperation='lighter'; bindPaint(c,[6,4,2,5,8],null,x0,y0,sz,n*.1,.3); c.restore();
  bindPaint(c,[6,4,2,5,8],null,x0,y0,sz,n*.04,.95);
  c.fillStyle='#EDB45A'; c.beginPath(); c.arc(x0,y0+2*sz,n*.045,0,TAU); c.fill();
}
