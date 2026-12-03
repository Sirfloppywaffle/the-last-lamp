/* the kits' marks on a pixel floor (pixel stair step 3), each on a grid of art pixels 32 to a square (the pilot's floor; the Cistern's
   is 64 since step 6c, the marks stay at 32) so it sits on the tiles as they do. Lines are stepped an art pixel at a time and drawn as
   squares: no paths, nothing made per frame */
const PXU=1/32;
/* a dashed line of art pixels, on pixels lit then off (off 0: solid), w art pixels wide */
function pixDash(c,ax,ay,bx,by,on,off,w){const n=Math.ceil(Math.hypot(bx-ax,by-ay)/PXU), p=on+off, s=w*PXU, h=(w-1)/2*PXU;
  for(let i=0;i<=n;i++){if(off&&i%p>=on)continue; const q=i/n; c.fillRect(Math.floor((ax+(bx-ax)*q)/PXU)*PXU-h,Math.floor((ay+(by-ay)*q)/PXU)*PXU-h,s,s);}}
/* a rope along a curve (through a control point), a pixel at a time, every third strand darker so it reads as twisted; heavy adds
   a dark pixel under it. Its alpha is the caller's (globalAlpha) */
function pixRope(c,ax,ay,mx,my,bx,by,heavy){const n=Math.ceil((Math.hypot(mx-ax,my-ay)+Math.hypot(bx-mx,by-my))/PXU); let lx=1e9, ly=1e9, j=0;
  for(let i=0;i<=n;i++){const q=i/n, a=1-q, x=Math.floor((a*a*ax+2*a*q*mx+q*q*bx)/PXU), y=Math.floor((a*a*ay+2*a*q*my+q*q*by)/PXU); if(x===lx&&y===ly)continue; lx=x; ly=y; j++;
    if(heavy){c.fillStyle='#2a1e12'; c.fillRect(x*PXU,(y+1)*PXU,PXU,PXU);}
    c.fillStyle=j%3?'#c9b896':'#8a7552'; c.fillRect(x*PXU,y*PXU,PXU,PXU);}}
/* a Signal Mirror's beam: built once into a layer of art pixels whenever a beam moves (a mirror turned between waves), then laid on each
   frame. The band fades along its length and is dithered at its edges, a hot core down the middle, a faint thread back to the lamp */
const BEAM={cv:null,k:[]};
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function beamLayer(){
  const B=F.beams, K=BEAM.k; let same=K.length===B.length*5+4&&K[0]===COLS&&K[1]===ROWS&&K[2]===F.lx&&K[3]===F.ly;
  for(let i=0;same&&i<B.length;i++){const b=B[i], o=4+i*5; same=K[o]===b.x0&&K[o+1]===b.y0&&K[o+2]===b.x1&&K[o+3]===b.y1&&K[o+4]===b.bounce;}
  if(same&&BEAM.cv)return BEAM.cv;
  K.length=0; K.push(COLS,ROWS,F.lx,F.ly); for(const b of B)K.push(b.x0,b.y0,b.x1,b.y1,b.bounce);
  const W=COLS*32, Hh=ROWS*32; if(!BEAM.cv)BEAM.cv=document.createElement('canvas'); const cv=BEAM.cv; cv.width=W; cv.height=Hh;
  const x=cv.getContext('2d'), d=x.createImageData(W,Hh), q=d.data;
  const put=(i,j,r,g,b,a)=>{const o=(j*W+i)*4; if(a*255>q[o+3]){q[o]=r; q[o+1]=g; q[o+2]=b; q[o+3]=Math.round(a*255);}};
  const seg=(ax,ay,bx,by,hw,fn)=>{const L=Math.hypot(bx-ax,by-ay)||1, ux=(bx-ax)/L, uy=(by-ay)/L;
    const i0=Math.max(0,Math.floor((Math.min(ax,bx)-hw)*32)), i1=Math.min(W-1,Math.ceil((Math.max(ax,bx)+hw)*32)), j0=Math.max(0,Math.floor((Math.min(ay,by)-hw)*32)), j1=Math.min(Hh-1,Math.ceil((Math.max(ay,by)+hw)*32));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=(i+.5)/32-ax, py=(j+.5)/32-ay, t=px*ux+py*uy; if(t<0||t>L)continue; const dd=Math.abs(px*uy-py*ux); if(dd>hw)continue; fn(i,j,t/L,dd);}};
  for(const b of B){
    /* a faint thread back to the lamp for a first beam; a bounced one is fainter all through, as it burns half as hard */
    if(!b.bounce)seg(F.lx,F.ly,b.x0,b.y0,.07,(i,j)=>put(i,j,255,214,140,.13));
    const k=b.bounce?.6:1;
    seg(b.x0,b.y0,b.x1,b.y1,.31,(i,j,t,dd)=>{const a=(.32*(1-t)+.04*t)*k, th=BAYER[(j&3)*4+(i&3)]/16;
      if(dd<.05)put(i,j,255,240,200,Math.min(1,a+.26*k)); else if(dd<.17)put(i,j,255,214,140,a); else if((dd-.17)/.14<1-th)put(i,j,255,190,110,a*.7);});
  }
  x.putImageData(d,0,0); return cv;
}
function pixBeams(c,tm){const cv=beamLayer(); c.save(); c.globalCompositeOperation='lighter'; c.imageSmoothingEnabled=false;
  c.globalAlpha=gfxLite||reduceMotion?1:.88+.12*Math.sin(tm*7+F.beams[0].x0); c.drawImage(cv,0,0,COLS,ROWS); c.restore();}
