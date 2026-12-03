/* ---- the bones table ----
   A candle-lit stone table seen from your seat, the hooded thing across it, fog drifting over the stone.
   The bones are real cubes: each frame they are turned in 3D and projected, so they tumble, bounce and settle on
   the face the throw already decided. The wall, the robe and the table are painted once per size into offscreen
   canvases; a frame only draws what moves. All of it is visual only, never saved. */
function bonesFrame(now){
  let cv=document.getElementById('bonesCv'); const d=bonesCur(), r=d&&d.room;
  if(!cv||$('#modal').hidden||!r||r.type!=='bones'){bonesRaf=0; return;}
  bonesRaf=requestAnimationFrame(bonesFrame);
  const A=BONES_ANIM, at=A?(now-A.t0)/1000:99;
  if(A&&!A.shown&&at>=A.dur){
    A.shown=true; const f=A.after; A.after=null; if(f)f(); else bonesShow(d);
    /* the window was rebuilt with a fresh canvas: paint it in this same frame, so it never shows blank */
    cv=document.getElementById('bonesCv'); if(!cv||$('#modal').hidden||bonesCur()!==d)return;
  }
  const W=cv.clientWidth, H=cv.clientHeight, dpr=Math.min(2,window.devicePixelRatio||1);
  if(!W||!H)return;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr);}
  const c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0);
  drawBonesTable(c,W,H,dpr,reduceMotion?0:now/1000,r,A,at);
}
/* the view: looking down at the table at about 33 degrees. World X runs right, Y away from you, Z up; the table is 1 wide */
const BT_SIN=.55, BT_COS=.835, BT_H=.068, BT_TY=.66;
const BT_LIGHT=(()=>{const v=[-.55,-.42,.72], n=Math.hypot(v[0],v[1],v[2]); return v.map(x=>x/n);})();
/* faces: pips 1,6,2,5,3,4 (opposites add to 7); a and b span the face so that a x b is its normal */
const BT_FACES=[
  {pip:1,n:[0,0,1],a:[1,0,0],b:[0,1,0]},{pip:6,n:[0,0,-1],a:[1,0,0],b:[0,-1,0]},
  {pip:2,n:[1,0,0],a:[0,1,0],b:[0,0,1]},{pip:5,n:[-1,0,0],a:[0,-1,0],b:[0,0,1]},
  {pip:3,n:[0,1,0],a:[-1,0,0],b:[0,0,1]},{pip:4,n:[0,-1,0],a:[1,0,0],b:[0,0,1]}];
function m3(a,b){const o=[0,0,0,0,0,0,0,0,0]; for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]; return o;}
function mv3(m,v){return [m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];}
function rotX(t){const c=Math.cos(t),s=Math.sin(t); return [1,0,0,0,c,-s,0,s,c];}
function rotY(t){const c=Math.cos(t),s=Math.sin(t); return [c,0,s,0,1,0,-s,0,c];}
function rotZ(t){const c=Math.cos(t),s=Math.sin(t); return [c,-s,0,s,c,0,0,0,1];}
function rotAxis(v,t){const n=Math.hypot(v[0],v[1],v[2])||1, x=v[0]/n,y=v[1]/n,z=v[2]/n, c=Math.cos(t),s=Math.sin(t),k=1-c;
  return [c+x*x*k,x*y*k-z*s,x*z*k+y*s, y*x*k+z*s,c+y*y*k,y*z*k-x*s, z*x*k-y*s,z*y*k+x*s,c+z*z*k];}
