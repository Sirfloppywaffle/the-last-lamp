function drawHorror(c,t,tm,board){
  const ry=t.y+.1;
  /* on a pixel floor the binding is laid in art pixels (pixel stair step 6): the same two violet rings, squashed as the paint's, its
     eight runes turning (still under Reduce Motion), and the faint fill. board: render() draws it; a tray icon
     keeps the painted rings round its sheet creature: at 30 px the art pixels are too coarse */
  if(board&&pixOn())pixBound(c,t.x,ry,tm);
  else{
  c.save(); c.translate(t.x,ry); c.scale(1,.62);
  c.strokeStyle='rgba(169,124,226,.8)'; c.lineWidth=.04;
  c.beginPath(); c.arc(0,0,.42,0,TAU2); c.stroke();
  c.lineWidth=.02; c.beginPath(); c.arc(0,0,.33,0,TAU2); c.stroke();
  c.rotate(tm*.5);
  c.fillStyle='rgba(169,124,226,.85)';
  for(let k=0;k<8;k++){c.save(); c.rotate(k/8*TAU2); c.fillRect(.35,-.012,.05,.024); c.fillRect(.365,-.03,.02,.06); c.restore();}
  c.restore();
  c.fillStyle='rgba(169,124,226,.1)'; c.beginPath(); c.ellipse(t.x,ry,.42,.26,0,0,TAU2); c.fill();
  }
  const r=Math.min(.3,FOES[t.type].r*.8), face=horrorFace(t);
  drawCreature(c,t.type,t.x,t.y-.04,r,tm,{ph:(t.id||0)*.37,face,look:[face,0]});
}
/* a horror on the board faces the path it guards (Criss, 19 Nov 2026: a bound Gnasher only ever faced one way): toward the side the
   nearest point of any path lies on, worked out once a horror and kept in HORROR_FACE (a WeakMap, so nothing of it is saved); with the
   path straight above or below it, away from the lamp, as every horror faced before. A tray icon (no square) faces as it always did */
const HORROR_FACE=new WeakMap();
function horrorFace(t){
  const away=(typeof F!=='undefined'&&F&&t.x<F.lx)?-1:1;
  if(t.c===undefined||typeof F==='undefined'||!F||!F.paths||!F.paths.length)return away;
  let f=HORROR_FACE.get(t); if(f!==undefined)return f;
  const n=nearestPathPoint(t.x,t.y), q=posAt(F.paths[n.gate],n.d), dx=q[0]-t.x;
  f=Math.abs(dx)>.05?(dx<0?-1:1):away; HORROR_FACE.set(t,f); return f;
}
/* a horror's binding on a pixel floor, on the floor's own grid (PXU): the paint's rings (.42 and .33 across, squashed to .62), each rune
   a cross of five art pixels where the paint's bar and crossbar were */
