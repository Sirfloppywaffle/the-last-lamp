/* ---- the bestiary. ext: sprite half-size in body radii. period: seconds per animation loop.
   flip: the creature has a front, so it turns to face the way it walks. live: painted every frame. ---- */
const TAU2=Math.PI*2;
const ART={
crawler:{ext:1.8,period:1.2,frames:12,flip:true,draw(c,w,M){
  /* a drowned corpse that crawls on all fours, elbows high like a spider's */
  const SK=[96,112,112], HAIR=[14,16,16];
  const limb=(sx,sy,ex,ey,hx,hy,wd,A,front)=>{
    tendril(c,M,[[sx,sy],[(sx+ex)/2,(sy+ey)/2],[ex,ey]],wd*1.15,wd*.62,A,{base:-.18,ridge:.12});
    tendril(c,M,[[ex,ey],[(ex+hx)/2,(ey+hy)/2+.04],[hx,hy]],wd*.66,wd*.42,A,{base:-.18,ridge:.12});
    if(!M.sil){c.fillStyle=rgba(lit(A,.05)); c.beginPath(); c.arc(ex,ey,wd*.36,0,TAU2); c.fill();}
    if(front)for(let f=0;f<3;f++)tendril(c,M,[[hx,hy],[hx+.14+f*.02,hy-.06+f*.07],[hx+.22+f*.03,hy+.02+f*.07]],wd*.22,wd*.08,A,{base:0});
  };
  const g1=Math.sin(w), g2=Math.sin(w+Math.PI);
  const L=(p)=>Math.max(0,p)*.16, S=(p)=>Math.cos(Math.asin(Math.max(-1,Math.min(1,p))))*0+p*.16;
  /* far limbs, behind the body */
  limb(.42,-.16,.6,-.86-L(g2),.98+S(g2),-.36,.22,lit(SK,-.35),true);
  limb(-.52,-.12,-.4,-.8-L(g1),-.82-S(g1),-.34,.24,lit(SK,-.35),false);
  occl(c,M,0,.38,1.05,.36,.45);
  /* the torso: starved, the spine and shoulder blades pushing through */
  blob(c,M,SK,-.08,-.02,.7,.36,{hi:.28});
  blob(c,M,lit(SK,-.04),.3,-.14,.24,.16,{hi:.35});
  blob(c,M,lit(SK,-.04),.05,-.17,.2,.13,{hi:.35});
  if(!M.sil){for(const b of [[-.4,.05,.16,.1],[.0,.12,.12,.07],[-.6,-.12,.1,.07]]){c.fillStyle='rgba(60,40,70,.35)'; ell(c,b[0],b[1],b[2],b[3]); c.fill();}}
  if(!M.sil){
    c.strokeStyle=rgba(lit(SK,-.65),.4); c.lineWidth=.03;
    for(let i=0;i<5;i++){const x=-.48+i*.15; c.beginPath(); c.moveTo(x+.04,.02); c.quadraticCurveTo(x+.1,.18,x+.02,.28); c.stroke();}
    for(let i=0;i<8;i++)blob(c,M,lit(SK,.12),-.66+i*.15,-.3+Math.sin(i*.7)*.02,.045,.04,{hi:.5});
  }
  spec(c,M,-.25,-.24,.3,.06,.3,-.08);
  /* head hangs low; the jaw hangs lower */
  const hx=.78, hy=.1, jaw=.08+.1*Math.max(0,Math.sin(w*2));
  blob(c,M,lit(SK,-.06),hx,hy,.27,.25,{hi:.5});
  maw(c,M,hx+.14,hy+.14+jaw*.5,.13,.06+jaw,{inner:'#100605',rim:'#3a1612'});
  fangs(c,M,hx+.04,hy+.1,hx+.26,hy+.12,4,.06,0,1,{vary:true,col:'#cfc6a8'});
  fangs(c,M,hx+.04,hy+.18+jaw*1.2,hx+.24,hy+.18+jaw*1.2,3,.05,0,-1,{vary:true,col:'#cfc6a8'});
  /* a curtain of black wet hair over the face, dragging on the ground */
  const hw=Math.sin(w)*.03;
  c.beginPath(); c.moveTo(hx-.3,hy-.12); c.quadraticCurveTo(hx-.05,hy-.42,hx+.24,hy-.2);
  c.quadraticCurveTo(hx+.34+hw,hy+.2,hx+.3+hw*2,hy+.62);
  for(let i=0;i<6;i++){c.lineTo(hx+.26-i*.09+hw*2,hy+.56+(i%2?.12:0));}
  c.quadraticCurveTo(hx-.32,hy+.2,hx-.3,hy-.12); c.closePath();
  if(M.sil){c.fillStyle=rgba(SILC);} else {const gh=c.createLinearGradient(hx,hy-.4,hx,hy+.65); gh.addColorStop(0,'#2a2e2c'); gh.addColorStop(.4,'#0d0f0f'); gh.addColorStop(1,'rgba(8,9,9,.85)'); c.fillStyle=gh;}
  c.fill();
  if(!M.sil){c.strokeStyle='rgba(120,140,135,.28)'; c.lineWidth=.02; for(let i=0;i<6;i++){const x0=hx-.2+i*.08; c.beginPath(); c.moveTo(x0,hy-.25); c.quadraticCurveTo(x0+.06+hw,hy+.15,x0+.03+hw*2,hy+.55); c.stroke();}}
  /* one pale eye shows through the hair */
  eyeG(c,M,hx+.16,hy+.02,.06,{sclera:[226,230,214],iris:[214,218,200],irisR:.25,pupil:'round'});
  /* near limbs, in front */
  limb(.38,.16,.56,-.18-L(g1),.92+S(g1),.6,.24,SK,true);
  limb(-.5,.14,-.36,-.16-L(g2),-.8-S(g2),.58,.26,SK,false);
}},

skitter:{ext:2.1,period:.42,frames:10,flip:true,draw(c,w,M){
  const CH=[150,112,62];
  const legAng=[-.75,-1.35,-1.9,-2.45];
  const legDraw=(i,s)=>{const p=i*1.7+(s>0?Math.PI:0), sw=Math.sin(w+p)*.16, lift=Math.max(0,Math.cos(w+p))*.12;
    const ang=s>0?-legAng[i]:legAng[i];
    const A2=ang+sw, cx=-.05, cy=.04;
    const hx=cx+Math.cos(A2)*.3, hy=cy+Math.sin(A2)*.24;
    const kx=cx+Math.cos(A2)*.95, ky=cy+Math.sin(A2)*.7-.42-lift;
    const fx=cx+Math.cos(A2)*1.55, fy=cy+Math.sin(A2)*1.0+.1;
    leg(c,M,hx,hy,kx,ky,fx,fy,.2,lit(CH,-.5));};
  for(let i=0;i<4;i++)legDraw(i,-1);
  occl(c,M,0,.35,1,.35,.4);
  /* swollen abdomen with banded chitin and a red mark */
  blob(c,M,CH,-.48,.02,.64,.52,{hi:.65});
  if(!M.sil){
    c.strokeStyle=rgba(lit(CH,-.6),.6); c.lineWidth=.045;
    for(let k=0;k<3;k++){c.beginPath(); c.ellipse(-.48,.02,.2+k*.16,.42,0,-1.2,1.2); c.stroke();}
    c.fillStyle='rgba(170,30,24,.85)'; c.beginPath(); c.moveTo(-.62,-.12); c.lineTo(-.5,.02); c.lineTo(-.62,.16); c.lineTo(-.74,.02); c.closePath(); c.fill();
  }
  spec(c,M,-.6,-.25,.25,.1,.7,-.2);
  blob(c,M,lit(CH,-.1),.3,.06,.42,.34,{hi:.6});
  spec(c,M,.22,-.12,.14,.06,.6);
  /* fangs that work at the air */
  const op=Math.sin(w*2)*.12;
  tendril(c,M,[[.66,0],[.86,-.04-op],[.94,.1-op]],.12,.04,[60,30,20],{base:-.1});
  tendril(c,M,[[.66,.16],[.86,.24+op],[.94,.12+op]],.12,.04,[60,30,20],{base:-.1});
  /* a cluster of eyes */
  const E=[[.5,-.12,.07],[.62,-.08,.06],[.42,-.02,.05],[.58,.02,.05],[.48,-.22,.045],[.66,-.18,.04]];
  for(const e of E)eyeG(c,M,e[0],e[1],e[2],{emissive:true,glow:[230,40,28]});
  for(let i=0;i<4;i++)legDraw(i,1);
}},

gnasher:{ext:1.4,period:.85,frames:10,flip:true,draw(c,w,M){
  const FL=[176,74,58];
  for(let i=0;i<4;i++){const x=-.55+i*.36, p=i*1.7, l=Math.max(0,Math.sin(w*2+p))*.1;
    tendril(c,M,[[x,.55],[x+.05,.82-l],[x+.12,.98]],.22,.14,lit(FL,-.25));}
  occl(c,M,0,.6,1.1,.4,.5);
  blob(c,M,FL,0,-.02,1,.9);
  if(!M.sil){
    c.strokeStyle='rgba(70,10,12,.45)'; c.lineWidth=.035; c.lineCap='round';
    for(let i=0;i<6;i++){const a=-2.6+i*.42; c.beginPath(); c.moveTo(Math.cos(a)*.95,Math.sin(a)*.85); c.quadraticCurveTo(Math.cos(a+.25)*.6,Math.sin(a+.25)*.55,Math.cos(a+.1)*.35,Math.sin(a+.1)*.35-.1); c.stroke();}
    c.strokeStyle='rgba(235,200,180,.25)'; c.lineWidth=.03;
    c.beginPath(); c.moveTo(-.6,-.35); c.lineTo(-.25,-.52); for(let k=0;k<4;k++){const x=-.55+k*.09; c.moveTo(x,-.47+k*.04); c.lineTo(x+.05,-.36+k*.04);} c.stroke();
  }
  spec(c,M,-.35,-.55,.32,.14,.55,-.3);
  /* the maw takes up the whole front */
  const open=.5+.5*Math.sin(w);
  const mx=.32, my=.22, rx=.68, ry=.12+.34*open;
  maw(c,M,mx,my,rx,ry);
  if(!M.sil){c.fillStyle='rgba(200,90,100,.9)'; ell(c,mx-.05,my+ry*.55,rx*.55,ry*.35); c.fill();}
  fangs(c,M,mx-rx*.92,my-ry*.8,mx+rx*.95,my-ry*.55,9,.16+.12*open,0,1,{vary:true});
  fangs(c,M,mx-rx*.9,my+ry*.85,mx+rx*.92,my+ry*.6,8,.13+.1*open,0,-1,{vary:true});
  if(!M.sil&&open>.3){c.strokeStyle='rgba(220,230,220,.35)'; c.lineWidth=.025; c.beginPath(); c.moveTo(mx-.1,my-ry*.6); c.quadraticCurveTo(mx-.06,my,mx-.12,my+ry*.7); c.moveTo(mx+.3,my-ry*.5); c.quadraticCurveTo(mx+.34,my+ry*.1,mx+.28,my+ry*.6); c.stroke();}
  eyeG(c,M,-.22,-.6,.1,{iris:[230,190,40],pupil:'slit'});
  eyeG(c,M,.1,-.68,.12,{iris:[230,190,40],pupil:'slit'});
  eyeG(c,M,.4,-.56,.08,{iris:[230,190,40],pupil:'slit'});
}},

watcher:{ext:2.1,period:2.4,frames:14,flip:false,fly:true,draw(c,w,M){
  const NV=[150,62,64], SC=[226,214,186];
  for(let i=0;i<5;i++){const x0=-.45+i*.22;
    const P=swayPath(x0,.6,Math.PI/2+(i-2)*.12,1.25+(i%2)*.25,6,t=>Math.sin(w+i*1.3+t*4)*.18);
    tendril(c,M,P,.13,.03,NV,{suckers:false});}
  /* the eye itself */
  c.beginPath(); c.arc(0,0,.95,0,TAU2); c.fillStyle=vol(c,M,SC,0,0,.95,.95,{hi:.4}); c.fill();
  if(!M.sil){
    c.strokeStyle='rgba(160,30,26,.6)'; c.lineCap='round';
    for(let i=0;i<9;i++){const a=i*.7+.2, r0=.93; c.lineWidth=.03+.02*(i%3===0);
      c.beginPath(); c.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);
      c.bezierCurveTo(Math.cos(a+.2)*.8,Math.sin(a+.2)*.8,Math.cos(a-.15)*.7,Math.sin(a-.15)*.7,Math.cos(a+.05)*.58,Math.sin(a+.05)*.58); c.stroke();}
  }
  /* fleshy lids that blink once a loop */
  const bl=Math.max(0,1-Math.abs(((w/TAU2)%1)-.62)*14);
  const LD=[128,84,72];
  const lidTop=-.95+(.95+.08)*bl, lidBot=.95-(.95-.08)*bl;
  c.save(); c.beginPath(); c.arc(0,0,.97,0,TAU2); c.clip();
  c.fillStyle=vol(c,M,LD,0,-.9,1,.5); c.beginPath(); c.moveTo(-1,-1); c.lineTo(1,-1); c.lineTo(1,lidTop-.15); c.quadraticCurveTo(0,lidTop+.45,-1,lidTop-.15); c.closePath(); c.fill();
  c.fillStyle=vol(c,M,lit(LD,-.15),0,.9,1,.5); c.beginPath(); c.moveTo(-1,1); c.lineTo(1,1); c.lineTo(1,lidBot+.2); c.quadraticCurveTo(0,lidBot-.35,-1,lidBot+.2); c.closePath(); c.fill();
  c.restore();
  if(!M.sil){c.strokeStyle='rgba(60,30,25,.5)'; c.lineWidth=.03; c.beginPath(); c.arc(0,-.2,.8,-2.4,-.74); c.stroke(); c.beginPath(); c.arc(0,-.35,.82,-2.3,-.84); c.stroke();}
  spec(c,M,-.32,-.38,.22,.13,.75,-.5);
},
/* the iris is painted live so every Watcher stares at the light */
post(c,w,M,look){
  const bl=Math.max(0,1-Math.abs(((w/TAU2)%1)-.62)*14); if(bl>.45)return;
  const ix=look[0]*.3, iy=look[1]*.22;
  if(M.sil){eyeG(c,M,ix,iy,.36,{glow:[255,96,40]}); return;}
  const g=c.createRadialGradient(ix,iy,0,ix,iy,.46);
  g.addColorStop(0,'#f6c25a'); g.addColorStop(.55,'#b6561c'); g.addColorStop(1,'#3a1206');
  c.fillStyle=g; c.beginPath(); c.arc(ix,iy,.46,0,TAU2); c.fill();
  c.fillStyle='#060202'; ell(c,ix,iy,.08,.36); c.fill();
  c.fillStyle='rgba(255,250,235,.9)'; c.beginPath(); c.arc(ix-.16,iy-.18,.08,0,TAU2); c.fill();
}},

