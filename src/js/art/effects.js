/* creatures grow out of their rift and are swallowed as they reach the lamp */
function foeScale(e){const P=F.paths[e.gate]; return Math.max(.05,Math.min(clamp(e.d/.3,0,1),clamp((P.len-.4-e.d)/.45,.25,1)));}
/* the Drowned Mother's water: dark and still, with the current drawn as slow ripples moving toward the lamp */
/* a whaling net: thrown spinning, it opens in the air and lands as a sagging web of tarred rope, knotted where the strands
   cross, weighted with lead at the rim and buoyed by two cork floats; then it is dragged back and sinks away */
function drawNet(f,p){
  const throwP=Math.min(1,p/.28), open=1-Math.pow(1-throwP,3), fade=p<.6?1:1-(p-.6)/.4;
  const R=f.r*(.35+.65*open), spin=(1-open)*2.2, H=f.seed!=null?f.seed:(f.seed=Math.random()*9);
  const cx=f.x, cy=f.y-(1-open)*.5, ca=Math.cos(spin), sa=Math.sin(spin);
  /* the net's outline: a lumpy, draped shape, never a circle */
  const edge=a=>R*(.78+.18*Math.sin(a*3+H)+.1*Math.sin(a*5+H*2.3));
  const P=(u,v)=>[cx+u*ca-v*sa, cy+(u*sa+v*ca)*.8];
  const inside=(u,v)=>Math.hypot(u,v)<=edge(Math.atan2(v,u));
  /* the mesh: diamonds of rope, each knot pulled a little off true */
  const N=Math.ceil(R/.22)+1, h=.22, node=(i,j)=>{const u=(i-j)*h+(hash(i,j,H)-.5)*.05, v=(i+j)*h+(hash(j,i,H)-.5)*.05; return [u,v];};
  g.save(); g.globalAlpha=fade; g.lineCap='round'; g.lineJoin='round';
  if(open>.9){g.fillStyle='rgba(0,0,0,.2)'; g.beginPath(); for(let k=0;k<=24;k++){const a=k/24*TAU, q=P(Math.cos(a)*edge(a),Math.sin(a)*edge(a)); k?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);} g.fill();}
  const strands=[];
  for(let i=-N;i<=N;i++)for(let j=-N;j<=N;j++){const a=node(i,j); if(!inside(a[0],a[1]))continue;
    for(const [di,dj] of [[1,0],[0,1]]){const b=node(i+di,j+dj); if(inside(b[0],b[1]))strands.push([a,b]);}}
  for(const [w,col] of [[.06,'rgba(24,18,10,.55)'],[.026,'rgba(184,152,104,.95)']]){g.strokeStyle=col; g.lineWidth=w; g.beginPath();
    for(const [a,b] of strands){const A=P(a[0],a[1]), B=P(b[0],b[1]); g.moveTo(A[0],A[1]); g.quadraticCurveTo((A[0]+B[0])/2,(A[1]+B[1])/2+.025,B[0],B[1]);} g.stroke();}
  g.fillStyle='rgba(110,82,48,.95)';
  for(const [a] of strands){const A=P(a[0],a[1]); g.fillRect(A[0]-.022,A[1]-.022,.044,.044);}
  /* the rim: a heavier rope, weighted with lead, two cork floats */
  const rimPt=k=>{const a=k/28*TAU; return P(Math.cos(a)*edge(a),Math.sin(a)*edge(a));};
  for(const [w,col] of [[.09,'rgba(24,18,10,.6)'],[.05,'rgba(150,118,74,.95)']]){g.strokeStyle=col; g.lineWidth=w; g.beginPath(); for(let k=0;k<=28;k++){const q=rimPt(k); k?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);} g.stroke();}
  for(let k=0;k<28;k+=3){const q=rimPt(k); g.fillStyle='#36342f'; g.beginPath(); g.ellipse(q[0],q[1]+.02,.06,.045,0,0,TAU); g.fill(); g.fillStyle='rgba(210,210,200,.45)'; g.beginPath(); g.arc(q[0]-.018,q[1],.016,0,TAU); g.fill();}
  for(const k of [5,19]){const q=rimPt(k); g.fillStyle='#c08a4a'; g.beginPath(); g.ellipse(q[0],q[1]-.03,.1,.06,.4,0,TAU); g.fill(); g.strokeStyle='#5a3a1c'; g.lineWidth=.02; g.stroke();}
  g.restore();
}
/* the Wrong Sun's bright spots: a violet glare, the wrong colour for light on the path, painted once into a sprite and stamped per spot
   (no gradients made per frame). Once it has Watched you, a fainter halo shows how far the glare reaches onto the stone */