/* the turn that puts face fi on top */
const BT_UP=[rotX(0),rotX(Math.PI),rotY(-Math.PI/2),rotY(Math.PI/2),rotX(Math.PI/2),rotX(-Math.PI/2)];
function btLayout(W,H){
  const S=Math.min(W*.48,H/1.85), hs=S*.29, top=Math.max(3,(H-S*1.8)*.4+H*.02);
  const hy=top+hs*1.5, ty=hy+hs*1.55+BT_TY*BT_SIN*S;
  return {S,hs,cx:W/2,hy,ty,P:(X,Y,Z)=>[W/2+X*S,ty-(Y*BT_SIN+Z*BT_COS)*S]};
}
/* sprites that don't depend on the canvas size, made once */
let BT_SPR=null;
function btSprites(){
  if(BT_SPR)return BT_SPR;
  const mk=(w,h,fn)=>{const cv=document.createElement('canvas'); cv.width=w; cv.height=h; fn(cv.getContext('2d'),w,h); return cv;};
  const soft=(rgb)=>mk(64,64,(c)=>{const g=c.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba('+rgb+',1)'); g.addColorStop(.35,'rgba('+rgb+',.4)'); g.addColorStop(1,'rgba('+rgb+',0)'); c.fillStyle=g; c.fillRect(0,0,64,64);});
  const fog=(seed)=>mk(360,120,(c,w,h)=>{
    for(let i=0;i<70;i++){const x=40+srand(i,seed)*(w-80), y=h*.5+(srand(i,seed+1)-.5)*h*.42, rad=16+srand(i,seed+2)*34*(1-Math.abs(x/w-.5));
      const g=c.createRadialGradient(x,y,0,x,y,rad); g.addColorStop(0,'rgba(185,192,204,.09)'); g.addColorStop(1,'rgba(185,192,204,0)'); c.fillStyle=g; c.fillRect(x-rad,y-rad,rad*2,rad*2);}});
  const noise=mk(96,96,(c,w,h)=>{const im=c.createImageData(w,h); for(let i=0;i<w*h;i++){const v=srand(i,41)*255|0; im.data[i*4]=v; im.data[i*4+1]=v; im.data[i*4+2]=v; im.data[i*4+3]=255;} c.putImageData(im,0,0);});
  BT_SPR={mote:soft('255,200,120'),warm:soft('255,150,70'),red:soft('255,50,30'),shade:soft('0,0,0'),fog:[fog(3),fog(13)],noise};
  return BT_SPR;
}
/* the layers that only change with the canvas size: the wall, the robe and hood, the table, the vignette */
let BT_BG={key:''};
function btBuild(W,H,dpr){
  const key=W+'x'+H+'@'+dpr; if(BT_BG.key===key)return BT_BG;
  const L=btLayout(W,H), {S,hs,cx,hy,ty,P}=L, spr=btSprites(), u=hs;
  const mk=(w,h)=>{const cv=document.createElement('canvas'); cv.width=Math.ceil(w*dpr); cv.height=Math.ceil(h*dpr); const c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); return [cv,c];};
  const fl=P(-.8,.22,.42);
  /* the wall: rough courses of dark stone, falling off into black away from the candle */
  const [wall,w]=mk(W,H);
  w.fillStyle='#09090b'; w.fillRect(0,0,W,H);
  const rh=Math.max(9,S*.12);
  for(let r=0,y=-rh*.4;y<ty;r++,y+=rh){
    let x=-srand(r,1)*rh*2;
    for(let k=0;x<W;k++){const bw=rh*(1.5+srand(r*17+k,2)*1.5), v=19+srand(r*31+k,3)*10|0;
      w.fillStyle='rgb('+v+','+(v-2)+','+(v-1)+')'; w.fillRect(x+1.2,y+1.2,bw-2.4,rh-2.4);
      w.fillStyle='rgba(255,230,200,.04)'; w.fillRect(x+1.2,y+1.2,bw-2.4,1.2); x+=bw;}
  }
  let g=w.createRadialGradient(fl[0],fl[1],0,fl[0],fl[1],Math.max(W,H)*.85);
  g.addColorStop(0,'rgba(0,0,0,.15)'); g.addColorStop(.35,'rgba(0,0,0,.6)'); g.addColorStop(1,'rgba(0,0,0,.93)');
  w.fillStyle=g; w.fillRect(0,0,W,H);
  w.globalCompositeOperation='lighter'; w.globalAlpha=.16; w.drawImage(spr.warm,fl[0]-S*1.1,fl[1]-S*1.1,S*2.2,S*2.2); w.globalAlpha=1; w.globalCompositeOperation='source-over';
  /* the robe and hood, drawn around the hood's centre */
  const RW=u*5.4, RH=u*4.4, ox=RW/2, oy=u*1.65, [robe,c]=mk(RW,RH);
  c.translate(ox,oy);
  c.beginPath(); c.moveTo(-2.5*u,2.7*u); c.bezierCurveTo(-2.45*u,1.5*u,-1.8*u,.78*u,-.8*u,.55*u); c.lineTo(.8*u,.55*u); c.bezierCurveTo(1.8*u,.78*u,2.45*u,1.5*u,2.5*u,2.7*u); c.closePath();
  g=c.createLinearGradient(0,.5*u,0,3.1*u); g.addColorStop(0,'#1d1720'); g.addColorStop(1,'#09080a'); c.fillStyle=g; c.fill();
  c.save(); c.clip();
  g=c.createRadialGradient(-2.7*u,.7*u,0,-2.7*u,.7*u,2.3*u); g.addColorStop(0,'rgba(255,160,90,.2)'); g.addColorStop(1,'rgba(255,160,90,0)'); c.fillStyle=g; c.fillRect(-3*u,0,6*u,4*u);
  for(let k=0;k<8;k++){const x0=(-2.1+k*.6)*u, j=(srand(k,5)-.5)*.3*u;
    c.strokeStyle='rgba(0,0,0,.42)'; c.lineWidth=.13*u; c.beginPath(); c.moveTo(x0*.45,.75*u); c.quadraticCurveTo(x0*.8+j,1.9*u,x0+j,3.3*u); c.stroke();
    c.strokeStyle='rgba(150,125,135,.06)'; c.lineWidth=.07*u; c.beginPath(); c.moveTo(x0*.45+.09*u,.75*u); c.quadraticCurveTo(x0*.8+j+.09*u,1.9*u,x0+j+.1*u,3.3*u); c.stroke();}
  c.restore();
  /* a cord across the chest with a knucklebone charm */
  c.strokeStyle='rgba(120,95,70,.55)'; c.lineWidth=.04*u; c.beginPath(); c.moveTo(-.7*u,.75*u); c.quadraticCurveTo(0,1.75*u,.7*u,.75*u); c.stroke();
  blob(c,{sil:false},[170,155,128],0,1.3*u,.09*u,.13*u,{hi:.2});
  const hood=new Path2D(); hood.moveTo(.12*u,-1.55*u); hood.bezierCurveTo(.55*u,-1.3*u,1.12*u,-.6*u,1.08*u,.3*u); hood.bezierCurveTo(1.05*u,.85*u,.75*u,1.08*u,0,1.12*u); hood.bezierCurveTo(-.75*u,1.08*u,-1.05*u,.85*u,-1.08*u,.3*u); hood.bezierCurveTo(-1.12*u,-.55*u,-.5*u,-1.25*u,.12*u,-1.55*u); hood.closePath();
  g=c.createRadialGradient(-.55*u,-.7*u,0,-.1*u,0,1.7*u); g.addColorStop(0,'#3f333c'); g.addColorStop(.45,'#1f1921'); g.addColorStop(1,'#0a080b');
  c.fillStyle=g; c.fill(hood);
  c.save(); c.clip(hood); c.lineCap='round';
  for(const [x0,x1,y1,al] of [[-.1,-.9,.6,.4],[.15,.85,.5,.38],[0,-.55,.9,.25],[.1,.6,.95,.22]]){
    c.strokeStyle='rgba(0,0,0,'+al+')'; c.lineWidth=.1*u; c.beginPath(); c.moveTo(x0*u,-1.35*u); c.quadraticCurveTo(x1*u*.9,-.6*u,x1*u,y1*u); c.stroke();
    c.strokeStyle='rgba(175,145,140,'+(al*.18)+')'; c.lineWidth=.05*u; c.beginPath(); c.moveTo(x0*u-.07*u,-1.35*u); c.quadraticCurveTo(x1*u*.9-.07*u,-.6*u,x1*u-.07*u,y1*u); c.stroke();}
  c.restore();
  const mouth=new Path2D(); mouth.moveTo(.04*u,-.9*u); mouth.bezierCurveTo(.45*u,-.82*u,.6*u,-.25*u,.56*u,.2*u); mouth.bezierCurveTo(.53*u,.62*u,.3*u,.86*u,0,.9*u); mouth.bezierCurveTo(-.3*u,.86*u,-.53*u,.62*u,-.56*u,.2*u); mouth.bezierCurveTo(-.6*u,-.25*u,-.4*u,-.84*u,.04*u,-.9*u); mouth.closePath();
  g=c.createRadialGradient(0,.2*u,0,0,.05*u,.95*u); g.addColorStop(0,'#000'); g.addColorStop(.7,'#030204'); g.addColorStop(1,'#0e0b10');
  c.fillStyle=g; c.fill(mouth);
  c.save(); c.clip(mouth); c.strokeStyle='rgba(0,0,0,.9)'; c.lineWidth=.32*u; c.stroke(mouth); c.restore();
  g=c.createLinearGradient(-.65*u,0,.65*u,0); g.addColorStop(0,'rgba(190,150,130,.42)'); g.addColorStop(.5,'rgba(90,72,78,.25)'); g.addColorStop(1,'rgba(40,32,38,.2)');
  c.strokeStyle=g; c.lineWidth=.06*u; c.stroke(mouth);
  /* the table: a rough round slab, lit from the candle, a carved ring in the middle */
  const [tab,t]=mk(W,H), TH=.075*BT_COS*S;
  const edge=[]; for(let i=0;i<64;i++){const a=i/64*TAU, j=1+(srand(i,11)-.5)*.045+(srand(i>>2,12)-.5)*.03; edge.push([Math.cos(a)*j,Math.sin(a)*BT_TY*j]);}
  const top=new Path2D(); edge.forEach((e,i)=>{const p=P(e[0],e[1],0); i?top.lineTo(p[0],p[1]):top.moveTo(p[0],p[1]);}); top.closePath();
  t.globalAlpha=.75; t.drawImage(spr.shade,cx-S*1.25,ty-S*.2,S*2.5,S*.75); t.globalAlpha=1;
  const front=new Path2D(); const fr=edge.slice(32).concat([edge[0]]);
  fr.forEach((e,i)=>{const p=P(e[0],e[1],0); i?front.lineTo(p[0],p[1]):front.moveTo(p[0],p[1]);});
  for(let i=fr.length-1;i>=0;i--){const p=P(fr[i][0],fr[i][1],0); front.lineTo(p[0],p[1]+TH*(1+(srand(i,19)-.5)*.3));}
  front.closePath();
  g=t.createLinearGradient(cx-S,0,cx+S,0); g.addColorStop(0,'#3a322b'); g.addColorStop(.5,'#241f1b'); g.addColorStop(1,'#110f0d');
  t.fillStyle=g; t.fill(front);
  g=t.createRadialGradient(fl[0],fl[1]+S*.1,0,fl[0]+S*.3,fl[1]+S*.1,S*2.1); g.addColorStop(0,'#6e5f50'); g.addColorStop(.35,'#433a31'); g.addColorStop(.75,'#241f1a'); g.addColorStop(1,'#120f0c');
  t.fillStyle=g; t.fill(top);
  t.save(); t.clip(top);
  t.globalCompositeOperation='overlay'; t.globalAlpha=.16; t.fillStyle=t.createPattern(spr.noise,'repeat'); t.fillRect(0,0,W,H);
  t.globalCompositeOperation='source-over'; t.globalAlpha=1;
  for(let i=0;i<14;i++){const p=P((srand(i,21)-.5)*1.9,(srand(i,22)-.5)*1.15,0), rr=S*(.12+srand(i,23)*.22); t.globalAlpha=.18; t.drawImage(spr.shade,p[0]-rr,p[1]-rr*.45,rr*2,rr*.9);}
  t.globalAlpha=1;
  const stain=P(.2,-.12,0); g=t.createRadialGradient(stain[0],stain[1],0,stain[0],stain[1],S*.2); g.addColorStop(0,'rgba(70,8,6,.32)'); g.addColorStop(1,'rgba(70,8,6,0)'); t.fillStyle=g; t.fillRect(stain[0]-S*.2,stain[1]-S*.2,S*.4,S*.4);
  t.lineCap='round';
  for(let i=0;i<5;i++){let X=Math.cos(i*1.37+.4)*.95, Y=Math.sin(i*1.37+.4)*.58; t.beginPath(); let p=P(X,Y,0); t.moveTo(p[0],p[1]);
    for(let s=0;s<5;s++){X*=.86; Y*=.86; X+=(srand(i*7+s,31)-.5)*.08; Y+=(srand(i*7+s,32)-.5)*.05; p=P(X,Y,0); t.lineTo(p[0],p[1]);}
    t.strokeStyle='rgba(8,6,5,.75)'; t.lineWidth=1.1; t.stroke(); t.save(); t.translate(.6,.9); t.strokeStyle='rgba(170,150,125,.12)'; t.stroke(); t.restore();}
  /* nine shallow places carved on each side, and a small ring between them for the stake */
  for(const side of [0,1])for(let col=0;col<3;col++)for(let row=0;row<3;row++){
    const q=btSlot(side,col,row), hw=BT_H*1.35, cs=[[-hw,-hw],[hw,-hw],[hw,hw],[-hw,hw]].map(o=>P(q[0]+o[0],q[1]+o[1],0));
    t.beginPath(); cs.forEach((p,i)=>i?t.lineTo(p[0],p[1]):t.moveTo(p[0],p[1])); t.closePath();
    t.fillStyle='rgba(8,6,5,.28)'; t.fill(); t.strokeStyle='rgba(8,6,5,.65)'; t.lineWidth=1.1; t.stroke();
    t.save(); t.translate(.5,.8); t.strokeStyle='rgba(170,150,125,.12)'; t.stroke(); t.restore();
  }
  const ring=(rr,col,lw,dy)=>{t.strokeStyle=col; t.lineWidth=lw; t.beginPath(); const p=P(0,0,0); t.ellipse(p[0],p[1]+dy,rr*S,rr*S*BT_SIN,0,0,TAU); t.stroke();};
  ring(.12,'rgba(165,140,115,.13)',1.4,1); ring(.12,'rgba(10,7,6,.8)',1.5,0);
  for(let i=0;i<10;i++){const a=i/10*TAU+.1, q=P(Math.cos(a)*.15,Math.sin(a)*.15,0), k=S*.012; t.strokeStyle='rgba(10,7,6,.7)'; t.lineWidth=1; t.beginPath(); t.moveTo(q[0]-k,q[1]); t.lineTo(q[0]+k,q[1]-k*.5); t.stroke();}
  t.restore();
  t.strokeStyle='rgba(210,180,140,.2)'; t.lineWidth=1.1; t.beginPath(); edge.slice(32).concat([edge[0]]).forEach((e,i)=>{const p=P(e[0],e[1],0); i?t.lineTo(p[0],p[1]):t.moveTo(p[0],p[1]);}); t.stroke();
  /* chips of old bone, and a small skull by the far candle */
  for(let i=0;i<7;i++){const a=(srand(i,50)<.5?0:Math.PI)+(srand(i,51)-.5)*1.1, rr=.62+srand(i,52)*.3, p=P(Math.cos(a)*rr*.95,Math.sin(a)*rr*.6,0), k=S*(.012+srand(i,53)*.012);
    t.fillStyle='rgba(0,0,0,.45)'; t.beginPath(); t.ellipse(p[0]+k*.4,p[1]+k*.35,k*1.3,k*.6,0,0,TAU); t.fill();
    t.fillStyle='#bfb093'; t.beginPath(); t.ellipse(p[0],p[1],k*1.2,k*.55,srand(i,54)*3,0,TAU); t.fill();}
  const sk=P(.8,.16,0), K=S*.075;
  t.fillStyle='rgba(0,0,0,.5)'; t.beginPath(); t.ellipse(sk[0]+K*.25,sk[1]+K*.15,K*1.1,K*.35,0,0,TAU); t.fill();
  const SKC=[178,166,140];
  blob(t,{sil:false},SKC,sk[0],sk[1]-K*.75,K*.78,K*.7,{hi:.3});
  blob(t,{sil:false},SKC,sk[0]+K*.05,sk[1]-K*.22,K*.5,K*.32,{hi:.15});
  t.fillStyle='#0b0807'; for(const sx of [-1,1]){t.beginPath(); t.ellipse(sk[0]+sx*K*.3,sk[1]-K*.62,K*.2,K*.17,0,0,TAU); t.fill();}
  t.beginPath(); t.moveTo(sk[0],sk[1]-K*.45); t.lineTo(sk[0]-K*.08,sk[1]-K*.3); t.lineTo(sk[0]+K*.08,sk[1]-K*.3); t.fill();
  t.strokeStyle='rgba(20,15,10,.7)'; t.lineWidth=.8; for(let i=-2;i<=2;i++){t.beginPath(); t.moveTo(sk[0]+i*K*.12,sk[1]-K*.2); t.lineTo(sk[0]+i*K*.12,sk[1]-K*.06); t.stroke();}
  /* the vignette */
  const [vig,v]=mk(W,H);
  g=v.createRadialGradient(cx,H*.55,Math.min(W,H)*.35,cx,H*.55,Math.hypot(W,H)*.6); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.78)');
  v.fillStyle=g; v.fillRect(0,0,W,H);
  BT_BG={key,L,wall,robe,RW,RH,ox,oy,table:tab,vig};
  return BT_BG;
}
/* one bone face, drawn in its own unit square: pips drilled into old bone; on its bones the one is an eye */
function btFace(c,eye,pip,col,them){
  c.beginPath(); c.moveTo(.27,.06); c.arcTo(.94,.06,.94,.94,.22); c.arcTo(.94,.94,.06,.94,.22); c.arcTo(.06,.94,.06,.06,.22); c.arcTo(.06,.06,.94,.06,.22); c.closePath();
  c.fillStyle=col; c.fill();
  if(eye){
    c.beginPath(); c.moveTo(.14,.5); c.quadraticCurveTo(.5,.16,.86,.5); c.quadraticCurveTo(.5,.84,.14,.5); c.closePath();
    c.fillStyle='#2b0f0b'; c.fill(); c.strokeStyle='rgba(20,8,5,.9)'; c.lineWidth=.05; c.stroke();
    c.fillStyle='#a32c1f'; c.beginPath(); c.arc(.5,.5,.16,0,TAU); c.fill();
    c.fillStyle='#070202'; c.beginPath(); c.ellipse(.5,.5,.035,.13,0,0,TAU); c.fill();
    c.fillStyle='rgba(255,235,210,.5)'; c.beginPath(); c.arc(.45,.44,.03,0,TAU); c.fill();
    return;
  }
  const Q={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]}[pip];
  for(const q of Q){const x=.5+q[0]*.24, y=.5+q[1]*.24;
    c.fillStyle='rgba(255,245,225,.18)'; c.beginPath(); c.arc(x+.012,y+.016,.085,0,TAU); c.fill();
    c.fillStyle=them?'#3d120c':'#2c1d12'; c.beginPath(); c.arc(x,y,.08,0,TAU); c.fill();
    c.fillStyle=them?'#1c0604':'#120a05'; c.beginPath(); c.arc(x-.01,y-.012,.05,0,TAU); c.fill();}
}
/* one bone: centre (X,Y, Z above the stone), turned by R. o.them: its bones, darker, with an eye for a one; o.a fades it; o.glow lights it red */
function btBone(c,L,X,Y,Z,R,o,spr){
  const {S,P}=L, h=BT_H;
  /* rest it on its lowest corner, so a tilted bone never sinks into the stone */
  let lo=0; for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){const v=mv3(R,[sx*h,sy*h,sz*h]); lo=Math.min(lo,v[2]);}
  const cz=Z-lo, ctr=P(X,Y,cz), pv=v=>[v[0]*S,-(v[1]*BT_SIN+v[2]*BT_COS)*S], base=o.them?[200,184,152]:[236,222,190];
  if(o.glow>0){c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=Math.min(1,o.glow); const rr=h*S*4; c.drawImage(spr.red,ctr[0]-rr,ctr[1]-rr,rr*2,rr*2); c.restore();}
  c.save(); if(o.a!=null)c.globalAlpha=Math.max(0,o.a);
  const vis=[];
  for(let fi=0;fi<6;fi++){const f=BT_FACES[fi], n=mv3(R,f.n); if(n[1]*BT_COS-n[2]*BT_SIN<-.02)vis.push([fi,n]);}
  /* the body behind the faces gives the rounded, darker edges */
  c.lineJoin='round'; c.lineWidth=h*S*.32;
  for(const [fi,n] of vis){const f=BT_FACES[fi], a=mv3(R,f.a), b=mv3(R,f.b), br=.3+.55*Math.max(0,n[0]*BT_LIGHT[0]+n[1]*BT_LIGHT[1]+n[2]*BT_LIGHT[2]);
    c.fillStyle=c.strokeStyle='rgb('+(base[0]*.64*br|0)+','+(base[1]*.6*br|0)+','+(base[2]*.55*br|0)+')'; c.beginPath();
    for(const [sa,sb] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=pv([(n[0]+a[0]*sa+b[0]*sb)*h,(n[1]+a[1]*sa+b[1]*sb)*h,(n[2]+a[2]*sa+b[2]*sb)*h]); c.lineTo(ctr[0]+q[0],ctr[1]+q[1]);}
    c.closePath(); c.fill(); c.stroke();}
  for(const [fi,n] of vis){
    const f=BT_FACES[fi], a=mv3(R,f.a), b=mv3(R,f.b);
    const br=.36+.72*Math.max(0,n[0]*BT_LIGHT[0]+n[1]*BT_LIGHT[1]+n[2]*BT_LIGHT[2]);
    const ua=pv([a[0]*2*h,a[1]*2*h,a[2]*2*h]), vb=pv([b[0]*2*h,b[1]*2*h,b[2]*2*h]), q=pv([(n[0]-a[0]-b[0])*h,(n[1]-a[1]-b[1])*h,(n[2]-a[2]-b[2])*h]);
    if(Math.abs(ua[0]*vb[1]-ua[1]*vb[0])<.5)continue;
    c.save(); c.transform(ua[0],ua[1],vb[0],vb[1],ctr[0]+q[0],ctr[1]+q[1]);
    btFace(c,o.them&&f.pip===1,f.pip,'rgb('+Math.min(255,base[0]*br|0)+','+Math.min(255,base[1]*br|0)+','+Math.min(255,base[2]*br|0)+')',o.them);
    c.restore();
  }
  c.restore();
}
function btEase(u){return u<0?0:u>1?1:u*u*(3-2*u);}
/* where things sit on the table (world X,Y): the carved places, where your bone lands, where its bone lands */
const BT_PIPFACE={1:0,6:1,2:2,5:3,3:4,4:5}, BT_ROLL=[[.52,-.36],[.5,.06]];
function btSlot(side,col,row){return [(col-1)*.26,side?.24+row*.15:-(.24+row*.15)];}
function btYaw(side,col,row,v){return (srand(col*7+row*3+side*31,v)-.5)*.35;}
function btRest(v,yaw){return m3(rotZ(yaw),BT_UP[BT_PIPFACE[v]]);}
/* a thrown bone: an arc, three bounces and a short roll, turning all the way and settling on face v */
function btToss(from,to,u,v,seed){
  const p=Math.min(1,u/.85), e=1-Math.pow(1-p,2.3);
  let Z=0; for(const [a0,a1,pk] of [[0,.55,.4],[.55,.8,.08],[.8,.92,.022],[.92,.97,.005]])if(p>=a0&&p<a1){const s=(p-a0)/(a1-a0); Z=(a0===0?(from[2]||0)*(1-s):0)+4*pk*s*(1-s);}
  const ax=[1+(srand(seed,7)-.5)*.6,(srand(seed,9)-.5)*.9,(srand(seed,11)-.5)*1.2];
  return {X:from[0]+(to[0]-from[0])*e+Math.sin(e*Math.PI)*.04,Y:from[1]+(to[1]-from[1])*e,Z,
    R:m3(btRest(v,(srand(seed,5)-.5)*.8),rotAxis(ax,-(8+srand(seed,13)*4)*Math.pow(1-p,2)))};
}
/* a bone pushed from one place to another, lifted a little on the way */
function btSlide(from,to,u,v,y0,y1){const e=btEase(u); return {X:from[0]+(to[0]-from[0])*e,Y:from[1]+(to[1]-from[1])*e,Z:Math.sin(Math.PI*e)*.07,R:btRest(v,y0+(y1-y0)*e)};}
function btSeg(A,at,k){const s=A&&A.seg[k]; if(!s)return -1; return at<s[0]?-1:at>=s[1]?2:(at-s[0])/Math.max(1e-3,s[1]-s[0]);}
/* what the table shows at one moment of a move: both boards, the bones in motion, the bones being knocked off, its mood */
function btView(r,A,at){
  const V={you:r.you,them:r.them,fly:[],fadeYou:null,fadeThem:null,rolled:r.started&&!r.done?r.die:0,narrow:r.done==='lose'?1:0,angry:r.done==='win'?.5:0,motes:r.started&&!r.done?1:0,drift:0,dir:0,sweep:0,red:0,look:null};
  if(!A)return V;
  const mv=A.mv, yt=btSeg(A,at,'yourThrow');
  if(mv.next)V.rolled=yt===2?mv.next:0;
  if(yt>=0&&yt<=1){V.fly.push({side:0,...btToss([.3,-.95,.25],BT_ROLL[0],yt,mv.next,(r.you.flat().length+1)*17)}); V.look=V.fly[V.fly.length-1];}
  if(A.kind==='start'){V.motes=1; V.drift=yt<0?1:1-Math.min(1,Math.max(0,yt)); V.dir=1; return V;}
  const S0=A.s0, S1=A.s1, yp=btSeg(A,at,'yourPlace'), kt=btSeg(A,at,'knockThem'), tt=btSeg(A,at,'theirThrow'), tp=btSeg(A,at,'theirPlace'), ky=btSeg(A,at,'knockYou'), en=btSeg(A,at,'end');
  /* your board: your bone slides into its place, then any of yours it knocks off fade */
  if(yp<2){V.you=S0.you; const m=mv.you, f=btSlide(BT_ROLL[0],btSlot(0,m.col,m.row),Math.max(0,yp),m.v,.2,btYaw(0,m.col,m.row,m.v)); V.fly.push({side:0,...f}); V.look=f;}
  else if(A.seg.knockYou&&ky<2){V.you=S1.you; if(ky>=0)V.fadeYou={col:mv.them.col,v:mv.them.v,u:ky};}
  else V.you=mv.them?r.you:S1.you;
  /* its board: yours knock its bones off; then its bone is thrown, and pushed into its place */
  const knocked=A.seg.knockThem?kt===2:yp===2;
  V.them=tp===2?r.them:knocked?S1.them:S0.them;
  if(kt>=0&&kt<=1)V.fadeThem={col:mv.you.col,v:mv.you.v,u:kt};
  if(mv.them){
    const m=mv.them, seed=(r.them.flat().length+3)*29;
    if(tt>=0&&tt<=1){const f=btToss([.5,.32,.18],BT_ROLL[1],tt,m.v,seed); V.fly.push({side:1,...f}); V.look=f;}
    else if(tt===2&&tp<2){const f=btSlide(BT_ROLL[1],btSlot(1,m.col,m.row),Math.max(0,tp),m.v,(srand(seed,5)-.5)*.8,btYaw(1,m.col,m.row,m.v)); V.fly.push({side:1,...f}); V.look=f;}
  }
  /* its mood: a flare when you knock its bones off, a narrowing when it knocks off yours; the result shows only once the game is played out */
  if(r.done&&en<0){V.narrow=0; V.angry=0;}
  if(kt>=0)V.angry=Math.max(V.angry,Math.max(0,1-(at-A.seg.knockThem[0])/1.4));
  if(ky>=0)V.narrow=Math.max(V.narrow,Math.max(0,1-(at-A.seg.knockYou[0])/1.6));
  /* the end: the pot streams to you, or its hand sweeps it into its sleeve */
  if(r.done){
    V.motes=en<2?1:0; V.rolled=0;
    if(r.done==='lose'){const s=Math.max(0,en); V.sweep=en<0?0:Math.sin(Math.min(1,s)*Math.PI); V.drift=btEase((s-.35)/.6); V.dir=-1; V.red=en>=0?Math.max(0,1-Math.abs(s-.4)*1.6):0;}
    else{V.drift=btEase(en<0?0:en); V.dir=1;}
  }
  return V;
}
/* the pixel Knucklebones table: everything at art size on one canvas, blown up three times without smoothing, then drawn down to the
   card's height (its width is cut or left dark at the sides). What is shown, and when, is btView()'s, as the painted table's is */