shade:{ext:1.8,period:2.8,frames:14,flip:true,draw(c,w,M){
  const SH=[120,126,200];
  c.save();
  /* trailing wisps */
  for(let i=0;i<3;i++){const P=swayPath(-.3,-.1+i*.3,Math.PI+.2-i*.2,1.2,6,t=>Math.sin(w+i*2+t*5)*.22);
    c.globalAlpha=.35; tendril(c,M,P,.28,.02,SH,{base:-.1,ridge:.3});}
  c.globalAlpha=1;
  /* the hood and ragged robe */
  c.beginPath(); c.moveTo(.05,-1.12);
  c.bezierCurveTo(.62,-1.05,.72,-.35,.62,.2);
  const pts=7;
  for(let i=0;i<=pts;i++){const x=.62-i*(1.3/pts), y=.86+(i%2?.22:-.02)+Math.sin(w+i*1.4)*.1; c.lineTo(x+Math.sin(w*1+i)*.04,y);}
  c.bezierCurveTo(-.78,-.2,-.5,-1.0,.05,-1.12); c.closePath();
  if(M.sil){c.fillStyle=rgba(SILC);} else {const g=c.createLinearGradient(0,-1.1,0,1.1); g.addColorStop(0,rgba(lit(SH,.15),.95)); g.addColorStop(.45,rgba(lit(SH,-.25),.8)); g.addColorStop(1,rgba(lit(SH,-.5),0)); c.fillStyle=g;}
  c.fill();
  if(!M.sil){c.strokeStyle=rgba(lit(SH,-.6),.45); c.lineWidth=.04; for(let k=0;k<3;k++){c.beginPath(); c.moveTo(-.25+k*.25,-.25); c.quadraticCurveTo(-.3+k*.27,.3,-.28+k*.26,.8); c.stroke();}}
  /* the face is a hollow */
  const fx=.24, fy=-.55;
  c.fillStyle='#020205'; ell(c,fx,fy,.27,.32); c.fill();
  const gl=.75+.25*Math.sin(w*3);
  eyeG(c,M,fx-.08,fy-.04,.065*gl,{emissive:true,glow:[200,220,255]});
  eyeG(c,M,fx+.1,fy-.02,.06*gl,{emissive:true,glow:[200,220,255]});
  /* a long hand reaching ahead */
  const rh=Math.sin(w)*.06;
  tendril(c,M,[[.42,-.1],[.75,-.08+rh],[.98,-.02+rh]],.12,.07,[170,176,220],{base:0});
  for(let f=0;f<4;f++){const a=-.5+f*.32+Math.sin(w+f)*.1; tendril(c,M,swayPath(.98,-.02+rh,a,.38,3,t=>.25*t),.05,.012,[190,196,230],{base:0});}
  c.restore();
}},

