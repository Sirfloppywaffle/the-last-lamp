/* ---------------- The Mirror Stair (Expansion 2, the second descent) ----------------
   The lantern sinks down a shaft of cold sconces. A mirror swings on an arm either side of its crown, one for each wall: the
   lantern's light strikes it and it throws a beam onto its wall (mirrorOut, the Signal Mirror's own rule). Hold either side of
   the screen and drag up or down to swing that side's mirror; its spot of light runs up or down the wall. Held on a sconce long
   enough, the sconce catches and is kept. The shaft keeps sinking, so the spot has to follow a sconce up as it rises. One thumb,
   one mirror at a time; a cancelled touch puts the mirror back where it was, and fails nothing */
/* MIR_FY: the lantern's height on screen. The walls stand MIR_W tiles out on a narrow screen and spread toward the edges of a
   wide one, up to MIR_WALL tiles: only how steep the beams fall changes, since a sconce is caught by its height alone */
const MIR_FY=.3, MIR_WALL=4;
/* the shaft: MIR_N sconces, the first MIR_FIRST tiles down. One gap is a close pair on the same wall, so one mirror has to catch
   the first and swing on to the second */
function mirrorLayout(){
  const gaps=[]; for(let i=0;i<MIR_N-2;i++)gaps.push(rnd(MIR_GAP[0],MIR_GAP[1]));
  gaps.push(rnd(MIR_PAIR[0],MIR_PAIR[1])); shuffle(gaps);
  const sc=[]; let y=MIR_FIRST, side=RNG()<.5?-1:1;
  for(let i=0;i<MIR_N;i++){
    sc.push({side,y,heat:0,lit:false,dark:false,lt:0});
    if(i<gaps.length){const g=gaps[i]; y+=g; if(g>=MIR_GAP[0]&&RNG()<.5)side=-side;}
  }
  return {sc,len:y+MIR_TAIL};
}
function mirrorFresh(lay){return {sc:lay.sc,lit:0,dark:0,drag:null,geo:null,
  ms:[-1,1].map(side=>({side,spot:MIR_REST,rot:0,ox:0,oy:0}))};}
/* where the shaft lies on screen, in CSS px: u a tile, the middle at cx, the lantern at fy. The walls stand near the edges of a
   narrow screen; a wide one gives the shaft as much height as it can (worked out once a frame) */
function mirrorU(w,h){return Math.min(w/(MIR_W*2+.7),h/7.4);}
function mirrorWall(w,h){return clamp(w/2/mirrorU(w,h)-.35,MIR_W,MIR_WALL);}
function mirGeo(){const C=DESC; if(C.geo)return C.geo; const o=$('#dscOverlay'), w=o.clientWidth||innerWidth, h=o.clientHeight||innerHeight;
  return (C.geo={u:mirrorU(w,h),cx:w/2,fy:h*MIR_FY});}
/* a mirror's turn: the lantern's light comes out from the flame to the glass, and leaves for the spot on the wall. mirrorTurn
   gives the glass that sends it there, and mirrorOut (the Signal Mirror's rule) gives back the way it goes, which the beam is
   drawn along */
function mirrorAim(m,W){
  W=W||MIR_W;
  const ax=m.side*MIR_ARM[0], ay=MIR_ARM[1], il=Math.hypot(ax,ay), ix=ax/il, iy=ay/il;
  const dx=m.side*W-ax, dy=m.spot-ay, dl=Math.hypot(dx,dy);
  m.rot=mirrorTurn(ix,iy,dx/dl,dy/dl); const o=mirrorOut(ix,iy,m.rot); m.ox=o[0]; m.oy=o[1];
}
/* the touch: the side of the screen picks the mirror, and the drag moves its spot */
function mirrorDown(ev){
  const C=DESC; if(C.drag||C.phase!=='walk')return false;
  const g=mirGeo(), xy=dscXY(ev), m=C.ms[xy[0]<g.cx?0:1];
  C.drag={m,id:ev.pointerId,sy0:xy[1],spot0:m.spot};
  return true;
}
function mirrorMove(ev){const C=DESC, D=C.drag; if(!D||ev.pointerId!==D.id)return; const g=mirGeo(), xy=dscXY(ev);
  D.m.spot=clamp(D.spot0+(xy[1]-D.sy0)/g.u*MIR_GAIN,MIR_SPOT[0],MIR_SPOT[1]);}
