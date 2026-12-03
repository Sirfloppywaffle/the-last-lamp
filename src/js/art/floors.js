/* ================= the floors: painted once per floor, lit by the lamp =================
   Raised flagstones with lamp-facing bevels, sunken trench paths with walls and wet cobbles,
   props that throw shadows away from the light, and a few things that glow in the dark. */
const THEMES=[
  {stone:[64,72,74],mortar:[12,16,17],path:[30,37,38],wet:.85,acc:[96,150,160],fog:[110,150,160],deco:'cistern'},
  {stone:[78,68,56],mortar:[17,14,11],path:[42,35,28],wet:.15,acc:[226,212,182],fog:[160,140,110],deco:'ossuary'},
  {stone:[52,62,76],mortar:[10,13,18],path:[26,34,44],wet:1,acc:[90,140,180],fog:[90,130,175],deco:'nave'},
  {stone:[80,48,48],mortar:[22,7,9],path:[56,22,24],wet:.9,acc:[180,50,52],fog:[150,50,50],deco:'throat'},
  {stone:[44,36,60],mortar:[9,6,15],path:[26,19,38],wet:.6,acc:[180,100,255],fog:[120,80,190],deco:'heart'}
];
function paintBoard(c,o){
  const {cols,rows,s}=o, TH=THEMES[o.theme]||THEMES[0], P=o.path;
  const isP=(x,y)=>P.has(x+','+y);
  const inB=(x,y)=>x>=0&&y>=0&&x<cols&&y<rows;
  const H=(x,y,k)=>{const q=o.canon?o.canon(x,y):[x,y]; return srand(q[0]*31.7+q[1]*17.3+k*7.13,o.seed);};
  const lx=o.lamp[0], ly=o.lamp[1];
  c.setTransform(s,0,0,s,0,0);
  c.fillStyle=rgba(TH.mortar); c.fillRect(0,0,cols,rows);
  /* ---- flagstones ---- */
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    if(isP(x,y))continue;
    const h=H(x,y,1), h2=H(x,y,2);
    const iL=.02+H(x,y,91)*.045, iR=.02+H(x,y,92)*.045, iT=.02+H(x,y,93)*.045, iB=.02+H(x,y,94)*.04;
    const x0=x+iL, y0=y+iT, w=1-iL-iR, ht=1-iT-iB-.075;
    const base=lit(TH.stone,(h-.5)*.4-.18);
    const dx=lx-(x+.5), dy=ly-(y+.5), d=Math.hypot(dx,dy)||1, ux=dx/d, uy=dy/d, near=Math.max(0,1-d/7.5);
    const g=c.createLinearGradient(x0,y0,x0+w*.3,y0+ht);
    g.addColorStop(0,rgba(lit(base,.04+near*.1))); g.addColorStop(1,rgba(lit(base,-.22+near*.04)));
    c.fillStyle=g; c.fillRect(x0,y0,w,ht);
    /* grime pooled on the slab */
    for(let k=0;k<3;k++){const gx=x0+H(x,y,95+k)*w, gy=y0+H(x,y,98+k)*ht, gr=.18+H(x,y,101+k)*.25;
      const gg=c.createRadialGradient(gx,gy,0,gx,gy,gr); gg.addColorStop(0,'rgba(0,0,0,'+(.12+H(x,y,104+k)*.18)+')'); gg.addColorStop(1,'rgba(0,0,0,0)');
      c.save(); c.beginPath(); c.rect(x0,y0,w,ht); c.clip(); c.fillStyle=gg; c.fillRect(gx-gr,gy-gr,gr*2,gr*2); c.restore();}
    c.fillStyle=rgba(lit(base,-.62)); c.fillRect(x0,y0+ht,w,.075);
    c.fillStyle=rgba(lit(base,-.38)); c.fillRect(x0,y0+ht,w,.012);
    c.fillStyle=rgba(lit(base,.38),.12+.4*Math.max(0,-uy)*near); c.fillRect(x0,y0,w,.02);
    c.fillStyle=rgba(lit(base,.34),.08+.4*Math.max(0,-ux)*near); c.fillRect(x0,y0,.018,ht);
    c.fillStyle='rgba(0,0,0,'+(.2+.3*Math.max(0,ux)*near)+')'; c.fillRect(x0+w-.022,y0,.022,ht);
    /* chipped corners */
    c.fillStyle=rgba(TH.mortar);
    if(H(x,y,96)<.3){c.beginPath(); c.moveTo(x0,y0); c.lineTo(x0+.12,y0); c.lineTo(x0,y0+.09); c.closePath(); c.fill();}
    if(H(x,y,97)<.25){c.beginPath(); c.moveTo(x0+w,y0+ht); c.lineTo(x0+w-.1,y0+ht); c.lineTo(x0+w,y0+ht-.1); c.closePath(); c.fill();}
    /* grain */
    for(let k=0;k<16;k++){const a=H(x,y,10+k), b=H(x,y,40+k); c.fillStyle=k%3?'rgba(0,0,0,.16)':'rgba(255,245,230,.05)'; c.fillRect(x0+a*w,y0+b*ht,.02+a*.02,.02);}
    if(h2>.72){/* a crack */
      c.strokeStyle='rgba(0,0,0,.55)'; c.lineWidth=.022; c.beginPath();
      let px=x0+H(x,y,5)*w, py=y0; c.moveTo(px,py);
      for(let k=1;k<=4;k++){px+=(H(x,y,5+k)-.5)*.3; py+=ht/4; c.lineTo(Math.min(x0+w,Math.max(x0,px)),py);} c.stroke();
      c.strokeStyle=rgba(lit(base,.3),.25); c.lineWidth=.01; c.stroke();
    }
    if(h2<.22){for(let k=0;k<9;k++){c.fillStyle=rgba(lit(TH.acc,-.35),.12+H(x,y,110+k)*.14); c.beginPath(); c.arc(x0+H(x,y,120+k)*w,y0+ht-H(x,y,130+k)*.12,.02+H(x,y,140+k)*.035,0,TAU2); c.fill();}}
  }
  /* ---- the sunken trench the creatures walk ---- */
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    if(!isP(x,y))continue;
    c.fillStyle=rgba(TH.path); c.fillRect(x,y,1,1);
    for(let k=0;k<8;k++){
      const cx=x+.12+H(x,y,20+k)*.76, cy=y+.12+H(x,y,30+k)*.76, r=.08+H(x,y,50+k)*.07, b=lit(TH.path,(H(x,y,60+k)-.4)*.5);
      const g=c.createRadialGradient(cx-r*.35,cy-r*.4,r*.1,cx,cy,r);
      g.addColorStop(0,rgba(lit(b,.35))); g.addColorStop(.7,rgba(b)); g.addColorStop(1,rgba(lit(b,-.5)));
      c.fillStyle=g; c.beginPath(); c.ellipse(cx,cy,r,r*.8,H(x,y,70+k)*3,0,TAU2); c.fill();
    }
    if(H(x,y,3)<TH.wet*.6){
      const px=x+.2+H(x,y,4)*.6, py=y+.25+H(x,y,6)*.5;
      c.fillStyle=rgba(lit(TH.path,-.5),.8); c.beginPath(); c.ellipse(px,py,.22,.12,0,0,TAU2); c.fill();
      c.fillStyle=rgba(lit(TH.acc,.4),.16*TH.wet); c.beginPath(); c.ellipse(px-.05,py-.03,.14,.025,0,0,TAU2); c.fill();
    }
    /* claw scratches toward the light */
    if(H(x,y,8)>.6){const a=Math.atan2(ly-(y+.5),lx-(x+.5)); c.strokeStyle='rgba(0,0,0,.35)'; c.lineWidth=.015;
      for(let k=0;k<3;k++){const ox=x+.5+Math.cos(a+1.57)*(k-1)*.07, oy=y+.5+Math.sin(a+1.57)*(k-1)*.07; c.beginPath(); c.moveTo(ox-Math.cos(a)*.2,oy-Math.sin(a)*.2); c.lineTo(ox+Math.cos(a)*.2,oy+Math.sin(a)*.2); c.stroke();}}
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    if(!isP(x,y))continue;
    if(!isP(x,y-1)){/* the far wall of the trench, seen face-on */
      const g=c.createLinearGradient(0,y,0,y+.3);
      g.addColorStop(0,rgba(lit(TH.stone,-.05))); g.addColorStop(.6,rgba(lit(TH.stone,-.5))); g.addColorStop(1,rgba(lit(TH.stone,-.85)));
      c.fillStyle=g; c.fillRect(x,y,1,.3);
      c.fillStyle='rgba(0,0,0,.45)'; c.fillRect(x,y+.14,1,.012);
      const off=H(x,y,9)*.3; for(let k=0;k<3;k++){c.fillRect(x+off+k*.36,y,.012,.14);} for(let k=0;k<3;k++){c.fillRect(x+off+.18+k*.36,y+.15,.012,.14);}
      c.fillStyle=rgba(lit(TH.stone,.35),.35); c.fillRect(x,y,1,.018);
      c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(x,y+.3,1,.05);
    }
    if(!isP(x-1,y)){const g=c.createLinearGradient(x,0,x+.18,0); g.addColorStop(0,'rgba(0,0,0,.6)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(x,y,.18,1);}
    if(!isP(x+1,y)){const g=c.createLinearGradient(x+1,0,x+.84,0); g.addColorStop(0,'rgba(0,0,0,.5)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(x+.84,y,.16,1);}
    if(!isP(x,y+1)){c.fillStyle='rgba(0,0,0,.5)'; c.fillRect(x,y+.965,1,.035); c.fillStyle=rgba(lit(TH.stone,.2),.25); c.fillRect(x,y+.955,1,.01);}
  }
  /* ---- props that belong to each floor ---- */
  const shadowOf=(x,y,r,k)=>{const dx=x-lx, dy=y-ly, d=Math.hypot(dx,dy)||1; c.save(); c.translate(x+dx/d*r*.6,y+dy/d*r*.45+r*.25); c.rotate(Math.atan2(dy,dx)); c.fillStyle='rgba(0,0,0,'+(k||.45)+')'; c.beginPath(); c.ellipse(0,0,r*(1+Math.min(1.2,d*.12)),r*.45,0,0,TAU2); c.fill(); c.restore();};
  const M={sil:false};
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    if(isP(x,y))continue;
    const h=H(x,y,80);
    if(h>.16)continue;
    if(Math.abs(x+.5-lx)<1.1&&Math.abs(y+.5-ly)<1.1)continue;
    const cx=x+.3+H(x,y,81)*.4, cy=y+.3+H(x,y,82)*.35, rot=H(x,y,83)*TAU2, kind=Math.floor(H(x,y,84)*3);
    decoProp(c,M,TH.deco,kind,cx,cy,rot,shadowOf,H(x,y,85),o.glow);
  }
  /* ---- the lamp's dais ---- */
  {
    const g=c.createLinearGradient(0,ly-.45,0,ly+.5);
    c.fillStyle='rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(lx,ly+.12,.56,.42,0,0,TAU2); c.fill();
    c.fillStyle=rgba(lit(TH.stone,-.55)); c.beginPath(); c.ellipse(lx,ly+.06,.5,.36,0,0,TAU2); c.fill();
    g.addColorStop(0,rgba(lit(TH.stone,.35))); g.addColorStop(1,rgba(lit(TH.stone,-.1)));
    c.fillStyle=g; c.beginPath(); c.ellipse(lx,ly-.02,.5,.36,0,0,TAU2); c.fill();
    c.strokeStyle=rgba(lit(TH.stone,-.5),.8); c.lineWidth=.018; c.beginPath(); c.ellipse(lx,ly-.02,.4,.28,0,0,TAU2); c.stroke();
    for(let k=0;k<10;k++){const a=k/10*TAU2; c.save(); c.translate(lx+Math.cos(a)*.45,ly-.02+Math.sin(a)*.32); c.rotate(a); c.fillRect(-.012,-.03,.024,.06); c.fillRect(-.03,-.005,.06,.012); c.restore();}
  }
  /* ---- the pit's edge: everything near the rim falls away into dark ---- */
  c.setTransform(1,0,0,1,0,0);
  const W=cols*s, Hh=rows*s, R=Math.hypot(W,Hh)/2;
  const v=c.createRadialGradient(W/2,Hh/2,R*.45,W/2,Hh/2,R);
  v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(1,'rgba(0,0,0,.55)');
  c.fillStyle=v; c.fillRect(0,0,W,Hh);
}
function decoProp(c,M,deco,kind,x,y,rot,shadowOf,h,glow){
  const bone=[214,202,176];
  if(deco==='cistern'){
    if(kind===0){c.fillStyle='rgba(6,12,14,.45)'; for(let k=0;k<4;k++){c.beginPath(); c.ellipse(x+(srand(k,h)-.5)*.25,y+(srand(k+4,h)-.5)*.12,.12+srand(k,h*5)*.1,.06+srand(k+2,h)*.04,0,0,TAU2); c.fill();} c.fillStyle='rgba(180,215,220,.10)'; c.fillRect(x-.14,y-.03,.2,.012); c.fillRect(x-.02,y+.02,.12,.01);}
    else if(kind===1){c.fillStyle='rgba(0,0,0,.6)'; c.fillRect(x-.2,y-.16,.4,.32); c.fillStyle='#2b2f30'; for(let k=0;k<5;k++)c.fillRect(x-.18+k*.085,y-.14,.035,.28); c.fillStyle='rgba(140,70,30,.35)'; c.fillRect(x-.2,y+.1,.4,.06);}
    else{for(let k=0;k<7;k++){c.fillStyle='rgba(70,110,60,'+(.3+srand(k,h*9)*.3)+')'; c.beginPath(); c.arc(x+(srand(k,h)-.5)*.4,y+(srand(k+9,h)-.5)*.25,.03+srand(k,h*3)*.04,0,TAU2); c.fill();}}
  }else if(deco==='ossuary'){
    if(kind===0){shadowOf(x,y,.16); skull(c,M,x,y-.04,.16,bone);}
    else if(kind===1){shadowOf(x,y,.2,.35); for(let k=0;k<3;k++)boneProp(c,M,x+(srand(k,h)-.5)*.3,y+(srand(k+3,h)-.5)*.2,.3,rot+k*1.1,bone);}
    else{c.strokeStyle='rgba(120,30,20,.35)'; c.lineWidth=.025; c.beginPath(); c.arc(x,y,.22,0,TAU2); c.stroke(); c.beginPath(); for(let k=0;k<5;k++){const a=-Math.PI/2+k*4*Math.PI/5; c[k?'lineTo':'moveTo'](x+Math.cos(a)*.22,y+Math.sin(a)*.22);} c.closePath(); c.stroke();}
  }else if(deco==='nave'){
    if(kind===0){for(let k=0;k<4;k++){c.strokeStyle='rgba(40,80,60,.6)'; c.lineWidth=.03; c.beginPath(); c.moveTo(x-.15+k*.1,y+.15); c.bezierCurveTo(x-.2+k*.1,y,x-.05+k*.1,y-.1,x-.12+k*.12,y-.25); c.stroke();}}
    else if(kind===1){shadowOf(x,y,.12,.35); for(let k=0;k<6;k++){const bx=x+(srand(k,h)-.5)*.3, by=y+(srand(k+5,h)-.5)*.2, r=.035+srand(k,h*2)*.03; blob(c,M,[190,195,185],bx,by,r,r*.85,{hi:.6}); c.fillStyle='rgba(10,10,10,.8)'; c.beginPath(); c.arc(bx,by-.005,r*.35,0,TAU2); c.fill();}}
    else{shadowOf(x,y,.22,.35); c.save(); c.translate(x,y); c.rotate(rot); c.fillStyle='#3a2a1c'; c.fillRect(-.3,-.06,.6,.12); c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(-.3,.03,.6,.03); c.strokeStyle='rgba(120,90,60,.4)'; c.lineWidth=.008; for(let k=0;k<3;k++){c.beginPath(); c.moveTo(-.28,-.04+k*.03); c.lineTo(.28,-.03+k*.03); c.stroke();} c.restore();}
  }else if(deco==='throat'){
    if(kind===0){c.strokeStyle='rgba(110,10,16,.75)'; c.lineCap='round'; for(let k=0;k<4;k++){c.lineWidth=.035-k*.006; c.beginPath(); let px=x, py=y; c.moveTo(px,py); for(let j=0;j<5;j++){px+=Math.cos(rot+k*1.6+(srand(j+k*5,h)-.5)*1.2)*.08; py+=Math.sin(rot+k*1.6+(srand(j+k*5,h)-.5)*1.2)*.08; c.lineTo(px,py);} c.stroke();}
      if(glow){glow.push({k:'vein',x,y,rot,h});}}
    else if(kind===1){shadowOf(x,y,.14,.4); for(let k=0;k<3;k++){const bx=x+(srand(k,h)-.5)*.25, by=y+(srand(k+4,h)-.5)*.15, r=.07+srand(k,h*2)*.05; blob(c,M,[150,50,50],bx,by,r,r*.8,{hi:.55}); spec(c,M,bx-r*.3,by-r*.35,r*.35,r*.15,.5);}}
    else{shadowOf(x,y,.12,.4); for(let k=0;k<4;k++){const tx=x-.15+k*.1; c.beginPath(); c.moveTo(tx-.03,y+.08); c.lineTo(tx+.01,y-.12-srand(k,h)*.1); c.lineTo(tx+.04,y+.08); c.closePath(); const g=c.createLinearGradient(tx,y+.08,tx,y-.2); g.addColorStop(0,'#6a5a48'); g.addColorStop(1,'#efe6d2'); c.fillStyle=g; c.fill();}}
  }else if(deco==='heart'){
    if(kind===0){/* a closed eye in the floor */
      c.fillStyle='rgba(20,10,30,.8)'; c.beginPath(); c.ellipse(x,y,.22,.1,rot*.15,0,TAU2); c.fill();
      c.strokeStyle='rgba(150,110,190,.45)'; c.lineWidth=.016; c.beginPath(); c.ellipse(x,y,.22,.1,rot*.15,0,TAU2); c.stroke();
      c.beginPath(); c.moveTo(x-.2,y); c.quadraticCurveTo(x,y+.06,x+.2,y); c.stroke();
      for(let k=0;k<5;k++){const lx=x-.12+k*.06; c.beginPath(); c.moveTo(lx,y+.03); c.lineTo(lx+(k-2)*.012,y+.08); c.stroke();}
      if(glow&&h<.5)glow.push({k:'eye',x,y,rot,h});
    }else if(kind===1){if(glow)glow.push({k:'fissure',x,y,rot,h}); c.strokeStyle='rgba(0,0,0,.7)'; c.lineWidth=.03; c.beginPath(); c.moveTo(x-.25,y-.1); c.lineTo(x-.05,y+.02); c.lineTo(x+.08,y-.06); c.lineTo(x+.26,y+.1); c.stroke();}
    else{shadowOf(x,y,.12,.45); for(let k=0;k<3;k++){const bx=x+(srand(k,h)-.5)*.3, by=y+(srand(k+2,h)-.5)*.15; c.beginPath(); c.moveTo(bx-.06,by+.05); c.lineTo(bx,by-.16-srand(k,h)*.08); c.lineTo(bx+.06,by+.05); c.closePath(); const g=c.createLinearGradient(bx-.06,by,bx+.06,by); g.addColorStop(0,'#3a2a52'); g.addColorStop(1,'#0c0814'); c.fillStyle=g; c.fill(); c.strokeStyle='rgba(190,150,255,.35)'; c.lineWidth=.01; c.stroke();}}
  }
}
function skull(c,M,x,y,r,col){
  blob(c,M,col,x,y,r,r*.9,{hi:.6});
  blob(c,M,lit(col,-.08),x,y+r*.6,r*.6,r*.35,{hi:.4});
  c.fillStyle='rgba(12,8,6,.9)'; c.beginPath(); c.ellipse(x-r*.38,y+r*.1,r*.24,r*.2,0,0,TAU2); c.fill(); c.beginPath(); c.ellipse(x+r*.38,y+r*.1,r*.24,r*.2,0,0,TAU2); c.fill();
  c.beginPath(); c.moveTo(x,y+r*.3); c.lineTo(x-r*.08,y+r*.48); c.lineTo(x+r*.08,y+r*.48); c.closePath(); c.fill();
  c.fillStyle='rgba(40,30,20,.6)'; for(let k=0;k<4;k++)c.fillRect(x-r*.3+k*r*.2,y+r*.64,r*.025,r*.18);
}
function boneProp(c,M,x,y,len,rot,col){
  c.save(); c.translate(x,y); c.rotate(rot);
  c.fillStyle=rgba(lit(col,-.25)); c.fillRect(-len/2,-len*.07,len,len*.14);
  c.fillStyle=rgba(lit(col,.15)); c.fillRect(-len/2,-len*.07,len,len*.05);
  for(const e of [-1,1]){blob(c,M,col,e*len/2,-len*.07,len*.1,len*.09,{hi:.6}); blob(c,M,col,e*len/2,len*.07,len*.1,len*.09,{hi:.6});}
  c.restore();
}
/* glowing marks that show even in the dark (Throat veins pulse, Heart fissures and eyes) */
function paintGlow(c,o,list){
  const s=o.s; c.setTransform(s,0,0,s,0,0); c.clearRect(0,0,o.cols,o.rows);
  c.lineCap='round'; c.lineJoin='round';
  for(const q of list){
    if(q.k==='fissure'){
      const P=[]; let px=q.x-.32, py=q.y-.08+srand(1,q.h)*.1; P.push([px,py]);
      for(let j=1;j<=6;j++){px+=.11; py+=(srand(j,q.h)-.5)*.16; P.push([px,py]);}
      for(const [w,a] of [[.1,.18],[.045,.5],[.018,.95]]){c.strokeStyle='rgba(200,130,255,'+a+')'; c.lineWidth=w; c.beginPath(); P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])); c.stroke();}
      c.strokeStyle='rgba(200,130,255,.5)'; c.lineWidth=.014; c.beginPath(); c.moveTo(P[3][0],P[3][1]); c.lineTo(P[3][0]+.08,P[3][1]+.12); c.stroke();
    }
    else if(q.k==='eye'){const g=c.createRadialGradient(q.x,q.y+.02,0,q.x,q.y+.02,.1); g.addColorStop(0,'rgba(220,160,255,.9)'); g.addColorStop(1,'rgba(160,80,255,0)'); c.fillStyle=g; c.beginPath(); c.ellipse(q.x,q.y+.02,.1,.04,0,0,TAU2); c.fill();}
    else if(q.k==='vein'){
      for(let k=0;k<4;k++){let px=q.x, py=q.y; c.beginPath(); c.moveTo(px,py);
        for(let j=0;j<5;j++){px+=Math.cos(q.rot+k*1.6+(srand(j+k*5,q.h)-.5)*1.2)*.08; py+=Math.sin(q.rot+k*1.6+(srand(j+k*5,q.h)-.5)*1.2)*.08; c.lineTo(px,py);}
        c.strokeStyle='rgba(255,40,40,.12)'; c.lineWidth=.06; c.stroke(); c.strokeStyle='rgba(255,60,50,.4)'; c.lineWidth=.016; c.stroke();}
    }
  }
}
/* fog: soft noise blobs, drifted slowly across the board */
function paintFog(c,W,H,col,seed){
  c.clearRect(0,0,W,H);
  for(let i=0;i<70;i++){
    const x=srand(i,seed)*W, y=srand(i+99,seed)*H, r=(.08+srand(i+7,seed)*.16)*Math.max(W,H);
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgba(col,.22)); g.addColorStop(1,rgba(col,0));
    c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,TAU2); c.fill();
  }
}