/* The Last Keeper: a tall, stooped lamp-tender in a rotted oilskin cape and a wide-brimmed hat, walking its round with a
   lantern hung from a long crook. Under the brim, two dim coals. The lantern is the only warm thing about it */
lastkeeper:{ext:2,period:2.2,frames:14,flip:true,draw(c,w,M){
  const CAPE=[64,58,50], SKIN=[150,140,120], WOOD=[70,52,34];
  const step=Math.sin(w), bob=Math.abs(Math.sin(w))*.04;
  c.save(); c.translate(0,-bob);
  /* the crook, held out ahead */
  tendril(c,M,[[.55,.95],[.66,.1],[.72,-.75],[.76,-1.05]],.07,.06,WOOD,{base:-.2});
  tendril(c,M,[[.76,-1.05],[.95,-1.14],[1.08,-1.02]],.06,.05,WOOD,{base:-.2});
  /* the lantern, swinging a little on its chain */
  const lx=1.08+Math.sin(w+.6)*.04, ly=-.72;
  if(M.sil){c.fillStyle=rgba(SILC); c.fillRect(lx-.13,ly-.18,.26,.32);}
  else{c.strokeStyle='rgba(40,30,20,.9)'; c.lineWidth=.025; c.beginPath(); c.moveTo(1.08,-1.02); c.lineTo(lx,ly-.18); c.stroke();
    const lg=c.createRadialGradient(lx,ly,0,lx,ly,.42); lg.addColorStop(0,'rgba(255,236,180,.95)'); lg.addColorStop(.35,'rgba(255,190,90,.55)'); lg.addColorStop(1,'rgba(255,150,60,0)');
    c.fillStyle=lg; c.beginPath(); c.arc(lx,ly,.42,0,Math.PI*2); c.fill();
    c.fillStyle='#2a2016'; c.fillRect(lx-.13,ly-.2,.26,.05); c.fillRect(lx-.11,ly+.1,.22,.05);
    c.fillStyle='rgba(255,226,160,.85)'; c.fillRect(lx-.1,ly-.15,.2,.25);
    c.strokeStyle='#2a2016'; c.lineWidth=.03; c.strokeRect(lx-.1,ly-.15,.2,.25); c.beginPath(); c.moveTo(lx,ly-.15); c.lineTo(lx,ly+.1); c.stroke();}
  /* the long legs under the cape, walking */
  tendril(c,M,[[-.12,.45],[-.16+step*.12,.75],[-.18+step*.18,1.02]],.13,.09,lit(CAPE,-.3),{base:-.2});
  tendril(c,M,[[.12,.45],[.14-step*.12,.75],[.16-step*.18,1.02]],.13,.09,lit(CAPE,-.3),{base:-.2});
  /* the cape: broad shoulders, a ragged hem */
  c.beginPath(); c.moveTo(-.1,-.62);
  c.bezierCurveTo(.4,-.66,.6,-.3,.52,.25);
  for(let i=0;i<=6;i++){const x=.52-i*(1.12/6), y=.7+(i%2?.14:-.02)+Math.sin(w+i*1.3)*.05; c.lineTo(x,y);}
  c.bezierCurveTo(-.7,-.1,-.55,-.58,-.1,-.62); c.closePath();
  if(M.sil)c.fillStyle=rgba(SILC); else{const g=c.createLinearGradient(-.6,0,.6,0); g.addColorStop(0,rgba(lit(CAPE,-.45))); g.addColorStop(.6,rgba(lit(CAPE,.05))); g.addColorStop(1,rgba(lit(CAPE,-.2))); c.fillStyle=g;}
  c.fill();
  if(!M.sil){c.strokeStyle=rgba(lit(CAPE,-.6),.5); c.lineWidth=.03; for(let k=0;k<3;k++){c.beginPath(); c.moveTo(-.25+k*.22,-.3); c.quadraticCurveTo(-.28+k*.24,.2,-.3+k*.25,.62); c.stroke();}}
  /* the arm reaching to the crook */
  tendril(c,M,[[.32,-.4],[.52,-.25],[.66,-.15]],.13,.09,CAPE,{base:-.15});
  blob(c,M,SKIN,.68,-.14,.07,.06);
  /* the head: a sunken face under a wide-brimmed hat */
  blob(c,M,lit(SKIN,-.35),.12,-.78,.17,.19);
  c.fillStyle=M.sil?rgba(SILC):'#0a0806'; ell(c,.16,-.76,.11,.12); c.fill();
  const gl=.7+.3*Math.sin(w*2.3);
  if(!M.sil){eyeG(c,M,.12,-.79,.032*gl,{emissive:true,glow:[255,190,110]}); eyeG(c,M,.22,-.78,.03*gl,{emissive:true,glow:[255,190,110]});}
  blob(c,M,lit(CAPE,-.2),.1,-.93,.42,.07);
  blob(c,M,lit(CAPE,-.1),.1,-1.04,.2,.12);
  c.restore();
}},

/* The Tithe-taker: a bloated, waddling collector in a black coat gone green, spectacles on a hooked nose, an open ledger in
   one hand and a coin-sack dragging from the other */
tithetaker:{ext:1.9,period:1.8,frames:12,flip:true,draw(c,w,M){
  const COAT=[46,52,40], SKIN=[176,160,128], GOLD=[214,176,90], PAGE=[226,214,180];
  const sw=Math.sin(w), bob=Math.abs(sw)*.05;
  c.save(); c.translate(0,-bob);
  /* short legs, waddling */
  tendril(c,M,[[-.18,.5],[-.22+sw*.08,.8],[-.24+sw*.12,1]],.16,.12,lit(COAT,-.3),{base:-.2});
  tendril(c,M,[[.18,.5],[.2-sw*.08,.8],[.22-sw*.12,1]],.16,.12,lit(COAT,-.3),{base:-.2});
  /* the sack, dragging behind on a cord */
  tendril(c,M,[[-.45,0],[-.62,.3],[-.7,.5]],.05,.04,[120,96,60],{base:-.2});
  blob(c,M,[150,120,70],-.78,.68,.3,.26);
  if(!M.sil){c.fillStyle=rgba(GOLD,.9); for(const [x,y] of [[-.86,.52],[-.7,.48],[-.78,.42]]){ell(c,x,y,.05,.03); c.fill();}}
  /* the bloated body in its coat */
  blob(c,M,COAT,0,.05,.6,.62);
  if(!M.sil){c.strokeStyle=rgba(lit(COAT,-.5),.6); c.lineWidth=.03; c.beginPath(); c.moveTo(.05,-.5); c.lineTo(.08,.6); c.stroke();
    c.fillStyle=rgba(GOLD,.8); for(let k=0;k<4;k++){ell(c,.12,-.35+k*.22,.035,.035); c.fill();}}
  /* the ledger held open in front */
  tendril(c,M,[[.35,-.2],[.58,-.12],[.72,-.05]],.13,.1,COAT,{base:-.15});
  if(M.sil){c.fillStyle=rgba(SILC); c.fillRect(.62,-.32,.42,.3);}
  else{c.save(); c.translate(.83,-.17); c.rotate(-.15); c.fillStyle=rgba(lit(PAGE,-.1)); c.fillRect(-.21,-.15,.2,.28); c.fillStyle=rgba(PAGE); c.fillRect(.01,-.15,.2,.28);
    c.strokeStyle='rgba(60,40,30,.6)'; c.lineWidth=.012; for(let k=0;k<4;k++){c.beginPath(); c.moveTo(-.18,-.09+k*.06); c.lineTo(-.04,-.09+k*.06); c.moveTo(.04,-.09+k*.06); c.lineTo(.18,-.09+k*.06); c.stroke();} c.restore();}
  /* the head, sunk into the collar: jowls, a hooked nose, two glinting lenses */
  blob(c,M,SKIN,.18,-.62,.24,.22);
  blob(c,M,lit(SKIN,-.2),.38,-.6,.08,.05);
  if(!M.sil){for(const x of [.16,.3]){c.strokeStyle='rgba(40,30,20,.9)'; c.lineWidth=.02; ell(c,x,-.66,.055,.045); c.stroke(); c.fillStyle='rgba(255,236,190,'+(.55+.35*Math.sin(w*3+x*9))+')'; ell(c,x,-.66,.035,.028); c.fill();}}
  blob(c,M,[24,22,20],.16,-.86,.26,.06);
  blob(c,M,[30,28,26],.16,-.98,.15,.12);
  c.restore();
}},

