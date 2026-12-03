/* ---- wards and the lamp, built as small objects standing on stone plinths ---- */
const MW={sil:false};
/* the way the path runs through a tile, so a Bell Wire is strung straight across it */
function pathAngleAt(x,y){
  let best=0, bd=1e9;
  for(const P of F.paths)for(let d=0;d<P.len;d+=.2){const q=posAt(P,d), dd=dst(q[0],q[1],x,y); if(dd<bd){bd=dd; const q2=posAt(P,Math.min(P.len,d+.3)); best=Math.atan2(q2[1]-q[1],q2[0]-q[0]);}}
  return best;
}
/* a Tuning Fork: a tall steel fork standing in a hollow wooden box. Its tines blur when it rings; cut off from the lamp's sound it is dull */
function drawFork(c,t,tm,icon){
  const x=t.x, y=t.y, out=!icon&&t.dark, rg=!icon&&t.ring>0?Math.min(1,t.ring*2):0, v=rg&&!reduceMotion?Math.sin((tm||0)*70)*.014*rg:0;
  if(!icon){wardShadow(c,x,y,.26); plinth(c,x,y+.02,.24);}
  /* the resonator box */
  const bg=c.createLinearGradient(x-.2,0,x+.2,0); bg.addColorStop(0,'#5a3c22'); bg.addColorStop(.5,'#7a5432'); bg.addColorStop(1,'#2e1e10');
  c.fillStyle=bg; c.fillRect(x-.2,y-.1,.4,.16); c.fillStyle='#8a6440'; c.fillRect(x-.2,y-.12,.4,.03);
  c.fillStyle='#1a0f06'; c.beginPath(); c.ellipse(x,y-.02,.07,.035,0,0,TAU2); c.fill();
  /* the fork: a stem, then two long tines */
  const top=icon?y-.5:y-.68, col=out?'#6a6e70':'#c9d2d8', hi=out?'#8a8e90':'#f2f6f8';
  c.lineCap='round'; c.strokeStyle=col; c.lineWidth=.05; c.beginPath(); c.moveTo(x,y-.12); c.lineTo(x,y-.3); c.stroke();
  c.lineWidth=.04; c.beginPath(); c.moveTo(x-.07-v,top); c.lineTo(x-.07-v,y-.33); c.quadraticCurveTo(x-.07,y-.28,x,y-.28); c.quadraticCurveTo(x+.07,y-.28,x+.07+v,y-.33); c.lineTo(x+.07+v,top); c.stroke();
  c.strokeStyle=hi; c.lineWidth=.012; c.beginPath(); c.moveTo(x-.08-v,top+.02); c.lineTo(x-.08-v,y-.34); c.moveTo(x+.06+v,top+.02); c.lineTo(x+.06+v,y-.34); c.stroke();
  if(rg){c.save(); c.globalCompositeOperation='lighter'; c.strokeStyle='rgba(214,228,236,'+(.7*rg)+')'; c.lineWidth=.016;
    for(const sgn of [-1,1])for(let k=0;k<2;k++){c.beginPath(); c.arc(x,top+.18,.16+k*.1+(1-rg)*.12,sgn<0?Math.PI*.7:-Math.PI*.3,sgn<0?Math.PI*1.3:Math.PI*.3); c.stroke();}
    c.restore();}
}
/* the Tocsin: a squat bronze alarm bell cast as a mortar, mouth up on an oak carriage, tipped toward its last target.
   A shell sits in its mouth while it is loaded; it kicks back when it fires */
function drawTocsin(c,t,tm,icon){
  const x=t.x, y=t.y, ang=icon?-Math.PI*.25:(t.ang===undefined?-Math.PI/2:t.ang), kick=!icon&&t.recoil>0?t.recoil*.25:0;
  if(!icon){wardShadow(c,x,y,.32); plinth(c,x,y+.02,.3);}
  /* the carriage */
  c.fillStyle='#3a2a1a'; c.beginPath(); c.moveTo(x-.3,y+.08); c.lineTo(x+.3,y+.08); c.lineTo(x+.22,y-.06); c.lineTo(x-.22,y-.06); c.closePath(); c.fill();
  c.fillStyle='#5a4228'; c.fillRect(x-.3,y+.06,.6,.03);
  for(const wx of [-.2,.2]){c.fillStyle='#2a1e12'; c.beginPath(); c.arc(x+wx,y+.1,.07,0,TAU2); c.fill(); c.strokeStyle='#8a6a3a'; c.lineWidth=.014; c.beginPath(); c.arc(x+wx,y+.1,.07,0,TAU2); c.stroke();}
  /* the bell-mortar, tipped toward where it fires (mostly up: it lobs) */
  const tilt=clamp(Math.cos(ang)*.5,-.5,.5);
  c.save(); c.translate(x,y-.1+kick*.3); c.rotate(tilt); c.translate(0,kick);
  const bb=c.createLinearGradient(-.2,0,.2,0); bb.addColorStop(0,'#2a1a0c'); bb.addColorStop(.3,'#8a5c2c'); bb.addColorStop(.45,'#d4a462'); bb.addColorStop(.6,'#8a5c2c'); bb.addColorStop(1,'#1c1208');
  c.fillStyle=bb; c.beginPath(); c.moveTo(-.12,0); c.quadraticCurveTo(-.15,-.14,-.2,-.34); c.lineTo(.2,-.34); c.quadraticCurveTo(.15,-.14,.12,0); c.closePath(); c.fill();
  c.fillStyle='rgba(84,150,128,.45)'; c.beginPath(); c.ellipse(-.07,-.18,.04,.028,.4,0,TAU2); c.fill();
  c.strokeStyle='rgba(20,12,6,.6)'; c.lineWidth=.016; c.beginPath(); c.moveTo(-.18,-.27); c.lineTo(.18,-.27); c.stroke();
  /* the mouth, and the shell waiting in it */
  c.fillStyle='#120b05'; c.beginPath(); c.ellipse(0,-.34,.2,.055,0,0,TAU2); c.fill();
  c.strokeStyle='#e0b878'; c.lineWidth=.016; c.beginPath(); c.ellipse(0,-.34,.2,.055,0,0,TAU2); c.stroke();
  if(icon||t.ammo>0){c.fillStyle='#2a2826'; c.beginPath(); c.arc(0,-.35,.075,Math.PI,0); c.fill();
    if(!icon){c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,170,80,'+(.5+.4*Math.sin((tm||0)*14))+')'; c.beginPath(); c.arc(.03,-.42,.025,0,TAU2); c.fill(); c.restore();}}
  else if(!icon){const st=wstat(t), f=clamp(1-(t.cd||0)/st.reload,0,1); c.strokeStyle='rgba(226,196,140,.7)'; c.lineWidth=.02; c.beginPath(); c.arc(0,-.34,.12,-Math.PI/2,-Math.PI/2+f*TAU2); c.stroke();}
  c.restore();
  /* the trunnions */
  c.fillStyle='#6a4420'; for(const sx of [-.13,.13]){c.beginPath(); c.arc(x+sx,y-.08,.035,0,TAU2); c.fill();}
}
/* a Bell Wire: two iron stakes either side of the path, a sagging rope between them hung with little bells.
   It is drawn over the dark, because she knows where she strung it; it brightens when it rings */
function drawBellWire(c,t,tm,icon){
  const x=t.x, y=t.y;
  if(!icon&&t.wireAng===undefined)t.wireAng=pathAngleAt(x,y)+Math.PI/2;
  const a=icon?0:t.wireAng, ux=Math.cos(a), uy=Math.sin(a), L=.42, rg=!icon&&t.ring>0?Math.min(1,t.ring*1.8):0;
  const ax=x-ux*L, ay=y-uy*L, bx=x+ux*L, by=y+uy*L, sag=.07, mx=x, my=y+sag;
  c.save(); c.lineCap='round';
  if(!icon){c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x,y+.08,.4,.14,a,0,TAU2); c.fill();
    c.save(); c.globalCompositeOperation='lighter'; const hg=c.createRadialGradient(x,y-.1,0,x,y-.1,.55); hg.addColorStop(0,'rgba(201,154,88,'+(.1+.3*rg)+')'); hg.addColorStop(1,'rgba(201,154,88,0)'); c.fillStyle=hg; c.beginPath(); c.arc(x,y-.1,.55,0,TAU2); c.fill(); c.restore();}
  for(const [sx,sy] of [[ax,ay],[bx,by]]){c.fillStyle='#2a2420'; c.fillRect(sx-.022,sy-.2,.044,.24); c.fillStyle='#6a5a48'; c.fillRect(sx-.03,sy-.21,.06,.025);}
  const pt=u=>{const v=1-u; return [v*v*ax+2*u*v*mx+u*u*bx, v*v*(ay-.17)+2*u*v*(my-.17)+u*u*(by-.17)];};
  c.strokeStyle=rg?'rgba(232,220,190,.95)':'#b8a47e'; c.lineWidth=.026;
  if(t.cut){c.beginPath(); c.moveTo(ax,ay-.17); c.quadraticCurveTo(ax+ux*.05,ay+.02,ax+ux*.12,ay+.06); c.moveTo(bx,by-.17); c.quadraticCurveTo(bx-ux*.05,by+.02,bx-ux*.12,by+.06); c.stroke();}
  else{c.beginPath(); c.moveTo(ax,ay-.17); c.quadraticCurveTo(mx,my-.17,bx,by-.17); c.stroke();
    for(let i=1;i<=5;i++){const u=i/6, [px,py]=pt(u), jig=rg?Math.sin((tm||0)*40+i*2)*.35*rg:Math.sin((tm||0)*1.5+i)*.04;
      c.save(); c.translate(px,py); c.rotate(jig); c.scale(1.45,1.45);
      const bb=c.createLinearGradient(-.04,0,.04,0); bb.addColorStop(0,'#5a3a1a'); bb.addColorStop(.45,rg?'#f0d08a':'#c99a58'); bb.addColorStop(1,'#3a2412');
      c.fillStyle=bb; c.beginPath(); c.moveTo(-.018,.01); c.quadraticCurveTo(-.026,.04,-.042,.07); c.lineTo(.042,.07); c.quadraticCurveTo(.026,.04,.018,.01); c.closePath(); c.fill();
      c.restore();}}
  if(rg){c.globalCompositeOperation='lighter'; c.strokeStyle='rgba(214,228,236,'+(.5*rg)+')'; c.lineWidth=.02; for(const k of [0,1]){c.beginPath(); c.arc(x,y-.12,.25+k*.14+(1-rg)*.2,-Math.PI*.9,-Math.PI*.1); c.stroke();}}
  c.restore();
}
function wardShadow(c,x,y,r){
  if(typeof F==='undefined'||!F)return;
  const dx=x-F.lx, dy=y-F.ly, d=Math.hypot(dx,dy)||1;
  c.save(); c.translate(x+dx/d*r*.55,y+.16+dy/d*r*.35); c.rotate(Math.atan2(dy,dx));
  c.fillStyle='rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(0,0,r*(1+Math.min(1,d*.1)),r*.5,0,0,TAU2); c.fill(); c.restore();
}
function plinth(c,x,y,rx){
  const top=[70,66,60];
  c.fillStyle=rgba(lit(top,-.65)); c.beginPath(); c.ellipse(x,y+.2,rx,rx*.5,0,0,TAU2); c.fill();
  c.fillRect(x-rx,y+.13,rx*2,.07);
  const g=c.createLinearGradient(x-rx,y+.06,x+rx*.6,y+.22);
  g.addColorStop(0,rgba(lit(top,.25))); g.addColorStop(1,rgba(lit(top,-.3)));
  c.fillStyle=g; c.beginPath(); c.ellipse(x,y+.13,rx,rx*.5,0,0,TAU2); c.fill();
}
function drawWeir(c,t,icon){
  if(!icon&&pixOn()&&pixWeir(c,t))return;
  const x=t.x, y=t.y;
  let dx=1, dy=0;
  if(!icon){const fk=F.forks.find(f=>f.c===t.c&&f.r===t.r); if(fk){const dv=fk.dirs[t.open?0:1]; dx=dv[0]; dy=dv[1];}}
  /* planks across the mouth of the closed way */
  const cx=x+dx*(icon?0:.34), cy=y+dy*(icon?0:.34), px=-dy, py=dx, out=!icon&&t.dark;
  c.lineCap='round';
  c.strokeStyle='rgba(8,6,4,.75)'; c.lineWidth=.3;
  c.beginPath(); c.moveTo(cx-px*.44,cy-py*.44); c.lineTo(cx+px*.44,cy+py*.44); c.stroke();
  c.strokeStyle=out?'#4a4038':'#8a6440'; c.lineWidth=.22;
  c.beginPath(); c.moveTo(cx-px*.42,cy-py*.42); c.lineTo(cx+px*.42,cy+py*.42); c.stroke();
  c.strokeStyle=out?'#5a5048':'#b98a58'; c.lineWidth=.05;
  for(const o of [-.06,.06]){c.beginPath(); c.moveTo(cx-px*.4+dx*o,cy-py*.4+dy*o); c.lineTo(cx+px*.4+dx*o,cy+py*.4+dy*o); c.stroke();}
  c.fillStyle='#1d1612';
  for(const s of [-1,1]){c.beginPath(); c.arc(cx+px*.46*s,cy+py*.46*s,.09,0,TAU2); c.fill();}
}
/* the Weir on a pixel floor: the gate stands on the mouth of the way it shuts, a square across. Shutting a way up or down it is seen
   from the front, its ground line on that mouth; shutting one left or right it is seen end-on, its near post on the square's front edge and
   its far post on its back one. Gone dark, it is dark; smashed by a Behemoth, its doors lie wrecked between its posts */
