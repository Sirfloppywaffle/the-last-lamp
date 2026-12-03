/* draw one creature at (x,y) in board tiles.
   o: {sil, face, ph, look:[x,y], rim:{dx,dy,a}, flash, alpha} */
function drawCreature(c,type,x,y,r,tm,o){
  o=o||{};
  const A=artOf(type); if(!A)return;
  const face=A.flip&&o.face<0?-1:1;
  const w=(tm/A.period+(o.ph||0))*Math.PI*2;
  c.save(); c.translate(x,y);
  if(o.alpha!==undefined)c.globalAlpha=o.alpha;
  if(A.live){
    const k=r/artRadius(type)*artRadius(type);
    c.scale(k*face,k); c.lineCap='round'; c.lineJoin='round';
    A.draw(c,w,{sil:!!o.sil});
    if(o.flash>0){c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,226,190,'+(o.flash*.5)+')'; c.beginPath(); c.arc(0,0,1,0,Math.PI*2); c.fill();}
    c.restore(); return;
  }
  const sc=r/artRadius(type), E=artRadius(type)*A.ext*sc;
  const ac=o.foe&&A.act?A.act(o.foe):-1, fi=ac>=0?ac:artFrameOf(A,tm,o.ph,o.walk);   /* an action's frames over the walk (the Bellfather's strike) */
  if(face<0)c.scale(-1,1);
  /* drawn far larger than the board shows it (the Keeper Below rising in its reveal): straight from its sheet, pixel for pixel, not
     the board's cached sprite blown up */
  if(o.big&&A.pix){const fs=A.fs||64, sm=c.imageSmoothingEnabled; c.imageSmoothingEnabled=false; c.drawImage(A.img,fi*fs,0,fs,fs,-E,-E,2*E,2*E); c.imageSmoothingEnabled=sm; c.restore(); return;}
  if(o.rim&&o.rim.a>.02&&!o.sil){
    const a0=c.globalAlpha; c.globalAlpha=a0*o.rim.a;
    c.drawImage(artSprite(type,'m',fi),-E+o.rim.dx*face,-E+o.rim.dy,2*E,2*E);
    c.globalAlpha=a0;
  }
  const AU=!o.sil&&!gfxLite&&A.aura; if(AU)pixAura(c,A,AU,'b',E,tm);
  c.drawImage(artSprite(type,o.sil?'s':'n',fi),-E,-E,2*E,2*E);
  if(AU)pixAura(c,A,AU,'f',E,tm);
  if(A.post){c.save(); c.scale(r,r); const lk=o.look||[0,0]; A.post(c,w,{sil:!!o.sil},[lk[0]*face,lk[1]]); c.restore();}
  if(o.flash>0&&!o.sil){c.globalAlpha=(o.alpha===undefined?1:o.alpha)*Math.min(1,o.flash); c.globalCompositeOperation='lighter'; c.drawImage(artSprite(type,'m',fi),-E,-E,2*E,2*E);}
  c.restore();
}
/* a sheet's aura (pixel stair step 10: the Primordial's motes, a PixelLab effect made round its own sprite): the clip behind it (w 'b')
   or in front ('f'), each frame a cell of its sheet, set from the sprite's feet as the effect was; in the sprite's own art pixels, so it
   grows with it. Left out in Lite; its first frame under Reduce Motion */
function pixAura(c,A,AU,w,E,tm){
  const im=PIX.fx[AU[w]], r=w==='b'?AU.behind:AU.front; if(!im)return;
  const f=reduceMotion?0:Math.floor(tm*AU.fps)%AU.n, k=2*E/A.fs, sm=c.imageSmoothingEnabled;
  c.imageSmoothingEnabled=false; c.drawImage(im,(f%AU.cols)*r[0],Math.floor(f/AU.cols)*r[1],r[0],r[1],-E+(AU.foot[0]+r[2])*k,-E+(AU.foot[1]+r[3])*k,r[0]*k,r[1]*k); c.imageSmoothingEnabled=sm;}