/* The Bellfather: a hulking, hooded thing bent double under the drowned church's great bell, strapped to its back.
   It carries a hammer to strike it */
bellfather:{ext:2.1,period:2.6,frames:14,flip:true,draw(c,w,M){
  const ROBE=[96,80,66], BRZ=[176,124,64], SKIN=[120,108,96];
  const sw=Math.sin(w);
  /* legs under the robe */
  tendril(c,M,[[-.2,.55],[-.24+sw*.1,.8],[-.26+sw*.14,1.02]],.2,.15,lit(ROBE,-.35),{base:-.2});
  tendril(c,M,[[.2,.55],[.22-sw*.1,.8],[.24-sw*.14,1.02]],.2,.15,lit(ROBE,-.35),{base:-.2});
  /* the robe, hunched */
  c.beginPath(); c.moveTo(.3,-.5); c.bezierCurveTo(.7,-.3,.7,.3,.55,.7);
  for(let i=0;i<=6;i++){const x=.55-i*(1.15/6), y=.72+(i%2?.12:-.02)+Math.sin(w+i)*.04; c.lineTo(x,y);}
  c.bezierCurveTo(-.75,.2,-.6,-.4,.3,-.5); c.closePath();
  c.fillStyle=M.sil?rgba(SILC):rgba(lit(ROBE,-.1)); c.fill();
  /* the great bell on its back, crusted with verdigris, a crack down one side */
  c.save(); c.translate(-.28,-.38); c.rotate(-.35+sw*.03);
  c.beginPath(); c.moveTo(-.2,-.5); c.quadraticCurveTo(-.28,-.1,-.5,.3); c.lineTo(.5,.3); c.quadraticCurveTo(.28,-.1,.2,-.5); c.closePath();
  if(M.sil)c.fillStyle=rgba(SILC); else{const g=c.createLinearGradient(-.5,0,.5,0); g.addColorStop(0,rgba(lit(BRZ,-.55))); g.addColorStop(.45,rgba(lit(BRZ,.15))); g.addColorStop(1,rgba(lit(BRZ,-.5))); c.fillStyle=g;}
  c.fill();
  if(!M.sil){c.fillStyle='rgba(84,150,128,.5)'; ell(c,-.12,0,.1,.07); c.fill(); ell(c,.2,.18,.08,.05); c.fill();
    c.fillStyle='#120b05'; ell(c,0,.3,.5,.08); c.fill();
    c.strokeStyle='rgba(20,10,4,.9)'; c.lineWidth=.03; c.beginPath(); c.moveTo(.12,.28); c.lineTo(.08,.1); c.lineTo(.13,-.05); c.lineTo(.07,-.2); c.stroke();
    c.strokeStyle='rgba(80,60,40,.9)'; c.lineWidth=.05; c.beginPath(); c.moveTo(-.4,.0); c.lineTo(.42,-.05); c.stroke();}
  c.restore();
  /* the head under a deep hood, two pale eyes */
  blob(c,M,lit(ROBE,-.25),.42,-.3,.22,.2);
  c.fillStyle=M.sil?rgba(SILC):'#070504'; ell(c,.5,-.28,.13,.12); c.fill();
  if(!M.sil){eyeG(c,M,.47,-.3,.03,{emissive:true,glow:[230,210,170]}); eyeG(c,M,.57,-.29,.028,{emissive:true,glow:[230,210,170]});}
  /* the arm and its hammer */
  tendril(c,M,[[.45,-.05],[.66,.12],[.78,.22]],.15,.1,ROBE,{base:-.15});
  tendril(c,M,[[.8,.24],[.9,-.1],[.96,-.34]],.06,.05,[70,52,34],{base:-.2});
  blob(c,M,[90,86,80],.96,-.4,.13,.08);
  blob(c,M,SKIN,.8,.24,.07,.06);
}},

wretch:{ext:1.5,period:1.7,frames:12,flip:true,draw(c,w,M){
  const IC=[146,170,62], BOIL=[226,214,120];
  if(!M.sil){c.fillStyle='rgba(60,80,10,.55)'; ell(c,0,.72,1.05,.3); c.fill(); spec(c,M,-.25,.66,.3,.05,.35);}
  occl(c,M,0,.6,1,.35,.45);
  const L=[[-.38,.18,.62,0],[.36,.22,.56,1.3],[0,-.3,.6,2.4],[-.58,-.28,.36,3.1],[.58,-.32,.3,4.4],[.15,.45,.4,5.2]];
  for(const l of L){const k=1+.06*Math.sin(w+l[3]); blob(c,M,l[3]>3?lit(IC,-.1):IC,l[0],l[1],l[2]*k,l[2]*.9*k,{hi:.55});}
  /* pustules */
  const B=[[-.3,-.45,.16,0],[.42,-.05,.13,1.7],[-.6,.1,.12,3.3],[.2,-.62,.1,4.6]];
  for(const b of B){const k=1+.18*Math.sin(w*1+b[3]);
    if(M.sil){blob(c,M,IC,b[0],b[1],b[2]*k,b[2]*k); continue;}
    const g=c.createRadialGradient(b[0]-b[2]*.3,b[1]-b[2]*.3,0,b[0],b[1],b[2]*k);
    g.addColorStop(0,'rgba(255,252,220,.95)'); g.addColorStop(.5,rgba(BOIL,.9)); g.addColorStop(1,rgba(lit(IC,-.3),.9));
    c.fillStyle=g; c.beginPath(); c.arc(b[0],b[1],b[2]*k,0,TAU2); c.fill();}
  spec(c,M,-.1,-.5,.22,.08,.55,-.2); spec(c,M,-.55,.0,.15,.06,.45);
  /* crooked grin */
  c.beginPath(); c.moveTo(.18,.2); c.quadraticCurveTo(.5,.48,.86,.12); c.quadraticCurveTo(.52,.32,.18,.2); c.closePath();
  c.fillStyle=M.sil?'#030405':'#1a0804'; c.fill();
  fangs(c,M,.24,.24,.8,.17,6,.07,0,.6,{vary:true,col:'#d8d0a0'});
  eyeG(c,M,.02,-.32,.17,{sclera:[220,214,170],iris:[200,190,160],irisR:.35,pupil:'round',veins:true});
  eyeG(c,M,.45,-.2,.08,{iris:[200,60,30],pupil:'round'});
  eyeG(c,M,-.42,-.06,.065,{iris:[200,60,30],pupil:'round'});
  if(!M.sil){for(let i=0;i<3;i++){const p=((w/TAU2)+i/3)%1, x=-.35+i*.38, y=.45+p*.45; c.fillStyle='rgba(170,200,60,'+(.85*(1-p))+')'; ell(c,x,y,.05,.07+.05*p); c.fill();}}
}},