function pixWeir(c,t){const A=WEIR_PX; if(!A.ready)return false;
  let dx=1, dy=0; const fk=F.forks.find(f=>f.c===t.c&&f.r===t.r); if(fk){const dv=fk.dirs[t.open?0:1]; dx=dv[0]; dy=dv[1];}
  const end=dx!==0, f=(end?3:0)+(t.smashed?2:t.dark?1:0), u=1/A.cell, gx=t.x+(end?dx*.38:0), gy=end?t.y+.5:t.y+dy*.38+.06;
  const sm=c.imageSmoothingEnabled; c.imageSmoothingEnabled=false;
  c.drawImage(A.img,f*A.cell,0,A.cell,A.h,gx-.5,gy-A.base*u,1,A.h*u); c.imageSmoothingEnabled=sm; return true;}
/* each kit's harpoon: what it adds to the bolt (drawn in the bolt's own turned frame) and round the drum's foot. The painted harpoon
   draws these; the pixel one (pixWard) has each kit's pixelled into its sheet (pixel stair steps 3 and 4), and draws these only for a
   harpoon with no kit's sheet */
function harpoonHead(c,t,tm,icon,hk){
  if(hk==='lamplighter'){c.fillStyle='#a8281c'; c.fillRect(.24,-.04,.1,.08); c.fillStyle='#e8c060'; c.fillRect(.24,-.04,.02,.08);
    if(!icon){c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,90,40,'+(.25+.15*Math.sin((tm||0)*8))+')'; c.beginPath(); c.arc(.3,0,.09,0,TAU2); c.fill(); c.restore();}}
  else if(hk==='whaler'){c.strokeStyle='#c9b896'; c.lineWidth=.016; c.beginPath(); c.moveTo(.3,0); c.quadraticCurveTo(.05,.12,-.18,.05); c.stroke();}
  /* the Lightning Rod: a copper tip, a coil of wire wound behind it, and a spark at the point */
  else if(hk==='galvanist'){c.fillStyle='#b87333'; c.beginPath(); c.moveTo(.36,-.07); c.lineTo(.54,0); c.lineTo(.36,.07); c.closePath(); c.fill();
    c.strokeStyle='#d8955a'; c.lineWidth=.014; for(let k=0;k<5;k++){c.beginPath(); c.ellipse(.16+k*.035,0,.012,.04,0,0,TAU2); c.stroke();}
    if(!icon){c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(170,215,255,'+(.35+.3*Math.sin((tm||0)*23))+')'; c.beginPath(); c.arc(.54,0,.05,0,TAU2); c.fill(); c.restore();}}
  /* the Bone Spear: a knuckle at the butt, a jagged bone point, sinew wound round the shaft */
  /* the Clapper Harpoon: a bronze bell for a head, its mouth to the dark */
  else if(hk==='bellringer'){const bb=c.createLinearGradient(.36,0,.53,0); bb.addColorStop(0,'#5a3a1a'); bb.addColorStop(.5,'#d4a462'); bb.addColorStop(1,'#6a4420');
    c.fillStyle=bb; c.beginPath(); c.moveTo(.35,-.03); c.quadraticCurveTo(.45,-.035,.53,-.1); c.lineTo(.53,.1); c.quadraticCurveTo(.45,.035,.35,.03); c.closePath(); c.fill();
    c.fillStyle='#1c1208'; c.beginPath(); c.ellipse(.53,0,.02,.1,0,0,TAU2); c.fill();
    c.fillStyle='rgba(84,150,128,.55)'; c.beginPath(); c.ellipse(.46,-.03,.02,.015,0,0,TAU2); c.fill();}
  else if(hk==='occultist'){c.fillStyle='#e6dcc0'; c.beginPath(); c.arc(-.1,-.03,.035,0,TAU2); c.arc(-.1,.03,.035,0,TAU2); c.fill();
    c.fillStyle='#d8ccaa'; c.beginPath(); c.moveTo(.36,-.08); c.lineTo(.47,-.035); c.lineTo(.42,0); c.lineTo(.55,0); c.lineTo(.42,.02); c.lineTo(.47,.04); c.lineTo(.36,.08); c.closePath(); c.fill();
    c.strokeStyle='#7a4a5a'; c.lineWidth=.014; for(let k=0;k<3;k++){c.beginPath(); c.moveTo(.06+k*.05,-.03); c.lineTo(.09+k*.05,.03); c.stroke();}}
}
function harpoonFoot(c,x,y,t,tm,icon,hk){
  if(hk==='whaler'){for(let k=0;k<3;k++){c.strokeStyle=k%2?'#a8946e':'#c9b896'; c.lineWidth=.022; c.beginPath(); c.ellipse(x-.2,y+.04-k*.035,.09,.04,0,0,TAU2); c.stroke();}}
  else if(hk==='lamplighter'){c.strokeStyle='#b08a48'; c.lineWidth=.02; c.beginPath(); c.ellipse(x,y+.06,.28,.11,0,0,Math.PI); c.stroke();}
  else if(hk==='galvanist'){c.strokeStyle='#d8955a'; c.lineWidth=.03; c.beginPath(); c.ellipse(x,y+.06,.28,.11,0,0,Math.PI); c.stroke();
    c.fillStyle='#e6f0ff'; for(const k of [-.2,.2]){c.beginPath(); c.ellipse(x+k,y+.1,.035,.025,0,0,TAU2); c.fill();}}
  else if(hk==='bellringer'){c.strokeStyle='#a8743a'; c.lineWidth=.024; c.beginPath(); c.ellipse(x,y+.06,.28,.11,0,0,Math.PI); c.stroke();
    const sw=!icon&&t.recoil>0?Math.sin((tm||0)*30)*.3:0; c.save(); c.translate(x+.27,y-.02); c.rotate(sw);
    c.fillStyle='#b8874a'; c.beginPath(); c.moveTo(-.02,0); c.lineTo(-.045,.07); c.lineTo(.045,.07); c.lineTo(.02,0); c.closePath(); c.fill(); c.restore();}
  else if(hk==='occultist'){c.strokeStyle='rgba(169,124,226,.7)'; c.lineWidth=.016; c.beginPath(); c.ellipse(x,y+.06,.28,.11,0,0,Math.PI); c.stroke();
    c.fillStyle='rgba(169,124,226,.8)'; for(const k of [-.18,0,.18]){c.fillRect(x+k-.012,y+.12,.024,.024);}}
}
function drawWard(c,t,tm,icon){
  const x=t.x,y=t.y;
  if(t.type==='weir'){drawWeir(c,t,icon); return;}
  /* on a pixel floor the wards are drawn from their sheets (pixel stair steps 2 to 4); an icon goes by drawIcon (wardIcon) and comes here
     only when the board is painted */
  if(!icon&&pixOn()&&pixWard(c,t,tm))return;
  if(t.type==='bellwire'){drawBellWire(c,t,tm,icon); return;}
  if(t.type==='tocsin'){drawTocsin(c,t,tm,icon); return;}
  if(t.type==='fork'){drawFork(c,t,tm,icon); return;}
  if(!icon&&hasCap(t)){c.strokeStyle='rgba(237,180,90,.55)'; c.lineWidth=.035; c.beginPath(); c.ellipse(x,y+.12,.46,.3,0,0,TAU2); c.stroke();}
  if(t.type!=='salt'&&t.type!=='trap'&&!icon)wardShadow(c,x,y,t.type==='lance'?.38:.3);
  if(t.type==='candle'){
    const ember=!icon&&t.br&&t.br.ember>0, out=!icon&&t.dark, style=t.kit||kit();
    /* each kit builds its own: the Lamplighter a signal lantern on a post, the Whaler a dish of rendered fat */
    let by, fw=1;
    if(style==='lamplighter'){
      plinth(c,x,y+.02,.2);
      /* in a tray icon the post is shorter, so the lantern fits the circle */
      const post=icon?.2:.42;
      c.fillStyle='#2a2522'; c.fillRect(x-.025,y-post,.05,post+.02);
      c.fillStyle='#4a423c'; c.fillRect(x-.06,y-.02,.12,.04);
      /* the lantern: a brass cage, smoked glass, a hood over the flame */
      const lx=x, ly=y-post-.1;
      c.fillStyle='#3a2e22'; c.fillRect(lx-.1,ly+.08,.2,.04);
      c.fillStyle=out?'rgba(70,60,50,.8)':'rgba(255,214,140,.35)'; c.fillRect(lx-.08,ly-.12,.16,.2);
      c.strokeStyle='#b08a48'; c.lineWidth=.02; c.strokeRect(lx-.08,ly-.12,.16,.2);
      c.beginPath(); c.moveTo(lx,ly-.12); c.lineTo(lx,ly+.08); c.stroke();
      c.fillStyle='#8a6a34'; c.beginPath(); c.moveTo(lx-.13,ly-.12); c.lineTo(lx,ly-.22); c.lineTo(lx+.13,ly-.12); c.closePath(); c.fill();
      c.strokeStyle='#b08a48'; c.lineWidth=.015; c.beginPath(); c.arc(lx,ly-.25,.035,0,TAU2); c.stroke();
      by=ly+.1; fw=.55;
    }else if(style==='whaler'){
      plinth(c,x,y+.02,.26);
      /* three short legs, an iron dish, a lump of yellow fat sweating in it */
      c.strokeStyle='#2a2420'; c.lineWidth=.035; c.lineCap='round';
      c.beginPath(); c.moveTo(x-.16,y+.04); c.lineTo(x-.12,y-.12); c.moveTo(x+.16,y+.04); c.lineTo(x+.12,y-.12); c.moveTo(x,y+.08); c.lineTo(x,y-.1); c.stroke();
      const dg=c.createLinearGradient(x-.26,0,x+.26,0); dg.addColorStop(0,'#5a524c'); dg.addColorStop(.5,'#2e2a28'); dg.addColorStop(1,'#141212');
      c.fillStyle=dg; c.beginPath(); c.moveTo(x-.27,y-.2); c.quadraticCurveTo(x,y-.02,x+.27,y-.2); c.closePath(); c.fill();
      c.fillStyle='#6e6660'; c.beginPath(); c.ellipse(x,y-.2,.27,.06,0,0,TAU2); c.fill();
      const fat=c.createRadialGradient(x-.05,y-.24,0,x,y-.2,.24); fat.addColorStop(0,'#f4dc94'); fat.addColorStop(.6,'#c9a24e'); fat.addColorStop(1,'#6a4e22');
      c.fillStyle=fat; c.beginPath(); c.ellipse(x,y-.22,.22,.07,0,0,TAU2); c.fill();
      c.fillStyle='#e6c878'; c.beginPath(); c.ellipse(x-.02,y-.26,.11,.04,0,0,TAU2); c.fill();
      c.strokeStyle='#1d1612'; c.lineWidth=.03; c.beginPath(); c.moveTo(x,y-.25); c.lineTo(x+.01,y-.31); c.stroke();
      if(!icon&&!out){c.strokeStyle='rgba(60,54,50,.45)'; c.lineWidth=.04; const ph=((tm||0)*.5+x)%1; c.beginPath(); c.moveTo(x+.02,y-.6); c.quadraticCurveTo(x+.14,y-.75-ph*.15,x-.02,y-.9-ph*.2); c.stroke();}
      by=y-.25; fw=1.6;
    }else if(style==='occultist'){
      /* a stub of black tallow pressed into a skull, wax running into the eye sockets */
      plinth(c,x,y+.02,.22);
      const sk=c.createRadialGradient(x-.06,y-.16,0,x,y-.1,.22); sk.addColorStop(0,'#efe6cf'); sk.addColorStop(.7,'#b9ad8e'); sk.addColorStop(1,'#6e6450');
      c.fillStyle=sk; c.beginPath(); c.ellipse(x,y-.12,.17,.15,0,0,TAU2); c.fill();
      c.fillRect(x-.09,y-.04,.18,.07);
      c.fillStyle='#1a1512'; c.beginPath(); c.ellipse(x-.065,y-.11,.042,.036,0,0,TAU2); c.ellipse(x+.065,y-.11,.042,.036,0,0,TAU2); c.fill();
      c.beginPath(); c.moveTo(x,y-.07); c.lineTo(x-.02,y-.03); c.lineTo(x+.02,y-.03); c.closePath(); c.fill();
      c.strokeStyle='#4a4234'; c.lineWidth=.012; for(let k=-2;k<=2;k++){c.beginPath(); c.moveTo(x+k*.03,y+.005); c.lineTo(x+k*.03,y+.03); c.stroke();}
      c.fillStyle='#1f1b1e'; c.fillRect(x-.05,y-.36,.1,.2);
      c.fillStyle='#2e282c'; c.beginPath(); c.ellipse(x,y-.36,.05,.018,0,0,TAU2); c.fill();
      c.fillStyle='#2a2428'; c.beginPath(); c.moveTo(x-.05,y-.2); c.quadraticCurveTo(x-.075,y-.15,x-.06,y-.1); c.lineTo(x-.04,y-.18); c.fill();
      c.strokeStyle='#1d1612'; c.lineWidth=.018; c.beginPath(); c.moveTo(x,y-.36); c.lineTo(x+.01,y-.42); c.stroke();
      by=y-.36; fw=.75;
    }else if(style==='galvanist'){
      /* the Arc Lamp: an iron post wound in copper, a glass bulb on top with a burning zigzag filament */
      plinth(c,x,y+.02,.22);
      const pg=c.createLinearGradient(x-.04,0,x+.04,0); pg.addColorStop(0,'#3a3634'); pg.addColorStop(.5,'#5a5450'); pg.addColorStop(1,'#1c1a19');
      c.fillStyle=pg; c.fillRect(x-.035,y-.36,.07,.38);
      for(let k=0;k<7;k++){const yy=y-.04-k*.045; c.strokeStyle=k%2?'#b87333':'#d8955a'; c.lineWidth=.022; c.beginPath(); c.ellipse(x,yy,.05,.016,0,Math.PI*.05,Math.PI*.95); c.stroke();}
      c.fillStyle='#6a5a48'; c.fillRect(x-.06,y-.4,.12,.05);
      const lit=!out&&!(t.dark), bx2=x, by2=y-.52, fl2=lit?(.85+.15*Math.sin((tm||0)*37+x*9)):0;
      if(lit&&!icon){c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(bx2,by2,0,bx2,by2,.6); gl.addColorStop(0,'rgba(170,215,255,'+(.42*fl2)+')'); gl.addColorStop(1,'rgba(90,140,255,0)'); c.fillStyle=gl; c.beginPath(); c.arc(bx2,by2,.6,0,TAU2); c.fill(); c.restore();}
      const bg=c.createRadialGradient(bx2-.04,by2-.05,0,bx2,by2,.15); bg.addColorStop(0,lit?'rgba(240,250,255,.95)':'rgba(120,130,140,.5)'); bg.addColorStop(.6,lit?'rgba(150,200,255,.55)':'rgba(60,70,80,.45)'); bg.addColorStop(1,lit?'rgba(80,130,220,.35)':'rgba(30,34,40,.5)');
      c.fillStyle=bg; c.beginPath(); c.arc(bx2,by2,.14,0,TAU2); c.fill();
      c.strokeStyle='rgba(220,235,255,.55)'; c.lineWidth=.012; c.beginPath(); c.arc(bx2,by2,.14,0,TAU2); c.stroke();
      c.strokeStyle=lit?'#ffffff':'#5a5450'; c.lineWidth=lit?.02:.014; c.beginPath(); c.moveTo(bx2-.06,by2+.06);
      for(let k=1;k<=5;k++)c.lineTo(bx2-.06+k*.024,by2+(k%2?-.05:.03)); c.stroke();
      c.fillStyle='rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(bx2-.05,by2-.06,.03,.05,-.5,0,TAU2); c.fill();
      by=null;
    }else{
    plinth(c,x,y+.02,.26);
    /* a fat pillar of tallow, wax running down it */
    const bx=x-.11, bw=.22, bh=.4; by=y-.24;
    const g=c.createLinearGradient(bx,0,bx+bw,0);
    g.addColorStop(0,'#f3e6c4'); g.addColorStop(.45,'#e2cfa3'); g.addColorStop(1,'#8f7a55');
    c.fillStyle=g; c.fillRect(bx,by,bw,bh);
    c.beginPath(); c.ellipse(x,by+bh,bw/2,.05,0,0,Math.PI); c.fill();
    c.fillStyle='#f8eed6'; c.beginPath(); c.ellipse(x,by,bw/2,.05,0,0,TAU2); c.fill();
    c.fillStyle='#d8c497'; c.beginPath(); c.ellipse(x,by+.005,bw/2-.03,.03,0,0,TAU2); c.fill();
    c.fillStyle='#efe2bf';
    for(const d of [[-.09,.16],[.02,.1],[.07,.22]]){c.beginPath(); c.moveTo(x+d[0]-.025,by); c.lineTo(x+d[0]-.025,by+d[1]); c.arc(x+d[0],by+d[1],.025,Math.PI,0,true); c.lineTo(x+d[0]+.025,by); c.fill();}
    c.strokeStyle='#1d1612'; c.lineWidth=.018; c.beginPath(); c.moveTo(x,by); c.lineTo(x+.01,by-.06); c.stroke();
    }
    if(by==null){}
    else if(out){c.strokeStyle='rgba(139,146,148,.6)'; c.lineWidth=.025; c.beginPath(); c.moveTo(x+.01,by-.06); c.quadraticCurveTo(x+.08,by-.16,x-.01,by-.28); c.quadraticCurveTo(x-.07,by-.36,x+.02,by-.44); c.stroke();}
    else{
      const fl=1+Math.sin(tm*13+x*7)*.1+Math.sin(tm*21+y)*.05, fy=by-.06, pale=style==='occultist';
      if(!icon){c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x,fy-.1,0,x,fy-.1,.45); gl.addColorStop(0,pale?'rgba(170,230,170,.3)':ember?'rgba(255,120,50,.35)':'rgba(255,190,90,.32)'); gl.addColorStop(1,pale?'rgba(120,200,140,0)':'rgba(255,150,60,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,fy-.1,.45,0,TAU2); c.fill(); c.restore();}
      const fg=c.createRadialGradient(x,fy-.06,0,x,fy-.1,.16*fl);
      /* a Corpse Candle burns the pale green of marsh-light */
      if(pale){fg.addColorStop(0,'#f4fff0'); fg.addColorStop(.35,'#c8f0c0'); fg.addColorStop(.8,'#5aa878'); fg.addColorStop(1,'rgba(40,120,80,0)');}
      else{fg.addColorStop(0,'#fffbe8'); fg.addColorStop(.35,ember?'#ffb070':'#ffe08a'); fg.addColorStop(.8,ember?'#e0401c':'#f08a2a'); fg.addColorStop(1,'rgba(200,60,20,0)');}
      c.fillStyle=fg; c.beginPath(); c.moveTo(x,fy-.3*fl*Math.min(1.2,fw)); c.quadraticCurveTo(x+.1*fw,fy-.1,x,fy); c.quadraticCurveTo(x-.1*fw,fy-.1,x,fy-.3*fl*Math.min(1.2,fw)); c.fill();
    }
  }else if(t.type==='harpoon'){
    plinth(c,x,y+.02,.34);
    /* an iron-banded drum, and the ballista turning on it */
    const dg=c.createLinearGradient(x-.28,0,x+.28,0); dg.addColorStop(0,'#6a4a2c'); dg.addColorStop(.4,'#4a321e'); dg.addColorStop(1,'#20150c');
    c.fillStyle=dg; c.fillRect(x-.28,y-.06,.56,.18); c.beginPath(); c.ellipse(x,y+.12,.28,.12,0,0,Math.PI); c.fill();
    c.fillStyle='#2a2522'; c.fillRect(x-.28,y+.02,.56,.025);
    const tg=c.createLinearGradient(x,y-.18,x,y+.06); tg.addColorStop(0,'#7c5a38'); tg.addColorStop(1,'#4a321e');
    c.fillStyle=tg; c.beginPath(); c.ellipse(x,y-.06,.28,.13,0,0,TAU2); c.fill();
    c.strokeStyle='#8C6B3A'; c.lineWidth=.02; c.beginPath(); c.ellipse(x,y-.06,.2,.09,0,0,TAU2); c.stroke();
    c.save(); c.translate(x,y-.1); c.rotate(t.ang||0); c.scale(1,.86);
    c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(-.16,-.03,.5,.1);
    const sg=c.createLinearGradient(0,-.06,0,.06); sg.addColorStop(0,'#a07a4c'); sg.addColorStop(1,'#4a321e');
    c.fillStyle=sg; c.fillRect(-.2,-.055,.52,.11);
    c.strokeStyle='#3a2a1a'; c.lineWidth=.045; c.lineCap='round';
    c.beginPath(); c.moveTo(.12,-.34); c.quadraticCurveTo(.26,0,.12,.34); c.stroke();
    c.strokeStyle='#b8ab92'; c.lineWidth=.04; c.beginPath(); c.moveTo(.11,-.34); c.lineTo(.12,-.4); c.moveTo(.11,.34); c.lineTo(.12,.4); c.stroke();
    c.strokeStyle='rgba(230,220,200,.75)'; c.lineWidth=.012; c.beginPath(); c.moveTo(.12,-.34); c.lineTo(-.1,0); c.lineTo(.12,.34); c.stroke();
    c.fillStyle='#c9c2b2'; c.fillRect(-.1,-.018,.48,.036);
    c.fillStyle='#e8e2d4'; c.beginPath(); c.moveTo(.36,-.07); c.lineTo(.52,0); c.lineTo(.36,.07); c.lineTo(.4,0); c.closePath(); c.fill();
    /* the Lamplighter's bolt carries a red flare canister behind its barb; the Whaler's trails its line */
    const hk=t.kit||kit();
    harpoonHead(c,t,tm,icon,hk);
    c.restore();
    harpoonFoot(c,x,y,t,tm,icon,hk);
    c.fillStyle='#8C6B3A'; c.beginPath(); c.arc(x,y-.1,.05,0,TAU2); c.fill();
  }else if(t.type==='salt'){
    const a=icon?1:clamp(t.dur/t.max,.25,1);
    c.fillStyle='rgba(236,232,222,'+(.12*a)+')'; c.beginPath(); c.ellipse(x,y+.04,.4,.3,0,0,TAU2); c.fill();
    for(let k=0;k<16;k++){const ang=k/16*TAU2, cx=x+Math.cos(ang)*.34, cy=y+.04+Math.sin(ang)*.25, sz=.035+hash(k,x,y)*.03;
      c.fillStyle='rgba(250,248,240,'+(.9*a)+')'; c.beginPath(); c.moveTo(cx,cy-sz*1.4); c.lineTo(cx+sz,cy); c.lineTo(cx,cy+sz*.8); c.lineTo(cx-sz,cy); c.closePath(); c.fill();
      c.fillStyle='rgba(150,150,140,'+(.6*a)+')'; c.beginPath(); c.moveTo(cx,cy+sz*.8); c.lineTo(cx+sz,cy); c.lineTo(cx+sz*.4,cy+sz*.2); c.closePath(); c.fill();}
    c.fillStyle='rgba(236,232,222,'+(.7*a)+')';
    for(let k=0;k<12;k++){const h=hash(k,x,y), h2=hash(y,k,x); c.fillRect(x-.2+h*.4,y-.12+h2*.3,.03,.03);}
    if(!icon){const tw=(Math.sin(tm*3+x*5)+1)/2; c.fillStyle='rgba(255,255,255,'+(.8*tw*a)+')'; const k=Math.floor(tm*.7+x)%16, ang=k/16*TAU2; const sx=x+Math.cos(ang)*.34, sy=y+.04+Math.sin(ang)*.25; c.fillRect(sx-.05,sy-.004,.1,.008); c.fillRect(sx-.004,sy-.05,.008,.1);}
  }else if(t.type==='chime'){
    plinth(c,x,y+.02,.3);
    const BN=[226,214,188];
    tendril(c,MW,[[x-.25,y+.14],[x-.24,y-.2],[x-.22,y-.44]],.085,.07,BN,{base:-.1,round:true});
    tendril(c,MW,[[x+.25,y+.14],[x+.24,y-.2],[x+.22,y-.44]],.085,.07,BN,{base:-.1,round:true});
    tendril(c,MW,[[x-.31,y-.44],[x,y-.47],[x+.31,y-.44]],.08,.08,BN,{base:-.05,round:true});
    skull(c,MW,x,y-.53,.09,BN);
    const jig=(t.ring>0?Math.sin(tm*40)*.12:0);
    for(let i=0;i<4;i++){const bx=x-.14+i*.093, sw=Math.sin(tm*2+i)*.04+jig*(i%2?1:-1), L=.24+(i%2)*.07;
      c.strokeStyle='rgba(40,32,26,.9)'; c.lineWidth=.012; c.beginPath(); c.moveTo(bx,y-.44); c.lineTo(bx+sw,y-.44+L*.35); c.stroke();
      tendril(c,MW,[[bx+sw,y-.44+L*.35],[bx+sw*1.6,y-.44+L]],.055,.045,BN,{base:-.08,round:true});
      blob(c,MW,BN,bx+sw*1.6,y-.44+L,.035,.03);}
    if(t.ring>0&&!icon){c.strokeStyle='rgba(236,232,222,'+(t.ring*1.5)+')'; c.lineWidth=.02; c.beginPath(); c.arc(x,y-.25,.45+(.3-t.ring),0,TAU2); c.stroke();}
  }else if(t.type==='censer'){
    plinth(c,x,y+.02,.3);
    c.strokeStyle='#26201c'; c.lineWidth=.04; c.lineCap='round';
    c.beginPath(); c.moveTo(x-.2,y+.14); c.lineTo(x-.12,y-.04); c.moveTo(x+.2,y+.14); c.lineTo(x+.12,y-.04); c.moveTo(x,y+.18); c.lineTo(x,y-.02); c.stroke();
    const bg=c.createLinearGradient(x-.26,0,x+.26,0); bg.addColorStop(0,'#5a4a3e'); bg.addColorStop(.4,'#3a2e26'); bg.addColorStop(1,'#151110');
    c.fillStyle=bg; c.beginPath(); c.moveTo(x-.27,y-.12); c.quadraticCurveTo(x-.24,y+.06,x,y+.06); c.quadraticCurveTo(x+.24,y+.06,x+.27,y-.12); c.closePath(); c.fill();
    const cg=c.createRadialGradient(x,y-.13,0,x,y-.12,.26); cg.addColorStop(0,'#ffe2a0'); cg.addColorStop(.4,'#f07a2a'); cg.addColorStop(1,'#5a1a08');
    c.fillStyle=cg; c.beginPath(); c.ellipse(x,y-.12,.26,.08,0,0,TAU2); c.fill();
    c.strokeStyle='#6a5444'; c.lineWidth=.02; c.beginPath(); c.ellipse(x,y-.12,.27,.085,0,0,TAU2); c.stroke();
    if(!icon){
      c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x,y-.15,0,x,y-.15,.4); gl.addColorStop(0,'rgba(255,120,40,.25)'); gl.addColorStop(1,'rgba(255,90,30,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,y-.15,.4,0,TAU2); c.fill(); c.restore();
      for(let k=0;k<4;k++){const p=(tm*.45+k/4)%1; c.fillStyle='rgba(120,110,104,'+(.32*(1-p))+')'; c.beginPath(); c.arc(x+Math.sin(tm*.9+k*2)*.1*p,y-.2-p*.6,.06+p*.12,0,TAU2); c.fill();}
      for(let k=0;k<3;k++){const p=(tm*.8+k/3)%1; c.fillStyle='rgba(255,180,90,'+(1-p)+')'; c.fillRect(x+Math.sin(k*3+tm)*.12,y-.18-p*.45,.02,.02);}
    }
  }else if(t.type==='pylon'){
    /* an iron lattice mast hung with porcelain, a copper ball crowning it, a Leyden jar of stored lightning at its foot */
    const on=icon||!t.dark, ph=(tm||0)*2.3+x*3;
    plinth(c,x,y+.02,.26);
    c.lineCap='round';
    for(const [w,col] of [[.05,'#1c1918'],[.03,'#4a4440']]){c.strokeStyle=col; c.lineWidth=w; c.beginPath(); c.moveTo(x-.16,y+.08); c.lineTo(x-.035,y-.6); c.moveTo(x+.16,y+.08); c.lineTo(x+.035,y-.6); c.stroke();}
    c.strokeStyle='#5a524c'; c.lineWidth=.02; c.beginPath();
    for(let k=0;k<5;k++){const y0=y+.08-k*.136, y1=y+.08-(k+1)*.136, w0=.16-.125*(k/5), w1=.16-.125*((k+1)/5); c.moveTo(x-w0,y0); c.lineTo(x+w1,y1); c.moveTo(x+w0,y0); c.lineTo(x-w1,y1);} c.stroke();
    for(const [yy,w] of [[-.26,.1],[-.4,.085],[-.53,.07]]){const ig=c.createLinearGradient(x-w,0,x+w,0); ig.addColorStop(0,'#f2f6ec'); ig.addColorStop(.5,'#c8d8c0'); ig.addColorStop(1,'#7c8c78');
      c.fillStyle=ig; c.beginPath(); c.ellipse(x,y+yy,w,.03,0,0,TAU2); c.fill(); c.fillStyle='rgba(60,70,60,.6)'; c.beginPath(); c.ellipse(x,y+yy+.012,w*.8,.016,0,0,Math.PI); c.fill();}
    const ballY=y-.68;
    if(on&&!icon){c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x,ballY,0,x,ballY,.42); gl.addColorStop(0,'rgba(150,200,255,'+(.35+.12*Math.sin(ph*3))+')'); gl.addColorStop(1,'rgba(80,130,255,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,ballY,.42,0,TAU2); c.fill(); c.restore();}
    const bg=c.createRadialGradient(x-.025,ballY-.025,0,x,ballY,.075); bg.addColorStop(0,on?'#ffe0b8':'#8a7060'); bg.addColorStop(.5,'#c07a3a'); bg.addColorStop(1,'#5a3418');
    c.fillStyle=bg; c.beginPath(); c.arc(x,ballY,.075,0,TAU2); c.fill();
    /* the jar */
    const jx=x+.2, jy=y-.06;
    c.fillStyle='rgba(200,220,235,.35)'; c.fillRect(jx-.06,jy-.16,.12,.2); c.fillStyle='#b87333'; c.fillRect(jx-.06,jy-.06,.12,.1);
    if(on){c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(140,190,255,'+(.4+.25*Math.sin(ph*5))+')'; c.fillRect(jx-.045,jy-.15,.09,.09); c.restore();}
    c.strokeStyle='#2c2826'; c.lineWidth=.02; c.beginPath(); c.moveTo(jx,jy-.16); c.lineTo(jx,jy-.22); c.quadraticCurveTo(x+.1,y-.3,x+.04,y-.34); c.stroke();
    c.fillStyle='#3a3634'; c.fillRect(jx-.065,jy-.18,.13,.025);
    /* a crackle now and then between the ball and the top insulator */
    if(on&&!icon&&hash(Math.floor((tm||0)*7),x,y)>.6){c.save(); c.globalCompositeOperation='lighter'; c.strokeStyle='rgba(210,230,255,.9)'; c.lineWidth=.016; c.beginPath(); c.moveTo(x+.05,ballY+.03);
      for(let k=1;k<=4;k++)c.lineTo(x+.05+(hash(k,Math.floor((tm||0)*30),x)-.5)*.12,ballY+.03+k*.04); c.stroke(); c.restore();}
  }else if(t.type==='mirror'){
    /* an iron stand on a turntable; the glass is drawn turned as it truly stands, so its angle reads at a glance */
    plinth(c,x,y+.02,.24);
    const out=!icon&&t.dark, rot=icon?.6:(t.rot!=null?t.rot:0), lock=!icon&&typeof F!=='undefined'&&F&&F.phase==='wave';
    c.strokeStyle=lock?'rgba(176,138,72,.5)':'rgba(176,138,72,.9)'; c.lineWidth=.02; c.beginPath(); c.ellipse(x,y+.02,.24,.13,0,0,TAU2); c.stroke();
    c.fillStyle='#2a2522'; c.fillRect(x-.022,y-.26,.044,.28);
    c.save(); c.translate(x,y-.28); c.rotate(rot);
    c.fillStyle='#6a5028'; c.beginPath(); c.ellipse(0,0,.25,.075,0,0,TAU2); c.fill();
    const mg=c.createLinearGradient(-.22,-.06,.22,.06); mg.addColorStop(0,out?'#4a4c4e':'#f4f0e4'); mg.addColorStop(.5,out?'#2e3032':'#b8c0c4'); mg.addColorStop(1,out?'#1c1e20':'#7e868a');
    c.fillStyle=mg; c.beginPath(); c.ellipse(0,0,.21,.05,0,0,TAU2); c.fill();
    if(!out){c.fillStyle='rgba(255,250,230,'+(icon?.8:.5+.35*Math.sin((tm||0)*6+x))+')'; c.beginPath(); c.ellipse(-.08,-.01,.06,.012,0,0,TAU2); c.fill();}
    c.restore();
  }else if(t.type==='risen'){
    /* a heap of the dead stood up: a ribcage, a skull, arms hanging to the ground; it lunges when it bites */
    const lunge=!icon&&t.snap>0?.06:0, bob=icon?0:Math.sin((tm||0)*2.5+x)*.015, ax=Math.cos(t.ang||0)*lunge, hx=x+ax, hy=y+bob;
    c.fillStyle='rgba(20,16,12,.5)'; c.beginPath(); c.ellipse(x,y+.12,.3,.12,0,0,TAU2); c.fill();
    c.lineCap='round';
    for(const [w,col] of [[.075,'rgba(10,8,6,.6)'],[.045,'#d8ccaa']]){c.strokeStyle=col; c.lineWidth=w;
      c.beginPath(); c.moveTo(hx,hy-.38); c.lineTo(hx,hy+.06); c.stroke();
      c.beginPath(); c.moveTo(hx-.06,hy-.3); c.quadraticCurveTo(hx-.24,hy-.1,hx-.2+ax*2,hy+.1); c.moveTo(hx+.06,hy-.3); c.quadraticCurveTo(hx+.24,hy-.1,hx+.2+ax*2,hy+.1); c.stroke();}
    c.strokeStyle='#cfc3a0'; c.lineWidth=.024;
    for(let k=0;k<4;k++){const ry=hy-.27+k*.075, rw=.13-k*.015; c.beginPath(); c.ellipse(hx,ry,rw,.035,0,Math.PI*.05,Math.PI*.95); c.stroke();}
    const sk=c.createRadialGradient(hx-.04,hy-.5,0,hx,hy-.46,.14); sk.addColorStop(0,'#f2ead4'); sk.addColorStop(1,'#9e9274');
    c.fillStyle=sk; c.beginPath(); c.ellipse(hx,hy-.47,.11,.1,0,0,TAU2); c.fill(); c.fillRect(hx-.06,hy-.42,.12,.05);
    c.fillStyle='#120e0c'; c.beginPath(); c.ellipse(hx-.04,hy-.48,.028,.024,0,0,TAU2); c.ellipse(hx+.04,hy-.48,.028,.024,0,0,TAU2); c.fill();
    if(!icon){c.fillStyle='rgba(170,230,170,'+(.55+.3*Math.sin((tm||0)*5+x))+')'; c.beginPath(); c.arc(hx-.04,hy-.48,.012,0,TAU2); c.arc(hx+.04,hy-.48,.012,0,TAU2); c.fill();}
  }else if(t.type==='grasp'){
    /* arms of the dead reaching up out of the path; they close when they seize something */
    const n=icon?4:Math.max(1,Math.min(4,Math.ceil((t.grips||GRASP_GRIPS)/1.5))), clench=!icon&&t.snap>0?1:0;
    c.fillStyle='rgba(20,16,12,.55)'; c.beginPath(); c.ellipse(x,y+.06,.36,.2,0,0,TAU2); c.fill();
    c.lineCap='round'; c.lineJoin='round';
    for(let k=0;k<n;k++){
      const a=(k/n)*TAU2+.4, bx=x+Math.cos(a)*.2, byy=y+.04+Math.sin(a)*.11, sway=icon?0:Math.sin((tm||0)*2.2+k*1.7)*.04;
      const ex=bx+(x-bx)*(.25+.45*clench)+sway, ey=byy-.36+.1*clench, elx=(bx+ex)/2+(k%2?.06:-.06), ely=(byy+ey)/2;
      for(const [w,col] of [[.07,'rgba(10,8,6,.6)'],[.042,'#d8ccaa']]){c.strokeStyle=col; c.lineWidth=w; c.beginPath(); c.moveTo(bx,byy); c.lineTo(elx,ely); c.lineTo(ex,ey); c.stroke();}
      c.strokeStyle='#e8dec4'; c.lineWidth=.018;
      for(let f=-1;f<=1;f++){const fa=-Math.PI/2+f*.5+(clench?f*-.35:0); c.beginPath(); c.moveTo(ex,ey); c.lineTo(ex+Math.cos(fa)*.08,ey+Math.sin(fa)*.08+(clench?.03:0)); c.stroke();}
    }
  }else if(t.type==='trap'){
    /* rusted jaws, flat and open when set, clamped shut while they reset */
    const armed=icon||!(t.cd>0), jit=t.snap>0?Math.sin(tm*90)*.02:0;
    c.fillStyle='rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x,y+.06,.36,.2,0,0,TAU2); c.fill();
    c.strokeStyle='#2a2420'; c.lineWidth=.025;
    for(let k=0;k<4;k++){c.beginPath(); c.ellipse(x+.24+k*.05,y-.06-k*.05,.03,.018,-.7,0,TAU2); c.stroke();}
    c.fillStyle='#3a332c'; c.fillRect(x+.42,y-.28,.04,.14); c.fillStyle='#6a5a48'; c.fillRect(x+.42,y-.28,.04,.025);
    const pg=c.createRadialGradient(x-.05,y-.04,0,x,y,.24); pg.addColorStop(0,'#6a625a'); pg.addColorStop(1,'#24201c');
    c.fillStyle=pg; c.beginPath(); c.ellipse(x,y,.22,.13,0,0,TAU2); c.fill();
    c.fillStyle='#7a4a2a'; c.beginPath(); c.ellipse(x,y,.09,.055,0,0,TAU2); c.fill();
    if(armed){
      c.lineWidth=.05; c.strokeStyle='#4a423a';
      c.beginPath(); c.ellipse(x,y,.32,.19,0,Math.PI*.55,Math.PI*1.45); c.stroke();
      c.beginPath(); c.ellipse(x,y,.32,.19,0,-Math.PI*.45,Math.PI*.45); c.stroke();
      c.strokeStyle='#8a8076'; c.lineWidth=.014;
      c.beginPath(); c.ellipse(x,y-.008,.32,.19,0,Math.PI*.6,Math.PI*1.4); c.stroke();
      c.fillStyle='#cfc4b0';
      for(let k=0;k<12;k++){const a=k/12*TAU2; if(Math.abs(Math.cos(a))<.25)continue; const px=x+Math.cos(a)*.31, py=y+Math.sin(a)*.18;
        c.beginPath(); c.moveTo(px-Math.sin(a)*.025,py+Math.cos(a)*.015); c.lineTo(x+Math.cos(a)*.22,y+Math.sin(a)*.13); c.lineTo(px+Math.sin(a)*.025,py-Math.cos(a)*.015); c.closePath(); c.fill();}
    }else{
      c.save(); c.translate(jit,0);
      const jg=c.createLinearGradient(x,y-.24,x,y+.05); jg.addColorStop(0,'#6a625a'); jg.addColorStop(1,'#2a2420');
      c.fillStyle=jg; c.beginPath(); c.moveTo(x-.3,y); c.quadraticCurveTo(x,y-.34,x+.3,y); c.lineTo(x+.26,y+.02); c.quadraticCurveTo(x,y-.26,x-.26,y+.02); c.closePath(); c.fill();
      c.strokeStyle='#cfc4b0'; c.lineWidth=.016; c.beginPath();
      for(let k=0;k<=8;k++){const px=x-.22+k*.055, py=y-.1-(1-Math.abs(k-4)/4)*.09+(k%2?.035:0); k?c.lineTo(px,py):c.moveTo(px,py);} c.stroke();
      c.restore();
      if(!icon){const pr=1-clamp(t.cd/wstat(t).reset,0,1); c.strokeStyle='rgba(237,180,90,.6)'; c.lineWidth=.025; c.beginPath(); c.arc(x,y+.02,.36,-Math.PI/2,-Math.PI/2+pr*TAU2); c.stroke();}
    }
  }else if(t.type==='trypot'){
    /* a squat iron pot on a ring of bricks, fire licking under it, rendered oil glinting in the mouth */
    const out=!icon&&t.dark;
    c.fillStyle='#3a2a22'; for(const q of [[-.22,.1],[0,.14],[.22,.1],[-.12,.16],[.12,.16]]){c.beginPath(); c.ellipse(x+q[0],y+q[1],.09,.05,0,0,TAU2); c.fill();}
    if(!out){const fl=icon?0:Math.sin((tm||0)*9+x)*.02;
      c.save(); c.globalCompositeOperation='lighter';
      const fg=c.createRadialGradient(x,y+.1,0,x,y+.1,.3); fg.addColorStop(0,'rgba(255,170,70,.7)'); fg.addColorStop(1,'rgba(230,90,30,0)');
      c.fillStyle=fg; c.beginPath(); c.ellipse(x,y+.1,.3,.14,0,0,TAU2); c.fill();
      c.fillStyle='rgba(255,200,110,.85)'; for(const k of [-.1,0,.1]){c.beginPath(); c.moveTo(x+k-.04,y+.12); c.quadraticCurveTo(x+k,y-.02+fl,x+k+.04,y+.12); c.fill();}
      c.restore();}
    const pg=c.createLinearGradient(x-.3,0,x+.3,0); pg.addColorStop(0,'#5a5450'); pg.addColorStop(.4,'#2e2a28'); pg.addColorStop(1,'#141212');
    c.fillStyle=pg; c.beginPath(); c.moveTo(x-.3,y-.2); c.quadraticCurveTo(x-.32,y+.08,x,y+.08); c.quadraticCurveTo(x+.32,y+.08,x+.3,y-.2); c.closePath(); c.fill();
    c.fillStyle='#7a7068'; c.fillRect(x-.33,y-.23,.66,.05);
    c.fillStyle='#120c08'; c.beginPath(); c.ellipse(x,y-.2,.28,.07,0,0,TAU2); c.fill();
    const m=icon?2:(t.meas||0);
    if(m){c.fillStyle='rgba(232,192,96,'+(.35+.2*m)+')'; c.beginPath(); c.ellipse(x,y-.2,.24*(m/POT_MAX)+.06,.05,0,0,TAU2); c.fill();}
    c.strokeStyle='#8a7e72'; c.lineWidth=.02; c.beginPath(); c.arc(x-.33,y-.16,.05,Math.PI*.5,Math.PI*1.5); c.stroke(); c.beginPath(); c.arc(x+.33,y-.16,.05,-Math.PI*.5,Math.PI*.5); c.stroke();
    if(!icon){for(let k=0;k<POT_MAX;k++){c.fillStyle=k<m?'#e8c060':'rgba(120,110,100,.5)'; c.beginPath(); c.arc(x-.18+k*.12,y+.3,.035,0,TAU2); c.fill();}
      const pr=clamp((t.render||0)/POT_MEASURE,0,1); if(pr>0){c.strokeStyle='rgba(232,192,96,.7)'; c.lineWidth=.03; c.beginPath(); c.arc(x,y-.05,.4,-Math.PI/2,-Math.PI/2+pr*TAU2); c.stroke();}}
    if(!icon&&!out){c.strokeStyle='rgba(160,150,140,.35)'; c.lineWidth=.03; const ph=((tm||0)*.6)%1; c.beginPath(); c.moveTo(x+.05,y-.25); c.quadraticCurveTo(x+.15,y-.4-ph*.2,x,y-.55-ph*.25); c.stroke();}
    if(!icon&&t.ping>0){c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,210,110,'+(.5*t.ping)+')'; c.beginPath(); c.ellipse(x,y-.22,.3,.09,0,0,TAU2); c.fill(); c.restore();}
  }else if(t.type==='tithe'){
    plinth(c,x,y+.02,.28);
    const pg=c.createLinearGradient(x-.09,0,x+.09,0); pg.addColorStop(0,'#8a7e70'); pg.addColorStop(1,'#3a332c');
    c.fillStyle=pg; c.fillRect(x-.07,y-.14,.14,.28);
    const bg=c.createLinearGradient(x-.3,0,x+.3,0); bg.addColorStop(0,'#d8a860'); bg.addColorStop(.45,'#8a5a28'); bg.addColorStop(1,'#3a2410');
    c.fillStyle=bg; c.beginPath(); c.moveTo(x-.31,y-.22); c.quadraticCurveTo(x-.27,y-.03,x,y-.03); c.quadraticCurveTo(x+.27,y-.03,x+.31,y-.22); c.closePath(); c.fill();
    c.fillStyle='#2a0505'; c.beginPath(); c.ellipse(x,y-.22,.29,.075,0,0,TAU2); c.fill();
    c.fillStyle='rgba(170,30,20,.5)'; c.beginPath(); c.ellipse(x-.06,y-.23,.16,.035,0,0,TAU2); c.fill();
    for(const q of [[-.14,-.21],[.02,-.24],[.13,-.2],[-.03,-.19],[.19,-.235]]){c.fillStyle='#e8c060'; c.beginPath(); c.ellipse(x+q[0],y+q[1],.045,.022,0,0,TAU2); c.fill(); c.fillStyle='#8a6420'; c.fillRect(x+q[0]-.03,y+q[1]+.006,.06,.008);}
    c.strokeStyle='#e0b070'; c.lineWidth=.02; c.beginPath(); c.ellipse(x,y-.22,.3,.08,0,0,TAU2); c.stroke();
    if(!icon&&t.ping>0){c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x,y-.25,0,x,y-.25,.5); gl.addColorStop(0,'rgba(255,210,110,'+(.5*t.ping)+')'); gl.addColorStop(1,'rgba(255,190,80,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,y-.25,.5,0,TAU2); c.fill(); c.restore();
      for(let k=0;k<3;k++){const pp=1-t.ping/.6; c.fillStyle='rgba(255,230,150,'+t.ping+')'; c.fillRect(x-.15+k*.15,y-.3-pp*.35-k*.05,.03,.03);}}
  }else if(t.type==='effigy'){
    c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x,y+.2,.26,.1,0,0,TAU2); c.fill();
    c.fillStyle='#2a2018'; c.beginPath(); c.ellipse(x,y+.17,.2,.08,0,0,TAU2); c.fill();
    c.strokeStyle='#4a3826'; c.lineCap='round'; c.lineWidth=.05; c.beginPath(); c.moveTo(x,y+.18); c.lineTo(x+.01,y-.52); c.stroke();
    c.lineWidth=.035; c.beginPath(); c.moveTo(x-.27,y-.18); c.lineTo(x+.27,y-.24); c.stroke();
    c.lineWidth=.018; c.beginPath(); c.moveTo(x-.27,y-.18); c.lineTo(x-.33,y-.24); c.moveTo(x-.27,y-.18); c.lineTo(x-.33,y-.13); c.moveTo(x+.27,y-.24); c.lineTo(x+.33,y-.3); c.moveTo(x+.27,y-.24); c.lineTo(x+.34,y-.2); c.stroke();
    const bg=c.createLinearGradient(x-.12,y-.3,x+.12,y+.05); bg.addColorStop(0,'#b09a6c'); bg.addColorStop(1,'#4e4028');
    c.fillStyle=bg; c.beginPath(); c.moveTo(x-.1,y-.27); c.quadraticCurveTo(x-.16,y-.05,x-.11,y+.06); c.lineTo(x+.11,y+.06); c.quadraticCurveTo(x+.16,y-.05,x+.1,y-.27); c.closePath(); c.fill();
    c.strokeStyle='rgba(40,28,16,.7)'; c.lineWidth=.012; c.setLineDash([.025,.02]); c.beginPath(); c.moveTo(x,y-.26); c.lineTo(x,y+.05); c.stroke(); c.setLineDash([]);
    const hg=c.createRadialGradient(x-.03,y-.42,0,x,y-.38,.13); hg.addColorStop(0,'#c0a878'); hg.addColorStop(1,'#5a4a30');
    c.fillStyle=hg; c.beginPath(); c.arc(x,y-.38,.12,0,TAU2); c.fill();
    const pulse=icon?1:.75+.25*Math.sin(tm*3+x);
    for(const ex of [-.045,.045]){
      if(!icon){c.save(); c.globalCompositeOperation='lighter'; const eg=c.createRadialGradient(x+ex,y-.39,0,x+ex,y-.39,.08); eg.addColorStop(0,'rgba(150,255,110,'+(.55*pulse)+')'); eg.addColorStop(1,'rgba(120,255,90,0)'); c.fillStyle=eg; c.beginPath(); c.arc(x+ex,y-.39,.08,0,TAU2); c.fill(); c.restore();}
      c.strokeStyle='rgba(170,255,130,'+pulse+')'; c.lineWidth=.016; c.beginPath(); c.moveTo(x+ex-.022,y-.41); c.lineTo(x+ex+.022,y-.37); c.moveTo(x+ex+.022,y-.41); c.lineTo(x+ex-.022,y-.37); c.stroke();}
    c.strokeStyle='#2a1a10'; c.lineWidth=.012; c.beginPath(); c.moveTo(x-.05,y-.32); for(let k=1;k<=5;k++)c.lineTo(x-.05+k*.02,y-.32+(k%2?.012:0)); c.stroke();
    for(const q of [[-.05,-.15,.6,'#c03030'],[.06,-.08,2.4,'#e8e0c8'],[-.02,-.42,-.4,'#a070e0'],[.04,-.2,1.2,'#c03030']]){
      const ax=x+q[0], ay=y+q[1], dx2=Math.cos(q[2])*.11, dy2=Math.sin(q[2])*.11;
      c.strokeStyle='#c8c8c8'; c.lineWidth=.01; c.beginPath(); c.moveTo(ax,ay); c.lineTo(ax+dx2,ay+dy2); c.stroke();
      c.fillStyle=q[3]; c.beginPath(); c.arc(ax+dx2,ay+dy2,.018,0,TAU2); c.fill();}
    for(const hx of [-.24,.24]){const hy=hx<0?-.17:-.23, sw=Math.sin(tm*2+hx*9)*.02; c.strokeStyle='rgba(60,50,40,.9)'; c.lineWidth=.008; c.beginPath(); c.moveTo(x+hx,y+hy); c.lineTo(x+hx+sw,y+hy+.1); c.stroke(); blob(c,MW,[222,210,184],x+hx+sw,y+hy+.12,.022,.03);}
  }else if(t.type==='coil'){
    plinth(c,x,y+.02,.28);
    c.fillStyle='#24221f'; c.beginPath(); c.ellipse(x,y+.07,.17,.075,0,0,TAU2); c.fill();
    c.fillStyle='#3a3632'; c.fillRect(x-.035,y-.42,.07,.5);
    for(let k=0;k<8;k++){const yy=y+.04-k*.055; c.strokeStyle=k%2?'#a8642a':'#e09a52'; c.lineWidth=.032; c.beginPath(); c.ellipse(x,yy,.11-k*.004,.034,0,0,TAU2); c.stroke();}
    const on=icon?.6:(t.ring>0?1:.45+.15*Math.sin(tm*20));
    if(!icon){c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x,y-.5,0,x,y-.5,.42); gl.addColorStop(0,'rgba(150,180,255,'+(.42*on)+')'); gl.addColorStop(1,'rgba(120,140,255,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,y-.5,.42,0,TAU2); c.fill(); c.restore();}
    const sg=c.createRadialGradient(x-.035,y-.54,0,x,y-.5,.11); sg.addColorStop(0,'#ffffff'); sg.addColorStop(.35,'rgba(190,210,255,.95)'); sg.addColorStop(1,'rgba(70,90,170,.9)');
    c.fillStyle=sg; c.beginPath(); c.arc(x,y-.5,.1,0,TAU2); c.fill();
    c.strokeStyle='#8a6a3a'; c.lineWidth=.02; c.beginPath(); c.ellipse(x,y-.42,.07,.025,0,0,TAU2); c.stroke();
    if(!icon){const n=t.ring>0?4:2, sd=Math.floor(tm*14);
      c.save(); c.globalCompositeOperation='lighter'; c.strokeStyle='rgba(210,225,255,'+(.5+.5*on)+')'; c.lineWidth=.014;
      for(let k=0;k<n;k++){const a=hash(sd,k,x)*TAU2; let px=x+Math.cos(a)*.1, py=y-.5+Math.sin(a)*.1; c.beginPath(); c.moveTo(px,py); for(let j=0;j<3;j++){px+=Math.cos(a)*.07+(hash(sd,j,k)-.5)*.08; py+=Math.sin(a)*.07+(hash(k,sd,j)-.5)*.08; c.lineTo(px,py);} c.stroke();}
      c.restore();}
  }else if(t.type==='lance'){
    plinth(c,x,y+.02,.38);
    const dg=c.createLinearGradient(x-.3,0,x+.3,0); dg.addColorStop(0,'#5a4028'); dg.addColorStop(.4,'#3a2818'); dg.addColorStop(1,'#1a120a');
    c.fillStyle=dg; c.fillRect(x-.3,y-.05,.6,.16); c.beginPath(); c.ellipse(x,y+.11,.3,.12,0,0,Math.PI); c.fill();
    c.fillStyle='#2a2522'; c.fillRect(x-.3,y+.01,.6,.03);
    c.fillStyle='#5a4028'; c.beginPath(); c.ellipse(x,y-.05,.3,.13,0,0,TAU2); c.fill();
    c.strokeStyle='#c8b080'; c.lineWidth=.02; c.beginPath(); c.ellipse(x+.12,y-.05,.09,.04,0,0,TAU2); c.stroke(); c.beginPath(); c.ellipse(x+.12,y-.06,.06,.025,0,0,TAU2); c.stroke();
    c.save(); c.translate(x,y-.14); c.rotate(icon?-.5:(t.ang||0)); c.scale(1,.86); c.translate(-(t.recoil>0?t.recoil*.4:0),0);
    c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(-.24,-.02,.7,.14);
    c.fillStyle='#4a321e'; c.fillRect(-.26,-.1,.26,.2);
    const bg2=c.createLinearGradient(0,-.08,0,.08); bg2.addColorStop(0,'#6a6660'); bg2.addColorStop(.4,'#3a3734'); bg2.addColorStop(1,'#141312');
    c.fillStyle=bg2; c.fillRect(-.14,-.075,.56,.15);
    c.fillStyle='#24221f'; c.fillRect(-.02,-.085,.04,.17); c.fillRect(.24,-.085,.04,.17); c.fillRect(.38,-.09,.05,.18);
    c.fillStyle='#e8e2d4'; c.beginPath(); c.moveTo(.43,-.07); c.lineTo(.62,0); c.lineTo(.43,.07); c.lineTo(.48,0); c.closePath(); c.fill();
    c.fillStyle='#b8b0a0'; c.beginPath(); c.moveTo(.47,-.03); c.lineTo(.43,-.11); c.lineTo(.52,-.03); c.closePath(); c.fill(); c.beginPath(); c.moveTo(.47,.03); c.lineTo(.43,.11); c.lineTo(.52,.03); c.closePath(); c.fill();
    c.restore();
  }
  if(!icon){
    const n=brSum(t);
    if(n){c.fillStyle='#EDB45A'; for(let i=0;i<n;i++){c.beginPath(); c.arc(x-(n-1)*.055+i*.11,y+.4,.03,0,TAU2); c.fill();}}
  }
}
