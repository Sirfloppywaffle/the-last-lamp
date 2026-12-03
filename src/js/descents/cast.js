/* ---------------- The Cast (Expansion 2, the fourth descent) ----------------
   expansion/SEEDS-AND-MINI-FLOORS.md §5.3. Iron rings hang on the walls of the shaft, seen only in the lantern's light, and the
   lantern swings on its cable as it sinks. Drag back anywhere and let go: a weighted line flies the other way from the lantern's
   foot, carried on by the swing, and falls as it goes. An arc shows where it would go if nothing moved; the rings rise while it
   flies and the lantern swings while you aim, so you lead both. A ring it passes close to is caught. Each line costs a tenth of
   the essence you arrive with, paid when the shaft is done (so a reload costs nothing), and each ring caught is a rite charge
   on the next floor (run.charge, chargesNow): tap a rite still cooling and it casts at once, its own wait running on as it was.
   Everything here is in tiles of the shaft. x runs out from the middle; y runs down from the lantern, which the camera follows,
   so a ring's y is its depth less how far the lantern has sunk (C.pos) */
/* what a line weighs: a tenth of what you arrive with, between CAST_TITHE_MIN and CAST_TITHE_MAX; nothing in debt or with none */
function castTithe(a){return a>0?clamp(Math.round(a*CAST_TITHE),CAST_TITHE_MIN,CAST_TITHE_MAX):0;}
function castLayout(){
  const rg=[], ph=RNG()*TAU; let y=CAST_FIRST, side=RNG()<.5?-1:1;
  for(let i=0;i<CAST_RINGS;i++){
    rg.push({side,y,caught:false,lt:0,sw:RNG()*TAU});
    if(i<CAST_RINGS-1){y+=rnd(CAST_GAP[0],CAST_GAP[1]); if(RNG()<.65)side=-side;}
  }
  return {rg,ph,len:y+CAST_TAIL};
}
function castFresh(lay){const a=run?run.ess:0;
  return {rg:lay.rg,ph:lay.ph,left:CAST_LINES,cast:0,caught:0,wt:null,aim:null,geo:null,arrive:a,tithe:castTithe(a)};}
/* the swing: where the lantern hangs across the shaft, and how fast it is going, at time t */
function castSway(t){return CAST_SWAY*Math.sin(t*TAU/CAST_SWAY_P+DESC.ph);}
function castSwayV(t){return CAST_SWAY*TAU/CAST_SWAY_P*Math.cos(t*TAU/CAST_SWAY_P+DESC.ph);}
/* the tile in px, and where the lantern hangs on screen. A narrow screen gives the shaft its width; a wide one its height */
function castU(w,h){return Math.min(w/(CAST_W*2+.8),h/8.6);}
function castGeo(){const C=DESC; if(C.geo)return C.geo; const o=$('#dscOverlay'), w=o.clientWidth||innerWidth, h=o.clientHeight||innerHeight;
  return (C.geo={u:castU(w,h),cx:w/2,fy:h*CAST_FY});}
/* the throw a pull gives: away from the thumb, CAST_POW for every tile pulled, never past CAST_PULL. Under CAST_SLACK, none */
function castVel(px,py){const l=Math.hypot(px,py); if(l<CAST_SLACK)return null; const k=Math.min(l,CAST_PULL)/l*CAST_POW; return [px*k,py*k];}
/* loose a line: the weight leaves the lantern's foot with the throw, and the swing it had */
function castThrow(vx,vy){
  const C=DESC; if(C.wt||C.left<=0||C.phase!=='walk')return false;
  C.left--; C.cast++;
  C.wt={x:castSway(C.t),y:CAST_HAND,vx:vx+castSwayV(C.t),vy,t:0,st:'fly',rt:0,ring:null};
  AUDIO.lob(); return true;
}
function castDown(ev){
  const C=DESC; if(C.phase!=='walk'||C.wt||C.aim||C.left<=0)return false;
  const xy=dscXY(ev); C.aim={id:ev.pointerId,x0:xy[0],y0:xy[1],px:0,py:0};
  return true;
}
function castMove(ev){const C=DESC, A=C.aim; if(!A||ev.pointerId!==A.id)return; const g=castGeo(), xy=dscXY(ev);
  A.px=(A.x0-xy[0])/g.u; A.py=(A.y0-xy[1])/g.u;}
/* a lift looses the line, if the pull was enough; a cancel (a palm, a fold) or a slack pull looses nothing and costs nothing */
function castUp(ev,cancel){const C=DESC, A=C.aim; if(!A||(ev&&ev.pointerId!==A.id))return; C.aim=null;
  if(cancel)return; const v=castVel(A.px,A.py); if(v)castThrow(v[0],v[1]);}