let spotCv=null;
function spotSprite(){
  if(spotCv)return spotCv;
  const S=128, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'), h=S/2;
  const gr=x.createRadialGradient(h,h,2,h,h,h);
  gr.addColorStop(0,'rgba(246,236,255,.95)'); gr.addColorStop(.28,'rgba(196,150,255,.72)');
  gr.addColorStop(.6,'rgba(132,78,220,.3)'); gr.addColorStop(1,'rgba(90,40,170,0)');
  x.fillStyle=gr; x.fillRect(0,0,S,S);
  return spotCv=c;
}
function drawSpots(tm){
  const s=F.spotPts, L=F.hlights; if((!s||!s.length)&&(!L||!L.length))return;
  const cv=spotSprite(), pulse=reduceMotion?0:Math.sin(tm*2.3)*.05, wide=patTier('sun')>=2;
  g.save(); g.globalCompositeOperation='lighter';
  if(s)for(let i=0;i<s.length;i+=2){const x=s[i], y=s[i+1];
    if(wide){g.globalAlpha=.22; g.drawImage(cv,x-SPOT_GLARE,y-SPOT_GLARE,SPOT_GLARE*2,SPOT_GLARE*2);}
    const r=.62+pulse; g.globalAlpha=.85; g.drawImage(cv,x-r,y-r,r*2,r*2);}
  /* Violet Husking: a body burning where it fell, smaller and gutters as it goes; a dashed ring marks its reach */
  if(L)for(let i=0;i<L.length;i++){const h=L[i], a=Math.min(1,h.t/1.5), r=(HUSKL_R*.8+pulse)*(.7+.3*a);
    g.globalAlpha=.7*a; g.drawImage(cv,h.x-r,h.y-r,r*2,r*2);
    g.globalAlpha=.5*a; g.strokeStyle='rgb(196,150,255)'; g.lineWidth=.025; g.setLineDash([.1,.12]); g.lineDashOffset=reduceMotion?0:-tm*.5;
    g.beginPath(); g.arc(h.x,h.y,HUSKL_R,0,TAU); g.stroke(); g.setLineDash([]);}
  g.restore();
}
/* the Drowned Mother's water: one body of dark water poured along the path, banks and all, with the current
   drawn as streaks drifting toward the lamp. Each stretch is a single stroke, so a long flood reads as one channel */
