/* ---- The Carry, painted: a stone stair winding down between two walls, a sleeper in a niche every few steps, the small
   flame in your hand. The dark is one cached mask drawn over everything, holed at the flame. Woken eyes, and eyes beginning
   to open, are drawn over the dark. Sprites are cached by size; Lite drops the dust, the wall seams and the breathing */
const DSC_SPR={u:0,sl:[]};
function dscMk(n,f){const c=document.createElement('canvas'); c.width=c.height=n; f(c.getContext('2d'),n); return c;}
function dscSprites(u){
  if(!DSC_SPR.dark){
    DSC_SPR.dark=dscMk(256,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2); r.addColorStop(0,'rgba(3,4,5,0)'); r.addColorStop(.5,'rgba(3,4,5,.12)'); r.addColorStop(.8,'rgba(3,4,5,.7)'); r.addColorStop(.93,'rgba(3,4,5,.94)'); r.addColorStop(1,'rgba(3,4,5,.97)'); g.fillStyle=r; g.fillRect(0,0,n,n);});
    DSC_SPR.warm=dscMk(128,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2); r.addColorStop(0,'rgba(255,196,120,.85)'); r.addColorStop(.35,'rgba(237,150,70,.35)'); r.addColorStop(1,'rgba(237,120,50,0)'); g.fillStyle=r; g.fillRect(0,0,n,n);});
    DSC_SPR.eye=dscMk(64,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2); r.addColorStop(0,'rgba(242,170,90,.9)'); r.addColorStop(.4,'rgba(242,134,74,.3)'); r.addColorStop(1,'rgba(242,134,74,0)'); g.fillStyle=r; g.fillRect(0,0,n,n);});
    DSC_SPR.vig=dscMk(256,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,n*.18,n/2,n/2,n*.72); r.addColorStop(0,'rgba(0,0,0,0)'); r.addColorStop(.6,'rgba(0,0,0,.75)'); r.addColorStop(1,'rgba(0,0,0,1)'); g.fillStyle=r; g.fillRect(0,0,n,n);});
  }
  const S=Math.max(16,Math.round(u*1.4));
  if(DSC_SPR.u!==S){DSC_SPR.u=S; DSC_SPR.sl=[0,1,2].map(v=>dscMk(S,(g,n)=>{g.setTransform(n*SLP_K,0,0,n*SLP_K,n*.5,n*.55); paintSleeper(g,v);}));}
  return DSC_SPR;
}
/* where a sleeper's eyes are, in its own unit space (it faces +x, toward the stair), per variant */
const SLEEPER_EYES=[[[.155,-.27],[.235,-.245]],[[.14,-.2],[.215,-.18]],[[.165,-.29],[.24,-.27]]], SLP_K=.88;
/* a sleeper, in unit space (about one unit tall), facing +x: a hunched, shrouded thing on its haunches, head bowed on its
   knees. Lit from the stair side, so its rim shows first as the flame comes near */