shrieker:{ext:1.7,period:.95,frames:10,flip:false,draw(c,w,M){
  const SK=[150,102,160], MEM=[214,130,200];
  const fl=.85+.15*Math.sin(w);
  /* membranous frills */
  const S=[];
  for(let i=0;i<9;i++){const a=-Math.PI*1.05+i*(Math.PI*1.1/8); S.push([Math.cos(a)*1.55*fl,Math.sin(a)*1.4*fl-.05,a]);}
  if(!M.sil){c.beginPath(); c.moveTo(-.9,.2); for(const s of S)c.lineTo(s[0],s[1]); c.lineTo(.9,.2); c.closePath();
    const g=c.createRadialGradient(0,0,.5,0,0,1.6); g.addColorStop(0,rgba(MEM,.75)); g.addColorStop(1,rgba(lit(MEM,-.3),.25)); c.fillStyle=g; c.fill();}
  else{c.beginPath(); c.moveTo(-.9,.2); for(const s of S)c.lineTo(s[0],s[1]); c.lineTo(.9,.2); c.closePath(); c.fillStyle='rgba(12,14,16,.9)'; c.fill();}
  for(const s of S)tendril(c,M,[[s[0]*.5,s[1]*.5],[s[0],s[1]]],.08,.025,[230,215,190],{base:-.05});
  blob(c,M,SK,0,0,.96,.9);
  if(!M.sil){c.strokeStyle='rgba(60,30,60,.4)'; c.lineWidth=.03; for(let i=0;i<5;i++){c.beginPath(); c.arc(0,.1,.66+i*.06,-2.6,-.55); c.stroke();}}
  spec(c,M,-.35,-.55,.3,.12,.5,-.3);
  /* a lamprey's ringed mouth */
  const mr=.56*(.86+.14*Math.sin(w));
  maw(c,M,0,.12,mr,mr*.92,{inner:'#3a0a20',rim:'#7a2a50'});
  const R=[[.5,15,.13],[.35,12,.11],[.21,8,.09]];
  for(const [rr,n,L] of R){for(let i=0;i<n;i++){const a=i/n*TAU2+rr*3, x=Math.cos(a)*rr*mr/.56, y=.12+Math.sin(a)*rr*mr/.56*.92;
    fangs(c,M,x-Math.sin(a)*.03,y+Math.cos(a)*.03,x+Math.sin(a)*.03,y-Math.cos(a)*.03,1,L,-Math.cos(a),-Math.sin(a));}}
  for(const e of [[-.5,-.5],[-.18,-.66],[.18,-.66],[.5,-.5]])eyeG(c,M,e[0],e[1],.065,{sclera:[20,16,18],iris:[230,40,60],irisR:.5,pupil:'none'});
}},

elite:{ext:1.9,period:2.6,frames:14,flip:false,draw(c,w,M){
  const RB=[38,82,96], SQ=[96,160,176], BN=[226,214,186];
  /* a crown of bone behind the head, and a drowned glow */
  if(!M.sil){const g=c.createRadialGradient(0,-.75,0,0,-.75,1.25); g.addColorStop(0,'rgba(120,255,230,.22)'); g.addColorStop(1,'rgba(120,255,230,0)'); c.fillStyle=g; c.beginPath(); c.arc(0,-.75,1.25,0,TAU2); c.fill();}
  for(let i=0;i<7;i++){const a=-Math.PI+.35+i*((Math.PI-.7)/6); tendril(c,M,[[Math.cos(a)*.3,-.72+Math.sin(a)*.3],[Math.cos(a)*1.08,-.72+Math.sin(a)*1.0]],.11,.02,BN,{base:-.05});}
  /* raised arms, conducting */
  const sw=Math.sin(w)*.12;
  tendril(c,M,[[-.42,-.18],[-.82,-.42+sw],[-1.02,-.78+sw]],.2,.12,RB,{base:-.1});
  tendril(c,M,[[.42,-.18],[.82,-.42-sw],[1.02,-.78-sw]],.2,.12,RB,{base:-.1});
  for(const s of [-1,1]){const hx=s*1.02, hy=-.78+(s<0?sw:-sw); for(let f=0;f<3;f++)tendril(c,M,[[hx,hy],[hx+s*(.1+f*.05),hy-.2+f*.08]],.06,.02,SQ,{base:-.05});}
  /* the robe, waterlogged and torn */
  c.beginPath(); c.moveTo(-.46,-.3); c.quadraticCurveTo(-.7,.4,-.92,1.02);
  for(let i=0;i<=8;i++){const x=-.92+i*(1.84/8), y=1.02+(i%2?.14:0)+Math.sin(w+i)*.04; c.lineTo(x,y);}
  c.quadraticCurveTo(.7,.4,.46,-.3); c.closePath();
  c.fillStyle=vol(c,M,RB,0,.35,.9,.9,{hi:.35,hy:.7}); c.fill();
  if(!M.sil){
    c.strokeStyle=rgba(lit(RB,-.6),.6); c.lineWidth=.05;
    for(let k=0;k<4;k++){c.beginPath(); c.moveTo(-.3+k*.2,-.15); c.quadraticCurveTo(-.4+k*.26,.5,-.55+k*.36,1.05); c.stroke();}
    for(let b=0;b<9;b++){const x=-.55+srand(b,3)*1.1, y=.1+srand(b,7)*.85; blob(c,M,[200,205,190],x,y,.05,.04,{hi:.6});}
  }
  /* a squid's head; tentacles hang where a face should be */
  for(let i=0;i<6;i++){const x0=-.22+i*.088; const P=swayPath(x0,-.42,Math.PI/2+(i-2.5)*.06,.75+(i%3)*.1,5,t=>Math.sin(w+i*.9+t*3)*.14); tendril(c,M,P,.09,.025,SQ,{suckers:true,base:-.15});}
  blob(c,M,SQ,0,-.88,.38,.5,{hi:.6});
  spec(c,M,-.12,-1.12,.12,.2,.55,.2);
  eyeG(c,M,-.15,-.66,.075,{emissive:true,glow:[120,255,225]});
  eyeG(c,M,.15,-.66,.075,{emissive:true,glow:[120,255,225]});
}},

stalker:{ext:1.85,period:1.15,frames:12,flip:true,draw(c,w,M){
  const BD=[46,80,114], LURE=[120,240,255];
  /* an eel's body, undulating */
  const P=[];
  for(let i=0;i<=10;i++){const x=.45-i*.18, amp=.03+.16*(i/10); P.push([x,Math.sin(w-i*.7)*amp]);}
  const tail=P[P.length-1];
  if(!M.sil){c.beginPath(); c.moveTo(tail[0]+.08,tail[1]); c.lineTo(tail[0]-.42,tail[1]-.32+Math.sin(w)*.1); c.lineTo(tail[0]-.3,tail[1]); c.lineTo(tail[0]-.42,tail[1]+.32+Math.sin(w)*.1); c.closePath(); c.fillStyle=rgba(lit(BD,.2),.55); c.fill();}
  for(let i=1;i<8;i+=1.5){const p=P[Math.floor(i)]; tendril(c,M,[[p[0],p[1]-.18*(1-i/10)],[p[0]-.1,p[1]-.48*(1-i/12)]],.05,.01,lit(BD,.2),{base:0});}
  tendril(c,M,P,.66,.08,BD,{base:-.05,ridge:.3});
  if(!M.sil){for(let i=2;i<9;i++){const p=P[i]; c.fillStyle='rgba(120,240,255,.75)'; c.beginPath(); c.arc(p[0],p[1]+.12*(1-i/12),.025,0,TAU2); c.fill();}}
  /* the head and its underbite */
  const hx=.45, hy=P[0][1];
  blob(c,M,BD,hx,hy,.5,.44,{hi:.45});
  maw(c,M,hx+.38,hy+.12,.3,.16,{inner:'#08141c',rim:'#163042'});
  tendril(c,M,[[hx+.05,hy+.3],[hx+.45,hy+.32],[hx+.72,hy+.18]],.16,.08,lit(BD,-.15),{base:-.1});
  fangs(c,M,hx+.12,hy+.02,hx+.66,hy+.04,5,.24,0,1,{vary:true});
  fangs(c,M,hx+.2,hy+.28,hx+.7,hy+.18,5,.2,.1,-1,{vary:true});
  spec(c,M,hx-.12,hy-.26,.18,.07,.6,-.2);
  eyeG(c,M,hx+.12,hy-.16,.13,{sclera:[206,226,236],iris:[150,200,220],irisR:.35,pupil:'round'});
  /* the lure */
  const lx=hx+.62+Math.sin(w)*.06, ly=hy-.98+Math.cos(w)*.04;
  c.strokeStyle=M.sil?rgba(SILC):rgba(lit(BD,.1)); c.lineWidth=.045; c.lineCap='round';
  c.beginPath(); c.moveTo(hx+.05,hy-.38); c.quadraticCurveTo(hx+.25,hy-1.15,lx,ly); c.stroke();
  eyeG(c,M,lx,ly+.04,.09*(1+.12*Math.sin(w*2)),{emissive:true,glow:LURE});
}},