/* a lift leaves the mirror where it is; a cancel puts it back where it was when the touch began */
function mirrorUp(ev,cancel){const C=DESC, D=C.drag; if(!D||(ev&&ev.pointerId!==D.id))return; if(cancel)D.m.spot=D.spot0; C.drag=null;}
/* one step of The Mirror Stair, dt ≤ 0.05 of real time */
function mirrorStep(dt){
  const C=DESC; if(!C.active||(C.phase!=='walk'&&C.phase!=='out'))return;
  C.t+=dt; C.flash=Math.max(0,C.flash-dt*2.5);
  C.pos+=MIR_SPEED*dt*(C.phase==='out'?.6:1);
  for(const s of C.sc){
    if(s.lit||s.dark){s.lt+=dt; continue;}
    const m=C.ms[s.side>0?1:0];
    if(C.phase==='walk'&&Math.abs(s.y-(C.pos+m.spot))<=MIR_TOL){s.heat+=dt;
      if(s.heat>=MIR_KINDLE){s.lit=true; s.lt=0; C.lit++; C.flash=1; AUDIO.kindle(); continue;}}
    else s.heat=Math.max(0,s.heat-MIR_COOL*dt);
    /* risen past the highest the light can reach: it stays dark */
    if(s.y<C.pos+MIR_SPOT[0]-MIR_TOL){s.dark=true; s.lt=0; C.dark++; AUDIO.snuff();}
  }
  if(C.phase==='walk'&&(C.pos>=C.len||C.t>=MIR_CAP)){
    for(const s of C.sc)if(!s.lit&&!s.dark){s.dark=true; s.lt=0; C.dark++;}
    C.phase='out'; C.endAt=C.t;
  }
}
/* what the shaft comes to: each sconce lit widens the lamp below, each left dark narrows it. o (tests) may give only dark */
function mirrorResult(o){
  const dark=clamp(o.dark|0,0,MIR_N), lit=o.lit!=null?clamp(o.lit|0,0,MIR_N-dark):MIR_N-dark;
  const glow=Math.round((lit*MIR_GLOW-dark*MIR_DIM)*100)/100;
  return {lit,dark,glow,fail:glow<0};
}
const MIR_WORDS=['none','one','two','three','four','five','six','seven','eight'];
function mirrorTiles(v){const w=String(+Math.abs(v).toFixed(2)); return w==='1'?'a tile':w+' tiles';}
function mirrorLine(r,long){
  const w=mirrorTiles(r.glow), n=x=>MIR_WORDS[x]||String(x), N=n(MIR_N);
  if(!long){
    if(r.fail)return 'The sconces you left dark follow you down: the lamp burns '+w+' smaller until the first wave breaks.';
    if(!r.glow)return 'The sconces you lit and the ones you left dark weigh the same: the lamp burns as it did.';
    return 'The sconces you lit go before you: the lamp burns '+w+' wider until the first wave breaks.';
  }
  const d=n(r.dark), lit=(r.lit?'You lit '+n(r.lit)+' of the '+N+' sconces.':'None of the '+N+' sconces took the light.')
    +(r.lit&&r.dark?' '+d.charAt(0).toUpperCase()+d.slice(1)+' stayed dark.':'');
  if(r.fail)return lit+' The dark stays in the shaft with you: the lamp below burns '+w+' smaller until its first wave breaks.';
  if(!r.glow)return lit+' The light and the dark weigh the same: the lamp below burns as it did.';
  return lit+(r.dark?'':' None stayed dark.')+' Their light goes before you: the lamp below burns '+w+' wider until its first wave breaks.';
}
function mirrorPay(r){run.glow=r.glow?{floor:run.floor,r:r.glow}:null;}
/* the sconces' light (or their dark) on the floor below the shaft, until its first wave breaks; waveCleared() ends it */
function sconceGlow(){return run&&run.glow&&run.glow.floor===run.floor?+run.glow.r||0:0;}
function mirrorCounts(C){
  const key=C.lit+'|'+C.dark+'|'+C.phase; if(key===C.hudKey)return; C.hudKey=key;
  $('#dscLit').textContent=C.lit; $('#dscDark').textContent=C.dark;
  $('#dscStatD').classList.toggle('is-bad',C.dark*MIR_DIM>C.lit*MIR_GLOW);
}

/* ---- The Mirror Stair, painted: a stone shaft, sconces on its walls, the lantern on its chain, its beam and your mirrors. The
   dark is one mask over the shaft, holed by the lantern, the beam and every lit sconce; the sconces, the mirrors and the
   lantern are drawn over it, so what you route is always readable. A sconce left dark grows eyes. Lite drops the mask (a flat
   dark instead), the stone joints and the dust; reduceMotion stills the flicker, the swing and the blinking */