/* the threads a Signal Candle's light leaps along: dashed art pixels over the dark; a Fire Thread burns two pixels wide along the
   ground, a pixel here and there flaring as it burns (not in Lite, still under Reduce Motion) */
function pixThreads(c,tm){
  c.fillStyle='rgba(237,180,90,'+(.3+.08*(reduceMotion?0:Math.sin(tm*2.2)))+')';
  const Ls=F.links, Th=F.threads; for(let i=0;i<Ls.length;i++){const a=Ls[i][0], b=Ls[i][1]; pixDash(c,a.x,a.y-.25,b.x,b.y-.25,3,4,1);}
  if(!Th.length)return;
  c.fillStyle='rgba(255,120,40,'+(.45+.2*(reduceMotion?0:Math.sin(tm*6)))+')';
  for(let i=0;i<Th.length;i++){const a=Th[i][0], b=Th[i][1]; pixDash(c,a.x,a.y,b.x,b.y,1,0,2);}
  if(gfxLite)return;
  const sd=reduceMotion?0:Math.floor(tm*10); c.fillStyle='rgba(255,226,140,.8)';
  for(let m=0;m<Th.length;m++){const a=Th[m][0], b=Th[m][1], n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/PXU);
    for(let i=0;i<=n;i+=2){if(hash(i,sd,a.x+b.y)<.86)continue; const q=i/n; c.fillRect(Math.floor((a.x+(b.x-a.x)*q)/PXU)*PXU,Math.floor((a.y+(b.y-a.y)*q)/PXU-1)*PXU,PXU,PXU);}}
}
/* the Whaler's net as it is cast: the sheet thrown spinning, opening to its full width, then fading, as drawNet does */
function pixNet(c,f,p){const A=MARK_PX.net; if(!A.ready)return false;
  const throwP=Math.min(1,p/.28), open=1-Math.pow(1-throwP,3), fade=p<.6?1:1-(p-.6)/.4, R=f.r*(.35+.65*open), spin=(1-open)*2.2;
  const up=wardBig(A,A.u), w=A.img.width*A.u*R/NET_R, h=A.img.height*A.u*R/NET_R;
  c.save(); c.globalAlpha=fade; c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high'; c.translate(f.x,f.y-(1-open)*.5); c.rotate(spin);
  c.drawImage(A.big,0,0,A.img.width*up,A.img.height*up,-w/2,-h/2,w,h); c.restore(); return true;}
/* tangled in a net: three loops of rope round the creature, in art pixels, faded as it frees itself */
function pixTangle(c,x,y,R,al){const A=MARK_PX.tangle; if(!A.ready)return false; const s=R/A.r, up=wardBig(A,.015);
  c.save(); c.globalAlpha=al; c.imageSmoothingEnabled=true; c.drawImage(A.big,0,0,A.img.width*up,A.img.height*up,x-A.img.width/2*s,y-A.img.height/2*s,A.img.width*s,A.img.height*s); c.restore(); return true;}
/* a Kindled creature: three flames rising off it, squares of art pixels (a still flame under Reduce Motion) */
function pixKindle(c,x,yy,R,tm){
  for(let k=0;k<3;k++){const f=reduceMotion?k*.3:(tm*2.6+k*.37)%1, fx=x+(k-1)*R*.45, fy=yy-R*(.3+f*.9), sz=Math.max(1,Math.round(R*.4*(1-f*.6)/PXU))*PXU;
    c.fillStyle='rgba('+(k===1?'255,214,140':'255,130,50')+','+(.85*(1-f))+')'; c.fillRect(Math.round((fx-sz/2)/PXU)*PXU,Math.round((fy-sz/2)/PXU)*PXU,sz,sz);
    if(sz>PXU*2){c.fillStyle='rgba(255,240,200,'+(.8*(1-f))+')'; c.fillRect(Math.round(fx/PXU)*PXU,Math.round(fy/PXU)*PXU,PXU,PXU);}}
}
/* the Occultist's, the Galvanist's and the Bellringer's marks on a pixel floor (pixel stair step 4), by step 3's rule: squares of art
   pixels on a grid of q board units (PXU, the floor's own, unless a ward's WARD_U), a pixel at a time, nothing made per frame. Each
   takes its colour from the caller's fillStyle. A segment, dashed on/off pixels (off 0: solid), w pixels wide, the dash shifted by ph */