function paintSleeper(g,v){
  const hunch=[1,.86,1.06][v], hood=v===2;
  g.save(); g.scale(1,hunch);
  /* the body: a heap of shroud from the back of the niche to its knees */
  const bg=g.createLinearGradient(-.45,0,.45,0); bg.addColorStop(0,'#14181a'); bg.addColorStop(.55,'#3a403d'); bg.addColorStop(1,'#6b7068');
  g.fillStyle=bg; g.beginPath(); g.moveTo(-.44,.42); g.bezierCurveTo(-.5,.1,-.38,-.2,-.12,-.22); g.bezierCurveTo(.08,-.24,.2,-.1,.3,.06);
  g.bezierCurveTo(.42,.16,.46,.3,.43,.42); g.closePath(); g.fill();
  /* folds of the shroud */
  g.strokeStyle='rgba(8,10,11,.55)'; g.lineWidth=.025; g.lineCap='round';
  for(const [a,b,c2,d] of [[-.3,.38,-.2,0],[-.12,.4,-.04,.06],[.1,.4,.2,.14]]){g.beginPath(); g.moveTo(a,b); g.quadraticCurveTo((a+c2)/2+.05,(b+d)/2,c2,d); g.stroke();}
  /* knees, and the hands folded on them */
  g.fillStyle='#4d534e'; g.beginPath(); g.ellipse(.3,.18,.13,.1,-.3,0,TAU); g.fill();
  g.fillStyle='#8d8a7c'; g.beginPath(); g.ellipse(.33,.08,.07,.045,-.4,0,TAU); g.fill();
  g.strokeStyle='rgba(30,28,24,.6)'; g.lineWidth=.012; g.beginPath(); g.moveTo(.29,.07); g.lineTo(.37,.06); g.stroke();
  /* the head, bowed toward the knees */
  const hx=[.18,.16,.19][v], hy=[-.25,-.18,-.27][v];
  const hg=g.createRadialGradient(hx+.06,hy-.04,.02,hx,hy,.19); hg.addColorStop(0,'#b3ae9c'); hg.addColorStop(.6,'#7b786b'); hg.addColorStop(1,'#2e2e29');
  g.fillStyle=hg; g.beginPath(); g.ellipse(hx,hy,.13,.155,.35,0,TAU); g.fill();
  /* the brow's shadow, where the eyes are */
  g.fillStyle='rgba(20,18,16,.55)'; g.beginPath(); g.ellipse(hx+.02,hy-.005,.1,.045,.25,0,TAU); g.fill();
  if(hood){
    const og=g.createLinearGradient(hx-.2,0,hx+.15,0); og.addColorStop(0,'#101315'); og.addColorStop(1,'#3b403c');
    g.fillStyle=og; g.beginPath(); g.moveTo(hx-.22,hy+.2); g.bezierCurveTo(hx-.26,hy-.12,hx-.08,hy-.26,hx+.08,hy-.22);
    g.bezierCurveTo(hx+.2,hy-.18,hx+.2,hy-.06,hx+.16,hy+.02); g.bezierCurveTo(hx+.06,hy-.1,hx-.08,hy-.02,hx-.1,hy+.2); g.closePath(); g.fill();
  }
  g.restore();
}
/* a piece of a descent's sheet blown up once by a whole number and drawn down to k device pixels an art pixel (as the floor is) */
function pxUp(img,sx,sy,sw,sh,k){
  const up=Math.max(1,Math.ceil(k-.01)), t=document.createElement('canvas'); t.width=sw*up; t.height=sh*up;
  const g=t.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(img,sx,sy,sw,sh,0,0,sw*up,sh*up);
  const o=document.createElement('canvas'); o.width=Math.max(1,Math.round(sw*k)); o.height=Math.max(1,Math.round(sh*k));
  const q=o.getContext('2d'); q.imageSmoothingEnabled=Math.abs(up-k)>.01; q.imageSmoothingQuality='high'; q.drawImage(t,0,0,o.width,o.height); return o;
}
/* the pixel Carry's pieces at this size, made only when the size changes: the stair and its walls as one band PER units tall (the
   squares picked by their place, so it repeats only every PER units), and each sprite */
function carryBig(u,w){
  const A=DSC_PX.carry, k=u/64; if(A.big&&A.big.u===u&&A.big.w===w)return A.big;
  const at=A.at, PER=8, AW=Math.ceil(w/k)+1, art=document.createElement('canvas'); art.width=AW; art.height=PER*64;
  const g=art.getContext('2d'); g.imageSmoothingEnabled=false; const cA=w/2/k, s0=Math.round(cA-112), s1=Math.round(cA+112);
  for(let r=0;r<PER;r++){
    for(let x=s0,j=0;x<s1;x+=64,j++){const q=at.step[Math.floor(hash(j,r,71)*at.step.length)], ww=Math.min(64,s1-x); g.drawImage(A.img,q[0],q[1],ww,64,x,r*64,ww,64);}
    for(let x=s0-64,j=0;x>-64;x-=64,j++){const q=at.wall[Math.floor(hash(j,r,72)*at.wall.length)]; g.drawImage(A.img,q[0],q[1],64,64,x,r*64,64,64);}
    for(let x=s1,j=0;x<AW;x+=64,j++){const q=at.wall[Math.floor(hash(j,r,73)*at.wall.length)]; g.drawImage(A.img,q[0],q[1],64,64,x,r*64,64,64);}
  }
  /* the walls' lips, and their shadow on the stair */
  g.fillStyle='rgba(2,6,7,.85)'; g.fillRect(s0-2,0,2,PER*64); g.fillRect(s1,0,2,PER*64);
  g.fillStyle='rgba(2,6,7,.4)'; g.fillRect(s0,0,5,PER*64); g.fillRect(s1-5,0,5,PER*64);
  const sp=L=>L.map(q=>pxUp(A.img,q[0],q[1],q[2],q[3],k));
  A.big={u,w,k,per:PER,band:pxUp(art,0,0,AW,PER*64,k),sl:at.sl.map(sp),alc:sp(at.alcove)[0],lan:sp(at.lantern)};
  return A.big;
}
/* which of a pixel sleeper's frames (0-6, before its variant's wake table): stirring, 0 to 2 as it stirs; woken, 3 to 6 over a second
   and a half */