let BONES_CV=null;
function bonesPxAt(W,H){const A=DSC_PX.bones, k=H/A.H; return {k,ox:W/2-A.cx*k};}
/* a spot on the table (X across, Y away from you, Z up, as btSlot's) in art pixels: the middle of a bone's face there */
function bonesPxUp(X,Y,Z){const A=DSC_PX.bones, a=Math.abs(Y), off=a>=.24?A.gap+A.pitch/2+(a-.24)/.15*A.pitch:a/.24*(A.gap+A.pitch/2); return [A.cx+X/.26*A.col,A.mid-Math.sign(Y)*off-Z*78];}
/* a bone as a real cube in art pixels (Criss, 2 Dec 2026: "I want the dice to actually be cubes"), turned by R (a 3 by 3, as btRest's and
   btToss's), seen steeply from above (BONES_SIN of its ground, BONES_COS of its height). Every art pixel looks back along the view into
   the cube, a little from its right (BONES_LEAN, so a stacked bone shows a side too), and takes the face it meets: its light in five steps, its pips (the top's plain, the others' a third as strong, so the number on
   top is the one you read), a pale edge and a dark outline. tone: 0 yours, pale; 1 its, dark, a red eye for its one; 2 and 3 the same,
   about to be knocked off. Written into one small buffer; a bone at rest is kept, so only one in the air is drawn each frame */