/* a creature she hears: its shape filled with the dark and rimmed in pale echo */
function drawEcho(c,e,tm,a){
  const A=artOf(e.type); if(!A||a<=0)return;
  const yy=e.y+(e.def.fly?Math.sin((tm+e.wob)*2.2)*.06-.14:0), r=e.def.r*foeScale(e);
  if(A.live){drawCreature(c,e.type,e.x,yy,r,tm,{ph:e.wob,face:e.face||1,sil:true,alpha:a}); c.strokeStyle='rgba(214,228,236,'+(.8*a)+')'; c.lineWidth=.025; c.beginPath(); c.ellipse(e.x,yy,r*1.05,r*.9,0,0,TAU); c.stroke(); return;}
  const E=artRadius(e.type)*A.ext*(r/artRadius(e.type)), ac=A.act?A.act(e):-1, fi=ac>=0?ac:artFrameOf(A,tm,e.wob,e.d), face=A.flip&&(e.face||1)<0?-1:1, o=.035;
  c.save(); c.translate(e.x,yy); if(face<0)c.scale(-1,1);
  c.globalAlpha=a*.95; c.drawImage(artSprite(e.type,'s',fi),-E,-E,2*E,2*E);
  c.globalAlpha=a; c.drawImage(artSprite(e.type,'o',fi),-E,-E,2*E,2*E);
  c.restore();
}
/* the Abyssal Stalker's lure is a false lamp, the one warm light on it (Criss, 18 Nov 2026: a lantern that glows, not a lantern on a
   painted disk of light). Its sheet holds the bare lantern and where it hangs in each frame (lure); its glow is light, so it is laid
   over the dark, and only as much as the Stalker itself is seen: whole when it is seen, as faint as its shimmer when it walks veiled in
   lamplight, and not at all when it is veiled in the dark or gone under. Left out in Lite; still under Reduce Motion */
let LURE_CV=null;
function lureGlows(tm,seen){
  const A=artOf('stalker'); if(gfxLite||!A||!A.lure)return;
  if(!LURE_CV){LURE_CV=document.createElement('canvas'); LURE_CV.width=LURE_CV.height=64; const c=LURE_CV.getContext('2d'), gr=c.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,'rgba(255,214,140,.95)'); gr.addColorStop(.2,'rgba(255,170,80,.5)'); gr.addColorStop(.6,'rgba(220,120,50,.14)'); gr.addColorStop(1,'rgba(200,100,40,0)');
    c.fillStyle=gr; c.fillRect(0,0,64,64);}
  g.save(); g.globalCompositeOperation='lighter';
  for(const e of F.foes){
    if(e.dead||e.type!=='stalker'||(F.under&&inWater(e)))continue;
    const a=seen.has(e)?1:litAt(e.x,e.y)?.16+.08*Math.sin(tm*6+e.wob):0; if(a<=0)continue;
    const fs=A.fs||64, E=e.def.r*foeScale(e)*A.ext, L=A.lure[artFrameOf(A,tm,e.wob,e.d)], face=A.flip&&(e.face||1)<0?-1:1;
    const fl=reduceMotion?1:.85+.15*Math.sin(tm*9+e.wob*5), R=.3*fl;
    g.globalAlpha=a*fl; g.drawImage(LURE_CV,e.x+face*(L[0]/fs*2-1)*E-R,e.y+(L[1]/fs*2-1)*E-R,2*R,2*R);
  }
  g.restore();
}
/* where something was last heard: a pale afterimage that rises a little and fades */
function drawGhosts(tm){
  for(const gh of F.ghosts){
    const A=artOf(gh.type); if(!A||gh.t<=0)continue;
    const f=gh.t/GHOST_T, a=.42*f, rise=(1-f)*.1;
    if(A.live){g.strokeStyle='rgba(214,228,236,'+a+')'; g.lineWidth=.02; g.beginPath(); g.ellipse(gh.x,gh.y-rise,gh.r,gh.r*.85,0,0,TAU); g.stroke(); continue;}
    const E=artRadius(gh.type)*A.ext*(gh.r/artRadius(gh.type)), face=A.flip&&gh.face<0?-1:1;
    g.save(); g.translate(gh.x+(gfxLite||reduceMotion?0:Math.sin(tm*7+gh.ph)*.015),gh.y-rise); if(face<0)g.scale(-1,1);
    g.globalAlpha=a*.18; g.drawImage(artSprite(gh.type,'e',0),-E,-E,2*E,2*E);
    g.globalAlpha=a*1.3; g.drawImage(artSprite(gh.type,'o',0),-E,-E,2*E,2*E); g.restore();
  }
  g.globalAlpha=1;
}
/* Resonance shows as cracks: pale fracture lines across a creature, more for every crack, glowing as it nears its shatter */
function drawCracks(tm,seen){
  g.save(); g.lineCap='round'; g.lineJoin='round';
  for(const e of seen){
    if(!(e.cracks>0))continue;
    const n=e.cracks, need=crackNeed(e), r=e.def.r*foeScale(e), yy=e.y+(e.def.fly?Math.sin((tm+e.wob)*2.2)*.06-.14:0), hot=n/need;
    g.save(); g.globalCompositeOperation='lighter';
    for(let i=0;i<Math.min(n*2,8);i++){
      const a=hash(e.id,i,3)*TAU, len=r*(.55+hash(i,e.id,5)*.5);
      g.strokeStyle='rgba('+(hot>.6?'255,226,170':'214,228,236')+','+(.45+.45*hot)+')'; g.lineWidth=.016+.01*hot;
      g.beginPath(); g.moveTo(e.x+Math.cos(a)*r*.1,yy+Math.sin(a)*r*.1);
      for(let j=1;j<=3;j++){const u=j/3, aa=a+(hash(i,j,e.id)-.5)*.7; g.lineTo(e.x+Math.cos(aa)*len*u,yy+Math.sin(aa)*len*u*.9);}
      g.stroke();
    }
    g.restore();
  }
  g.restore();
}
/* a Tocsin shell arcing over the floor, its fuse spitting */
function drawShells(tm){
  for(const sh of F.shots){
    if(sh.k!=='tocsin')continue;
    const p=clamp(sh.t/sh.dur,0,1), x=sh.sx+(sh.tx-sh.sx)*p, y=sh.sy+(sh.ty-sh.sy)*p-Math.sin(p*Math.PI)*(1.2+dst(sh.sx,sh.sy,sh.tx,sh.ty)*.12);
    g.fillStyle='rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(sh.sx+(sh.tx-sh.sx)*p,sh.sy+(sh.ty-sh.sy)*p+.05,.08,.03,0,0,TAU); g.fill();
    g.fillStyle='#2a2826'; g.beginPath(); g.arc(x,y,.075,0,TAU); g.fill();
    g.save(); g.globalCompositeOperation='lighter';
    const fg=g.createRadialGradient(x,y-.08,0,x,y-.08,.16); fg.addColorStop(0,'rgba(255,230,170,.9)'); fg.addColorStop(1,'rgba(255,140,50,0)');
    g.fillStyle=fg; g.beginPath(); g.arc(x,y-.08,.16,0,TAU); g.fill(); g.restore();
    /* a mark where it will land, so you see the shot coming */
    g.strokeStyle='rgba(255,214,140,'+(.25+.4*p)+')'; g.lineWidth=.02; g.setLineDash([.06,.06]); g.beginPath(); g.arc(sh.tx,sh.ty,sh.r*(1.1-p*.3),0,TAU); g.stroke(); g.setLineDash([]);
  }
}
/* the lamp's own beat: a ring closing on the lamp, landing as it tolls. Tap Toll as it lands for a Perfect Toll */
function drawBeat(tm){
  const ls=lstat(), until=ls.peal-(F.pealT||0);
  if(until>1.2)return;
  const f=until/1.2, r=.45+f*1.4, a=(1-f)*.7, on=until<=PERFECT_WIN;
  g.strokeStyle=on?'rgba(255,214,140,'+Math.max(a,.75)+')':'rgba(226,196,140,'+a+')'; g.lineWidth=on?.06:.035;
  g.beginPath(); g.arc(F.lx,F.ly-.15,r,0,TAU); g.stroke();
}
/* her forks' hums: where she can build in the dark, and the thread of sound from the lamp that holds each one up.
   While a fork is being placed, the reach of the lamp and of every fork shows too */