function pixBound(c,x,y,tm){
  const a=reduceMotion?0:tm*.5, q=PXU;
  c.fillStyle='rgba(169,124,226,.1)'; pixEll(c,x,y,.42,.26);
  c.fillStyle='rgba(169,124,226,.8)'; pixArc(c,x,y,.42,.26,0,TAU,1,0,1);
  c.fillStyle='rgba(169,124,226,.5)'; pixArc(c,x,y,.33,.205,0,TAU,1,0,1);
  c.fillStyle='rgba(169,124,226,.85)';
  for(let k=0;k<8;k++){const b=a+k/8*TAU, px=x+Math.cos(b)*.375, py=y+Math.sin(b)*.375*.62;
    pixDot(c,px,py,1); pixDot(c,px+q,py,1); pixDot(c,px-q,py,1); pixDot(c,px,py+q,1); pixDot(c,px,py-q,1);}
}
/* board: the call draws the lamp on the board (render), so a pixel floor hands it to pixLamp. Icons and the descent map stay painted */
function drawLamp(c,x,y,tm,k,style,board){
  k=k||1;
  if(board&&pixOn()&&pixLamp(c,x,y,tm,k,style))return;
  if(style==='galvanist'){drawArcLamp(c,x,y,tm,k); return;}
  if(style==='bellringer'){drawBellLamp(c,x,y,tm,k); return;}
  const fl=1+(reduceMotion?0:Math.sin(tm*11)*.06+Math.sin(tm*17)*.04);
  c.save(); c.translate(x,y); c.scale(k,k);
  c.fillStyle='#17130f'; c.beginPath(); c.ellipse(0,.3,.26,.08,0,0,TAU2); c.fill();
  c.fillStyle='#2e2620'; c.fillRect(-.24,.22,.48,.08);
  /* glass, lit from within */
  const gg=c.createLinearGradient(-.18,0,.18,0); gg.addColorStop(0,'rgba(255,214,140,.95)'); gg.addColorStop(.5,'rgba(255,240,200,.98)'); gg.addColorStop(1,'rgba(220,150,70,.95)');
  c.fillStyle=gg; c.beginPath(); c.moveTo(-.2,.22); c.lineTo(-.16,-.2); c.lineTo(.16,-.2); c.lineTo(.2,.22); c.closePath(); c.fill();
  const fg=c.createRadialGradient(0,.02,0,0,.0,.16*fl); fg.addColorStop(0,'#ffffff'); fg.addColorStop(.4,'#fff1b8'); fg.addColorStop(1,'rgba(255,200,100,0)');
  c.fillStyle=fg; c.beginPath(); c.ellipse(0,.02,.08,.15*fl,0,0,TAU2); c.fill();
  c.strokeStyle='#2a221a'; c.lineWidth=.045; c.lineJoin='round';
  c.beginPath(); c.moveTo(-.2,.22); c.lineTo(-.16,-.2); c.lineTo(.16,-.2); c.lineTo(.2,.22); c.closePath(); c.stroke();
  c.lineWidth=.03; c.beginPath(); c.moveTo(0,-.2); c.lineTo(0,.22); c.stroke();
  c.fillStyle='#3a2f24'; c.beginPath(); c.moveTo(-.22,-.2); c.lineTo(0,-.36); c.lineTo(.22,-.2); c.closePath(); c.fill();
  c.fillStyle='#5a4834'; c.beginPath(); c.moveTo(-.22,-.2); c.lineTo(0,-.36); c.lineTo(-.04,-.2); c.closePath(); c.fill();
  c.strokeStyle='#4a3c2c'; c.lineWidth=.035; c.beginPath(); c.arc(0,-.42,.07,Math.PI*.1,Math.PI*.9,true); c.stroke();
  c.restore();
}

/* the Bellringer's lamp: a lantern hung inside a cracked bronze bell, on an oak frame with its rope. Lamplight spills from under
   the lip; when it tolls the bell swings, and the crack burns white */