behemoth:{ext:1.6,period:2.2,frames:12,flip:true,draw(c,w,M){
  const SL=[124,134,136];
  const legRow=(s)=>{for(let i=0;i<7;i++){const x=-.85+i*.28, p=i*.9+(s>0?0:.45), l=Math.max(0,Math.sin(w+p))*.07, sl=Math.cos(w+p)*.06;
    if(s>0)tendril(c,M,[[x,.55],[x+.06+sl,.82-l],[x+.12+sl*1.5,.96]],.1,.04,lit(SL,-.4));
    else tendril(c,M,[[x,-.5],[x+.06+sl,-.78-l],[x+.12+sl*1.5,-.86]],.09,.035,lit(SL,-.5));}};
  legRow(-1);
  occl(c,M,0,.55,1.2,.4,.55);
  /* the shell: overlapping plates like an isopod's */
  c.save(); ell(c,-.05,0,1.08,.74); c.clip();
  c.fillStyle=vol(c,M,SL,-.05,0,1.08,.74,{hi:.35}); c.fillRect(-1.2,-1,2.4,2);
  const N=7;
  for(let i=0;i<N;i++){
    const x0=-1.1+i*(2.0/N), wpl=2.0/N+.05;
    if(!M.sil){
      const g=c.createLinearGradient(x0,0,x0+wpl,0);
      g.addColorStop(0,rgba(lit(SL,.32),.65)); g.addColorStop(.25,rgba(lit(SL,0),.0)); g.addColorStop(.85,rgba(lit(SL,-.35),.35)); g.addColorStop(1,rgba(lit(SL,-.7),.7));
      c.fillStyle=g; c.fillRect(x0,-1,wpl,2);
      c.strokeStyle='rgba(10,12,14,.75)'; c.lineWidth=.035; c.beginPath(); c.moveTo(x0+wpl,-1); c.quadraticCurveTo(x0+wpl+.1,0,x0+wpl,1); c.stroke();
    }else{c.strokeStyle='rgba(32,38,44,.9)'; c.lineWidth=.03; c.beginPath(); c.moveTo(x0+wpl,-1); c.quadraticCurveTo(x0+wpl+.1,0,x0+wpl,1); c.stroke();}
  }
  if(!M.sil){
    c.strokeStyle='rgba(225,230,225,.22)'; c.lineWidth=.02;
    for(let k=0;k<6;k++){const x=-.8+srand(k,1)*1.5, y=-.5+srand(k,2)*.9; c.beginPath(); c.moveTo(x,y); c.lineTo(x+.18,y+.06); c.stroke();}
    c.fillStyle='rgba(80,110,60,.18)'; ell(c,-.5,.35,.35,.2); c.fill(); ell(c,.3,-.45,.25,.12); c.fill();
    for(let b=0;b<10;b++){const x=-.75+srand(b,9)*1.3, y=-.45+srand(b,4)*.85, r=.035+srand(b,6)*.035; blob(c,M,[196,196,184],x,y,r,r,{hi:.7}); c.fillStyle='rgba(20,20,20,.8)'; c.beginPath(); c.arc(x,y,r*.4,0,TAU2); c.fill();}
  }
  c.restore();
  spec(c,M,-.35,-.48,.5,.1,.45,-.08);
  /* head: compound eyes, feelers, mandibles */
  blob(c,M,lit(SL,-.18),.98,.04,.3,.5,{hi:.3});
  for(const s of [-1,1])tendril(c,M,swayPath(1.12,.04+s*.2,s*.5,.7,4,t=>s*(.12+Math.sin(w+t*3)*.08)),.06,.015,lit(SL,-.1));
  tendril(c,M,[[1.15,-.05],[1.32,-.02],[1.36,.08]],.09,.03,[70,60,50]);
  tendril(c,M,[[1.15,.14],[1.32,.12],[1.36,.02]],.09,.03,[70,60,50]);
  eyeG(c,M,.98,-.3,.1,{sclera:[18,20,22],iris:[40,44,48],irisR:.9,pupil:'none'});
  eyeG(c,M,1.02,.32,.1,{sclera:[18,20,22],iris:[40,44,48],irisR:.9,pupil:'none'});
  legRow(1);
}},

/* ---------- bosses paint live, so they can move continuously ---------- */
/* The Many-Mouthed's own. The Gibberer: a pale sack of a head on spider-thin legs, all mouths, opening and shutting out of time */
gibberer:{ext:2,period:.5,frames:10,flip:true,draw(c,w,M){
  const SK=[188,156,142];
  for(let i=0;i<4;i++){const s=i<2?-1:1, p=i*1.9, sw=Math.sin(w+p)*.14, lift=Math.max(0,Math.cos(w+p))*.12, hx=-.22+(i%2)*.44;
    leg(c,M,hx,.3,hx+s*.28+sw,.5-lift,hx+s*.55+sw*1.4,1.0,.1,lit(SK,-.45));}
  occl(c,M,0,.95,.9,.25,.4);
  blob(c,M,SK,0,-.1,.82,.7,{hi:.45});
  blob(c,M,lit(SK,-.06),-.36,-.46,.32,.26,{hi:.5});
  blob(c,M,lit(SK,-.04),.4,.22,.28,.22,{hi:.5});
  spec(c,M,-.32,-.52,.2,.08,.6,-.3);
  const MO=[[.36,-.16,.3],[-.32,.14,.24],[.06,-.56,.2],[.2,.36,.2]];
  for(let i=0;i<MO.length;i++){const [x,y,r0]=MO[i], op=.4+.6*Math.max(0,Math.sin(w*2+i*1.7)), ry=r0*.25+r0*.5*op;
    if(!M.sil){c.fillStyle=rgba(lit(SK,-.55),.75); ell(c,x,y,r0*1.15,ry*1.25+.03); c.fill();}
    maw(c,M,x,y,r0,ry,{inner:'#2a0406',rim:'#8a2a2a'});
    fangs(c,M,x-r0*.85,y-ry*.75,x+r0*.85,y-ry*.75,5,.07+.07*op,0,1,{vary:true});
    fangs(c,M,x-r0*.8,y+ry*.75,x+r0*.8,y+ry*.75,5,.06+.06*op,0,-1,{vary:true});}
  eyeG(c,M,.2,-.74,.07,{iris:[200,60,50],pupil:'slit'});
}},
/* The Gorger: a bloated, bruise-coloured gut on stubby legs. Its mouth is the whole front of its belly, and its tongue never stops tasting */
gorger:{ext:1.7,period:1.4,frames:12,flip:true,draw(c,w,M){
  const FL=[128,88,111];
  for(let i=0;i<4;i++){const x=-.62+i*.38, l=Math.max(0,Math.sin(w+i*1.6))*.08; tendril(c,M,[[x,.5],[x+.04,.78-l],[x+.1,.96]],.26,.18,lit(FL,-.3));}
  occl(c,M,0,.95,1.15,.32,.5);
  blob(c,M,FL,-.05,0,1,.8,{hi:.4});
  blob(c,M,lit(FL,-.1),-.55,-.46,.4,.3,{hi:.45});
  if(!M.sil){c.strokeStyle='rgba(60,20,40,.4)'; c.lineWidth=.03; c.lineCap='round';
    for(let i=0;i<5;i++){const a=-2.5+i*.45; c.beginPath(); c.moveTo(Math.cos(a)*.95-.05,Math.sin(a)*.75); c.quadraticCurveTo(Math.cos(a+.3)*.6,Math.sin(a+.3)*.45,Math.cos(a+.1)*.3-.1,Math.sin(a+.1)*.3); c.stroke();}}
  spec(c,M,-.42,-.56,.3,.12,.5,-.3);
  const op=.5+.5*Math.sin(w), mx=.44, my=.12, rx=.18+.12*op, ry=.5;
  maw(c,M,mx,my,rx,ry,{inner:'#30060c',rim:'#6a1a26'});
  fangs(c,M,mx-rx*.75,my-ry*.85,mx-rx*.75,my+ry*.85,7,.11+.08*op,1,0,{vary:true});
  fangs(c,M,mx+rx*.75,my-ry*.85,mx+rx*.75,my+ry*.85,7,.11+.08*op,-1,0,{vary:true});
  tendril(c,M,swayPath(mx+.04,my+.24,.5,1.05,8,t=>Math.sin(w*1.3+t*4)*.22-.06),.2,.07,[196,96,110],{base:-.05,ridge:.4});
  eyeG(c,M,-.16,-.68,.08,{iris:[240,200,90],pupil:'slit'});
  eyeG(c,M,.14,-.75,.07,{iris:[240,200,90],pupil:'slit'});
}},
/* The Veinwalker: a thin, cracked figure the white of old bone, one violet eye in its chest */
veinwalker:{ext:1.9,period:1.6,frames:12,flip:true,draw(c,w,M){
  const BO=[222,214,196], VI=[150,80,230], st=Math.sin(w)*.2;
  leg(c,M,-.08,.15,-.2+st,.55,-.3+st*1.8,1.02,.1,lit(BO,-.2)); leg(c,M,.1,.15,.22-st,.55,.26-st*1.8,1.02,.1,lit(BO,-.05));
  occl(c,M,0,.98,.7,.16,.4);
  blob(c,M,BO,0,-.12,.24,.42,{hi:.45}); blob(c,M,lit(BO,.05),.12,-.82,.18,.24,{hi:.5});
  tendril(c,M,[[.18,-.36],[.42,-.1],[.7,-.22+st*.3]],.08,.04,lit(BO,-.05),{base:-.1}); tendril(c,M,[[-.16,-.34],[-.4,0],[-.5-st*.3,.4]],.08,.04,lit(BO,-.2),{base:-.1});
  if(!M.sil){c.strokeStyle=rgba(lit(BO,-.75),.8); c.lineWidth=.03; c.beginPath(); c.moveTo(-.1,-.5); c.lineTo(.02,-.2); c.lineTo(-.08,.1); c.moveTo(.1,-.9); c.lineTo(.16,-.7); c.stroke();}
  eyeG(c,M,.08,-.18,.09,{emissive:true,glow:VI});
}},
/* The Pallbearer: a drowned mourner bent double under half a church door, its face behind a black veil */
pallbearer:{ext:1.9,period:2.2,frames:12,flip:true,draw(c,w,M){
  const CO=[58,62,66], DR=[92,70,48], SK=[132,142,140], st=Math.sin(w)*.12, bob=Math.abs(Math.cos(w))*.04;
  leg(c,M,-.12,.2,-.2+st,.6,-.28+st*1.6,1.02,.14,lit(SK,-.2)); leg(c,M,.14,.2,.24-st,.6,.3-st*1.6,1.02,.14,lit(SK,-.05));
  occl(c,M,0,.98,.9,.2,.45);
  c.save(); c.translate(0,-bob);
  c.save(); c.rotate(-.62); c.fillStyle=M.sil?rgba(SILC):rgba(lit(DR,-.25)); c.fillRect(-1.15,-.82,1.7,.72);
  if(!M.sil){c.fillStyle=rgba(lit(DR,.1)); c.fillRect(-1.15,-.82,1.7,.06); c.strokeStyle=rgba(lit(DR,-.6)); c.lineWidth=.03; for(let i=0;i<6;i++){c.beginPath(); c.moveTo(-1.1+i*.28,-.78); c.lineTo(-1.1+i*.28,-.12); c.stroke();}
    c.fillStyle='#3a3a3e'; c.fillRect(-.95,-.64,.5,.08); c.fillRect(-.95,-.3,.5,.08);} c.restore();
  blob(c,M,CO,-.02,-.05,.42,.52,{hi:.3}); blob(c,M,lit(CO,-.1),.3,-.34,.3,.3,{hi:.3});
  tendril(c,M,[[.4,-.16],[.52,.2],[.48+st*.4,.5]],.12,.06,lit(SK,-.15),{base:-.1});
  if(!M.sil){c.strokeStyle='rgba(180,160,110,.7)'; c.lineWidth=.04; c.beginPath(); c.moveTo(-.5,-.6); c.lineTo(.3,.2); c.moveTo(-.2,-.8); c.lineTo(.42,-.1); c.stroke();}
  eyeG(c,M,.42,-.36,.045,{emissive:true,glow:[226,230,214]}); eyeG(c,M,.56,-.36,.045,{emissive:true,glow:[226,230,214]});
  c.restore();
}},
/* The Choir-Husk: what is left of a chorister, hollowed out and stood up again. Mouths open down its whole front, singing one
   note in turn; the air thickens round it and hides what walks there */