const BONES_SIN=.8, BONES_COS=.6, BONES_LEAN=.3, BONES_HALF=8.6, BONES_N=38;
const BONES_TONE=[[[243,230,192],[34,22,18]],[[128,78,66],[236,216,178]],[[255,168,132],[60,10,8]],[[214,62,44],[255,232,200]]], BONES_REST={};
let BONES_BUF=null;
function bonesCube(R,tone){
  const N=BONES_N, B=BONES_BUF||(BONES_BUF=(()=>{const cv=document.createElement('canvas'); cv.width=cv.height=N; const g=cv.getContext('2d',{willReadFrequently:true}); return {cv,g,im:g.createImageData(N,N)};})()), d=B.im.data, H=BONES_HALF, T=BONES_TONE[tone], them=tone&1;
  d.fill(0);
  /* the view's way out of the screen, in the cube's own axes (R turned back) */
  const nx=BONES_LEAN*R[0]-BONES_COS*R[3]+BONES_SIN*R[6], ny=BONES_LEAN*R[1]-BONES_COS*R[4]+BONES_SIN*R[7], nz=BONES_LEAN*R[2]-BONES_COS*R[5]+BONES_SIN*R[8];
  for(let py=0;py<N;py++)for(let px=0;px<N;px++){
    const sx=px+.5-N/2, sy=N/2-py-.5, wy=sy*BONES_SIN, wz=sy*BONES_COS;
    const ox=sx*R[0]+wy*R[3]+wz*R[6], oy=sx*R[1]+wy*R[4]+wz*R[7], oz=sx*R[2]+wy*R[5]+wz*R[8];
    /* where the line leaves the cube toward you: the least of the three walls it heads for */
    const tx=Math.abs(nx)<1e-6?(Math.abs(ox)<=H?1e9:-1e9):((nx>0?H:-H)-ox)/nx, ty=Math.abs(ny)<1e-6?(Math.abs(oy)<=H?1e9:-1e9):((ny>0?H:-H)-oy)/ny, tz=Math.abs(nz)<1e-6?(Math.abs(oz)<=H?1e9:-1e9):((nz>0?H:-H)-oz)/nz;
    const t=Math.min(tx,ty,tz), hx=ox+nx*t, hy=oy+ny*t, hz=oz+nz*t; if(Math.abs(hx)>H+1e-3||Math.abs(hy)>H+1e-3||Math.abs(hz)>H+1e-3)continue;
    const ax=t===tx?0:t===ty?1:2, sg=(ax===0?nx:ax===1?ny:nz)>0?1:-1; let f=null; for(const q of BT_FACES)if(q.n[ax]===sg){f=q; break;}
    const u=(hx*f.a[0]+hy*f.a[1]+hz*f.a[2])/H, v=(hx*f.b[0]+hy*f.b[1]+hz*f.b[2])/H, au=Math.abs(u), av=Math.abs(v); if(au>.88&&av>.88&&au+av>1.9)continue;
    /* the face's way in the world: its light, and how far up it looks */
    const wx0=R[ax]*sg, wy0=R[3+ax]*sg, wz0=R[6+ax]*sg, L=Math.round((.5+.6*Math.max(0,wx0*BT_LIGHT[0]+wy0*BT_LIGHT[1]+wz0*BT_LIGHT[2]))*5)/5, up=wz0>.75;
    let c0=T[0][0]*L, c1=T[0][1]*L, c2=T[0][2]*L;
    if(Math.max(au,av)>.8){const e=up?1.14:.82; c0*=e; c1*=e; c2*=e;}
    let pip=0;
    if(f.pip===1){if(them){const q=(u/.62)*(u/.62)+(v/.36)*(v/.36); if(q<1)pip=au<.13?3:2;} else if(Math.max(au,av)<.32&&au+av<.5)pip=1;}
    else{const p=f.pip, g=.55, r=.21, gv=p===6?.63:.55, rv=p===6?.15:.21, on=(a,b)=>Math.abs(u-a)<r&&Math.abs(v-b)<rv;
      if((p&1)&&on(0,0))pip=1; else if(on(-g,gv)||on(g,-gv))pip=1; else if(p>3&&(on(g,gv)||on(-g,-gv)))pip=1; else if(p===6&&(on(-g,0)||on(g,0)))pip=1;}
    if(pip===2&&up){c0=250*L; c1=52*L; c2=34*L;} else if(pip>1&&!up){c0+=30; c1-=8; c2-=8;} else if(pip===3){c0=20; c1=6; c2=6;}
    else if(pip){const m=up?1:.3; c0+=(T[1][0]-c0)*m; c1+=(T[1][1]-c1)*m; c2+=(T[1][2]-c2)*m;}
    const i=(py*N+px)*4; d[i]=Math.min(255,c0); d[i+1]=Math.min(255,c1); d[i+2]=Math.min(255,c2); d[i+3]=255;}
  /* the outline: an empty art pixel beside a full one */
  for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=(y*N+x)*4; if(d[i+3])continue; if(d[i-1]===255||d[i+7]===255||d[i-N*4+3]===255||d[i+N*4+3]===255){d[i]=12; d[i+1]=8; d[i+2]=8; d[i+3]=254;}}
  B.g.putImageData(B.im,0,0); return B.cv;
}
/* the picture for a bone at rest, number v up, kept */
function bonesCubeAt(v,tone){const k=v*4+tone; if(!BONES_REST[k]){const s=bonesCube(btRest(v,0),tone), t=document.createElement('canvas'); t.width=t.height=BONES_N; t.getContext('2d').drawImage(s,0,0); BONES_REST[k]=t;} return BONES_REST[k];}
/* the face a turned bone has on top */
function bonesFace(R){let b=1, z=-9; for(const f of BT_FACES){const v=R[6]*f.n[0]+R[7]*f.n[1]+R[8]*f.n[2]; if(v>z){z=v; b=f.pip;}} return b;}
function drawBonesPixel(c,W,H,dpr,tm,r,A,at){
  const D=DSC_PX.bones, B=BONES_CV||(BONES_CV=(()=>{const mk=(w,h)=>{const t=document.createElement('canvas'); t.width=w; t.height=h; const g=t.getContext('2d'); g.imageSmoothingEnabled=false; return g;}; return {g:mk(D.W,D.H),up:mk(D.W*3,D.H*3)};})());
  const g=B.g, V=btView(r,A,at), put=(q,x,y)=>g.drawImage(D.img,q[0],q[1],q[2],q[3],Math.round(x),Math.round(y),q[2],q[3]), spr=btSprites(), {k,ox}=bonesPxAt(W,H);
  g.globalAlpha=1; g.globalCompositeOperation='source-over'; put(D.at.room[0],0,0);
  /* the candles' flames: a lick of light that comes and goes, each in its own time */
  for(let i=0;i<D.flames.length;i++){const q=Math.floor(tm*9+i*3.7)%5, f=D.flames[i]; if(!tm)break; if(q<2){g.fillStyle=q?'#ffe9a8':'#ffd070'; g.fillRect(f[0]-(q?0:1),f[1]-2-q,1+q,2);}}
  /* the Hooded Thing breathes; its eyes are embers deep in the hood: they follow the bone in play, narrow, and flare when it is angry */
  const breath=tm&&Math.sin(tm*1.25)>0?1:0; put(D.at.fig[breath],D.fig[0],D.fig[1]);
  const gaze=V.look?[clamp(V.look.X*2.4,-2,2),clamp((.3-V.look.Y)*1.6,-1,2)]:[Math.sin(tm*.23)*1.4,1], angry=Math.min(1,V.angry), ph=(tm+1.3)%5.3, shut=ph<.18||V.narrow>.85;
  for(const e of D.eyes){const x=D.fig[0]+e[0]+Math.round(gaze[0]), y=D.fig[1]+e[1]+breath+Math.round(gaze[1]);
    g.fillStyle='rgba(255,90,20,'+(.16+.22*angry)+')'; g.fillRect(x-4,y-2,9,5); g.fillRect(x-3,y-3,7,7);
    g.fillStyle=angry?'#ff5a28':'#f0913c'; g.fillRect(x-2,y,5,1); if(!shut){g.fillRect(x-1,y-1,3,angry?3:2); g.fillStyle='#ffe0a0'; g.fillRect(x,y,1,1);}}
  /* on your turn the columns with room glow faintly */
  const yourTurn=V.rolled&&!(A&&!A.shown), pul=.5+.5*Math.sin(tm*4);
  if(yourTurn){g.fillStyle='rgba(255,180,90,'+(.1+.07*pul)+')'; for(let q=0;q<3;q++)if(V.you[q].length<3)g.fillRect(D.cx+(q-1)*D.col-12,D.mid+D.gap-1,24,D.pitch*3+3);}
  /* the stake: motes of essence in a heap beside the boards, drawn to whoever takes it */
  if(V.motes){const n=Math.min(34,Math.round(10+Math.log2(r.stake/20+1)*6)), dr=V.drift;
    for(let i=0;i<n;i++){const a=srand(i,3)*TAU, d=Math.sqrt(srand(i,7)); let x=D.pot[0]+Math.cos(a)*d*15, y=D.pot[1]+Math.sin(a)*d*9-Math.max(0,Math.sin(tm*1.7+i*1.3))*2;
      if(dr>0){const q=clamp(dr*1.3-srand(i,9)*.3,0,1); x+=((V.dir<0?D.hand[0]:D.cx)-x)*q*q; y+=((V.dir<0?D.hand[1]:D.H+12)-y)*q*q;}
      g.globalAlpha=(.6+.4*Math.sin(tm*3+i))*(dr>0&&V.dir<0?1-dr*.7:1); g.fillStyle=i%3?'#f2b45a':'#ffe6a6'; g.fillRect(Math.round(x),Math.round(y),i%3?2:3,i%3?2:3);}
    g.globalAlpha=1;}
  /* the bones: both boards, any being knocked off, any in motion, your roll beside them. Far ones first, so a near one lies over */
  const bone=(v,X,Y,Z,them,a,glow,R)=>{const p=bonesPxUp(X,Y,Z), s=bonesPxUp(X,Y,0), h=BONES_HALF*BONES_COS, at=(im)=>g.drawImage(im,Math.round(p[0])-BONES_N/2,Math.round(p[1]-h)-BONES_N/2);
    g.globalAlpha=.5*a/(1+Z*3); g.fillStyle='#000'; g.fillRect(Math.round(s[0])-8+Math.round(Z*10),Math.round(s[1])-6,21,15);
    g.globalAlpha=a; at(R?bonesCube(R,them?1:0):bonesCubeAt(v,them?1:0)); if(glow>0){g.globalAlpha=a*glow; at(R?bonesCube(R,them?3:2):bonesCubeAt(v,them?3:2));} g.globalAlpha=1;};
  const board=(side,b,fade)=>{for(let row=side?2:0;side?row>=0:row<3;row+=side?-1:1)for(let col=0;col<3;col++){const v=b[col][row]; if(!v)continue; const s=btSlot(side,col,row), gone=fade&&fade.col===col&&fade.v===v;
    bone(v,s[0],s[1],gone?fade.u*.2:0,!!side,gone?1-fade.u:1,gone?1-fade.u:side&&yourTurn&&v===V.rolled?.45+.45*pul:0);}};
  board(1,V.them,V.fadeThem); board(0,V.you,V.fadeYou);
  if(V.rolled||!r.started)bone(V.rolled||6,BT_ROLL[0][0],BT_ROLL[0][1],0,false,1,0);
  for(const f of V.fly)bone(0,f.X,f.Y,Math.max(0,f.Z),!!f.side,1,0,f.R);
  B.up.drawImage(g.canvas,0,0,D.W*3,D.H*3);
  c.clearRect(0,0,W,H); c.fillStyle='#09090b'; c.fillRect(0,0,W,H); c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high'; c.drawImage(B.up.canvas,ox,0,D.W*k,H);
  /* the candles' glow, and the dark at the sides */
  c.save(); c.beginPath(); c.rect(Math.max(0,ox),0,Math.min(W,D.W*k),H); c.clip(); c.globalCompositeOperation='lighter'; for(let i=0;i<D.flames.length;i++){const f=D.flames[i], R=(i>5?34:22)*k*(1+.06*Math.sin(tm*7+i*2.1)); c.globalAlpha=i>5?.3:.2; c.drawImage(spr.warm,ox+f[0]*k-R,f[1]*k-R,R*2,R*2);} c.restore();
  for(const sd of [0,1]){const w=26*k, x=sd?Math.min(W,ox+D.W*k)-w:Math.max(0,ox), gr=c.createLinearGradient(x,0,x+w,0); gr.addColorStop(sd?1:0,'rgba(9,9,11,.95)'); gr.addColorStop(sd?0:1,'rgba(9,9,11,0)'); c.fillStyle=gr; c.fillRect(x,0,w,H);}
  /* each column's score: yours on the slab's rim, its on its robe */
  if(r.started){c.font='700 '+Math.max(11,Math.round(10*k))+'px '+getComputedStyle(document.body).fontFamily; c.textAlign='center'; c.textBaseline='middle';
    for(let col=0;col<3;col++)for(const side of [0,1]){const sc=bonesCol((side?V.them:V.you)[col]); if(!sc)continue; const x=ox+(D.cx+(col-1)*D.col)*k, y=(side?D.mid-D.gap-D.pitch*3-16:D.mid+D.gap+D.pitch*3+6)*k;
      c.fillStyle='rgba(0,0,0,.8)'; c.fillText(sc,x+1,y+1); c.fillText(sc,x-1,y+1); c.fillStyle=side?'#f0a080':'#f6e6c0'; c.fillText(sc,x,y);}}
  if(V.red>0){const cx=W/2, g2=c.createRadialGradient(cx,H/2,Math.min(W,H)*.3,cx,H/2,Math.max(W,H)*.7); g2.addColorStop(0,'rgba(140,10,10,0)'); g2.addColorStop(1,'rgba(150,15,15,'+(.5*V.red)+')'); c.fillStyle=g2; c.fillRect(0,0,W,H);}
}
function drawBonesTable(c,W,H,dpr,tm,r,A,at){
  if(dscPix('bones')){drawBonesPixel(c,W,H,dpr,tm,r,A,at); return;}
  const B=btBuild(W,H,dpr), L=B.L, {S,hs,cx,P}=L, spr=btSprites(), u=hs, V=btView(r,A,at);
  const fl=1+Math.sin(tm*11.3)*.05+Math.sin(tm*17.9+1)*.035+Math.sin(tm*5.1)*.03;
  const breathe=Math.sin(tm*1.25), hy=L.hy+breathe*u*.025;
  c.clearRect(0,0,W,H); c.drawImage(B.wall,0,0,W,H);
  /* fog drifting behind the hooded thing */
  const fogs=(list)=>{for(const f of list){const fw=S*f.w, fh=fw*.33, span=W+fw, x=((tm*S*f.v+f.o*span)%span+span)%span-fw, y=f.y-fh/2+Math.sin(tm*.31+f.o*6)*fh*.08;
    c.globalAlpha=f.a; c.drawImage(spr.fog[f.s],x,y,fw,fh);} c.globalAlpha=1;};
  fogs([{y:L.hy+u*.9,w:2.6,v:.022,o:.1,a:.8,s:0},{y:L.hy-u*.2,w:2.2,v:.016,o:.62,a:.5,s:1}]);
  /* the hooded thing breathes; its eyes are two dim embers deep in the hood, and they follow the bone in play */
  c.drawImage(B.robe,cx-B.ox,hy-B.oy,B.RW,B.RH*(1+breathe*.006));
  const gaze=V.look?[clamp(V.look.X*1.4,-1,1),clamp(.3-V.look.Y,-1,1)]:[Math.sin(tm*.23)*.3,.5];
  const narrow=1-V.narrow*.62, angry=Math.min(1,V.angry);
  const ph=(tm+1.3)%5.3, lid=ph<.18?Math.abs(ph/.09-1):1, pulse=.85+.15*Math.sin(tm*.9);
  const eyeC=angry?[255,60+100*(1-angry)|0,30]:[255,165,85], ea=(.42+angry*.4)*pulse;
  for(const sx of [-1,1]){
    const ex=cx+sx*u*.2+gaze[0]*u*.08, ey=hy-u*.02+gaze[1]*u*.05;
    c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=(.16+angry*.3)*pulse; const gr=u*(.32+angry*.2); c.drawImage(angry>.3?spr.red:spr.warm,ex-gr,ey-gr,gr*2,gr*2); c.restore();
    c.save(); c.translate(ex,ey); c.scale(1,Math.max(.06,lid*narrow));
    c.fillStyle='rgba('+eyeC[0]+','+eyeC[1]+','+eyeC[2]+','+ea+')'; c.beginPath(); c.ellipse(0,0,u*.058,u*.034,sx*.12,0,TAU); c.fill();
    c.fillStyle='rgba(255,235,200,'+(ea*.55)+')'; c.beginPath(); c.ellipse(0,0,u*.022,u*.014,0,0,TAU); c.fill();
    c.restore();
  }
  c.drawImage(B.table,0,0,W,H);
  fogs([{y:L.ty-S*.12,w:2.0,v:.03,o:.35,a:1,s:1},{y:L.ty+S*.04,w:2.8,v:.024,o:.8,a:.9,s:0},{y:L.ty-S*.02,w:2.3,v:.019,o:.1,a:.7,s:1}]);
  /* on your turn: the columns with room glow faintly, and its bones your roll would knock off pulse red */
  const yourTurn=V.rolled&&!(A&&!A.shown), pul=.5+.5*Math.sin(tm*4);
  if(yourTurn){c.save(); c.globalCompositeOperation='lighter';
    for(let col=0;col<3;col++)if(V.you[col].length<3){const p=P((col-1)*.26,-.39,0); c.globalAlpha=.1+.06*pul; c.drawImage(spr.warm,p[0]-S*.15,p[1]-S*.17,S*.3,S*.34);}
    c.restore();}
  /* its hands rest on the far side; when it wins the right one sweeps the pot away */
  const potW=[0,0];
  const hands=[[-.55,.3],[.55,.3]];
  if(V.sweep>0){const h0=hands[1]; hands[1]=[h0[0]+(potW[0]+.1-h0[0])*V.sweep,h0[1]+(potW[1]-.02-h0[1])*V.sweep];}
  const SK=[176,166,146], M={sil:false};
  for(let i=0;i<2;i++){
    const sx=i?1:-1, reach=Math.hypot(hands[i][0]-sx*.55,hands[i][1]-.3), E=P(sx*.62+(hands[i][0]-sx*.55)*.45,.74+(hands[i][1]-.3)*.45,.12+reach*.15), Wr=P(hands[i][0],hands[i][1],.02), k=S*.25;
    let dx=Wr[0]-E[0], dy=Wr[1]-E[1]; const dl=Math.hypot(dx,dy)||1; dx/=dl; dy/=dl; const px=-dy, py=dx;
    c.globalAlpha=.55; c.drawImage(spr.shade,Wr[0]-k*.9,Wr[1]-k*.25,k*1.8,k*.7); c.globalAlpha=1;
    /* a loose sleeve: it billows over the forearm and flares at the cuff */
    const sw0=u*.4, sw1=u*.36, mx=(E[0]+Wr[0])/2, my=(E[1]+Wr[1])/2-u*.06, bw=u*.48;
    c.beginPath(); c.moveTo(E[0]+px*sw0,E[1]+py*sw0); c.quadraticCurveTo(mx+px*bw,my+py*bw,Wr[0]+px*sw1,Wr[1]+py*sw1);
    c.lineTo(Wr[0]-px*sw1,Wr[1]-py*sw1); c.quadraticCurveTo(mx-px*bw*.9,my-py*bw*.9+u*.08,E[0]-px*sw0,E[1]-py*sw0); c.closePath();
    const sg=c.createLinearGradient(mx+px*bw*sx,my+py*bw*sx,mx-px*bw*sx,my-py*bw*sx);
    sg.addColorStop(0,'#3b3039'); sg.addColorStop(.45,'#1d1720'); sg.addColorStop(1,'#09070a'); c.fillStyle=sg; c.fill();
    c.lineCap='round';
    for(let f=0;f<3;f++){const t0=.25+f*.22, ox=px*bw*(.5-f*.35);
      c.strokeStyle='rgba(0,0,0,.45)'; c.lineWidth=u*.045; c.beginPath(); c.moveTo(E[0]+(Wr[0]-E[0])*t0+ox,E[1]+(Wr[1]-E[1])*t0+py*bw*(.5-f*.35)); c.quadraticCurveTo(E[0]+(Wr[0]-E[0])*(t0+.12)+ox*.3,E[1]+(Wr[1]-E[1])*(t0+.12)+u*.05,E[0]+(Wr[0]-E[0])*(t0+.2)-ox*.4,E[1]+(Wr[1]-E[1])*(t0+.2)-py*bw*(.5-f*.35)*.4); c.stroke();}
    /* the cuff's dark opening, and a bony hand out of it: palm, four long fingers resting on the stone, a thumb turned in; the left one drums */
    c.fillStyle='#050406'; c.beginPath(); c.ellipse(Wr[0],Wr[1],sw1*1.08,sw1*.42,Math.atan2(dy,dx)+Math.PI/2,0,TAU); c.fill();
    c.strokeStyle=i?'rgba(60,50,60,.6)':'rgba(130,105,100,.55)'; c.lineWidth=u*.05; c.stroke();
    const ang=Math.atan2(dy,dx), tap=i===0&&(tm%3.7)<1.1?Math.max(0,Math.sin(((tm%3.7)/.55)*Math.PI)):0, hx=Wr[0]+dx*k*.1, hy2=Wr[1]+dy*k*.1;
    tendril(c,M,[[Wr[0],Wr[1]],[hx+dx*k*.12,hy2+dy*k*.12]],k*.16,k*.2,SK,{base:-.45,ridge:.05});
    blob(c,M,SK,hx+dx*k*.2,hy2+dy*k*.2,k*.21,k*.14,{hi:.18,rot:ang-Math.PI/2});
    for(let f=0;f<4;f++){
      const fa=ang+(f-1.5)*.2, cx0=hx+dx*k*.28+px*(f-1.5)*k*.1, cy0=hy2+dy*k*.28+py*(f-1.5)*k*.1, len=k*(f===0||f===3?.38:.46), lift=(f===(i?1:2))?tap*k*.12:0;
      const fx=Math.cos(fa), fy=Math.sin(fa);
      const j1=[cx0+fx*len*.42,cy0+fy*len*.42-lift*.5], j2=[cx0+fx*len*.78,cy0+fy*len*.78+k*.03-lift], tip=[cx0+fx*len,cy0+fy*len+k*.06-lift*.7];
      tendril(c,M,[[cx0,cy0],j1,j2,tip],k*.11,k*.06,SK,{base:-.35,ridge:.15});
      c.fillStyle='rgba(40,30,22,.5)'; c.beginPath(); c.arc(j1[0],j1[1],k*.022,0,TAU); c.fill();
    }
    const inx=Math.sign(cx-Wr[0])||1;
    tendril(c,M,[[hx+dx*k*.14+inx*k*.12,hy2+dy*k*.14],[hx+dx*k*.22+inx*k*.26,hy2+dy*k*.22+k*.04],[hx+dx*k*.28+inx*k*.33,hy2+dy*k*.28+k*.09]],k*.1,k*.05,SK,{base:-.32,ridge:.15});
  }
  /* the stake: motes of essence hovering over the small ring between the boards */
  if(V.motes){
    const drift=V.drift, dir=V.dir, n=Math.min(40,Math.round(10+Math.log2(r.stake/20+1)*7));
    const pc=P(potW[0],potW[1],0), gr=S*(.14+n*.003)*(1-drift*.8);
    c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=.2*(1-drift); c.drawImage(spr.warm,pc[0]-gr*1.6,pc[1]-gr*.6,gr*3.2,gr*1.2);
    const hp=P(hands[1][0],hands[1][1],0);
    for(let i=0;i<n;i++){
      const a=srand(i,3)*TAU, d=Math.sqrt(srand(i,7)), bob=Math.sin(tm*1.7+i*1.3);
      let q=P(potW[0]+Math.cos(a)*d*.11,potW[1]+Math.sin(a)*d*.06,.025+.02*bob+srand(i,8)*.04);
      if(drift>0){const k=clamp(drift*1.3-srand(i,9)*.3,0,1), tx=dir<0?hp[0]:q[0], ty2=dir<0?hp[1]-S*.05:H+20; q=[q[0]+(tx-q[0])*k*k,q[1]+(ty2-q[1])*k*k];}
      const rad=S*(.008+srand(i,5)*.007)*(1+.15*bob);
      c.globalAlpha=(.75+.25*Math.sin(tm*3+i))*(dir<0?1-drift*.7:1);
      c.drawImage(spr.mote,q[0]-rad*3,q[1]-rad*3,rad*6,rad*6);
    }
    c.restore();
  }
  /* candles: a cluster on the left, a stub on the right; far ones first */
  const cand=[[-.88,.34,.2,.04],[-.8,.22,.36,.05],[-.68,.36,.24,.038],[-.92,.08,.14,.044],[.9,.3,.12,.04]];
  for(let i=0;i<cand.length;i++){
    const [X,Y,ch,cr]=cand[i], b=P(X,Y,0), tp=P(X,Y,ch), rw=cr*S, ry=rw*BT_SIN;
    c.fillStyle='rgba(225,210,175,.85)'; c.beginPath(); c.ellipse(b[0],b[1],rw*1.7,ry*1.7,0,0,TAU); c.fill();
    const g=c.createLinearGradient(b[0]-rw,0,b[0]+rw,0); g.addColorStop(0,'#e9d9b2'); g.addColorStop(.4,'#d4c094'); g.addColorStop(1,'#7d6a4c');
    c.fillStyle=g; c.fillRect(b[0]-rw,tp[1],rw*2,b[1]-tp[1]);
    c.beginPath(); c.ellipse(b[0],b[1],rw,ry,0,0,Math.PI); c.fill();
    c.fillStyle='#f3e6c4'; c.beginPath(); c.ellipse(tp[0],tp[1],rw,ry,0,0,TAU); c.fill();
    for(let k=0;k<2;k++){const dx=(srand(i,61+k)-.5)*rw*1.4, dl=(b[1]-tp[1])*(.2+srand(i,63+k)*.45); c.fillStyle='rgba(250,240,215,.75)'; c.beginPath(); c.ellipse(tp[0]+dx,tp[1]+dl*.5,rw*.16,dl*.5,0,0,TAU); c.fill();}
    c.strokeStyle='#1a120c'; c.lineWidth=Math.max(1,rw*.12); c.beginPath(); c.moveTo(tp[0],tp[1]); c.lineTo(tp[0],tp[1]-rw*.5); c.stroke();
    const f=fl*(1+Math.sin(tm*7+i*2.1)*.04), fx=tp[0]+Math.sin(tm*3.1+i)*rw*.15, fyb=tp[1]-rw*.35, fhh=rw*2.4*f;
    c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=i===4?.4:.6; const gr=rw*4.5*f; c.drawImage(spr.warm,fx-gr,fyb-fhh*.5-gr,gr*2,gr*2); c.restore();
    const fg=c.createRadialGradient(fx,fyb-fhh*.25,0,fx,fyb-fhh*.4,fhh*.7); fg.addColorStop(0,'#fffbe9'); fg.addColorStop(.35,'#ffd68a'); fg.addColorStop(.75,'rgba(245,130,45,.75)'); fg.addColorStop(1,'rgba(240,110,40,0)');
    c.fillStyle=fg; c.beginPath(); c.moveTo(fx,fyb-fhh); c.quadraticCurveTo(fx+rw*.55,fyb-fhh*.35,fx,fyb); c.quadraticCurveTo(fx-rw*.55,fyb-fhh*.35,fx,fyb-fhh); c.fill();
    c.fillStyle='rgba(90,130,255,.5)'; c.beginPath(); c.ellipse(fx,fyb-rw*.15,rw*.12,rw*.2,0,0,TAU); c.fill();
  }
  /* the bones: both boards, any being knocked off, any in motion, and your roll waiting by your hand */
  const list=[];
  const board=(side,b,fade)=>{for(let col=0;col<3;col++)b[col].forEach((v,row)=>{const s=btSlot(side,col,row), o={them:!!side};
    if(fade&&fade.col===col&&fade.v===v){o.a=1-fade.u; o.glow=Math.min(1,fade.u*3)*(1-fade.u); list.push({X:s[0],Y:s[1],Z:fade.u*.25,R:m3(rotAxis([1,.3,0],fade.u*1.5),btRest(v,btYaw(side,col,row,v))),o}); return;}
    if(side&&yourTurn&&v===V.rolled)o.glow=.2+.35*pul;
    list.push({X:s[0],Y:s[1],Z:0,R:btRest(v,btYaw(side,col,row,v)),o});});};
  board(0,V.you,V.fadeYou); board(1,V.them,V.fadeThem);
  for(const f of V.fly)list.push({X:f.X,Y:f.Y,Z:f.Z,R:f.R,o:{them:!!f.side}});
  if(V.rolled)list.push({X:BT_ROLL[0][0],Y:BT_ROLL[0][1],Z:0,R:btRest(V.rolled,.2),o:{}});
  else if(!r.started){list.push({X:BT_ROLL[0][0],Y:BT_ROLL[0][1],Z:0,R:btRest(6,.2),o:{}});}
  list.sort((a,b)=>b.Y-a.Y);
  for(const b of list)if((b.X*b.X)+(b.Y/BT_TY)*(b.Y/BT_TY)<1){const s=P(b.X+.03+b.Z*.2,b.Y-.02,0), w=BT_H*S*(2.9+b.Z*5), a=.65/(1+b.Z*7)*(b.o.a!=null?b.o.a:1); c.globalAlpha=a; c.drawImage(spr.shade,s[0]-w/2,s[1]-w*.22,w,w*.44); c.globalAlpha=1;}
  for(const b of list)btBone(c,L,b.X,b.Y,b.Z,b.R,b.o,spr);
  /* each column's score, under yours and above its */
  if(r.started){
    c.font='600 '+Math.max(10,Math.round(S*.075))+'px '+getComputedStyle(document.body).fontFamily; c.textAlign='center'; c.textBaseline='middle';
    for(let col=0;col<3;col++)for(const side of [0,1]){
      const b=side?V.them:V.you, sc=bonesCol(b[col]); if(!sc)continue;
      const p=P((col-1)*.26,side?.65:-.66,0);
      const dy=side?-S*.1:S*.045;
      c.fillStyle='rgba(0,0,0,.6)'; c.fillText(sc,p[0]+1,p[1]+dy+1);
      c.fillStyle=side?'rgba(230,150,120,.85)':'rgba(240,222,180,.92)'; c.fillText(sc,p[0],p[1]+dy);
    }
  }
  /* low fog over everything, the candle's breath, the vignette */
  fogs([{y:L.ty+S*.22,w:3,v:.04,o:.5,a:.3,s:1}]);
  const fp=P(-.8,.22,.45); c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=.07*fl; c.drawImage(spr.warm,fp[0]-S*1.3*fl,fp[1]-S*1.3*fl,S*2.6*fl,S*2.6*fl); c.restore();
  c.drawImage(B.vig,0,0,W,H);
  /* losing bleeds red at the edges */
  if(V.red>0){const g=c.createRadialGradient(cx,H/2,Math.min(W,H)*.3,cx,H/2,Math.max(W,H)*.7); g.addColorStop(0,'rgba(140,10,10,0)'); g.addColorStop(1,'rgba(150,15,15,'+(.5*V.red)+')'); c.fillStyle=g; c.fillRect(0,0,W,H);}
}