function drawBellLamp(c,x,y,tm,k){
  const ring=F&&F.lampRing>0?Math.min(1,F.lampRing):0, fl=1+(reduceMotion?0:Math.sin(tm*11)*.05+Math.sin(tm*17)*.03);
  const swing=reduceMotion?0:ring*Math.sin(tm*9)*.13;
  c.save(); c.translate(x,y); c.scale(k,k); c.lineCap='round'; c.lineJoin='round';
  c.fillStyle='#17130f'; c.beginPath(); c.ellipse(0,.3,.33,.09,0,0,TAU2); c.fill();
  c.fillStyle='#2b2622'; c.fillRect(-.3,.21,.6,.09);
  /* lamplight pooling on the stone under the mouth */
  c.save(); c.globalCompositeOperation='lighter';
  const pool=c.createRadialGradient(0,.2,0,0,.2,.42); pool.addColorStop(0,'rgba(255,214,140,'+(.55*fl)+')'); pool.addColorStop(1,'rgba(255,170,80,0)');
  c.fillStyle=pool; c.beginPath(); c.ellipse(0,.2,.42,.14,0,0,TAU2); c.fill(); c.restore();
  /* the oak frame */
  for(const sx of [-.29,.29]){const wg=c.createLinearGradient(sx-.03,0,sx+.03,0); wg.addColorStop(0,'#4a3622'); wg.addColorStop(1,'#1e140c'); c.fillStyle=wg; c.fillRect(sx-.028,-.53,.056,.76);}
  c.fillStyle='#3a2a1a'; c.fillRect(-.36,-.56,.72,.07); c.fillStyle='#5a4228'; c.fillRect(-.36,-.56,.72,.018);
  /* the rope, from the wheel at the beam's end down to the stone */
  c.strokeStyle='#b49a6a'; c.lineWidth=.022; const rs=reduceMotion?0:Math.sin(tm*1.3)*.015+ring*Math.sin(tm*9)*.03;
  c.beginPath(); c.moveTo(.33,-.5); c.quadraticCurveTo(.37+rs,-.1,.34,.18); c.stroke();
  c.strokeStyle='#8a7550'; c.lineWidth=.03; c.beginPath(); c.ellipse(.34,.22,.06,.025,0,0,TAU2); c.stroke();
  if(ring>0){c.save(); c.globalCompositeOperation='lighter'; const h=c.createRadialGradient(0,-.15,0,0,-.15,.8); h.addColorStop(0,'rgba(255,226,170,'+(.32*ring)+')'); h.addColorStop(1,'rgba(214,228,236,0)'); c.fillStyle=h; c.beginPath(); c.arc(0,-.15,.8,0,TAU2); c.fill(); c.restore();}
  /* the bell, swinging from the beam */
  c.save(); c.translate(0,-.49); c.rotate(swing);
  c.strokeStyle='#5a4228'; c.lineWidth=.03; c.beginPath(); c.arc(0,.03,.04,Math.PI,0); c.stroke();
  const prof=()=>{c.beginPath(); c.moveTo(-.1,.06); c.quadraticCurveTo(-.16,.06,-.16,.16); c.bezierCurveTo(-.16,.32,-.17,.44,-.29,.6); c.quadraticCurveTo(-.31,.645,-.26,.65);
    c.lineTo(.26,.65); c.quadraticCurveTo(.31,.645,.29,.6); c.bezierCurveTo(.17,.44,.16,.32,.16,.16); c.quadraticCurveTo(.16,.06,.1,.06); c.closePath();};
  const bg=c.createLinearGradient(-.3,0,.3,0); bg.addColorStop(0,'#2a1a0c'); bg.addColorStop(.3,'#8a5c2c'); bg.addColorStop(.42,'#d4a462'); bg.addColorStop(.55,'#8a5c2c'); bg.addColorStop(1,'#1c1208');
  prof(); c.fillStyle=bg; c.fill();
  /* verdigris where the sea got at it */
  c.save(); prof(); c.clip();
  for(const [vx,vy,vr] of [[-.1,.34,.06],[.13,.5,.07],[-.2,.56,.05],[.05,.2,.04]]){c.fillStyle='rgba(84,150,128,.42)'; c.beginPath(); c.ellipse(vx,vy,vr,vr*.7,.4,0,TAU2); c.fill();}
  c.strokeStyle='rgba(20,12,6,.6)'; c.lineWidth=.016; for(const by of [.2,.55]){c.beginPath(); c.moveTo(-.3,by); c.quadraticCurveTo(0,by+.025,.3,by); c.stroke();}
  c.restore();
  c.strokeStyle='rgba(24,14,6,.9)'; c.lineWidth=.02; prof(); c.stroke();
  /* the mouth: the lantern burns inside it, and the clapper hangs in the light */
  const mg=c.createRadialGradient(0,.66,0,0,.66,.27); mg.addColorStop(0,'#fff6d8'); mg.addColorStop(.35,'rgba(255,214,140,'+(.9*fl)+')'); mg.addColorStop(1,'rgba(150,90,40,.6)');
  c.fillStyle=mg; c.beginPath(); c.ellipse(0,.65,.26,.05,0,0,TAU2); c.fill();
  c.fillStyle='#2a1a0c'; c.beginPath(); c.arc(-swing*.6,.62,.035,0,TAU2); c.fill();
  /* the crack, glowing from within; white-hot as it tolls */
  const ca=.28+.72*ring;
  c.save(); c.globalCompositeOperation='lighter';
  for(const [w,col] of [[.07,'rgba(255,190,110,'+(.25*ca)+')'],[.022,'rgba(255,236,190,'+ca+')']]){c.strokeStyle=col; c.lineWidth=w;
    c.beginPath(); c.moveTo(.12,.63); c.lineTo(.1,.54); c.lineTo(.13,.47); c.lineTo(.08,.39); c.lineTo(.1,.31); c.lineTo(.06,.24); c.stroke();}
  c.restore();
  c.restore();
  c.restore();
}
/* the Galvanist's lamp: a carbon-arc lamp. A glass globe on a copper base wound with coils; inside, two carbon rods with
   a blinding arc jumping between them, and thin tendrils of current crawling to the glass */