const MIR_SPR={};
function mirSprites(){
  if(!MIR_SPR.hole){
    MIR_SPR.hole=dscMk(128,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2); r.addColorStop(0,'rgba(0,0,0,1)'); r.addColorStop(.45,'rgba(0,0,0,.8)'); r.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=r; g.fillRect(0,0,n,n);});
    const strip=(col,vert)=>dscMk(64,(g,n)=>{const r=vert?g.createLinearGradient(0,0,0,n):g.createLinearGradient(0,0,n,0); r.addColorStop(0,'rgba('+col+',0)'); r.addColorStop(.5,'rgba('+col+',1)'); r.addColorStop(1,'rgba('+col+',0)'); g.fillStyle=r; g.fillRect(0,0,n,n);});
    MIR_SPR.cut=strip('0,0,0',false); MIR_SPR.cutV=strip('0,0,0',true);
    MIR_SPR.beam=strip('255,222,150',false); MIR_SPR.beamV=strip('255,222,150',true);
    /* a fade from the dark to nothing, top to bottom: under the counts and the prompt */
    MIR_SPR.fade=dscMk(64,(g,n)=>{const r=g.createLinearGradient(0,0,0,n); r.addColorStop(0,'rgba(5,6,7,.92)'); r.addColorStop(1,'rgba(5,6,7,0)'); g.fillStyle=r; g.fillRect(0,0,n,n);});
  }
  return MIR_SPR;
}
/* a mirror: an oval of glass in a brass rim, turned to rot, a glint along its top; lit, it shines */
function paintPane(c,x,y,rot,u,lit,dim){
  c.save(); c.translate(x,y); c.rotate(rot); c.globalAlpha=dim?.6:1;
  c.fillStyle='#5c4526'; c.beginPath(); c.ellipse(0,0,u*.34,u*.1,0,0,TAU); c.fill();
  c.fillStyle=lit?'#f7f0da':'#aab2b5'; c.beginPath(); c.ellipse(0,0,u*.29,u*.066,0,0,TAU); c.fill();
  c.fillStyle='rgba(18,22,24,.5)'; c.beginPath(); c.ellipse(u*.05,u*.018,u*.21,u*.034,0,0,TAU); c.fill();
  c.fillStyle='rgba(255,252,236,.9)'; c.beginPath(); c.ellipse(-u*.11,-u*.022,u*.08,u*.013,0,0,TAU); c.fill();
  c.strokeStyle='rgba(237,180,90,.75)'; c.lineWidth=Math.max(1,u*.022); c.beginPath(); c.ellipse(0,0,u*.34,u*.1,0,0,TAU); c.stroke();
  c.restore();
}
/* a sconce on the wall at (wx,y): an iron arm, a cup, a candle; lit, a flame; catching, an ember and a ring filling; left dark,
   the candle black, and after a while two eyes in the stone behind it, out of the shaft where the mirrors work */