/* where the weight is caught, lost, or wound back. Small steps, so a fast weight never flies through a ring */
function castFly(dt){
  const C=DESC, W=C.wt; if(!W)return;
  if(W.st!=='fly'){W.rt+=dt; if(W.st!=='hook'){W.vy+=CAST_G*dt; W.y+=W.vy*dt;} if(W.rt>=CAST_REEL)C.wt=null; return;}
  const n=Math.max(1,Math.ceil(dt*240)), h=dt/n;
  for(let s=0;s<n;s++){
    W.x+=W.vx*h; W.vy+=CAST_G*h; W.y+=W.vy*h; W.t+=h;
    for(const r of C.rg){if(r.caught)continue;
      if(Math.hypot(W.x-r.side*CAST_RX,W.y-(r.y-C.pos))<=CAST_CATCH){r.caught=true; r.lt=0; C.caught++; W.st='hook'; W.ring=r; C.flash=1;
        AUDIO.perfect(); try{if(navigator.vibrate)navigator.vibrate(30);}catch(e){} return;}}
    if(Math.abs(W.x)>=CAST_W-.08){W.x=Math.sign(W.x)*(CAST_W-.08); W.st='stone'; W.vx=0; W.vy=Math.max(0,W.vy)*.2; C.shake=reduceMotion?0:.4; AUDIO.trap(); return;}
    if(Math.hypot(W.x-castSway(C.t),W.y-CAST_HAND)>=CAST_LINE||W.t>=CAST_FLY||W.y>6){W.st='lost'; W.vx*=.3; W.vy=Math.max(0,W.vy)*.3; AUDIO.snuff(); return;}
  }
}
/* one step of The Cast, dt ≤ 0.05 of real time */
function castStep(dt){
  const C=DESC; if(!C.active||(C.phase!=='walk'&&C.phase!=='out'))return;
  C.t+=dt; C.flash=Math.max(0,C.flash-dt*2.5); C.shake=Math.max(0,C.shake-dt*3);
  C.pos+=CAST_SPEED*dt*(C.phase==='out'?.6:1);
  for(const r of C.rg)if(r.caught)r.lt+=dt;
  castFly(dt);
  if(C.phase!=='walk')return;
  /* the walk ends with every line spent, once the last is wound in; or at the shaft's foot, once no weight is in the air (one
     still flying may yet catch) */
  const flying=C.wt&&C.wt.st==='fly';
  if((!C.wt&&C.left<=0)||((C.pos>=C.len||C.t>=CAST_CAP)&&!flying)){C.phase='out'; C.endAt=C.t; C.aim=null;}
}
/* what it comes to. o (tests) gives the rings caught and the lines cast; DESCENT_AUTO's walk, with none given, catches three
   with three lines. A ring past CAST_MAX gives back its line's weight. The weights never take more than you arrived with */
function castResult(o){const C=DESC, caught=o.caught==null?CAST_MAX:clamp(o.caught|0,0,Math.min(CAST_RINGS,CAST_LINES)),
  lines=o.cast==null?Math.min(CAST_LINES,Math.max(caught,0)):clamp(o.cast|0,caught,CAST_LINES), tithe=C.tithe|0,
  back=Math.max(0,caught-CAST_MAX)*tithe, spent=Math.max(0,Math.min(lines*tithe-back,Math.max(0,C.arrive|0)));
  return {caught,lines,charges:Math.min(caught,CAST_MAX),back,spent,fail:caught<=0};}
function castLine(r,long){
  const ch=r.charges===1?'a rite charge':(MIR_WORDS[r.charges]||r.charges)+' rite charges', sp=r.spent?r.spent+' essence':'';
  if(!long){
    if(r.fail)return r.lines?'Your lines caught nothing. The weights took '+sp+' with them.':'You let the rings go by.';
    return 'You carry '+ch+' down: tap a rite still cooling and it casts at once.'+(sp?' The weights took '+sp+'.':'');
  }
  if(!r.lines)return 'You let the rings go by. No line, no charge, no essence spent.';
  const ln=r.lines===1?'one line':(MIR_WORDS[r.lines]||r.lines)+' lines';
  if(r.fail)return 'You cast '+ln+', and every one fell short of the rings.'+(sp?' '+sp.charAt(0).toUpperCase()+sp.slice(1)+' went down the shaft with the weights.':'');
  return 'You caught '+(r.caught===1?'one ring':(MIR_WORDS[r.caught]||r.caught)+' rings')+' with '+ln+'. '+(r.caught===1?'Its':'Their')+' note follows you down: '+ch+' on the next floor. Tap a rite still cooling and it casts at once.'
    +(r.back?' The last ring gave back its line’s weight.':'')+(sp?' The weights took '+sp+'.':' The weights took nothing.');
}
/* the weights are paid now, from what you arrived with (so a reload mid-shaft pays nothing), and the charges go down with you */
function castPay(r){run.ess-=r.spent|0; run.charge=r.charges>0?{floor:run.floor,n:r.charges}:null;}
function castCounts(C){
  const key=C.caught+'|'+C.left+'|'+C.phase; if(key===C.hudKey)return; C.hudKey=key;
  $('#dscRing').textContent=Math.min(C.caught,CAST_MAX); $('#dscLines').textContent=C.left;
  $('#dscStatL').classList.toggle('is-bad',C.left<=0&&C.caught<CAST_MAX);
}
/* rite charges, on the floor below the shaft: a rite still cooling casts at once, and the charge is spent only if the cast
   lands. Never the Toll (her beat is her own), Name the Thing (once a floor by its nature) or Overload (paid in oil, not time) */