husk:{ext:2,period:2.6,frames:14,flip:false,draw(c,w,M){
  const AS=[143,154,134], RAG=[70,74,66], sway=Math.sin(w)*.05;
  c.save(); c.translate(sway,0);
  c.beginPath(); c.moveTo(-.5,-.6); c.bezierCurveTo(-.7,-.1,-.6,.5,-.62,1);
  for(let i=0;i<=6;i++){const x=-.62+i*(1.24/6), y=1+(i%2?.08:-.04)+Math.sin(w*2+i)*.04; c.lineTo(x,y);}
  c.bezierCurveTo(.6,.5,.7,-.1,.5,-.6); c.closePath();
  if(M.sil)c.fillStyle=rgba(SILC); else{const gr=c.createLinearGradient(0,-.6,0,1.05); gr.addColorStop(0,rgba(lit(RAG,.1))); gr.addColorStop(1,rgba(lit(RAG,-.6),.6)); c.fillStyle=gr;}
  c.fill();
  tendril(c,M,[[-.42,-.5],[-.62,-.05],[-.56,.45+sway]],.13,.06,lit(AS,-.2),{base:-.1});
  blob(c,M,AS,0,-.15,.42,.62,{hi:.35});
  if(!M.sil){c.strokeStyle=rgba(lit(AS,-.5),.55); c.lineWidth=.03; for(let k=0;k<5;k++){const y=-.55+k*.18; c.beginPath(); c.moveTo(-.36,y); c.quadraticCurveTo(0,y+.07,.36,y); c.stroke();}}
  for(let k=0;k<4;k++){const y=-.5+k*.24, op=.35+.65*(.5+.5*Math.sin(w*2-k*.9)); maw(c,M,0,y,.13-k*.01,.035+.07*op,{inner:'#060406',rim:'#3c3a36'});}
  tendril(c,M,[[.42,-.5],[.64,-.05],[.57,.45-sway]],.13,.06,lit(AS,-.2),{base:-.1});
  blob(c,M,lit(AS,.05),0,-.92,.26,.3,{hi:.4});
  maw(c,M,.02,-.84,.11,.14,{inner:'#000',rim:'#2c2a26'});
  eyeG(c,M,-.09,-1.03,.04,{emissive:true,glow:[200,214,190]});
  eyeG(c,M,.1,-1.03,.04,{emissive:true,glow:[200,214,190]});
  c.restore();
}},

boss:{ext:2.1,period:6,frames:0,live:true,flip:false,draw(c,w,M){
  const P=M.pal||{fl:[184,64,52],bone:[226,214,186],in:'#2a0303'};
  const FL=P.fl;
  const tent=(i,front)=>{const a=-Math.PI*.95+i*(Math.PI*1.9/7)+Math.sin(w*.7+i)*.08;
    if((Math.sin(a)>.15)!==front)return;
    const P2=swayPath(Math.cos(a)*.75,Math.sin(a)*.62,a,1.15,7,t=>Math.sin(w*1.6+i*1.7+t*4)*.2);
    tendril(c,M,P2,.36,.05,lit(FL,-.1),{suckers:true,base:-.2});};
  for(let i=0;i<8;i++)tent(i,false);
  occl(c,M,0,.55,1.2,.45,.55);
  blob(c,M,FL,0,0,1,.9,{hi:.5});
  if(!M.sil){c.strokeStyle='rgba(60,4,6,.5)'; c.lineCap='round'; for(let i=0;i<8;i++){const a=-2.8+i*.45; c.lineWidth=.04; c.beginPath(); c.moveTo(Math.cos(a)*.95,Math.sin(a)*.85); c.bezierCurveTo(Math.cos(a+.3)*.7,Math.sin(a+.3)*.7,Math.cos(a-.2)*.5,Math.sin(a-.2)*.4,0,-.05); c.stroke();}}
  spec(c,M,-.4,-.5,.35,.16,.5,-.4);
  /* a crown of ribs */
  for(let i=0;i<6;i++){const a=-Math.PI+.45+i*((Math.PI-.9)/5), bx=Math.cos(a)*.78, by=Math.sin(a)*.7;
    tendril(c,M,[[bx,by],[bx*1.25,by*1.3-.15],[bx*1.1,by*1.55-.3]],.14,.02,P.bone,{base:-.05});}
  /* the vertical maw */
  const op=.5+.5*Math.sin(w*1.3);
  maw(c,M,0,.18,.16+.16*op,.56,{inner:P.in,rim:'#6a1010'});
  fangs(c,M,-.16-.16*op,-.3,-.16-.16*op,.66,7,.14+.08*op,1,0,{vary:true});
  fangs(c,M,.16+.16*op,-.3,.16+.16*op,.66,7,.14+.08*op,-1,0,{vary:true});
  const E=[[-.5,-.35,.13],[.52,-.32,.15],[-.22,-.58,.1],[.25,-.6,.11],[-.66,.08,.09],[.68,.12,.1],[0,-.74,.08]];
  E.forEach((e,i)=>{const bl=Math.max(0,1-Math.abs(((w*.25+i*.37)%1)-.5)*12); eyeG(c,M,e[0],e[1],e[2],{iris:[240,190,60],pupil:'slit',lid:bl,lidCol:lit(FL,-.25),veins:i<2});});
  for(let i=0;i<8;i++)tent(i,true);
}},