function pixSeg(c,ax,ay,bx,by,on,off,w,q,ph){q=q||PXU; const dx=bx-ax, dy=by-ay, n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/q)), p=on+off, o=ph||0, h=Math.floor((w-1)/2), xm=Math.abs(dx)>=Math.abs(dy);
  /* one step a pixel along the longer axis, w pixels across it, so a wide line lays each pixel once (they add up under 'lighter');
     a run of steps that stays on one row (or column) is one rect */
  let r0=0, r1=-1, rk=0;
  for(let i=0;i<=n;i++){const t=i/n, px=Math.floor((ax+dx*t)/q), py=Math.floor((ay+dy*t)/q), lit=!off||(i+o)%p<on, m=xm?px:py, k=xm?py:px;
    if(lit&&r1>=r0&&k===rk&&(m===r1+1||m===r1)){r1=m; continue;}
    if(r1>=r0){if(xm)c.fillRect(r0*q,(rk-h)*q,(r1-r0+1)*q,w*q); else c.fillRect((rk-h)*q,r0*q,w*q,(r1-r0+1)*q);}
    if(lit){r0=r1=m; rk=k;} else{r0=0; r1=-1;}}
  if(r1>=r0){if(xm)c.fillRect(r0*q,(rk-h)*q,(r1-r0+1)*q,w*q); else c.fillRect((rk-h)*q,r0*q,w*q,(r1-r0+1)*q);}}
/* an arc of an ellipse from a0 to a1, each pixel once, a run along a row as one rect; w rings of pixels, one inside the next */
function pixArc(c,x,y,rx,ry,a0,a1,on,off,w,q){q=q||PXU; const p=on+off;
  for(let k=0;k<w;k++){const d=(k-(w-1)/2)*q, Rx=rx+d, Ry=ry+d*(ry/(rx||1)); if(Rx<=0||Ry<=0)continue; const n=Math.ceil(Math.max(Rx,Ry)*Math.abs(a1-a0)/q*1.2)+1; let lx=1e9, ly=1e9, j=0, r0=0, r1=-1, ry0=0;
    for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n, px=Math.floor((x+Math.cos(a)*Rx)/q), py=Math.floor((y+Math.sin(a)*Ry)/q); if(px===lx&&py===ly)continue; lx=px; ly=py;
      if(off&&(j++)%p>=on)continue;
      if(r1>=r0&&py===ry0&&(px===r1+1||px===r0-1)){if(px>r1)r1=px; else r0=px; continue;}
      if(r1>=r0)c.fillRect(r0*q,ry0*q,(r1-r0+1)*q,q); r0=r1=px; ry0=py;}
    if(r1>=r0)c.fillRect(r0*q,ry0*q,(r1-r0+1)*q,q);}}
/* a curve through a control point, each pixel once (w copies, a pixel apart down the board) */
function pixQuad(c,ax,ay,mx,my,bx,by,w,q){q=q||PXU; const n=Math.ceil((Math.hypot(mx-ax,my-ay)+Math.hypot(bx-mx,by-my))/q*1.5)+1, h=Math.floor((w-1)/2);
  for(let k=0;k<w;k++){let lx=1e9, ly=1e9;
    for(let i=0;i<=n;i++){const t=i/n, a=1-t, px=Math.floor((a*a*ax+2*a*t*mx+t*t*bx)/q), py=Math.floor((a*a*ay+2*a*t*my+t*t*by)/q)+k-h; if(px===lx&&py===ly)continue; lx=px; ly=py; c.fillRect(px*q,py*q,q,q);}}}
/* a filled disc, a row of art pixels at a time */
function pixDisc(c,x,y,r,q){q=q||PXU; const R=Math.max(1,Math.round(r/q)), cx=Math.round(x/q), cy=Math.round(y/q);
  for(let j=-R;j<R;j++){const w=Math.round(Math.sqrt(R*R-(j+.5)*(j+.5))); if(w>0)c.fillRect((cx-w)*q,(cy+j)*q,2*w*q,q);}}
/* a filled triangle, a row of art pixels at a time (the Grounding Anchor's cage) */
function pixTri(c,ax,ay,bx,by,cx,cy){const q=PXU, y0=Math.floor(Math.min(ay,by,cy)/q), y1=Math.ceil(Math.max(ay,by,cy)/q);
  for(let j=y0;j<y1;j++){const yy=(j+.5)*q; let lo=1e9, hi=-1e9;
    for(let e=0;e<3;e++){const px=e?e<2?bx:cx:ax, py=e?e<2?by:cy:ay, qx=e?e<2?cx:ax:bx, qy=e?e<2?cy:ay:by; if((py<=yy)===(qy<=yy))continue; const xx=px+(qx-px)*(yy-py)/(qy-py); if(xx<lo)lo=xx; if(xx>hi)hi=xx;}
    if(hi>lo){const i0=Math.round(lo/q), i1=Math.round(hi/q); if(i1>i0)c.fillRect(i0*q,j*q,(i1-i0)*q,q);}}}