const MIR_FLAME=[[1,'rgba(240,120,45,.9)'],[.66,'#ffc96e'],[.34,'#fff6dc']];
function paintSconce(c,wx,y,side,u,s,tm,still){
  const d=-side, cx=wx+d*u*.3;
  c.strokeStyle='#4a4038'; c.lineWidth=Math.max(1.5,u*.05); c.lineCap='round';
  c.beginPath(); c.moveTo(wx,y+u*.2); c.quadraticCurveTo(wx+d*u*.26,y+u*.2,cx,y+u*.05); c.stroke();
  c.fillStyle='#4a4038'; c.beginPath(); c.moveTo(cx-u*.13,y); c.lineTo(cx+u*.13,y); c.lineTo(cx+u*.07,y+u*.08); c.lineTo(cx-u*.07,y+u*.08); c.closePath(); c.fill();
  c.fillStyle=s.dark?'#23211d':s.lit?'#e4d8b6':'#b3a888'; c.fillRect(cx-u*.05,y-u*.2,u*.1,u*.2);
  c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(cx+u*.015,y-u*.2,u*.035,u*.2);
  if(s.lit){
    const k=Math.min(1,s.lt*4), f=u*.13*k*(still?1:1+Math.sin(tm*9+s.y*3)*.08), fx=cx+(still?0:Math.sin(tm*3+s.y)*u*.01), fy=y-u*.2;
    for(let j=0;j<3;j++){const q=MIR_FLAME[j][0];
      c.fillStyle=MIR_FLAME[j][1]; c.beginPath(); c.moveTo(fx,fy-f*1.7*q); c.quadraticCurveTo(fx+f*.6*q,fy-f*.3*q,fx,fy+f*.15); c.quadraticCurveTo(fx-f*.6*q,fy-f*.3*q,fx,fy-f*1.7*q); c.fill();}
  }else if(!s.dark){
    c.fillStyle='#14110e'; c.fillRect(cx-u*.008,y-u*.26,u*.016,u*.06);
    if(s.heat>0){const k=s.heat/MIR_KINDLE;
      c.fillStyle='rgba(255,170,90,'+(.4+.6*k)+')'; c.beginPath(); c.arc(cx,y-u*.26,u*(.02+.03*k),0,TAU); c.fill();
      c.strokeStyle='rgba(237,180,90,.85)'; c.lineWidth=Math.max(1.5,u*.035); c.beginPath(); c.arc(cx,y-u*.08,u*.3,-Math.PI/2,-Math.PI/2+k*TAU); c.stroke();}
  }else if(s.lt>.5){
    const a=Math.min(1,(s.lt-.5)*1.5)*.75, bl=still||hash(Math.floor(tm*1.4+s.y*7),3,1)>.07?1:.1, ex=wx-d*Math.min(u*.42,(side<0?wx:c.canvas.width-wx)*.5), ey=y-u*.3;
    c.fillStyle='rgba(242,134,74,'+(a*bl)+')';
    c.beginPath(); c.ellipse(ex-u*.075,ey,u*.028,u*.02,0,0,TAU); c.moveTo(ex+u*.103,ey); c.ellipse(ex+u*.075,ey,u*.028,u*.02,0,0,TAU); c.fill();
  }
}
/* the pixel Mirror Stair's pieces at this size, made only when the size changes: the shaft (the back wall's planks, the side walls in
   shadow, a crossbeam every three units, a post down each wall) as one band PER units tall, and each sprite */
function mirrorBig(u,w,Wv){
  const A=DSC_PX.mirror, k=u/64; if(A.big&&A.big.u===u&&A.big.w===w&&A.big.Wv===Wv)return A.big;
  const at=A.at, PER=6, AW=Math.ceil(w/k)+1, art=document.createElement('canvas'); art.width=AW; art.height=PER*64;
  const g=art.getContext('2d'); g.imageSmoothingEnabled=false; const cA=w/2/k, s0=Math.round(cA-Wv*64), s1=Math.round(cA+Wv*64);
  for(let r=0;r<PER;r++)for(let x=s0-64*Math.ceil(s0/64),j=0;x<AW;x+=64,j++){const q=at.plank[Math.floor(hash(j,r,74)*at.plank.length)]; g.drawImage(A.img,q[0],q[1],64,64,x,r*64,64,64);}
  g.fillStyle='rgba(2,4,5,.55)'; g.fillRect(0,0,s0,PER*64); g.fillRect(s1,0,AW-s1,PER*64);
  const bm=at.beam[0];
  for(let r=0;r<PER;r+=3){const y=r*64+8; g.drawImage(A.img,bm[0],bm[1],32,32,s0+8,y,32,32);
    for(let x=s0+40;x<s1-40;x+=64){const ww=Math.min(64,s1-40-x); g.drawImage(A.img,bm[0]+32,bm[1],ww,32,x,y,ww,32);}
    g.drawImage(A.img,bm[0]+96,bm[1],32,32,s1-40,y,32,32);}
  const ps=at.post[0]; g.fillStyle='rgba(2,4,5,.45)'; g.fillRect(s0,0,12,PER*64); g.fillRect(s1-12,0,12,PER*64);
  for(let y=0;y<PER*64;y+=128){g.drawImage(A.img,ps[0],ps[1],32,128,s0-16,y,32,128); g.drawImage(A.img,ps[0],ps[1],32,128,s1-16,y,32,128);}
  const sp=L=>L.map(q=>pxUp(A.img,q[0],q[1],q[2],q[3],k));
  A.big={u,w,Wv,k,per:PER,band:pxUp(art,0,0,AW,PER*64,k),sc:sp(at.sconce),lan:sp(at.lantern)[0],chain:sp(at.chain)[0],mir:sp(at.mirror)};
  return A.big;
}
/* a sconce on the sheet at the wall (wx,y), its cup's top on y: unlit, lit and flickering (held still under Reduce Motion), burnt out;
   catching, the ember on its wick and the ring filling; left dark, two eyes in the stone behind it, each an art pixel or two */