function carryWakeF(s){return s.woke?3+Math.min(3,Math.floor(s.wt*2.5)):Math.min(2,Math.floor(s.stir*3));}
function drawCarry(c,w,h,tm){
  const C=DESC, sp=dscSprites(Math.min(w/6.2,h/7.4));
  const u=Math.min(w/6.2,h/7.4), cx=w/2, fy=h*.36, still=reduceMotion, lite=gfxLite;
  const Y=y=>fy+(y-C.pos)*u, X=x=>cx+x*u;
  /* Pixel chosen: the drowned stair's sheet (Criss: B), the light, the eyes and the flame as they are */
  const P=dscPix('carry')?carryBig(u,w):null, PA=DSC_PX.carry;
  c.setTransform(1,0,0,1,0,0);
  c.fillStyle='#050607'; c.fillRect(0,0,w,h);
  if(C.shake>0&&!still){const a=C.shake*u*.06; c.translate(Math.sin(tm*61)*a,Math.cos(tm*47)*a);}
  /* the stair: treads between the walls, scrolling up as you go down */
  const wallX=1.75*u, tread=.55, y0=C.pos-fy/u-1, y1=C.pos+(h-fy)/u+1;
  if(P){c.imageSmoothingEnabled=false;
    for(let n=Math.floor(y0/P.per);n*P.per<y1;n++){const a=Math.round(Y(n*P.per)), b=Math.round(Y((n+1)*P.per)); c.drawImage(P.band,0,0,P.band.width,P.band.height,0,a,P.band.width,b-a);}
    c.imageSmoothingEnabled=true;}
  else{
  c.fillStyle='#16191a'; c.fillRect(cx-wallX,0,wallX*2,h);
  c.fillStyle='rgba(0,0,0,.45)';
  for(let k=Math.floor(y0/tread);k*tread<y1;k++){const yy=Y(k*tread); c.fillRect(cx-wallX,yy,wallX*2,Math.max(1,u*.05));}
  c.fillStyle='rgba(120,110,95,.06)';
  for(let k=Math.floor(y0/tread);k*tread<y1;k++){const yy=Y(k*tread)+u*.05; c.fillRect(cx-wallX,yy,wallX*2,Math.max(1,u*.03));}
  /* the walls, and their blocks */
  c.fillStyle='#1f2427'; c.fillRect(0,0,cx-wallX,h); c.fillRect(cx+wallX,0,w-cx-wallX,h);
  if(!lite){
    c.fillStyle='rgba(6,8,9,.7)'; const blk=.7;
    for(let k=Math.floor(y0/blk);k*blk<y1;k++){const yy=Y(k*blk); c.fillRect(0,yy,cx-wallX,Math.max(1,u*.04)); c.fillRect(cx+wallX,yy,w-cx-wallX,Math.max(1,u*.04));
      const off=(k&1)?.55:0; for(let j=0;j<4;j++){const xx=(j+off)*1.1*u; c.fillRect(cx-wallX-xx,yy,Math.max(1,u*.04),blk*u); c.fillRect(cx+wallX+xx,yy,Math.max(1,u*.04),blk*u);}}
  }
  }
  /* the niches and their sleepers */
  const S=sp.u;
  for(const s of C.sl){
    const sy=Y(s.y); if(sy<-S||sy>h+S)continue;
    const side=s.x<0?-1:1, nx=cx+side*wallX;
    if(P){
      /* the alcove against the wall, and the sleeper on its sill, facing the stair */
      /* its frame: stirring, the head beginning to move (0-2); woken, lifting and its eyes opening (3-6) */
      const f=PA.wake[s.v][carryWakeF(s)], al=P.alc, br=still||lite?1:1+Math.sin(tm*1.3+s.y*2.1)*.012, tw=!still&&!s.woke&&s.stir>.35?Math.sin(tm*23+s.y)*s.stir*u*.012:0, sl=P.sl[s.v][f];
      c.drawImage(al,Math.round(X(side*1.35)-al.width/2),Math.round(sy+.62*u-al.height));
      c.setTransform(-side,0,0,br,Math.round(X(s.x)+tw),Math.round(sy+.5*u));
      c.drawImage(sl,-sl.width/2,-Math.round(PA.foot[s.v][f]*P.k));
      c.setTransform(1,0,0,1,0,0);
      if(C.shake>0&&!still){const a=C.shake*u*.06; c.translate(Math.sin(tm*61)*a,Math.cos(tm*47)*a);}
      continue;
    }
    c.fillStyle='#0a0c0d'; c.beginPath();
    c.moveTo(nx,sy+.55*u); c.lineTo(nx-side*1.2*u,sy+.55*u); c.lineTo(nx-side*1.2*u,sy-.3*u);
    c.quadraticCurveTo(nx-side*1.2*u,sy-.85*u,nx-side*.55*u,sy-.85*u); c.lineTo(nx,sy-.85*u); c.closePath(); c.fill();
    const br=still||lite?1:1+Math.sin(tm*1.3+s.y*2.1)*.012, tw=!still&&!s.woke&&s.stir>.35?Math.sin(tm*23+s.y)*s.stir*u*.012:0;
    c.setTransform(-side*1,0,0,br,X(s.x)+tw,sy);
    c.drawImage(sp.sl[s.v],-S*.5,-S*.55,S,S);
    /* closed eyes: two dark creases, seen only where the light reaches */
    const E=SLEEPER_EYES[s.v];
    if(!s.woke){c.strokeStyle='rgba(15,12,10,.85)'; c.lineWidth=Math.max(1,u*.018);
      for(const e of E){const ex=e[0]*S*SLP_K, ey2=e[1]*S*SLP_K*[1,.86,1.06][s.v]; c.beginPath(); c.arc(ex,ey2-S*.012,S*.022,.2*Math.PI,.8*Math.PI); c.stroke();}}
    c.setTransform(1,0,0,1,0,0);
    if(C.shake>0&&!still){const a=C.shake*u*.06; c.translate(Math.sin(tm*61)*a,Math.cos(tm*47)*a);}
  }
  /* the light: wide while the flame shows, a glimmer through the fingers while cupped, a flare when you stumble */
  const flare=C.stumble>0, Rl=flare?CARRY_FLARE_R:CARRY_R, fk=still?1:1+Math.sin(tm*7)*.03+Math.sin(tm*13)*.02;
  const Rv=(Rl*(1-C.cup)+.55*C.cup)*u*fk, Rm=Rv*1.15;
  /* whole pixels, so the mask and the dark around it meet without a seam */
  const mL=Math.floor(cx-Rm), mT=Math.floor(fy-Rm), mS=Math.ceil(Rm*2)+1;
  c.drawImage(sp.dark,mL,mT,mS,mS);
  c.fillStyle='rgba(3,4,5,.97)';
  c.fillRect(-w,-h,w*3,mT+h); c.fillRect(-w,mT+mS,w*3,h*2); c.fillRect(-w,mT,mL+w,mS); c.fillRect(mL+mS,mT,w*2,mS);
  c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=(.55+.45*(1-C.cup))*(.9+C.flash*.6)*(P?.5:1);   /* on the sheet, half: the drowned stone keeps its teal */
  const gw=Rv*1.1; c.drawImage(sp.warm,cx-gw,fy-gw,gw*2,gw*2); c.restore();
  /* the edge of the light: a sleeper inside this ring stirs */
  if(C.cup<.5&&C.phase==='walk'){c.strokeStyle='rgba(237,180,90,'+(.16*(1-C.cup*2))+')'; c.lineWidth=Math.max(1,u*.025); c.setLineDash([u*.12,u*.12]); c.beginPath(); c.arc(cx,fy,Rl*u,0,TAU); c.stroke(); c.setLineDash([]);}
  /* eyes over the dark: lids cracking as a sleeper stirs, and the woken staring after the flame */
  for(const s of C.sl){
    const sy=Y(s.y); if(sy<-S||sy>h+S)continue;
    if(!s.woke&&s.stir<.2)continue;
    const side=s.x<0?-1:1, hu=[1,.86,1.06][s.v];
    const open=s.woke?Math.min(1,s.wt*3):s.stir*.55;
    if(P){
      /* on the sheet, the eyes where this frame's art has them (art pixels of the sleeper's cell, its middle on X(s.x), its feet half a
         unit below its place), each an art pixel or two of pale light over the dark: a dull glint while it stirs, open once woken */
      const f=PA.wake[s.v][carryWakeF(s)], E=PA.eyes[s.v][f], pk=Math.max(1,Math.round(P.k)), r=P.k*(s.woke?4:2.5);
      for(let i=0;i<E.length;i++){const ex=X(s.x)-side*(E[i][0]-48)*P.k, ey2=sy+.5*u+(E[i][1]-PA.foot[s.v][f])*P.k;
        c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=s.woke?.55*open:.35*Math.min(1,s.stir); c.drawImage(sp.eye,ex-r,ey2-r,r*2,r*2); c.restore();
        c.fillStyle=s.woke?'rgba(222,246,230,'+(.95*open)+')':'rgba(242,170,110,'+Math.min(1,s.stir*1.1)*.8+')';
        c.fillRect(Math.round(ex-pk/2),Math.round(ey2-pk/2),pk,s.woke&&open>.5?pk:Math.max(1,Math.round(pk/2)));}
      continue;
    }
    const E=SLEEPER_EYES[s.v];
    for(const e of E){
      const ex=X(s.x)-side*e[0]*S*SLP_K, ey2=sy+e[1]*S*SLP_K*hu, rw=S*.026, rh=Math.max(.6,rw*.85*open);
      if(s.woke){c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=.5*open; c.drawImage(sp.eye,ex-rw*5,ey2-rw*5,rw*10,rw*10); c.restore();}
      c.fillStyle=s.woke?'rgba(236,222,180,'+(.92*open)+')':'rgba(242,134,74,'+Math.min(1,s.stir*1.1)+')';
      c.beginPath(); c.ellipse(ex,ey2,rw,rh,0,0,TAU); c.fill();
      if(s.woke){
        /* the pupil follows the flame */
        const dx=cx-ex, dy=fy-ey2, dl=Math.hypot(dx,dy)||1;
        c.fillStyle='#0b0908'; c.beginPath(); c.ellipse(ex+dx/dl*rw*.35,ey2+dy/dl*rh*.3,rw*.42,rh*.7,0,0,TAU); c.fill();
        c.fillStyle='rgba(255,255,255,.7)'; c.beginPath(); c.arc(ex-rw*.3,ey2-rh*.35,rw*.16,0,TAU); c.fill();
      }
    }
  }
  /* the gallery's floor below, when the end is near: the name of where it lets out */
  const fl=FLOORS[C.f1], ey=Y(C.len+2.4);
  if(ey<h+u&&fl){c.save(); c.globalAlpha=clamp(1-(ey-fy)/(h*.5),0,1)*.9; c.textAlign='center'; c.textBaseline='middle';
    c.font='700 '+Math.round(u*.42)+'px "Grenze Gotisch", Georgia, serif'; c.fillStyle='#EDB45A'; c.fillText(fl.name,cx,ey);
    c.font='500 '+Math.round(u*.2)+'px "DM Mono", monospace'; c.fillStyle='#8B9294'; c.fillText(('Floor '+(C.f1+1)+' of '+FLOORS.length).toUpperCase(),cx,ey+u*.4); c.restore();}
  /* dust falling past the flame */
  if(!lite&&!still){c.fillStyle='rgba(255,214,150,.35)';
    for(let m=0;m<18;m++){const mx=cx+(hash(m,1,0)-.5)*Rv*2.2, my=fy+(((hash(m,2,0)*3-C.pos*.8-tm*.15*(hash(m,3,0)+.4))%3+3)%3-1.5)*Rv*.8;
      c.globalAlpha=clamp(1-Math.hypot(mx-cx,my-fy)/Rv,0,1)*.8; c.fillRect(mx,my,Math.max(1,u*.025),Math.max(1,u*.025));}
    c.globalAlpha=1;}
  /* the flame, the candle under it, and the hand */
  const fs=u*.2*(still?1:1+Math.sin(tm*9)*.06)*(1+C.flash*.5), fx=cx+(still?0:Math.sin(tm*3.1)*u*.012);
  /* on the sheet, the dark lantern in place of the candle and the cupping hands (Criss: "why not a lantern?"), its lens on the light's
     middle: its flame flickering (still under Reduce Motion), and as you hold, its shutter sliding shut to a crack */
  if(P){const lf=C.cup>.02?5+Math.min(4,Math.floor(C.cup*5)):(still?0:Math.floor(tm*8)%5), L=P.lan[lf];
    c.drawImage(L,Math.round(cx-PA.lens[0]*P.k),Math.round(fy-PA.lens[1]*P.k));}
  else{c.fillStyle='#d9c9a0'; c.fillRect(cx-u*.05,fy+u*.02,u*.1,u*.28);
  c.fillStyle='#a3916c'; c.fillRect(cx+u*.02,fy+u*.02,u*.03,u*.28);
  for(const [k,col] of [[1,'rgba(240,120,45,.9)'],[.7,'#ffc96e'],[.38,'#fff6dc']]){
    c.fillStyle=col; c.beginPath(); c.moveTo(fx,fy-fs*1.6*k); c.quadraticCurveTo(fx+fs*.6*k,fy-fs*.3*k,fx,fy+fs*.15); c.quadraticCurveTo(fx-fs*.6*k,fy-fs*.3*k,fx,fy-fs*1.6*k); c.fill();}}
  /* the holding hand under the candle; the cupping fingers close round the flame as you hold */
  /* the fist round the candle's foot: knuckles toward you, lit along the top by the flame */
  const kL=cx-u*.21, kT=fy+u*.28, kW=u*.42, kH=u*.26, kr=u*.09;
  if(!P){
  c.fillStyle='#2e2019'; c.beginPath(); c.moveTo(kL+kr,kT); c.lineTo(kL+kW-kr,kT); c.quadraticCurveTo(kL+kW,kT,kL+kW,kT+kr);
  c.lineTo(kL+kW,kT+kH); c.lineTo(kL,kT+kH); c.lineTo(kL,kT+kr); c.quadraticCurveTo(kL,kT,kL+kr,kT); c.fill();
  c.fillStyle='rgba(237,150,70,.35)'; c.fillRect(kL+kr*.6,kT,kW-kr*1.2,Math.max(1,u*.025));
  c.strokeStyle='rgba(10,7,5,.8)'; c.lineWidth=Math.max(1,u*.014);
  for(let k=1;k<4;k++){const lx=kL+kW*k/4; c.beginPath(); c.moveTo(lx,kT+u*.03); c.lineTo(lx,kT+kH*.6); c.stroke();}
  if(C.cup>0){
    const tr=still?0:C.blind*C.blind*u*.03*Math.sin(tm*41), sh=(1-C.cup)*u*.5, cp=C.cup;
    for(const sd of [-1,1]){
      const bx=cx+sd*(u*.32+sh)+tr, by=fy+u*.32+sh*.5;
      c.fillStyle='#0d0a08'; c.beginPath(); c.moveTo(bx,by);
      c.bezierCurveTo(bx+sd*u*.06,fy-u*.05,bx-sd*u*.08,fy-u*.36,bx-sd*u*.3*cp,fy-u*.42*cp);
      c.bezierCurveTo(bx-sd*u*.2*cp,fy-u*.2,bx-sd*u*.16,fy+u*.1,bx-sd*u*.14,by+u*.04); c.closePath(); c.fill();
      c.strokeStyle='rgba(237,150,70,'+(.65*cp)+')'; c.lineWidth=Math.max(1,u*.02); c.beginPath();
      c.moveTo(bx-sd*u*.14,by); c.bezierCurveTo(bx-sd*u*.16,fy+u*.1,bx-sd*u*.2*cp,fy-u*.2,bx-sd*u*.3*cp,fy-u*.42*cp); c.stroke();
    }
  }
  }
  /* how long the hand can stay: a ring round the flame that empties as you hold, red near the end */
  if(C.blind>.01&&C.phase==='walk'){
    const left=1-C.blind, r0=u*.62;
    c.strokeStyle='rgba(228,221,204,.15)'; c.lineWidth=Math.max(2,u*.05); c.beginPath(); c.arc(cx,fy,r0,0,TAU); c.stroke();
    c.strokeStyle=C.blind>.7?'rgba(218,90,75,.9)':'rgba(228,221,204,.75)'; c.beginPath(); c.arc(cx,fy,r0,-Math.PI/2,-Math.PI/2+left*TAU); c.stroke();
  }
  /* held too long, the dark closes in from the edges; a stumble flashes */
  c.setTransform(1,0,0,1,0,0);
  if(C.blind>.3){c.globalAlpha=Math.min(.9,(C.blind-.3)*1.3); const vw=Math.max(w,h)*1.25; c.drawImage(sp.vig,cx-vw,fy-vw,vw*2,vw*2); c.globalAlpha=1;}
  if(C.flash>0){c.fillStyle='rgba(255,190,110,'+(.22*C.flash)+')'; c.fillRect(0,0,w,h);}
}
/* the Grimoire's picture of a descent: a sleeper with its eyes open, and the flame */
/* a descent's picture in the Grimoire from its own sheet, once Pixel is chosen: the thing you meet there, about an art pixel a pixel
   of the 72 px picture, inside the disc. put: a rect, its middle x and y and its scale in 72nds, mirrored or not */