/* a crackling bolt, jagged as boltPath jags it (same seed, same shape), w pixels wide */
function pixBolt(c,x0,y0,x1,y1,seed,amp,w){const dx=x1-x0, dy=y1-y0, L=Math.hypot(dx,dy)||1, nx=-dy/L, ny=dx/L, n=Math.max(4,Math.round(L*5)); let px=x0, py=y0;
  for(let i=1;i<=n;i++){const u=i/n, o=i<n?(hash(seed,i,7)-.5)*amp*Math.sin(u*Math.PI)*2:0, qx=x0+dx*u+nx*o, qy=y0+dy*u+ny*o; pixSeg(c,px,py,qx,qy,1,0,w); px=qx; py=qy;}}
/* a bolt with its cold glow (three pixels wide, not in Lite) under a one-pixel core */
function pixBolt2(c,x0,y0,x1,y1,seed,amp,glow,core){if(!gfxLite){c.fillStyle=glow; pixBolt(c,x0,y0,x1,y1,seed,amp,3);} c.fillStyle=core; pixBolt(c,x0,y0,x1,y1,seed,amp,1);}
/* the Occultist's dead: one, two or three bones where something fell (turned by where it lies), the pallor a Corpse Candle can draw on,
   and Borrowed Flesh's violet ring round a body that remembers what it was */
function pixBodies(tm){const B=WARD_PX['occ:bones']; if(!B.ready)return false; wardBig(B); const u=WARD_U;
  for(const b of F.bodies.values()){
    const n=Math.min(3,b.n), h=hash(b.x,b.y,11), bx=Math.round(b.x/u)*u, by=Math.round(b.y/u)*u;
    g.fillStyle='rgba(170,200,160,'+(.06+.04*(reduceMotion?0:Math.sin(tm*2+h*6)))+')'; pixDisc(g,b.x,b.y,.42);
    if(h>.5){g.save(); g.translate(2*bx,0); g.scale(-1,1); wardPut(g,B,n-1,bx,by); g.restore();} else wardPut(g,B,n-1,bx,by);
    if(b.typed){g.fillStyle='rgba(169,124,226,'+(.45+.2*(reduceMotion?0:Math.sin(tm*3+h*6)))+')'; pixArc(g,b.x,b.y,.36,.36,0,TAU2,2,2,1);}
  }
  return true;}
/* the Galvanist's grid, as drawGrid draws it: planted rods fading as they fall, the Grounding Anchor's spike and its cage over the floor,
   copper wires sagging between the tops of the masts, current crawling the charged ones, a glow creeping back along one recharging,
   a pale line on the ground where a wire bites; a wire snapped by a Behemoth hangs in two dead ends */