function chargesNow(){let n=run&&run.charge&&run.charge.floor===run.floor?run.charge.n|0:0; if(run&&!run.replay&&run.gift==='tune'&&!(F&&F.trial)&&run.floor===0&&!run.tuneSpent)n+=1; return n;}
function chargeable(k){const R=RITES[k]; return !!R&&R.cd>0&&k!=='toll';}
/* a charged cast in waiting (F.chg): the rite was cooling, so its wait is set aside while it casts. When the cast lands (its wait
   is set again), the old wait comes back, run on by the time that passed, and the charge is spent. If it never lands (the
   target is cancelled, or nothing is there to cast at), the wait comes back as it was and the charge is kept */
function chargeSettle(){
  const g=F&&F.chg; if(!g)return; const k=g.k;
  if((F.cd[k]||0)>0){F.cd[k]=Math.max(0,g.left); F.chg=null;
    if(run&&!run.replay&&run.gift==='tune'&&!F.trial&&run.floor===0&&!run.tuneSpent)run.tuneSpent=true;
    else if(run.charge){run.charge.n--; if(run.charge.n<=0)run.charge=null;}
    F.fx.push({k:'ring',x:F.lx,y:F.ly,r0:.2,r1:1.3,t:0,dur:.55,col:'237,180,90'}); AUDIO.perfect(); forceUI();}
  else if(mode!==k){F.cd[k]=g.left; F.chg=null; forceUI();}
}

/* ---- The Cast, painted: the shaft, its rings, the lantern swinging on its cable, the line and its weight. The dark is one mask,
   holed at the lantern, so a ring shows only as it comes into the light; past it, a ring is a faint glint, almost seen. A caught
   ring glows warm over the dark. While you pull, a dotted arc shows where the weight would go if nothing moved. Lite drops the
   stone joints and the glows; reduceMotion stills the flicker and the rings' swing (never the cable's: that is the game) */
function paintRing(c,x,y,u,a,lit,alpha){
  c.save(); c.translate(x,y); c.globalAlpha=alpha;
  c.strokeStyle='#2a2521'; c.lineWidth=Math.max(1.5,u*.05); c.beginPath(); c.moveTo(0,-u*.42); c.lineTo(0,-u*.26); c.stroke();
  c.rotate(a);
  c.strokeStyle=lit?'#e8b464':'#4a4038'; c.lineWidth=Math.max(2,u*.075); c.beginPath(); c.ellipse(0,0,u*.22,u*.24,0,0,TAU); c.stroke();
  c.strokeStyle=lit?'rgba(255,240,200,.85)':'rgba(190,175,150,.55)'; c.lineWidth=Math.max(1,u*.025); c.beginPath(); c.ellipse(0,0,u*.22,u*.24,0,-2.4,-.9); c.stroke();
  c.restore();
}
/* the pixel Cast's pieces at this size, made only when the size changes (Criss: B, the belfry): the tower as one band PER units tall (its
   courses in running bond, the side walls in shadow behind their corner stones, a beam every four units, posts in every other bay and
   rope ends in the rest), each bell turned to the CBELL angles on its crown loop, the lantern leant by five shears from its foot, and
   the sprites */