function pixDescIcon(c,k,n){
  if(!dscPix(k))return false;
  const A=DSC_PX[k], a=A.at, f=n/72, put=(q,x,y,s,flip)=>{s=s||1; c.save(); c.translate(x*f,y*f); if(flip)c.scale(-1,1); c.drawImage(A.img,q[0],q[1],q[2],q[3],-q[2]*s*f/2,-q[3]*s*f/2,q[2]*s*f,q[3]*s*f); c.restore();};
  c.save(); c.beginPath(); c.arc(n/2,n/2,n*.48,0,TAU); c.clip(); c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high';
  if(k==='carry'){put(a.sl[0][6],24,40,.9); put(a.lantern[0],54,32,.8);}
  else if(k==='mirror'){put(a.plank[0],36,36,1.2); put(a.sconce[2],20,34,1,true); put(a.mirror[4],50,24,.9); put(a.lantern[0],51,52,.7);}
  else if(k==='binding'){put(a.gnasher[0],36,36,.95); pxRound(c,36*f,40*f,28*f,2*f,'rgba('+BIND_VIO+',.8)');}
  else if(k==='cast'){put(a.one[0],36,18,1.2); put(a.one[3],36,56,1.2); put(a.bell[0],36,26,.78); put(a.ring[1],36,58,.75);}
  else if(k==='smother'){put(a.niche[0],36,44,1); put(a.skull[0],36,47,1); put(a.flame[0],36,24,.9);}
  else if(k==='winch'){put(a.one[0],36,18,1.2); put(a.odd[1],36,56,1.2); put(a.arm[4],68,32,.8); put(a.pale[0],22,54,.8);}
  c.restore(); return true;
}
function descIcon(cv,k){
  const c=cv.getContext('2d'), n=cv.width;
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,n,n);
  c.fillStyle='#0c0f11'; c.beginPath(); c.arc(n/2,n/2,n*.48,0,TAU); c.fill();
  if(pixDescIcon(c,k,n))return;
  if(k==='mirror'){mirrorIcon(c,n); return;}
  if(k==='binding'){bindIcon(c,n); return;}
  if(k==='cast'){castIcon(c,n); return;}
  if(k==='smother'){smotherIcon(c,n); return;}
  if(k==='winch'){winchIcon(c,n); return;}
  c.setTransform(n*.78,0,0,n*.78,n*.42,n*.56); paintSleeper(c,0);
  c.setTransform(1,0,0,1,0,0);
  const S=n*.78, E=SLEEPER_EYES[0];
  for(const e of E){const ex=n*.42+e[0]*S, ey=n*.56+e[1]*S; c.fillStyle='rgba(242,134,74,.45)'; c.beginPath(); c.arc(ex,ey,n*.05,0,TAU); c.fill();
    c.fillStyle='#ecdeb4'; c.beginPath(); c.ellipse(ex,ey,n*.022,n*.018,0,0,TAU); c.fill();
    c.fillStyle='#0b0908'; c.beginPath(); c.arc(ex+n*.006,ey,n*.009,0,TAU); c.fill();}
  const fx=n*.8, fy=n*.36, fs=n*.07;
  for(const [kk,col] of [[1,'rgba(240,120,45,.9)'],[.6,'#ffd68a']]){c.fillStyle=col; c.beginPath(); c.moveTo(fx,fy-fs*1.6*kk); c.quadraticCurveTo(fx+fs*.6*kk,fy,fx,fy+fs*.3); c.quadraticCurveTo(fx-fs*.6*kk,fy,fx,fy-fs*1.6*kk); c.fill();}
  c.strokeStyle='#0d0a08'; c.lineWidth=n*.04; c.lineCap='round'; c.beginPath(); c.arc(fx,fy+fs*.2,fs*1.1,.15*Math.PI,.85*Math.PI); c.stroke();
}