const NTOP=[0,0];
function nodeTop(n){NTOP[0]=n.x+(n.rod?.05:0); NTOP[1]=n.y-(n.rod?.34:n.anchor?.72:n.horror?.42:.68);}
function pixGrid(tm){
  const R=WARD_PX['galv:rod'], AN=WARD_PX['galv:anchor']; if(!R.ready||!AN.ready)return false;
  const tick=reduceMotion?0:Math.floor(tm*16), u=WARD_U; wardBig(R); wardBig(AN);
  for(const r of F.rods){g.globalAlpha=Math.min(1,r.t/1.2); wardPut(g,R,0,Math.round(r.x/u)*u,Math.round(r.y/u)*u);
    g.globalCompositeOperation='lighter'; g.fillStyle='rgba(170,215,255,'+(.5+.4*hash(tick,r.id,1))+')'; g.fillRect(Math.round((r.x+.05)/u-1)*u,Math.round((r.y-.34)/u-1)*u,2*u,2*u); g.globalCompositeOperation='source-over';}
  g.globalAlpha=1;
  if(F.anchor&&F.grid){const an=F.anchor, fade=Math.min(1,an.t/1.2), pul=reduceMotion?.5:.5+.5*Math.sin(tm*5), ph=reduceMotion?0:Math.floor(tm*.6/PXU);
    g.globalCompositeOperation='lighter';
    for(const T3 of F.grid.tris){const A=T3[0], B=T3[1], C=T3[2]; g.fillStyle='rgba(150,200,255,'+((.07+.05*pul)*fade)+')'; pixTri(g,A.x,A.y,B.x,B.y,C.x,C.y);
      g.fillStyle='rgba(170,215,255,'+(.25*fade)+')'; pixSeg(g,A.x,A.y,B.x,B.y,3,3,1,PXU,ph); pixSeg(g,B.x,B.y,C.x,C.y,3,3,1,PXU,ph); pixSeg(g,C.x,C.y,A.x,A.y,3,3,1,PXU,ph);}
    g.globalCompositeOperation='source-over'; g.globalAlpha=fade;
    g.fillStyle='rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(an.x,an.y+.05,.24,.1,0,0,TAU); g.fill();
    wardPut(g,AN,0,Math.round(an.x/u)*u,Math.round(an.y/u)*u);
    g.globalCompositeOperation='lighter'; g.fillStyle='rgba(190,225,255,'+(.5+.4*pul)+')'; g.fillRect(Math.round(an.x/u-1)*u,Math.round((an.y-.72)/u-1)*u,2*u,2*u);
    g.fillStyle='rgba(170,215,255,.7)'; pixArc(g,an.x,an.y+.02,.3,.12,-Math.PI/2,-Math.PI/2+TAU*an.t/an.max,1,0,1);
    g.globalCompositeOperation='source-over'; g.globalAlpha=1;}
  if(F.grid)for(const e of F.grid.edges){
    nodeTop(e.a); const ax=NTOP[0], ay=NTOP[1]; nodeTop(e.b); const bx=NTOP[0], by=NTOP[1], cd=F.wireCd.get(e.key)||0;
    /* the Anchor's wires are a cage, not a weapon: steady cold lines, their dashes marching, no crackle */
    if(e.anchor){g.globalCompositeOperation='lighter'; if(!gfxLite){g.fillStyle='rgba(120,175,255,.25)'; pixSeg(g,ax,ay,bx,by,1,0,3);}
      g.fillStyle='rgba(215,235,255,.75)'; pixSeg(g,ax,ay,bx,by,4,3,1,PXU,reduceMotion?0:Math.floor(tm*1.2/PXU)); g.globalCompositeOperation='source-over'; continue;}
    if(F.wireBroken.has(e.key)){g.fillStyle='rgba(150,96,52,.8)';
      for(let s=0;s<2;s++){const px=s?bx:ax, py=s?by:ay, qx=s?ax:bx, qy=s?ay:by, mx=px+(qx-px)*.4, my=py+(qy-py)*.4; pixQuad(g,px,py,(px+mx)/2,(py+my)/2+.25,mx,my+.35,1);
        if(hash(tick,e.a.id,px)>.75){g.fillStyle='rgba(220,235,255,.9)'; g.fillRect(Math.floor(mx/PXU)*PXU,Math.floor((my+.35)/PXU)*PXU,PXU,PXU); g.fillStyle='rgba(150,96,52,.8)';}}
      continue;}
    const mx=(ax+bx)/2, my=(ay+by)/2+.12;
    g.fillStyle=e.live?'rgba(196,124,62,.85)':'rgba(110,80,56,.7)'; pixQuad(g,ax,ay,mx,my,bx,by,1);
    if(!e.live)continue;
    g.globalCompositeOperation='lighter';
    if(cd>0){const k=1-cd/(e.recharge||1); g.fillStyle='rgba(120,170,255,'+(.08+.2*k)+')'; pixQuad(g,ax,ay,mx,my,bx,by,3);}
    else{pixBolt2(g,ax,ay,bx,by,tick+e.a.id*13+e.b.id,.09,'rgba(110,165,255,.22)','rgba(225,240,255,.85)');
      g.fillStyle='rgba(140,190,255,'+(.12+.06*(reduceMotion?0:Math.sin(tm*9+e.a.id)))+')'; pixSeg(g,e.a.x,e.a.y,e.b.x,e.b.y,1,0,2);}
    g.globalCompositeOperation='source-over';
  }
  return true;
}
/* a caught specimen in a cage of current: three bars of lightning round the core (the core's light stays a glow), the time left in a
   ring of pixels, violet dashes while it still waits for the Anchor */
function pixCage(so,tm){
  const k=so.big?1.5:1, x=so.x, y=so.y-.15, R=.42*k, a=so.t<1.5?(.45+.55*Math.abs(Math.sin(tm*10))):1, sd=reduceMotion?0:Math.floor(tm*20), rot=reduceMotion?0:tm*1.3;
  const ready=!so.core||(F.anchor&&inCage(so.x,so.y));
  g.save(); g.globalCompositeOperation='lighter';
  const hg=g.createRadialGradient(x,y,0,x,y,R*1.6); hg.addColorStop(0,'rgba(190,225,255,'+(.5*a)+')'); hg.addColorStop(1,'rgba(90,140,255,0)'); g.fillStyle=hg; g.beginPath(); g.arc(x,y,R*1.6,0,TAU); g.fill();
  for(let i=0;i<3;i++){const a0=i/3*TAU+rot; pixBolt2(g,x+Math.cos(a0)*R,y+Math.sin(a0)*R*.8,x+Math.cos(a0+TAU/3)*R,y+Math.sin(a0+TAU/3)*R*.8,sd+i*17,.12,'rgba(110,165,255,'+(.3*a)+')','rgba(230,242,255,'+(.9*a)+')');}
  const cg=g.createRadialGradient(x,y,0,x,y,.14*k); cg.addColorStop(0,'#ffffff'); cg.addColorStop(.5,ready?'rgba(190,225,255,.95)':'rgba(170,150,220,.85)'); cg.addColorStop(1,'rgba(120,170,255,0)');
  g.fillStyle=cg; g.beginPath(); g.arc(x,y,.14*k*(1+(reduceMotion?0:.08*Math.sin(tm*17))),0,TAU); g.fill();
  g.fillStyle='rgba(215,235,255,'+(.85*a)+')'; pixArc(g,x,y,R*1.15,R*1.15,-Math.PI/2,-Math.PI/2+TAU*so.t/so.max,1,0,1);
  g.restore();
  if(!ready){g.fillStyle='rgba(169,124,226,'+(.6*a)+')'; pixArc(g,x,y,R*1.35,R*1.35,0,TAU,3,3,1);}
}
/* a Bell Wire on its own ward grid: two iron stakes, the rope sagging between them, five little bells that sway, and jangle hard and
   brighten when it rings, its ring spreading; cut, two dead ends hang. Its halo stays a glow */