const CBELL=[-17,-11,-6,-2,0,2,6,11,17];
function castBig(u,w){
  const A=DSC_PX.cast, k=u/64; if(A.big&&A.big.u===u&&A.big.w===w)return A.big;
  const at=A.at, PER=8, H=PER*64, AW=Math.ceil(w/k)+1, cv=(a,b)=>{const t=document.createElement('canvas'); t.width=a; t.height=b; const g=t.getContext('2d'); g.imageSmoothingEnabled=false; return g;};
  const g=cv(AW,H), cA=Math.round(w/2/k), s0=cA-CAST_W*64, s1=cA+CAST_W*64, put=(q,x,y)=>g.drawImage(A.img,q[0],q[1],q[2],q[3],x,y,q[2],q[3]);
  for(let r=0;r<PER*2;r++)for(let x=s0-64*Math.ceil(s0/64)-(r&1?32:0),j=0;x<AW;x+=64,j++){
    const L=hash(j,r,91)<.22?at.two:at.one; put(L[Math.floor(hash(j,r,92)*L.length)],x,r*32);}
  g.fillStyle='rgba(2,4,6,.55)'; g.fillRect(0,0,s0,H); g.fillRect(s1,0,AW-s1,H);
  for(let y=0;y<H;y+=128){put(at.jamb[0],s0-28,y); g.save(); g.translate(s1+28,y); g.scale(-1,1); put(at.jamb[0],0,0); g.restore();}
  g.fillStyle='rgba(2,4,6,.5)'; g.fillRect(s0+4,0,7,H); g.fillRect(s1-11,0,7,H);
  /* the bell frame, its shadow on the stone first */
  const post=x=>{g.fillStyle='rgba(2,4,6,.5)'; g.fillRect(x+32,0,5,H/2); for(let y=0;y<H/2;y+=128)put(at.post[0],x,y);};
  post(cA-76); post(cA+44);
  for(let b=0;b<2;b++){const y=b*H/2; g.fillStyle='rgba(2,4,6,.5)'; g.fillRect(s0+4,y+28,CAST_W*128-8,6);
    put(at.frag[b],cA-34+b*8,y+26); if(b){put(at.frag[2],cA-78,y+24); put(at.frag[3],cA+60,y+24);}
    put(at.beam[b],s0,y); put(at.beam[1-b],cA,y);}
  const sp=L=>L.map(q=>pxUp(A.img,q[0],q[1],q[2],q[3],k));
  const bell=at.bell.map(q=>CBELL.map(d=>{const t=cv(96,80); t.translate(48,6); t.rotate(d*Math.PI/180); t.drawImage(A.img,q[0],q[1],64,64,-A.pivot[0],-A.pivot[1],64,64); return pxUp(t.canvas,0,0,96,80,k);}));
  const lan=[-2,-1,0,1,2].map(n=>at.lantern.map(q=>{const t=cv(60,48); for(let y=0;y<48;y++)t.drawImage(A.img,q[0],q[1]+y,48,1,6+Math.round((A.foot-y)*n*.045),y,48,1); return pxUp(t.canvas,0,0,60,48,k);}));
  /* the cable in lengths of eight art pixels, darkened: it runs up out of the light */
  const rq=at.rope[0], rope=[0,8,16].map(y=>{const t=cv(rq[2],8); t.drawImage(A.img,rq[0],rq[1]+y,rq[2],8,0,0,rq[2],8); t.globalCompositeOperation='source-atop'; t.fillStyle='rgba(4,5,6,.45)'; t.fillRect(0,0,rq[2],8); return pxUp(t.canvas,0,0,rq[2],8,k);});
  A.big={u,w,k,per:PER,band:pxUp(g.canvas,0,0,AW,H,k),bell,lan,rope,brk:sp(at.brk)[0],ring:sp(at.ring),wt:sp(at.wt)[0]};
  return A.big;
}
/* how far a ring's bell has swung in toward the shaft, in degrees: a breath of a sway until its ring is caught, then pulled in by the
   line and ringing down; held still under Reduce Motion */
function castBell(r,tm,still){
  if(still)return 0; if(!r.caught)return 2*Math.sin(tm*1.1+r.sw);
  const t=Math.max(0,r.lt-.25); return 17*Math.min(1,r.lt*8)*Math.exp(-t*.5)*Math.cos(t*4.6);
}
/* how far its ring is carried with it: not at all until it is caught (a ring still to catch hangs exactly where it is caught) */
function castRingDx(r,a,k){return r.caught?-r.side*DSC_PX.cast.clap*.75*Math.sin(a*Math.PI/180)*k:0;}
function pxRing(c,P,x,y,lit){const im=P.ring[lit?1:0]; c.drawImage(im,Math.round(x-im.width/2),Math.round(y-im.height/2));}
/* bell n on its bracket at the wall (brk), over its ring, whose middle is (rx+dx,ry); swung a degrees in, and the rope from its clapper
   to the ring. Drawn for the left wall, mirrored for the right */