function pxSconce(c,P,wx,y,side,u,s,tm,still){
  const A=DSC_PX.mirror, k=P.k, f=s.lit?1+(still?0:Math.floor(tm*8+s.y*3)%5):s.dark?6:0, im=P.sc[f], cX=wx-side*(A.wall-A.cup[0])*k;
  c.save(); c.translate(Math.round(wx),Math.round(y-A.cup[1]*k)); c.scale(side,1); c.drawImage(im,-Math.round(A.wall*k),0); c.restore();
  if(!s.lit&&!s.dark&&s.heat>0){const q=s.heat/MIR_KINDLE;
    c.fillStyle='rgba(255,170,90,'+(.4+.6*q)+')'; c.fillRect(Math.round(cX-k),Math.round(y-17*k),Math.round(2*k),Math.round(2*k));
    c.strokeStyle='rgba(237,180,90,.85)'; c.lineWidth=Math.max(1.5,u*.035); c.beginPath(); c.arc(cX,y-u*.12,u*.3,-Math.PI/2,-Math.PI/2+q*TAU); c.stroke();}
  else if(s.dark&&s.lt>.5){
    const a=Math.min(1,(s.lt-.5)*1.5)*.75, bl=still||hash(Math.floor(tm*1.4+s.y*7),3,1)>.07?1:.1, ex=wx+side*Math.min(u*.42,(side>0?c.canvas.width-wx:wx)*.5), ey=y-u*.3, pk=Math.max(1,Math.round(k*1.5));
    c.fillStyle='rgba(242,134,74,'+(a*bl)+')'; c.fillRect(Math.round(ex-u*.075-pk/2),Math.round(ey-pk/2),pk,Math.max(1,Math.round(pk*.6))); c.fillRect(Math.round(ex+u*.075-pk/2),Math.round(ey-pk/2),pk,Math.max(1,Math.round(pk*.6)));}
}
/* the lantern's arm, from its crown curving out to a mirror's pivot, a line of art pixels: a dark outline, then the iron */
function pxArm(c,x0,y0,qx,qy,x1,y1,k){
  for(let pass=0;pass<2;pass++){const s=pass?2*k:3.4*k; c.fillStyle=pass?'#41463f':'#0b0d0c';
    for(let i=0;i<=24;i++){const t=i/24, a=(1-t)*(1-t), b=2*(1-t)*t, d=t*t; c.fillRect(Math.round(a*x0+b*qx+d*x1-s/2),Math.round(a*y0+b*qy+d*y1-s/2),Math.round(s),Math.round(s));}}
}
function drawMirror(c,w,h,tm){
  const C=DESC, u=mirrorU(w,h), Wv=mirrorWall(w,h), sp=dscSprites(u), M=mirSprites(), cx=w/2, fy=h*MIR_FY, still=reduceMotion, lite=gfxLite;
  const Y=y=>fy+(y-C.pos)*u, X=x=>cx+x*u, wallX=Wv*u, px=Math.max(1,u*.03), held=C.drag&&C.drag.m;
  /* Pixel chosen: the drained mine shaft's sheet (Criss: the mine shaft, after a flood); the dark, the beams and the light as they are */
  const P=dscPix('mirror')?mirrorBig(u,w,Wv):null, PA=DSC_PX.mirror;
  c.setTransform(1,0,0,1,0,0); c.globalAlpha=1; c.globalCompositeOperation='source-over';
  c.fillStyle='#050607'; c.fillRect(0,0,w,h);
  /* the shaft: courses of stone on its back wall and blocks in its sides, scrolling up as the lantern sinks */
  const y0=C.pos-fy/u-1, y1=C.pos+(h-fy)/u+1, crs=.62;
  if(P){c.imageSmoothingEnabled=false;
    for(let n=Math.floor(y0/P.per);n*P.per<y1;n++){const a=Math.round(Y(n*P.per)), b=Math.round(Y((n+1)*P.per)); c.drawImage(P.band,0,0,P.band.width,P.band.height,0,a,P.band.width,b-a);}
    c.imageSmoothingEnabled=true;}
  else{
  c.fillStyle='#14181a'; c.fillRect(cx-wallX,0,wallX*2,h);
  c.fillStyle='rgba(0,0,0,.42)';
  for(let k=Math.floor(y0/crs);k*crs<y1;k++){const yy=Y(k*crs); c.fillRect(cx-wallX,yy,wallX*2,px);
    if(!lite){const off=(k&1)?.5:0; for(let j=-3;j<=3;j++){const xx=cx+(j+off)*1.15*u; if(xx>cx-wallX&&xx<cx+wallX)c.fillRect(xx,yy,px,crs*u);}}}
  c.fillStyle='#1d2225'; c.fillRect(0,0,cx-wallX,h); c.fillRect(cx+wallX,0,w-cx-wallX,h);
  c.fillStyle='rgba(0,0,0,.4)'; c.fillRect(cx-wallX,0,u*.14,h); c.fillRect(cx+wallX-u*.14,0,u*.14,h);
  if(!lite){c.fillStyle='rgba(6,8,9,.7)'; const blk=.7;
    for(let k=Math.floor(y0/blk);k*blk<y1;k++){const yy=Y(k*blk); c.fillRect(0,yy,cx-wallX,px); c.fillRect(cx+wallX,yy,w-cx-wallX,px);
      const off=(k&1)?.55:0; for(let j=0;j<4;j++){const xx=(j+off)*1.1*u; c.fillRect(cx-wallX-xx,yy,px,blk*u); c.fillRect(cx+wallX+xx,yy,px,blk*u);}}}
  }
  /* each mirror's beam, from its glass along mirrorOut to the stone; it always ends on the wall, in a spot of light */
  const on=C.phase==='walk'||C.phase==='tip', bw=u*.3;
  for(const m of C.ms){mirrorAim(m,Wv); const k=(Wv-MIR_ARM[0])/Math.max(.05,Math.abs(m.ox)); m.len=k*u; m.px=X(m.side*MIR_ARM[0]); m.py=fy+MIR_ARM[1]*u;
    m.ex=m.px+m.ox*k*u; m.ey=m.py+m.oy*k*u; m.ang=Math.atan2(m.oy,m.ox);}
  /* the dark, holed where light falls */
  if(!lite){
    if(!M.mask||M.mask.width!==w||M.mask.height!==h){M.mask=document.createElement('canvas'); M.mask.width=w; M.mask.height=h;}
    const g=M.mask.getContext('2d');
    g.globalCompositeOperation='source-over'; g.globalAlpha=1; g.clearRect(0,0,w,h); g.fillStyle='rgba(3,4,5,.93)'; g.fillRect(0,0,w,h);
    g.globalCompositeOperation='destination-out';
    let R=1.5*u; g.drawImage(M.hole,cx-R,fy-R,R*2,R*2);
    if(on)for(const m of C.ms){g.save(); g.translate(m.px,m.py); g.rotate(m.ang); g.globalAlpha=.8; g.drawImage(M.cutV,0,-bw*1.4,m.len,bw*2.8); g.restore();
      R=u*.85; g.globalAlpha=.9; g.drawImage(M.hole,m.ex-R,m.ey-R,R*2,R*2); g.globalAlpha=1;}
    for(const s of C.sc){const sy=Y(s.y); if(sy<-2*u||sy>h+2*u)continue; const sx=X(s.side*(Wv-.3));
      if(s.lit){R=u*(1.1+Math.min(1,s.lt*2)*.6)*(still?1:1+Math.sin(tm*5+s.y)*.03); g.drawImage(M.hole,sx-R,sy-R,R*2,R*2);}
      else if(s.heat>0){R=u*.7*s.heat/MIR_KINDLE; g.drawImage(M.hole,sx-R,sy-R,R*2,R*2);}}
    c.drawImage(M.mask,0,0);
  }else{c.fillStyle='rgba(3,4,5,.7)'; c.fillRect(0,0,w,h);}
  /* the light itself, added over the dark: the lantern, both beams and where they strike */
  c.save(); c.globalCompositeOperation='lighter';
  let gw=u*1.25; c.globalAlpha=.6; c.drawImage(sp.warm,cx-gw,fy-gw,gw*2,gw*2);
  if(on){const fl=still?1:.9+Math.sin(tm*11)*.05;
    for(const m of C.ms){c.save(); c.translate(m.px,m.py); c.rotate(m.ang);
      c.globalAlpha=.5*fl; c.drawImage(M.beamV,0,-u*.12,m.len,u*.24); c.globalAlpha=.2*fl; c.drawImage(M.beamV,0,-bw,m.len,bw*2); c.restore();
      gw=u*.55; c.globalAlpha=.7*fl; c.drawImage(sp.warm,m.ex-gw,m.ey-gw,gw*2,gw*2);}}
  for(const s of C.sc){if(!s.lit)continue; const sy=Y(s.y); if(sy<-2*u||sy>h+2*u)continue; gw=u*(.7+Math.min(1,s.lt*2)*.3);
    c.globalAlpha=.75; c.drawImage(sp.warm,X(s.side*(Wv-.3))-gw,sy-u*.2-gw,gw*2,gw*2);}
  c.restore();
  /* dust turning in the beams */
  if(on&&!lite&&!still){c.fillStyle='rgba(255,226,170,.7)';
    for(const m of C.ms)for(let q=0;q<7;q++){const f=((hash(q,1,m.side+3)+tm*.12*(hash(q,3,7)+.4))%1), off=(hash(q,2,m.side+5)-.5)*bw;
      c.globalAlpha=.3+.4*hash(q,4,7); c.fillRect(m.px+(m.ex-m.px)*f-Math.sin(m.ang)*off,m.py+(m.ey-m.py)*f+Math.cos(m.ang)*off,Math.max(1,u*.025),Math.max(1,u*.025));}
    c.globalAlpha=1;}
  /* the sconces, over the dark */
  for(const s of C.sc){const sy=Y(s.y); if(sy<-u||sy>h+u)continue; if(P)pxSconce(c,P,X(s.side*Wv),sy,s.side,u,s,tm,still); else paintSconce(c,X(s.side*Wv),sy,s.side,u,s,tm,still);}
  /* where each beam strikes: a thin ring on the stone, so the aim reads even where the light is faint */
  if(on)for(const m of C.ms){c.strokeStyle=m===held?'rgba(255,214,140,.9)':'rgba(237,180,90,.45)'; c.lineWidth=Math.max(1.5,u*.03);
    c.beginPath(); c.arc(m.ex-m.side*u*.12,m.ey,u*MIR_TOL,0,TAU); c.stroke();}
  /* the gallery's floor below, near the end: the name of where the shaft lets out */
  const fl=FLOORS[C.f1], ey=Y(C.len+2);
  if(ey<h+u&&fl){c.save(); c.globalAlpha=clamp(1-(ey-fy)/(h*.5),0,1)*.9; c.textAlign='center'; c.textBaseline='middle';
    c.font='700 '+Math.round(u*.42)+'px "Grenze Gotisch", Georgia, serif'; c.fillStyle='#EDB45A'; c.fillText(fl.name,cx,ey);
    c.font='500 '+Math.round(u*.2)+'px "DM Mono", monospace'; c.fillStyle='#8B9294'; c.fillText(('Floor '+(C.f1+1)+' of '+FLOORS.length).toUpperCase(),cx,ey+u*.4); c.restore();}
  /* on the sheet: the chain, the miner's lantern on it (its glass on the light's middle), its arms and the mirrors turned on them */
  if(P){const k=P.k, ch=P.chain, L=P.lan, ly=Math.round(fy-PA.glass[1]*k);
    for(let yy=ly-ch.height+Math.round(2*k);yy>-ch.height;yy-=ch.height)c.drawImage(ch,Math.round(cx-ch.width/2),yy);
    c.drawImage(L,Math.round(cx-PA.glass[0]*k),ly);
    for(const m of C.ms){pxArm(c,cx+m.side*u*.1,fy-u*.42,cx+m.side*u*.35,fy-u*.62,m.px,m.py,k);
      const a=((m.rot%Math.PI)+Math.PI)%Math.PI, im=P.mir[Math.round(a/Math.PI*P.mir.length)%P.mir.length];
      c.drawImage(im,Math.round(m.px-im.width/2),Math.round(m.py-im.height/2));
      c.fillStyle='#6b5530'; c.fillRect(Math.round(m.px-k),Math.round(m.py-k),Math.round(2*k),Math.round(2*k));
      if(m===held){c.strokeStyle='rgba(237,180,90,.6)'; c.lineWidth=Math.max(1,u*.025); c.beginPath(); c.arc(m.px,m.py,u*.38,0,TAU); c.stroke();}}
  }else{
  c.strokeStyle='#3a342e'; c.lineWidth=Math.max(1,u*.035);
  for(let yy=fy-u*.56,k=0;yy>-u*.3;yy-=u*.17,k++){c.beginPath(); c.ellipse(cx,yy,k&1?u*.022:u*.055,u*.09,0,0,TAU); c.stroke();}
  c.fillStyle='#1c1814'; c.beginPath(); c.moveTo(cx-u*.1,fy-u*.48); c.lineTo(cx+u*.1,fy-u*.48); c.lineTo(cx+u*.27,fy-u*.17); c.lineTo(cx-u*.27,fy-u*.17); c.closePath(); c.fill();
  c.fillStyle='rgba(237,150,70,.35)'; c.fillRect(cx-u*.25,fy-u*.19,u*.5,Math.max(1,u*.025));
  c.fillStyle='#e8b464'; c.fillRect(cx-u*.17,fy-u*.17,u*.34,u*.3);
  c.fillStyle='#fff0c8'; c.fillRect(cx-u*.08,fy-u*.1,u*.16,u*.16);
  c.fillStyle='#211b16'; for(const bx of [-.17,-.06,.03,.14])c.fillRect(cx+bx*u,fy-u*.17,u*.03,u*.3);
  c.fillStyle='#1c1814'; c.beginPath(); c.moveTo(cx-u*.2,fy+u*.13); c.lineTo(cx+u*.2,fy+u*.13); c.lineTo(cx+u*.11,fy+u*.25); c.lineTo(cx-u*.11,fy+u*.25); c.closePath(); c.fill();
  /* the arms from the crown, the pivots, and the mirrors turned on them */
  for(const m of C.ms){
    c.strokeStyle='#3a342e'; c.lineWidth=Math.max(1.5,u*.045); c.lineCap='round';
    c.beginPath(); c.moveTo(cx+m.side*u*.1,fy-u*.45); c.quadraticCurveTo(cx+m.side*u*.35,fy-u*.62,m.px,m.py); c.stroke();
    paintPane(c,m.px,m.py,m.rot,u*.85,on,false);
    c.fillStyle='#6b5530'; c.beginPath(); c.arc(m.px,m.py,u*.045,0,TAU); c.fill();
    if(m===held){c.strokeStyle='rgba(237,180,90,.6)'; c.lineWidth=Math.max(1,u*.025); c.beginPath(); c.arc(m.px,m.py,u*.38,0,TAU); c.stroke();}
  }
  }
  if(lite){const vw=Math.max(w,h)*1.1; c.globalAlpha=.6; c.drawImage(sp.vig,cx-vw,fy-vw,vw*2,vw*2); c.globalAlpha=1;}
  /* what has risen past reach fades under the counts, and the very bottom under the prompt; never a sconce you can reach, and the
     ones still coming stay clear to see */
  const top=Math.max(0,fy+(MIR_SPOT[0]-MIR_TOL-.3)*u), bot=Math.min(h,Math.max(fy+(MIR_SPOT[1]+MIR_TOL+.3)*u,h-u*1.1));
  c.drawImage(M.fade,0,0,w,top);
  c.save(); c.translate(0,h); c.scale(1,-1); c.drawImage(M.fade,0,0,w,h-bot); c.restore();
  if(C.flash>0){c.fillStyle='rgba(255,200,120,'+(.14*C.flash)+')'; c.fillRect(0,0,w,h);}
}
/* the Grimoire's picture of The Mirror Stair: the lantern's light caught by a mirror on its arm and thrown onto a sconce */
function mirrorIcon(c,n){
  const lx=n*.72, ly=n*.6, mx=n*.56, my=n*.36, sx=n*.2, sy=n*.62;
  c.save(); c.globalCompositeOperation='lighter'; const s=dscSprites(n/2).warm;
  c.globalAlpha=.55; c.drawImage(s,lx-n*.2,ly-n*.2,n*.4,n*.4); c.globalAlpha=.6; c.drawImage(s,sx-n*.2,sy-n*.4,n*.4,n*.4); c.restore();
  c.strokeStyle='rgba(255,222,150,.9)'; c.lineWidth=n*.035; c.lineCap='round'; c.beginPath(); c.moveTo(mx,my); c.lineTo(sx+n*.05,sy-n*.1); c.stroke();
  c.fillStyle='#e8b464'; c.fillRect(lx-n*.05,ly-n*.06,n*.1,n*.12); c.fillStyle='#1c1814'; c.fillRect(lx-n*.07,ly-n*.09,n*.14,n*.03);
  c.strokeStyle='#3a342e'; c.lineWidth=n*.025; c.beginPath(); c.moveTo(lx,ly-n*.09); c.lineTo(mx,my); c.stroke();
  paintSconce(c,n*.08,sy+n*.04,-1,n*.55,{lit:true,lt:1,y:0,dark:false,heat:0},0,true);
  const il=Math.hypot(mx-lx,my-ly), ol=Math.hypot(sx-mx,sy-n*.1-my);
  paintPane(c,mx,my,mirrorTurn((mx-lx)/il,(my-ly)/il,(sx-mx)/ol,(sy-n*.1-my)/ol),n*.5,true,false);
}