const BELL_ROWS=[2,3,4,6];
function pixBellWire(c,t,tm){
  const x=t.x, y=t.y, u=WARD_U; if(t.wireAng===undefined)t.wireAng=pathAngleAt(x,y)+Math.PI/2;
  const a=t.wireAng, ux=Math.cos(a), uy=Math.sin(a), L=.42, rg=t.ring>0?Math.min(1,t.ring*1.8):0, ax=x-ux*L, ay=y-uy*L, bx=x+ux*L, by=y+uy*L, my=y+.07;
  c.save(); c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x,y+.08,.4,.14,a,0,TAU2); c.fill();
  c.globalCompositeOperation='lighter'; const hg=c.createRadialGradient(x,y-.1,0,x,y-.1,.55); hg.addColorStop(0,'rgba(201,154,88,'+(.1+.3*rg)+')'); hg.addColorStop(1,'rgba(201,154,88,0)'); c.fillStyle=hg; c.beginPath(); c.arc(x,y-.1,.55,0,TAU2); c.fill(); c.globalCompositeOperation='source-over';
  for(let s=0;s<2;s++){const sx=Math.round((s?bx:ax)/u)*u, sy=Math.round((s?by:ay)/u)*u; c.fillStyle='#2a2420'; c.fillRect(sx-u,sy-9*u,2*u,10*u); c.fillStyle='#6a5a48'; c.fillRect(sx-2*u,sy-10*u,4*u,u);}
  c.fillStyle=rg?'rgba(232,220,190,.95)':'#b8a47e';
  if(t.cut){pixQuad(c,ax,ay-.17,ax+ux*.05,ay+.02,ax+ux*.12,ay+.06,1,u); pixQuad(c,bx,by-.17,bx-ux*.05,by+.02,bx-ux*.12,by+.06,1,u);}
  else{pixQuad(c,ax,ay-.17,x,my-.17,bx,by-.17,1,u);
    for(let i=1;i<=5;i++){const q=i/6, v=1-q, px=Math.round((v*v*ax+2*q*v*x+q*q*bx)/u), py=Math.round((v*v*(ay-.17)+2*q*v*(my-.17)+q*q*(by-.17))/u);
      const j=rg&&!reduceMotion?Math.round(Math.sin((tm||0)*40+i*2)*2*rg):reduceMotion?0:Math.round(Math.sin((tm||0)*1.5+i)*.6);
      for(let r=0;r<4;r++){const w=BELL_ROWS[r], x0=px-Math.floor(w/2)+(r>1?j:0); c.fillStyle=r===3?'#3a2412':rg?'#f0d08a':'#c99a58'; c.fillRect(x0*u,(py+r)*u,w*u,u);
        if(r&&r<3){c.fillStyle=rg?'#fff0c0':'#e0b878'; c.fillRect(x0*u,(py+r)*u,u,u);}}}}
  if(rg){c.globalCompositeOperation='lighter'; c.fillStyle='rgba(214,228,236,'+(.5*rg)+')'; for(let k=0;k<2;k++){const R=.25+k*.14+(1-rg)*.2; pixArc(c,x,y-.12,R,R,-Math.PI*.9,-Math.PI*.1,1,0,1,u);}}
  c.restore(); return true;
}
/* the Bellringer's hearing, in art pixels: the path's stone edges in the dark, flaring where a toll passes */
function pixPathEcho(tm){
  for(const E of pathEdges()){const x0=E[0], y0=E[1], x1=E[2], y1=E[3], mx=(x0+x1)/2, my=(y0+y1)/2;
    let a=litAt(mx,my)?0:.24;
    for(const R of F.tolls){const d=Math.abs(dst(mx,my,R.x,R.y)-R.r); if(d<.8)a+=.55*(1-d/.8)*Math.pow(1-R.r/R.max,.5);}
    if(a<=.01)continue;
    g.fillStyle='rgba(196,214,224,'+Math.min(.8,a)+')';
    if(x0===x1)g.fillRect(x0,y0+.04,PXU,y1-y0-.08); else g.fillRect(x0+.04,y0,x1-x0-.08,PXU);}
}
/* her forks' hums: the circle she can build in, the thread of sound back to the lamp, and while a fork is placed, every reach */
function pixHums(tm){
  const net=F.forkNet||new Set(), build=F.phase==='build', placing=sel&&sel.kind==='ward'&&sel.type==='fork', turn=reduceMotion?0:tm*.15;
  for(const h of F.hums||[]){const pul=reduceMotion?0:Math.sin(tm*2+h.x)*.04;
    g.fillStyle='rgba(196,214,224,'+(build?.035:.015)+')'; pixDisc(g,h.x,h.y,h.r);
    g.fillStyle='rgba(196,214,224,'+((build?.32:.14)+pul)+')'; pixArc(g,h.x,h.y,h.r,h.r,turn,turn+TAU,3,4,1);}
  for(const t of net){let best=null, bd=dst(t.x,t.y,F.lx,F.ly)<=FORK_LAMP+.01?dst(t.x,t.y,F.lx,F.ly):1e9, bx=F.lx, by=F.ly; if(bd<1e9)best=true;
    for(const o of net){if(o===t)continue; const d=dst(t.x,t.y,o.x,o.y); if(d<bd&&d<=wstat(o).reach+.01&&dst(o.x,o.y,F.lx,F.ly)<dst(t.x,t.y,F.lx,F.ly)){bd=d; best=true; bx=o.x; by=o.y;}}
    if(!best)continue; g.fillStyle='rgba(196,214,224,'+(build?.35:.16)+')'; pixSeg(g,bx,by,t.x,t.y,1,3,1);}
  if(placing){g.fillStyle='rgba(237,180,90,.45)'; pixArc(g,F.lx,F.ly,FORK_LAMP,FORK_LAMP,0,TAU,4,3,1); for(const t of net){const r=wstat(t).reach; pixArc(g,t.x,t.y,r,r,0,TAU,4,3,1);}}
}
/* footsteps in the dark: a red ripple of pixels where something heavy treads, unseen */
function pixSteps(){for(const st of F.steps){const p=st.t/st.dur, r=st.r*(.3+p); g.fillStyle='rgba(218,90,75,'+(.6*(1-p))+')'; pixArc(g,st.x,st.y+.08,r,r*.6,0,TAU,1,0,1);}}
/* the rings of a toll sweeping out over the dark: a bright front, a wider fainter wake, the veil's dashes; inside the board only */
function pixTolls(tm){
  g.save(); g.globalCompositeOperation='lighter'; g.beginPath(); g.rect(0,0,COLS,ROWS); g.clip();
  for(const R of F.tolls){
    const f=R.r/R.max, a=Math.pow(1-f,.6)*(R.big?1:.85)*(R.echo?.5:1), w=R.big?3:R.echo?1:2, r=Math.max(.01,R.r);
    g.fillStyle=(R.gold?'rgba(255,214,140,':'rgba(214,228,236,')+(.75*a)+')'; pixArc(g,R.x,R.y,r,r,0,TAU,1,0,R.gold?w+1:w);
    /* the wake behind the front is a soft light, and stays one: a stroke, as drawTolls lays it */
    if(R.r>.3){g.strokeStyle='rgba(170,195,215,'+(.25*a)+')'; g.lineWidth=(R.big?.1:R.echo?.035:.05)*3; g.beginPath(); g.arc(R.x,R.y,R.r-.22,0,TAU); g.stroke();}
    if(R.veil&&R.r>.5){g.fillStyle='rgba(214,228,236,'+(.3*a)+')'; pixArc(g,R.x,R.y,R.r-.45,R.r-.45,0,TAU,2,3,1);}
  }
  g.restore();
}
/* Resonance's cracks across a creature: pale jagged lines of pixels, hot gold as it nears its shatter */
function pixCracks(tm,seen){
  g.save(); g.globalCompositeOperation='lighter';
  for(const e of seen){if(!(e.cracks>0))continue;
    const n=e.cracks, hot=n/crackNeed(e), r=e.def.r*foeScale(e), yy=e.y+(e.def.fly?Math.sin((tm+e.wob)*2.2)*.06-.14:0);
    g.fillStyle='rgba('+(hot>.6?'255,226,170':'214,228,236')+','+(.45+.45*hot)+')';
    for(let i=0;i<Math.min(n*2,8);i++){const a=hash(e.id,i,3)*TAU, len=r*(.55+hash(i,e.id,5)*.5); let px=e.x+Math.cos(a)*r*.1, py=yy+Math.sin(a)*r*.1;
      for(let j=1;j<=3;j++){const q=j/3, aa=a+(hash(i,j,e.id)-.5)*.7, qx=e.x+Math.cos(aa)*len*q, qy=yy+Math.sin(aa)*len*q*.9; pixSeg(g,px,py,qx,qy,1,0,1); px=qx; py=qy;}}}
  g.restore();
}
/* a Tocsin shell arcing over the floor: a ball of iron pixels, its fuse's light still a light, the mark where it will land in dashes */
function pixShells(tm){
  for(const sh of F.shots){if(sh.k!=='tocsin')continue;
    const p=clamp(sh.t/sh.dur,0,1), gx=sh.sx+(sh.tx-sh.sx)*p, gy=sh.sy+(sh.ty-sh.sy)*p, y=gy-Math.sin(p*Math.PI)*(1.2+dst(sh.sx,sh.sy,sh.tx,sh.ty)*.12);
    g.fillStyle='rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(gx,gy+.05,.08,.03,0,0,TAU); g.fill();
    g.fillStyle='#2a2826'; pixDisc(g,gx,y,.075); g.fillStyle='#4a4644'; g.fillRect(Math.round(gx/PXU-1)*PXU,Math.round(y/PXU-2)*PXU,PXU,PXU);
    g.save(); g.globalCompositeOperation='lighter'; const fg=g.createRadialGradient(gx,y-.08,0,gx,y-.08,.16); fg.addColorStop(0,'rgba(255,230,170,.9)'); fg.addColorStop(1,'rgba(255,140,50,0)');
    g.fillStyle=fg; g.beginPath(); g.arc(gx,y-.08,.16,0,TAU); g.fill(); g.restore();
    const r=sh.r*(1.1-p*.3); g.fillStyle='rgba(255,214,140,'+(.25+.4*p)+')'; pixArc(g,sh.tx,sh.ty,r,r,0,TAU,2,2,1);}
}
/* the lamp's beat: a ring of pixels closing on the lamp, thicker in the window for a Perfect Toll */
function pixBeat(tm){
  const ls=lstat(), until=ls.peal-(F.pealT||0); if(until>1.2)return;
  const f=until/1.2, r=.45+f*1.4, a=(1-f)*.7, on=until<=PERFECT_WIN;
  g.fillStyle=on?'rgba(255,214,140,'+Math.max(a,.75)+')':'rgba(226,196,140,'+a+')'; pixArc(g,F.lx,F.ly-.15,r,r,0,TAU,1,0,on?2:1);
}
/* the Galvanist's lightning in effects (a coil's or a wire's arc, Overload's surge, the lamp's Static Burst, a pylon frying), in pixels */
function pixArcFx(f,p){const P=f.pts, sd=Math.floor(F.time*40)+f.seed, gl='rgba(120,150,255,'+(.35*(1-p))+')', co='rgba(235,240,255,'+(1-p)+')';
  g.save(); g.globalCompositeOperation='lighter';
  for(let i=0;i<P.length-1;i++){if(f.big&&!gfxLite){g.fillStyle=gl; pixBolt(g,P[i][0],P[i][1],P[i+1][0],P[i+1][1],sd+i,.15,5);} pixBolt2(g,P[i][0],P[i][1],P[i+1][0],P[i+1][1],sd+i,.15,gl,co);}
  g.restore();}