function pxBell(c,P,n,rx,ry,side,a,dx,brk){
  const A=DSC_PX.cast, k=P.k, py=ry-(A.hang+A.clap)*k; let f=0; for(let i=1;i<CBELL.length;i++)if(Math.abs(CBELL[i]+a)<Math.abs(CBELL[f]+a))f=i;
  if(brk){c.save(); c.translate(Math.round(rx),Math.round(py-A.eye[1]*k)); if(side<0)c.scale(-1,1); c.drawImage(P.brk,-Math.round(A.eye[0]*k),0); c.restore();}
  const q=CBELL[f]*Math.PI/180, ex=rx+side*A.clap*Math.sin(q)*k, ey=py+A.clap*Math.cos(q)*k-2*k, gx=rx+dx, gy=ry-(A.ring-2)*k;
  pxLine(c,ex,ey,(ex+gx)/2,(ey+gy)/2,gx,gy,k,3,'#0a0a09'); pxLine(c,ex,ey,(ex+gx)/2,(ey+gy)/2,gx,gy,k,1,'#6b5d45');
  c.save(); c.translate(Math.round(rx),Math.round(py)); if(side>0)c.scale(-1,1); c.drawImage(P.bell[n%P.bell.length][f],-Math.round(48*k),-Math.round(6*k)); c.restore();
}
/* a line in art pixels, n of them thick, curving by way of (qx,qy) */
function pxLine(c,x0,y0,qx,qy,x1,y1,k,n,col){
  c.fillStyle=col; const L=Math.hypot(qx-x0,qy-y0)+Math.hypot(x1-qx,y1-qy), m=Math.max(1,Math.ceil(L/k*1.2)), z=Math.max(1,Math.round(k*n)); let lx=1e9, ly=1e9;
  for(let i=0;i<=m;i++){const t=i/m, a=(1-t)*(1-t), b=2*(1-t)*t, d=t*t, X=Math.round((a*x0+b*qx+d*x1)/k), Y=Math.round((a*y0+b*qy+d*y1)/k); if(X===lx&&Y===ly)continue; lx=X; ly=Y;
    c.fillRect(Math.round((X-n/2)*k),Math.round((Y-n/2)*k),z,z);}
}
function drawCast(c,w,h,tm){
  const C=DESC, u=castU(w,h), cx=w/2, fy=h*CAST_FY, still=reduceMotion, lite=gfxLite, sp=dscSprites(u);
  const X=x=>cx+x*u, Y=y=>fy+y*u, wallX=CAST_W*u, px=Math.max(1,u*.03);
  const sw=castSway(C.t), lx=X(sw), hx=lx, hy=Y(CAST_HAND);
  /* Pixel chosen: the belfry's sheet (Criss: B); the dark, the glow, the arc and all of the throw are where they were */
  const P=dscPix('cast')?castBig(u,w):null;
  c.setTransform(1,0,0,1,0,0); c.globalAlpha=1; c.globalCompositeOperation='source-over';
  c.fillStyle='#050607'; c.fillRect(0,0,w,h);
  if(C.shake>0&&!still){const a=C.shake*u*.05; c.translate(Math.sin(tm*61)*a,Math.cos(tm*47)*a);}
  /* the shaft: courses on its back wall and blocks in its sides, rising as the lantern sinks */
  const y0=-fy/u-1, y1=(h-fy)/u+1, crs=.62;
  if(P){c.imageSmoothingEnabled=false;
    for(let n=Math.floor((y0+C.pos)/P.per);n*P.per<y1+C.pos;n++){const a=Math.round(Y(n*P.per-C.pos)), b=Math.round(Y((n+1)*P.per-C.pos)); c.drawImage(P.band,0,0,P.band.width,P.band.height,0,a,P.band.width,b-a);}
    c.imageSmoothingEnabled=true;}
  else{
  c.fillStyle='#14181a'; c.fillRect(cx-wallX,0,wallX*2,h);
  c.fillStyle='rgba(0,0,0,.42)';
  for(let k=Math.floor((y0+C.pos)/crs);k*crs<y1+C.pos;k++){const yy=Y(k*crs-C.pos); c.fillRect(cx-wallX,yy,wallX*2,px);
    if(!lite){const off=(k&1)?.5:0; for(let j=-3;j<=3;j++){const xx=cx+(j+off)*1.15*u; if(xx>cx-wallX&&xx<cx+wallX)c.fillRect(xx,yy,px,crs*u);}}}
  c.fillStyle='#1d2225'; c.fillRect(0,0,cx-wallX,h); c.fillRect(cx+wallX,0,w-cx-wallX,h);
  c.fillStyle='rgba(0,0,0,.4)'; c.fillRect(cx-wallX,0,u*.14,h); c.fillRect(cx+wallX-u*.14,0,u*.14,h);
  if(!lite){c.fillStyle='rgba(6,8,9,.7)'; const blk=.7;
    for(let k=Math.floor((y0+C.pos)/blk);k*blk<y1+C.pos;k++){const yy=Y(k*blk-C.pos); c.fillRect(0,yy,cx-wallX,px); c.fillRect(cx+wallX,yy,w-cx-wallX,px);}}
  }
  /* the rings and their staples; in the belfry, under their bells */
  if(P)for(let i=0;i<C.rg.length;i++){const r=C.rg[i], ry=Y(r.y-C.pos); if(ry<-u||ry>h+u*2)continue; const a=castBell(r,tm,still), dx=castRingDx(r,a,P.k), rx=X(r.side*CAST_RX);
    pxBell(c,P,i,rx,ry,r.side,a,dx,true); pxRing(c,P,rx+dx,ry,r.caught);}
  else for(const r of C.rg){const ry=Y(r.y-C.pos); if(ry<-u||ry>h+u)continue;
    c.fillStyle='#2e2a26'; c.fillRect(X(r.side*CAST_W)-(r.side>0?u*.12:0),ry-u*.48,u*.12,u*.1);
    c.strokeStyle='#2e2a26'; c.lineWidth=Math.max(1.5,u*.05); c.beginPath(); c.moveTo(X(r.side*CAST_W),ry-u*.43); c.lineTo(X(r.side*CAST_RX),ry-u*.43); c.stroke();
    paintRing(c,X(r.side*CAST_RX),ry,u,still?0:Math.sin(tm*1.3+r.sw)*.14,r.caught,1);}
  /* the dark, holed at the lantern: past CAST_GLOW a ring is lost in it */
  const Rv=CAST_GLOW*u*(still?1:1+Math.sin(tm*7)*.02), Rm=Rv*1.15, mL=Math.floor(lx-Rm), mT=Math.floor(fy-Rm), mS=Math.ceil(Rm*2)+1;
  c.drawImage(sp.dark,mL,mT,mS,mS); c.fillStyle='rgba(3,4,5,.97)';
  c.fillRect(-w,-h,w*3,mT+h); c.fillRect(-w,mT+mS,w*3,h*2); c.fillRect(-w,mT,mL+w,mS); c.fillRect(mL+mS,mT,w*2,mS);
  c.save(); c.globalCompositeOperation='lighter';
  let gw=u*1.6; c.globalAlpha=P?.42:.55; c.drawImage(sp.warm,lx-gw,fy-gw,gw*2,gw*2);
  /* a caught ring keeps its light as it rises away */
  if(!lite)for(const r of C.rg){if(!r.caught)continue; const ry=Y(r.y-C.pos); if(ry<-u||ry>h+u)continue; gw=u*(.5+Math.min(1,r.lt*3)*.3); c.globalAlpha=P?.45:.8; c.drawImage(sp.warm,X(r.side*CAST_RX)-gw,ry-gw,gw*2,gw*2);}
  c.restore();
  /* over the dark: a caught ring, gold; one beyond the light, a faint glint */
  if(P)for(let i=0;i<C.rg.length;i++){const r=C.rg[i], ry=Y(r.y-C.pos); if(ry<-u||ry>h+u*2)continue; const rx=X(r.side*CAST_RX);
    if(r.caught){const a=castBell(r,tm,still), dx=castRingDx(r,a,P.k); c.globalAlpha=Math.min(1,r.lt*3)*.85; pxBell(c,P,i,rx,ry,r.side,a,dx,false); c.globalAlpha=1; pxRing(c,P,rx+dx,ry,true);}
    else if(Math.hypot(rx-lx,ry-fy)/u>CAST_GLOW*.8){c.globalAlpha=.2; pxRing(c,P,rx,ry,false); c.globalAlpha=1;}}
  else for(const r of C.rg){const ry=Y(r.y-C.pos); if(ry<-u||ry>h+u)continue; const rx=X(r.side*CAST_RX), d=Math.hypot(rx-lx,ry-fy)/u;
    if(r.caught)paintRing(c,rx,ry,u,0,true,1);
    else if(d>CAST_GLOW*.8)paintRing(c,rx,ry,u,0,false,.16);}
  /* the line and its weight: in the air a slack curve from the lantern's foot; caught, taut to the ring, then wound in */
  const W=C.wt;
  if(W){const wx=X(W.x), wy=Y(W.y);
    const k=W.st==='fly'?1:Math.max(0,1-W.rt/CAST_REEL);
    if(P){c.globalAlpha=.85*k;
      if(W.st==='hook'){const rr=W.ring, ex=X(rr.side*CAST_RX)+castRingDx(rr,castBell(rr,tm,still),P.k), ey=Y(rr.y-C.pos); pxLine(c,hx,hy,hx+(ex-hx)*k*.5,hy+(ey-hy)*k*.5,hx+(ex-hx)*k,hy+(ey-hy)*k,P.k,1,'#d6c8aa');}
      else pxLine(c,hx,hy,(hx+wx)/2,Math.max(hy,wy)+(W.st==='fly'?u*.35:u*.8),wx,wy,P.k,1,'#d6c8aa');
      c.globalAlpha=1; if(W.st!=='hook')c.drawImage(P.wt,Math.round(wx-P.wt.width/2),Math.round(wy-P.wt.height/2));}
    else{
    c.strokeStyle='rgba(214,200,170,'+(.75*k)+')'; c.lineWidth=Math.max(1,u*.018); c.beginPath(); c.moveTo(hx,hy);
    if(W.st==='hook'){const rr=W.ring, ex=X(rr.side*CAST_RX), ey=Y(rr.y-C.pos)-u*.2; c.lineTo(hx+(ex-hx)*k,hy+(ey-hy)*k);}
    else{const sag=W.st==='fly'?u*.35:u*.8; c.quadraticCurveTo((hx+wx)/2,Math.max(hy,wy)+sag,wx,wy);}
    c.stroke();
    if(W.st!=='hook'){c.fillStyle='#2b2723'; c.beginPath(); c.arc(wx,wy,Math.max(3,u*.09),0,TAU); c.fill();
      c.strokeStyle='rgba(237,180,90,.55)'; c.lineWidth=Math.max(1,u*.02); c.beginPath(); c.arc(wx,wy,Math.max(3,u*.09),-2.6,-.6); c.stroke();}
    }
    if(W.st==='stone'&&W.rt<.25){c.fillStyle='rgba(255,210,150,'+(1-W.rt*4)+')'; for(let q=0;q<4;q++){const a=q*1.7+W.x; c.fillRect(wx-W.x/Math.abs(W.x||1)*u*.06+Math.cos(a)*u*.12*W.rt*6,wy+Math.sin(a)*u*.1*W.rt*6,Math.max(1,u*.03),Math.max(1,u*.03));}}
  }
  /* while you pull: the weight drawn back toward the thumb, and the arc it would fly if nothing moved */
  const A=C.aim;
  if(A&&C.phase==='walk'){const v=castVel(A.px,A.py), pl=Math.min(Math.hypot(A.px,A.py),CAST_PULL), back=pl*.16;
    const bx=hx-(pl?A.px/Math.hypot(A.px,A.py):0)*back*u, by=hy-(pl?A.py/Math.hypot(A.px,A.py):0)*back*u;
    if(P){pxLine(c,hx,hy,(hx+bx)/2,(hy+by)/2,bx,by,P.k,1,'#d6c8aa'); c.drawImage(P.wt,Math.round(bx-P.wt.width/2),Math.round(by-P.wt.height/2));}
    else{
    c.strokeStyle='rgba(214,200,170,.7)'; c.lineWidth=Math.max(1,u*.018); c.beginPath(); c.moveTo(hx,hy); c.lineTo(bx,by); c.stroke();
    c.fillStyle='#2b2723'; c.beginPath(); c.arc(bx,by,Math.max(3,u*.09),0,TAU); c.fill();}
    /* the arc leaves out the swing the weight will carry: that, and the ring's rise, are yours to lead */
    if(v){let x=sw, y=CAST_HAND, vx=v[0], vy=v[1]; const st=1/30;
      c.fillStyle='rgba(237,180,90,.85)';
      for(let i=1;i<=27;i++){x+=vx*st; vy+=CAST_G*st; y+=vy*st;
        if(Math.abs(x)>=CAST_W-.08||Math.hypot(x-sw,y-CAST_HAND)>=CAST_LINE)break;
        if(i%2)continue; c.globalAlpha=1-i/30; if(P){const z=Math.round(4*P.k); c.fillRect(Math.round(X(x)-z/2),Math.round(Y(y)-z/2),z,z); continue;} c.beginPath(); c.arc(X(x),Y(y),Math.max(1.5,u*.035),0,TAU); c.fill();}
      c.globalAlpha=1;}}
  else if(P&&!W&&C.left>0&&C.phase==='walk'){pxLine(c,hx,hy,hx,hy+u*.1,hx,hy+u*.2,P.k,1,'#d6c8aa'); c.drawImage(P.wt,Math.round(hx-P.wt.width/2),Math.round(hy+u*.26-P.wt.height/2));}
  else if(!W&&C.left>0&&C.phase==='walk'){c.strokeStyle='rgba(214,200,170,.6)'; c.lineWidth=Math.max(1,u*.018); c.beginPath(); c.moveTo(hx,hy); c.lineTo(hx,hy+u*.22); c.stroke();
    c.fillStyle='#2b2723'; c.beginPath(); c.arc(hx,hy+u*.26,Math.max(3,u*.08),0,TAU); c.fill();}
  /* the floor below, near the end */
  const fl=FLOORS[C.f1], ey=Y(C.len+2-C.pos);
  if(ey<h+u&&fl){c.save(); c.globalAlpha=clamp(1-(ey-fy)/(h*.5),0,1)*.9; c.textAlign='center'; c.textBaseline='middle';
    c.font='700 '+Math.round(u*.42)+'px "Grenze Gotisch", Georgia, serif'; c.fillStyle='#EDB45A'; c.fillText(fl.name,cx,ey);
    c.font='500 '+Math.round(u*.2)+'px "DM Mono", monospace'; c.fillStyle='#8B9294'; c.fillText(('Floor '+(C.f1+1)+' of '+FLOORS.length).toUpperCase(),cx,ey+u*.4); c.restore();}
  /* the cable, and the lantern swinging on it */
  if(P){const A=DSC_PX.cast, k=P.k, n=clamp(Math.round((cx-lx)/(fy+u)/.045),-2,2), ty=hy-(A.foot-5)*k, tx=lx+(A.foot-5)*n*.045*k, st=8*k;
    for(let y=ty,i=0;y>-u;y-=st,i++){const im=P.rope[2-i%3]; c.drawImage(im,Math.round(tx+(cx-tx)*(ty-y+st/2)/(ty+u)-im.width/2),Math.round(y-st),im.width,Math.round(y)-Math.round(y-st));}
    c.drawImage(P.lan[n+2][still?0:Math.floor(tm*7)%5],Math.round(lx-30*k),Math.round(hy-A.foot*k));}
  else{
  c.strokeStyle='#3a342e'; c.lineWidth=Math.max(1,u*.04); c.beginPath(); c.moveTo(cx,-u); c.lineTo(lx,fy-u*.24); c.stroke();
  c.save(); c.translate(lx,fy); c.rotate(Math.atan2(cx-lx,fy+u));
  c.fillStyle='#1c1814'; c.fillRect(-u*.16,-u*.24,u*.32,u*.06); c.fillStyle='#e8b464'; c.fillRect(-u*.11,-u*.18,u*.22,u*.3);
  c.fillStyle='#fff3d6'; c.fillRect(-u*.04,-u*.1,u*.08,u*.14); c.fillStyle='#211b16'; for(const bx of [-.11,-.02,.07])c.fillRect(bx*u,-u*.18,u*.03,u*.3);
  c.fillStyle='#1c1814'; c.fillRect(-u*.16,u*.12,u*.32,u*.06); c.restore();
  }
  c.setTransform(1,0,0,1,0,0);
  if(lite){const vw=Math.max(w,h)*1.1; c.globalAlpha=.5; c.drawImage(sp.vig,cx-vw,fy-vw,vw*2,vw*2); c.globalAlpha=1;}
  if(C.flash>0){c.fillStyle='rgba(255,200,120,'+(.14*C.flash)+')'; c.fillRect(0,0,w,h);}
}
/* the Grimoire's picture of The Cast: a lit ring on its staple, and the line flying to it */
function castIcon(c,n){
  const rx=n*.66, ry=n*.4, lx=n*.3, ly=n*.66;
  c.save(); c.globalCompositeOperation='lighter'; const s=dscSprites(n/2).warm; c.globalAlpha=.6; c.drawImage(s,rx-n*.24,ry-n*.24,n*.48,n*.48);
  c.globalAlpha=.5; c.drawImage(s,lx-n*.18,ly-n*.18,n*.36,n*.36); c.restore();
  c.strokeStyle='rgba(214,200,170,.85)'; c.lineWidth=Math.max(1,n*.02); c.setLineDash([n*.03,n*.03]); c.beginPath(); c.moveTo(lx,ly); c.quadraticCurveTo(n*.38,n*.3,rx-n*.08,ry); c.stroke(); c.setLineDash([]);
  paintRing(c,rx,ry,n*.5,.2,true,1);
  c.fillStyle='#e8b464'; c.fillRect(lx-n*.05,ly-n*.06,n*.1,n*.12); c.fillStyle='#1c1814'; c.fillRect(lx-n*.07,ly-n*.09,n*.14,n*.03);
}