function drawHums(tm){
  const net=F.forkNet||new Set(), build=F.phase==='build', placing=sel&&sel.kind==='ward'&&sel.type==='fork';
  g.save(); g.lineCap='round';
  for(const h of F.hums||[]){const pul=reduceMotion?0:Math.sin(tm*2+h.x)*.04;
    g.strokeStyle='rgba(196,214,224,'+((build?.32:.14)+pul)+')'; g.lineWidth=.025; g.setLineDash([.1,.12]); g.beginPath(); g.arc(h.x,h.y,h.r,tm*.15,tm*.15+TAU); g.stroke();
    g.setLineDash([]); g.fillStyle='rgba(196,214,224,'+(build?.035:.015)+')'; g.beginPath(); g.arc(h.x,h.y,h.r,0,TAU); g.fill();}
  /* the thread: each fork back to the nearest thing that carries it the sound */
  for(const t of net){let best=null, bd=dst(t.x,t.y,F.lx,F.ly)<=FORK_LAMP+.01?dst(t.x,t.y,F.lx,F.ly):1e9; if(bd<1e9)best={x:F.lx,y:F.ly};
    for(const o of net){if(o===t)continue; const d=dst(t.x,t.y,o.x,o.y); if(d<bd&&d<=wstat(o).reach+.01&&dst(o.x,o.y,F.lx,F.ly)<dst(t.x,t.y,F.lx,F.ly)){bd=d; best=o;}}
    if(!best)continue; g.strokeStyle='rgba(196,214,224,'+(build?.35:.16)+')'; g.lineWidth=.02; g.setLineDash([.04,.08]); g.beginPath(); g.moveTo(best.x,best.y); g.lineTo(t.x,t.y); g.stroke(); g.setLineDash([]);}
  if(placing){g.strokeStyle='rgba(237,180,90,.45)'; g.lineWidth=.03; g.setLineDash([.12,.1]);
    g.beginPath(); g.arc(F.lx,F.ly,FORK_LAMP,0,TAU); g.stroke();
    for(const t of net){g.beginPath(); g.arc(t.x,t.y,wstat(t).reach,0,TAU); g.stroke();}
    g.setLineDash([]);}
  g.restore();
}
/* footsteps in the dark: a red ripple where something heavy treads, unseen */
function drawSteps(){
  for(const st of F.steps){const p=st.t/st.dur;
    g.strokeStyle='rgba(218,90,75,'+(.6*(1-p))+')'; g.lineWidth=.025; g.beginPath(); g.ellipse(st.x,st.y+.08,st.r*(.3+p),st.r*(.3+p)*.6,0,0,TAU); g.stroke();}
}
/* the rings of a toll, sweeping out over the dark: a bright front and a fainter wake */
function drawTolls(tm){
  g.save(); g.globalCompositeOperation='lighter';
  /* an echo is rung from beyond the wall, so only what has come back inside shows */
  g.beginPath(); g.rect(0,0,COLS,ROWS); g.clip();
  for(const R of F.tolls){
    const f=R.r/R.max, a=Math.pow(1-f,.6)*(R.big?1:.85)*(R.echo?.5:1), w=R.big?.1:R.echo?.035:.05;
    g.strokeStyle=(R.gold?'rgba(255,214,140,':'rgba(214,228,236,')+(.75*a)+')'; g.lineWidth=R.gold?w*1.5:w; g.beginPath(); g.arc(R.x,R.y,Math.max(.01,R.r),0,TAU); g.stroke();
    if(R.r>.3){g.strokeStyle='rgba(170,195,215,'+(.25*a)+')'; g.lineWidth=w*3; g.beginPath(); g.arc(R.x,R.y,R.r-.22,0,TAU); g.stroke();}
    if(R.veil&&R.r>.5){g.strokeStyle='rgba(214,228,236,'+(.3*a)+')'; g.lineWidth=.015; g.setLineDash([.06,.1]); g.beginPath(); g.arc(R.x,R.y,R.r-.45,0,TAU); g.stroke(); g.setLineDash([]);}
  }
  g.restore();
}
/* the edges of the path as she hears them: faint stone lines in the dark, flaring where a toll's ring passes */
function pathEdges(){
  if(F.pathEdgeList)return F.pathEdgeList;
  const out=[];
  for(const k of F.pathTiles){const [c,r]=k.split(',').map(Number);
    if(!F.pathTiles.has(c+','+(r-1)))out.push([c,r,c+1,r]);
    if(!F.pathTiles.has(c+','+(r+1)))out.push([c,r+1,c+1,r+1]);
    if(!F.pathTiles.has((c-1)+','+r))out.push([c,r,c,r+1]);
    if(!F.pathTiles.has((c+1)+','+r))out.push([c+1,r,c+1,r+1]);}
  return F.pathEdgeList=out;
}
function drawPathEcho(tm){
  g.save(); g.lineCap='round'; g.lineWidth=.035;
  for(const [x0,y0,x1,y1] of pathEdges()){
    const mx=(x0+x1)/2, my=(y0+y1)/2;
    let a=litAt(mx,my)?0:.24;
    for(const R of F.tolls){const d=Math.abs(dst(mx,my,R.x,R.y)-R.r); if(d<.8)a+=.55*(1-d/.8)*Math.pow(1-R.r/R.max,.5);}
    if(a<=.01)continue;
    g.strokeStyle='rgba(196,214,224,'+Math.min(.8,a)+')'; const ix=x0===x1?0:.04, iy=x0===x1?.04:0; g.beginPath(); g.moveTo(x0+ix,y0+iy); g.lineTo(x1-ix,y1-iy); g.stroke();
  }
  g.restore();
}
/* soft ground shadow, stretched away from the light */
function drawGroundShadow(c,x,y,r,lx,ly,fly){
  let dx=x-lx, dy=y-ly; const d=Math.hypot(dx,dy)||1; dx/=d; dy/=d;
  const len=Math.min(.9,.18+d*.07)*r*2.2, gy=y+r*(fly?1.25:.55);
  c.save(); c.translate(x+dx*len*.35,gy+dy*len*.2); c.rotate(Math.atan2(dy,dx));
  c.fillStyle=fly?'rgba(0,0,0,.22)':'rgba(0,0,0,.38)';
  c.beginPath(); c.ellipse(0,0,r*.85+len*.35,r*(fly?.22:.3),0,0,Math.PI*2); c.fill();
  c.restore();
}