function pixSurge(f,p){g.save(); g.globalCompositeOperation='lighter';
  if(p<.25){g.fillStyle='rgba(150,190,255,'+(.22*(1-p/.25))+')'; g.fillRect(0,0,COLS,ROWS);}
  const sd=Math.floor(F.time*30)+f.seed, gl='rgba(110,165,255,'+(.3*(1-p))+')', co='rgba(240,248,255,'+(1-p)+')';
  for(const S of f.segs)for(let k=0;k<3;k++)pixBolt2(g,S[0],S[1],S[2],S[3],sd+k*31+S[0]*7,.22,gl,co);
  g.restore();}
function pixStatic(f,p){g.save(); g.globalCompositeOperation='lighter';
  const rr=f.r*Math.min(1,p*1.6), sd=Math.floor(F.time*30)+f.seed;
  for(let pass=gfxLite?1:0;pass<2;pass++){g.fillStyle=pass?'rgba(235,245,255,'+(1-p)+')':'rgba(110,165,255,'+(.35*(1-p))+')'; let lx=0, ly=0;
    for(let i=0;i<=40;i++){const a=i/40*TAU, o=(hash(sd,i,3)-.5)*.25, x=f.x+Math.cos(a)*(rr+o), y=f.y+Math.sin(a)*(rr+o)*.85; if(i)pixSeg(g,lx,ly,x,y,1,0,pass?1:3); lx=x; ly=y;}}
  for(let k=0;k<6;k++){const a=k/6*TAU+f.seed; pixBolt2(g,f.x,f.y-.2,f.x+Math.cos(a)*rr,f.y+Math.sin(a)*rr*.85,sd+k,.2,'rgba(110,165,255,'+(.25*(1-p))+')','rgba(235,245,255,'+(.8*(1-p))+')');}
  g.restore();}
function pixFry(f,p){g.save(); g.globalCompositeOperation='lighter';
  for(let k=0;k<14;k++){const a=hash(k,f.x,f.y)*TAU, d=(.2+hash(f.y,k,f.x)*.7)*Math.min(1,p*2.5); g.fillStyle='rgba(255,'+(200+Math.floor(55*hash(k,1,f.x)))+',150,'+(1-p)+')';
    pixSeg(g,f.x+Math.cos(a)*d*.6,f.y+Math.sin(a)*d*.6+p*p*.4,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d+p*p*.5,1,0,1);}
  g.globalCompositeOperation='source-over';
  for(let k=0;k<4;k++){const u=Math.max(0,p-k*.1); g.fillStyle='rgba(60,58,56,'+(.35*(1-u))+')'; pixDisc(g,f.x+(hash(k,f.x,2)-.5)*.3,f.y-u*1.1,.12+u*.25);}
  g.restore();}