function drawArcLamp(c,x,y,tm,k){
  const fl=reduceMotion?1:.85+.15*Math.sin(tm*41)+.08*Math.sin(tm*13), sd=reduceMotion?0:Math.floor(tm*18);
  c.save(); c.translate(x,y); c.scale(k,k); c.lineCap='round'; c.lineJoin='round';
  /* base: stacked copper rings on an iron foot */
  c.fillStyle='#17130f'; c.beginPath(); c.ellipse(0,.3,.27,.08,0,0,TAU2); c.fill();
  c.fillStyle='#2a2624'; c.fillRect(-.22,.2,.44,.1);
  for(let i=0;i<4;i++){const yy=.18-i*.045, w=.2-i*.014; const cg=c.createLinearGradient(-w,0,w,0); cg.addColorStop(0,'#8a4e22'); cg.addColorStop(.45,'#e0a060'); cg.addColorStop(1,'#5a3014');
    c.fillStyle=cg; c.beginPath(); c.ellipse(0,yy,w,.035,0,0,TAU2); c.fill();}
  /* the globe */
  const gy=-.16, R=.25;
  c.save(); c.globalCompositeOperation='lighter';
  const halo=c.createRadialGradient(0,gy,0,0,gy,.62); halo.addColorStop(0,'rgba(200,225,255,'+(.55*fl)+')'); halo.addColorStop(.4,'rgba(120,170,255,'+(.22*fl)+')'); halo.addColorStop(1,'rgba(90,120,255,0)');
  c.fillStyle=halo; c.beginPath(); c.arc(0,gy,.62,0,TAU2); c.fill(); c.restore();
  const gg=c.createRadialGradient(-.06,gy-.07,0,0,gy,R); gg.addColorStop(0,'rgba(245,250,255,.55)'); gg.addColorStop(.7,'rgba(150,190,240,.28)'); gg.addColorStop(1,'rgba(90,120,170,.45)');
  c.fillStyle=gg; c.beginPath(); c.arc(0,gy,R,0,TAU2); c.fill();
  /* the carbon rods */
  c.strokeStyle='#1a1a1c'; c.lineWidth=.035; c.beginPath(); c.moveTo(0,gy-R+.01); c.lineTo(0,gy-.035); c.moveTo(0,gy+R-.02); c.lineTo(0,gy+.035); c.stroke();
  /* the arc between them, and tendrils to the glass */
  c.save(); c.globalCompositeOperation='lighter';
  const core=c.createRadialGradient(0,gy,0,0,gy,.09*fl); core.addColorStop(0,'#ffffff'); core.addColorStop(.5,'rgba(220,235,255,.9)'); core.addColorStop(1,'rgba(160,200,255,0)');
  c.fillStyle=core; c.beginPath(); c.arc(0,gy,.09*fl,0,TAU2); c.fill();
  for(let i=0;i<3;i++){const a=hash(sd,i,5)*TAU, ex=Math.cos(a)*R*.95, ey=gy+Math.sin(a)*R*.95; c.strokeStyle='rgba(200,225,255,.75)'; c.lineWidth=.012; c.beginPath(); c.moveTo(0,gy);
    for(let j=1;j<=4;j++){const u=j/4; c.lineTo(ex*u+(hash(sd,i,j)-.5)*.05, gy+(ey-gy)*u+(hash(i,sd,j)-.5)*.05);} c.stroke();}
  c.restore();
  /* the cage: a copper ring round the globe's waist, a cap and a hanging hook */
  c.strokeStyle='#b87333'; c.lineWidth=.03; c.beginPath(); c.ellipse(0,gy,R,.05,0,0,TAU2); c.stroke();
  c.strokeStyle='rgba(255,255,255,.4)'; c.lineWidth=.014; c.beginPath(); c.arc(-.03,gy-.03,R*.78,Math.PI*1.05,Math.PI*1.45); c.stroke();
  c.fillStyle='#3a3230'; c.beginPath(); c.ellipse(0,gy-R+.005,.07,.03,0,0,TAU2); c.fill();
  c.strokeStyle='#4a3c2c'; c.lineWidth=.03; c.beginPath(); c.arc(0,gy-R-.07,.05,Math.PI*.1,Math.PI*.9,true); c.stroke();
  c.restore();
}