function waterStroke(pts,w,col){g.strokeStyle=col; g.lineWidth=w; g.beginPath(); g.moveTo(pts[0],pts[1]); for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]); g.stroke();}
function drawWater(tm,top){
  g.save(); g.lineCap='round'; g.lineJoin='round';
  const flow=reduceMotion?0:tm;
  for(const W of F.waterLines){
    if(!top){
      waterStroke(W.c,1.04,'rgba(6,18,20,.42)');
      waterStroke(W.c,.9,'rgba(20,52,56,.78)');
      waterStroke(W.c,.66,'rgba(34,86,88,.62)');
      waterStroke(W.c,.3,'rgba(64,132,128,.22)');
    }else waterStroke(W.c,.82,'rgba(60,130,130,.07)');
    /* Phosphor Tide: a lit stretch burns violet under the current, fading in its last second */
    const gl=F.glowT&&F.glowT[W.si];
    if(gl>0&&!top){const a=Math.min(1,gl)*(.55+(reduceMotion?0:.12*Math.sin(tm*4)));
      g.globalCompositeOperation='lighter'; waterStroke(W.c,.86,'rgba(132,78,220,'+(a*.45)+')'); waterStroke(W.c,.4,'rgba(196,150,255,'+(a*.5)+')'); g.globalCompositeOperation='source-over';}
    /* the current: broken streaks on three lanes, each drifting at its own pace */
    const lanes=[[W.l,.55,.5,[.07,.41,.13,.66]],[W.c,.8,0,[.15,.52,.05,.38]],[W.r,.65,.33,[.1,.7,.08,.29]]];
    for(const [pts,sp,ph,dash] of lanes){
      g.setLineDash(dash); g.lineDashOffset=-(flow*sp+ph*1.1+W.seed);
      waterStroke(pts,top?.024:.03,'rgba(170,226,214,'+((top?.2:.36)+(top?.06:.12)*Math.sin(flow*1.7+ph*6))+')');
    }
    g.setLineDash([]);
    if(!top){/* a few glints riding the water */
      for(let k=0;k<W.n;k++){const u=((flow*.18+hash(k,W.seed,3))%1), i=Math.min(W.c.length-2,2*Math.floor(u*(W.c.length/2)));
        const a=.35*Math.sin(u*Math.PI); g.fillStyle='rgba(210,240,232,'+a+')'; g.beginPath(); g.ellipse(W.c[i]+(hash(k,W.seed,7)-.5)*.5,W.c[i+1]+(hash(W.seed,k,9)-.5)*.5,.05,.022,0,0,TAU); g.fill();}
    }
  }
  g.restore();
}
/* a crackling bolt between two points: re-jagged several times a second, a wide cold glow under a white core */
function boltPath(x0,y0,x1,y1,seed,amp,n){
  const pts=[[x0,y0]], dx=x1-x0, dy=y1-y0, L=Math.hypot(dx,dy)||1, nx=-dy/L, ny=dx/L;
  n=n||Math.max(4,Math.round(L*5));
  for(let i=1;i<n;i++){const u=i/n, o=(hash(seed,i,7)-.5)*amp*Math.sin(u*Math.PI)*2; pts.push([x0+dx*u+nx*o, y0+dy*u+ny*o]);}
  pts.push([x1,y1]); return pts;
}
function strokeBolt(pts,glowW,glow,coreW,core){
  for(const [w,col] of [[glowW,glow],[coreW,core]]){g.strokeStyle=col; g.lineWidth=w; g.beginPath(); pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])); g.stroke();}
}
function drawGrid(tm){
  const tick=reduceMotion?0:Math.floor(tm*16);
  g.save(); g.lineCap='round'; g.lineJoin='round';
  /* the planted rods: an iron spike wound in copper, sparking at the tip, fading as they fall */
  for(const r of F.rods){const a=Math.min(1,r.t/1.2);
    g.globalAlpha=a; g.strokeStyle='#2c2826'; g.lineWidth=.05; g.beginPath(); g.moveTo(r.x,r.y+.05); g.lineTo(r.x+.05,r.y-.32); g.stroke();
    g.strokeStyle='#d8955a'; g.lineWidth=.016; for(let k=0;k<4;k++){g.beginPath(); g.ellipse(r.x+.02+k*.008,r.y-.06-k*.05,.035,.012,0,0,TAU); g.stroke();}
    g.globalCompositeOperation='lighter'; g.fillStyle='rgba(170,215,255,'+(.5+.4*hash(tick,r.id,1))+')'; g.beginPath(); g.arc(r.x+.05,r.y-.34,.05,0,TAU); g.fill(); g.globalCompositeOperation='source-over';}
  g.globalAlpha=1;
  /* the Grounding Anchor: its cage triangles glow on the floor, its spike stands humming */
  if(F.anchor&&F.grid){const an=F.anchor, fade=Math.min(1,an.t/1.2), pul=.5+.5*Math.sin(tm*5);
    g.globalCompositeOperation='lighter';
    for(const [A,B,C] of F.grid.tris){g.fillStyle='rgba(150,200,255,'+((.07+.05*pul)*fade)+')'; g.beginPath(); g.moveTo(A.x,A.y); g.lineTo(B.x,B.y); g.lineTo(C.x,C.y); g.closePath(); g.fill();
      g.strokeStyle='rgba(170,215,255,'+(.25*fade)+')'; g.lineWidth=.02; g.setLineDash([.08,.1]); g.lineDashOffset=-tm*.6; g.stroke(); g.setLineDash([]);}
    g.globalCompositeOperation='source-over'; g.globalAlpha=fade;
    g.fillStyle='rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(an.x,an.y+.05,.24,.1,0,0,TAU); g.fill();
    g.fillStyle='#4a4440'; g.beginPath(); g.ellipse(an.x,an.y+.02,.2,.08,0,0,TAU); g.fill();
    const sg=g.createLinearGradient(an.x-.05,0,an.x+.05,0); sg.addColorStop(0,'#2a2624'); sg.addColorStop(.5,'#6a625c'); sg.addColorStop(1,'#1c1a19');
    g.fillStyle=sg; g.beginPath(); g.moveTo(an.x-.05,an.y); g.lineTo(an.x-.03,an.y-.62); g.lineTo(an.x,an.y-.72); g.lineTo(an.x+.03,an.y-.62); g.lineTo(an.x+.05,an.y); g.closePath(); g.fill();
    g.strokeStyle='#d8955a'; g.lineWidth=.02; for(let k=0;k<6;k++){g.beginPath(); g.ellipse(an.x,an.y-.1-k*.07,.055,.016,0,0,TAU); g.stroke();}
    g.globalCompositeOperation='lighter'; g.fillStyle='rgba(190,225,255,'+(.5+.4*pul)+')'; g.beginPath(); g.arc(an.x,an.y-.72,.06,0,TAU); g.fill();
    /* its remaining time, a thin ring at its foot */
    g.strokeStyle='rgba(170,215,255,.7)'; g.lineWidth=.03; g.beginPath(); g.ellipse(an.x,an.y+.02,.3,.12,0,-Math.PI/2,-Math.PI/2+TAU*an.t/an.max); g.stroke();
    g.globalCompositeOperation='source-over'; g.globalAlpha=1;}
  if(F.grid)for(const e of F.grid.edges){
    const top=n=>[n.x+(n.rod?.05:0), n.y-(n.rod?.34:n.anchor?.72:n.horror?.42:.68)], A=top(e.a), B=top(e.b), cd=F.wireCd.get(e.key)||0;
    /* the Anchor's wires are a cage, not a weapon: steady cold lines, no crackle */
    if(e.anchor){g.globalCompositeOperation='lighter'; g.strokeStyle='rgba(120,175,255,.25)'; g.lineWidth=.12; g.beginPath(); g.moveTo(A[0],A[1]); g.lineTo(B[0],B[1]); g.stroke();
      g.strokeStyle='rgba(215,235,255,.75)'; g.lineWidth=.022; g.setLineDash([.14,.08]); g.lineDashOffset=-tm*1.2; g.beginPath(); g.moveTo(A[0],A[1]); g.lineTo(B[0],B[1]); g.stroke(); g.setLineDash([]);
      g.globalCompositeOperation='source-over'; continue;}
    const broken=F.wireBroken.has(e.key);
    if(broken){/* snapped: two dead ends hanging, a spark now and then */
      for(const [P,Q] of [[A,B],[B,A]]){const mx=P[0]+(Q[0]-P[0])*.4, my=P[1]+(Q[1]-P[1])*.4; g.strokeStyle='rgba(150,96,52,.8)'; g.lineWidth=.025; g.beginPath(); g.moveTo(P[0],P[1]); g.quadraticCurveTo((P[0]+mx)/2,(P[1]+my)/2+.25,mx,my+.35); g.stroke();
        if(hash(tick,e.a.id,P[0])>.75){g.fillStyle='rgba(220,235,255,.9)'; g.beginPath(); g.arc(mx,my+.35,.03,0,TAU); g.fill();}}
      continue;}
    /* the copper wire itself, sagging a little */
    const mx=(A[0]+B[0])/2, my=(A[1]+B[1])/2+.12;
    g.strokeStyle=e.live?'rgba(196,124,62,.85)':'rgba(110,80,56,.7)'; g.lineWidth=.022; g.beginPath(); g.moveTo(A[0],A[1]); g.quadraticCurveTo(mx,my,B[0],B[1]); g.stroke();
    if(!e.live)continue;
    g.globalCompositeOperation='lighter';
    if(cd>0){/* recharging: a faint glow creeps back along it */
      const k=1-cd/(e.recharge||1); g.strokeStyle='rgba(120,170,255,'+(.08+.2*k)+')'; g.lineWidth=.08; g.beginPath(); g.moveTo(A[0],A[1]); g.quadraticCurveTo(mx,my,B[0],B[1]); g.stroke();}
    else{/* charged: current crawls the wire */
      strokeBolt(boltPath(A[0],A[1],B[0],B[1],tick+e.a.id*13+e.b.id,.09),.16,'rgba(110,165,255,.22)',.03,'rgba(225,240,255,.85)');
      /* and a pale line on the ground beneath shows where it bites */
      g.strokeStyle='rgba(140,190,255,'+(.12+.06*Math.sin(tm*9+e.a.id))+')'; g.lineWidth=.06; g.beginPath(); g.moveTo(e.a.x,e.a.y); g.lineTo(e.b.x,e.b.y); g.stroke();}
    g.globalCompositeOperation='source-over';
  }
  g.restore();
}
/* a caught specimen: a crackling core held in a cage of current, a ring of time draining round it */
function drawCage(so,tm){
  const k=so.big?1.5:1, x=so.x, y=so.y-.15, R=.42*k, a=so.t<1.5?(.45+.55*Math.abs(Math.sin(tm*10))):1, sd=reduceMotion?0:Math.floor(tm*20);
  const ready=!so.core||(F.anchor&&inCage(so.x,so.y));
  g.save(); g.globalCompositeOperation='lighter'; g.lineCap='round'; g.lineJoin='round';
  const hg=g.createRadialGradient(x,y,0,x,y,R*1.6); hg.addColorStop(0,'rgba(190,225,255,'+(.5*a)+')'); hg.addColorStop(1,'rgba(90,140,255,0)');
  g.fillStyle=hg; g.beginPath(); g.arc(x,y,R*1.6,0,TAU); g.fill();
  /* the cage: three bars of current bowing round the core */
  for(let i=0;i<3;i++){const a0=i/3*TAU+tm*1.3; strokeBolt(boltPath(x+Math.cos(a0)*R,y+Math.sin(a0)*R*.8,x+Math.cos(a0+TAU/3)*R,y+Math.sin(a0+TAU/3)*R*.8,sd+i*17,.12),.1,'rgba(110,165,255,'+(.3*a)+')',.025,'rgba(230,242,255,'+(.9*a)+')');}
  /* the core */
  const cg=g.createRadialGradient(x,y,0,x,y,.14*k); cg.addColorStop(0,'#ffffff'); cg.addColorStop(.5,ready?'rgba(190,225,255,.95)':'rgba(170,150,220,.85)'); cg.addColorStop(1,'rgba(120,170,255,0)');
  g.fillStyle=cg; g.beginPath(); g.arc(x,y,.14*k*(1+.08*Math.sin(tm*17)),0,TAU); g.fill();
  /* the time left */
  g.strokeStyle='rgba(215,235,255,'+(.85*a)+')'; g.lineWidth=.04; g.beginPath(); g.arc(x,y,R*1.15,-Math.PI/2,-Math.PI/2+TAU*so.t/so.max); g.stroke();
  g.restore();
  /* a core still uncaged waits in violet, so you can see it needs the Anchor */
  if(!ready){g.strokeStyle='rgba(169,124,226,'+(.6*a)+')'; g.lineWidth=.03; g.setLineDash([.1,.1]); g.beginPath(); g.arc(x,y,R*1.35,0,TAU); g.stroke(); g.setLineDash([]);}
}
function drawBodies(tm){
  for(const [key,b] of F.bodies){
    const n=Math.min(3,b.n), h=hash(b.x,b.y,11);
    g.lineCap='round';
    for(let k=0;k<n;k++){const a=h*6+k*1.9, cx=b.x+(hash(k,b.x,b.y)-.5)*.35, cy=b.y+(hash(b.y,k,b.x)-.5)*.3, l=.13;
      for(const [w,col] of [[.075,'rgba(10,8,6,.55)'],[.042,'rgba(232,224,202,.85)']]){g.strokeStyle=col; g.lineWidth=w; g.beginPath(); g.moveTo(cx-Math.cos(a)*l,cy-Math.sin(a)*l); g.lineTo(cx+Math.cos(a)*l,cy+Math.sin(a)*l); g.stroke();}
      g.fillStyle='rgba(232,224,202,.85)'; for(const sg of [-1,1]){g.beginPath(); g.arc(cx+sg*Math.cos(a)*l,cy+sg*Math.sin(a)*l,.04,0,TAU); g.fill();}}
    /* a faint pallor shows where a Corpse Candle could draw on them */
    g.fillStyle='rgba(170,200,160,'+(.06+.04*Math.sin(tm*2+h*6))+')'; g.beginPath(); g.arc(b.x,b.y,.42,0,TAU); g.fill();
    /* Borrowed Flesh: a body that remembers what it was glows violet */
    if(b.typed){g.strokeStyle='rgba(169,124,226,'+(.45+.2*Math.sin(tm*3+h*6))+')'; g.lineWidth=.03; g.setLineDash([.07,.07]); g.beginPath(); g.arc(b.x,b.y,.36,0,TAU); g.stroke(); g.setLineDash([]);}
  }
}
/* Borrowed Flesh: the phantom horror stands pale over its Corpse Candle */
function drawPhantom(t,tm){
  const f=FOES[t.ph]; if(!f)return;
  drawCreature(g,t.ph,t.x,t.y-.4+Math.sin(tm*1.6+t.id)*.03,Math.min(.27,f.r*.72),tm,{ph:t.id*.37,alpha:t.snuffT>0?.18:.5,face:t.x<F.lx?-1:1});
}
function drawWake(e,tm){
  const a=.45+.2*Math.sin(tm*5+e.wob);
  g.strokeStyle='rgba(150,210,200,'+a+')'; g.lineWidth=.03;
  for(let k=0;k<2;k++){const f=((tm*1.2+k*.5+e.wob)%1); g.beginPath(); g.ellipse(e.x,e.y+.05,.12+f*.35,(.12+f*.35)*.45,0,0,TAU); g.globalAlpha=1-f; g.stroke();}
  g.globalAlpha=1;
}