boss2:{ext:2.7,period:8,frames:0,live:true,flip:false,draw(c,w,M){
  const VI=[112,72,176];
  if(!M.sil){const g=c.createRadialGradient(0,0,.6,0,0,2.5); g.addColorStop(0,'rgba(170,110,255,.35)'); g.addColorStop(.5,'rgba(110,60,200,.12)'); g.addColorStop(1,'rgba(80,40,160,0)'); c.fillStyle=g; c.beginPath(); c.arc(0,0,2.5,0,TAU2); c.fill();}
  const tent=(i,front)=>{const a=i/12*TAU2+w*.12;
    if((Math.sin(a)>0)!==front)return;
    const P=swayPath(Math.cos(a)*.8,Math.sin(a)*.75,a,1.5+.2*Math.sin(i*1.7),9,t=>.22+Math.sin(w*1.4+i*1.3+t*3)*.16);
    tendril(c,M,P,.3,.03,lit(VI,-.15),{suckers:true,base:-.25,ridge:.45});};
  for(let i=0;i<12;i++)tent(i,false);
  blob(c,M,VI,0,0,1,.96,{hi:.45});
  if(!M.sil){
    c.save(); c.globalCompositeOperation='lighter';
    const g=c.createLinearGradient(-1,-1,1,1); g.addColorStop(0,'rgba(60,200,255,.16)'); g.addColorStop(.5,'rgba(255,60,200,0)'); g.addColorStop(1,'rgba(255,60,200,.16)');
    c.fillStyle=g; c.beginPath(); c.arc(0,0,.98,0,TAU2); c.fill(); c.restore();
    c.strokeStyle='rgba(255,90,220,.35)'; c.lineWidth=.035; c.lineCap='round';
    for(let i=0;i<7;i++){const a=i*.9+w*.05; c.beginPath(); c.moveTo(Math.cos(a)*.95,Math.sin(a)*.9); c.quadraticCurveTo(Math.cos(a+.4)*.6,Math.sin(a+.4)*.6,Math.cos(a+.2)*.5,Math.sin(a+.2)*.5); c.stroke();}
  }
  spec(c,M,-.42,-.5,.32,.14,.5,-.5);
  for(let i=0;i<5;i++){const a=-Math.PI+.4+i*((Math.PI-.8)/4); tendril(c,M,[[Math.cos(a)*.8,Math.sin(a)*.78],[Math.cos(a)*1.3,Math.sin(a)*1.35-.1],[Math.cos(a+.12)*1.45,Math.sin(a+.12)*1.6-.2]],.16,.02,[24,18,30],{base:0,ridge:.2});}
  for(let i=0;i<5;i++){const a=i/5*TAU2+w*.3, bl=Math.max(0,1-Math.abs(((w*.2+i*.31)%1)-.5)*12);
    eyeG(c,M,Math.cos(a)*.66,Math.sin(a)*.62,.13,{iris:[170,240,90],pupil:'slit',lid:bl,lidCol:lit(VI,-.3)});}
  /* the great eye, and a void full of stars */
  const pr=.18+.04*Math.sin(w*.9);
  if(M.sil){eyeG(c,M,0,0,.4,{glow:[200,120,255]});}
  else{
    const g=c.createRadialGradient(0,0,0,0,0,.44);
    g.addColorStop(0,'#1a0838'); g.addColorStop(.45,'#5a2ab8'); g.addColorStop(.8,'#c070ff'); g.addColorStop(1,'#2a0848');
    c.fillStyle=g; c.beginPath(); c.arc(0,0,.44,0,TAU2); c.fill();
    c.fillStyle='#000'; c.beginPath(); c.arc(0,0,pr,0,TAU2); c.fill();
    c.fillStyle='rgba(255,255,255,.9)';
    for(let s=0;s<9;s++){const a=srand(s,5)*TAU2+w*.05, d=srand(s,8)*pr*.85; c.beginPath(); c.arc(Math.cos(a)*d,Math.sin(a)*d,.008+srand(s,2)*.01,0,TAU2); c.fill();}
    c.fillStyle='rgba(255,250,240,.8)'; c.beginPath(); c.arc(-.16,-.18,.06,0,TAU2); c.fill();
  }
  for(let i=0;i<12;i++)tent(i,true);
}}
};
ART.keeper={ext:2.1,period:6,frames:0,live:true,flip:false,draw(c,w,M){ART.boss.draw(c,w,Object.assign({},M,{pal:{fl:[176,80,122],bone:[214,200,226],in:'#1a0318'}}));}};

/* ---- sprite cache: each creature frame is painted once, then stamped ---- */
let ART_RES=128;
const SPRITES=new Map();
let spriteBytes=0;
function setArtRes(px){
  const r=Math.max(64,Math.min(128,Math.ceil(px/16)*16));
  if(r!==ART_RES){ART_RES=r; SPRITES.clear(); spriteBytes=0;}
}
function artRadius(type){return (FOES[type]&&FOES[type].r)||.3;}
function artSprite(type,v,fi){
  /* fi is the frame shown: for a pixel sheet the sheet's own frame (artFrameOf picks it), so a play order that comes back to a frame
     (a loop played there and back, the Keeper's held open eyes) costs no second copy; for paint, the painted frame */
  const A=artOf(type), key=type+'|'+v+'|'+fi;
  let cv=SPRITES.get(key);
  if(cv)return cv;
  const r=artRadius(type), E=r*A.ext, px=Math.max(8,Math.ceil(2*E*ART_RES));
  cv=document.createElement('canvas'); cv.width=cv.height=px;
  const c=cv.getContext('2d');
  if(v==='m'||v==='e'){
    c.drawImage(artSprite(type,'n',fi),0,0);
    c.globalCompositeOperation='source-in'; c.fillStyle=v==='e'?'rgb(214,228,236)':'rgb(255,224,176)'; c.fillRect(0,0,px,px);
  }else if(v==='o'){
    /* an echo's outline: the pale shape nudged four ways, with the creature itself cut out of the middle */
    const ep=artSprite(type,'e',fi), d=Math.max(1,Math.round(px*.022));
    for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d]])c.drawImage(ep,dx,dy);
    c.globalCompositeOperation='destination-out'; c.drawImage(artSprite(type,'n',fi),0,0);
  }else if(A.pix){
    pixFrame(c,A,fi,px,v==='s');
  }else{
    c.setTransform(ART_RES*r,0,0,ART_RES*r,px/2,px/2);
    c.lineCap='round'; c.lineJoin='round';
    A.draw(c,fi/A.frames*Math.PI*2,{sil:v==='s'});
  }
  SPRITES.set(key,cv); spriteBytes+=px*px*4;
  return cv;
}
function artFrame(A,tm,ph){const u=(tm/A.period+(ph||0))%1; return Math.floor((u<0?u+1:u)*A.frames)%A.frames;}
/* the frame a creature shows. A pixel sheet with a walk (wseq, Criss, 18 Nov 2026: legs that step, not a glide) walks by the ground it
   covers: walk is how far along its path it is, and each stride tiles of it is one cycle, so its feet keep pace at any speed, a slowed
   one steps slowly and a held or stunned one stops mid-stride. Everything else (an idle sheet, a horror standing, the paint) plays its
   loop on the clock. For a pixel sheet the answer is the sheet's own frame */
function artFrameOf(A,tm,ph,walk){
  if(!A.pix)return artFrame(A,tm,ph);
  if(A.wseq&&walk!==undefined){const u=walk/A.stride+(ph||0), w=A.wseq; return w[Math.floor((u-Math.floor(u))*w.length)%w.length];}
  return A.seq[artFrame(A,tm,ph)];
}
/* warm the cache a few frames at a time so a new kind never stutters in */
const artWarmQ=[];
function warmArt(types){for(const t of types){const A=artOf(t); if(!A||A.live)continue; const nf=A.pix?A.n:A.frames; for(let f=0;f<nf;f++)for(const v of ['n','m','s'])artWarmQ.push([t,v,f]);}}
function artWarmStep(budgetMs){const t0=performance.now(); while(artWarmQ.length&&performance.now()-t0<budgetMs){const [t,v,f]=artWarmQ.shift(); artSprite(t,v,f);}}

