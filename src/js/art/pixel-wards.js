/* the lamp on a pixel floor, in board units like drawLamp (k its scale). The sheet is blown up once by a whole number, so every art
   pixel is the same size, and drawn down from that with smoothing (as the floor is); rebuilt only when the board's scale changes.
   What drawLamp shows is kept: the flame's flicker (a still first frame under Reduce Motion), the Galvanist's blue halo, and the
   Bellringer's pool of light, her toll's glow, the bell swinging as it tolls and the crack burning white. Madness and the lamp's
   branches change the light round it in render(), not the lamp, so they are drawn as before */
function pixLamp(c,x,y,tm,k,style,px){
  const A=LAMP_PX[style]||LAMP_PX.lamplighter; if(!A.ready)return false;
  const u=A.u*k, up=Math.max(1,Math.ceil((px||T*DPR)*u));
  if(A.up!==up){const b=document.createElement('canvas'); b.width=A.img.width*up; b.height=A.img.height*up; const g=b.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(A.img,0,0,b.width,b.height); A.big=b; A.up=up;}
  const S=LAMP_FS*up, W=LAMP_FS*u, f=reduceMotion?A.seq[0]:A.seq[Math.floor(tm/A.period*A.seq.length)%A.seq.length];
  const x0=x-A.ox*u, y0=y+.3*k-A.oy*u;
  c.save(); c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high';
  if(style==='galvanist'){const fl=reduceMotion?1:.85+.15*Math.sin(tm*41)+.08*Math.sin(tm*13), gy=y-.16*k;
    c.globalCompositeOperation='lighter';
    const halo=c.createRadialGradient(x,gy,0,x,gy,.62*k); halo.addColorStop(0,'rgba(200,225,255,'+(.55*fl)+')'); halo.addColorStop(.4,'rgba(120,170,255,'+(.22*fl)+')'); halo.addColorStop(1,'rgba(90,120,255,0)');
    c.fillStyle=halo; c.beginPath(); c.arc(x,gy,.62*k,0,TAU2); c.fill(); c.globalCompositeOperation='source-over';}
  if(!A.bell){c.drawImage(A.big,f*S,0,S,S,x0,y0,W,W); c.restore(); return true;}
  /* the Bellringer's: the light pooling under the mouth, the frame, then the bell swinging from the beam with its crack */
  const ring=F&&F.lampRing>0?Math.min(1,F.lampRing):0, fl=1+(reduceMotion?0:Math.sin(tm*11)*.05+Math.sin(tm*17)*.03);
  const swing=reduceMotion?0:ring*Math.sin(tm*9)*.13;
  c.globalCompositeOperation='lighter';
  const pool=c.createRadialGradient(x,y+.2*k,0,x,y+.2*k,.42*k); pool.addColorStop(0,'rgba(255,214,140,'+(.55*fl)+')'); pool.addColorStop(1,'rgba(255,170,80,0)');
  c.fillStyle=pool; c.beginPath(); c.ellipse(x,y+.2*k,.42*k,.14*k,0,0,TAU2); c.fill();
  if(ring>0){const h=c.createRadialGradient(x,y-.15*k,0,x,y-.15*k,.8*k); h.addColorStop(0,'rgba(255,226,170,'+(.32*ring)+')'); h.addColorStop(1,'rgba(214,228,236,0)'); c.fillStyle=h; c.beginPath(); c.arc(x,y-.15*k,.8*k,0,TAU2); c.fill();}
  c.globalCompositeOperation='source-over';
  c.drawImage(A.big,0,0,S,S,x0,y0,W,W);
  c.translate(x0+A.piv[0]*u,y0+A.piv[1]*u); c.rotate(swing);
  const bx=-A.piv[0]*u, by=-A.piv[1]*u;
  c.drawImage(A.big,f*S,0,S,S,bx,by,W,W);
  c.globalCompositeOperation='lighter'; c.globalAlpha=.28+.72*ring; c.drawImage(A.big,A.crack*S,0,S,S,bx,by,W,W);
  c.restore(); return true;
}
/* a ward on a pixel floor (pixel stair step 2), in board units like drawWard. The sheet is blown up once by a whole number and drawn down
   with smoothing, as the lamp's is. What drawWard shows is kept: the capstone's ring (a gold ring of runes under it), the shadow away
   from the lamp, the branch pips; a ward cut off from the light holds still on its dark frame (the effigy's eyes, the censer's fire
   and the coil's sphere gone out). What each does when it acts is kept too: the chime's bones
   swing hard and its ring spreads, the trap snaps shut and its reset creeps round, the tithe glows and pays, the coil arcs, the whaling
   gun kicks back, the harpoon and the gun turn to aim. Their glows stay gradients, as the lamp's halo does. Salt fades as it dissolves.
   Every candle is a kit's own: the Signal Candle and the Blubber Lamp (step 3), the Corpse Candle and the Arc Lamp (step 4). Every
   kit's harpoon is the pixel ballista with its own bolt head and foot in the sheet. The Bellringer's own wards (fork, Tocsin, Bell
   Wire) had painters of their own before drawWard; drawWard now asks pixWard first for them too */
function wardBig(A,uu){const up=Math.max(1,Math.ceil(T*DPR*(uu||WARD_U)));
  if(A.up!==up){const b=document.createElement('canvas'); b.width=A.img.width*up; b.height=A.img.height*up; const g=b.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(A.img,0,0,b.width,b.height); A.big=b; A.up=up;}
  return up;}
/* which frame of a ward's loop plays (sp: how much faster than its period), and one frame of its sheet at a point. Plain functions,
   not closures, so a frame of the board makes nothing new */
function wardF(A,tm,sp,still){return still?A.seq[0]:A.seq[Math.floor((tm||0)*sp/A.period*A.seq.length)%A.seq.length];}
function wardPut(c,A,f,ax,ay){const fw=A.fw||WARD_FS, fh=A.fh||WARD_FS; c.drawImage(A.big,f*fw*A.up,0,fw*A.up,fh*A.up,ax-A.ox*WARD_U,ay-A.oy*WARD_U,fw*WARD_U,fh*WARD_U);}
/* a snuffed wick's smoke: a still curl of grey art pixels up from the wick (a dark ward holds still) */
const WICK_SMOKE=[0,-1,1,-2,1,-3,2,-4,2,-5,1,-6,0,-7,-1,-8,-1,-9,0,-10,1,-11,1,-12,0,-13];
function wardSmoke(c,A,x,y){const u=WARD_U, x0=x+(A.wick[0]-A.ox)*u, y0=y+(A.wick[1]-A.oy)*u; c.fillStyle='rgba(139,146,148,.6)';
  for(let i=0;i<WICK_SMOKE.length;i+=2)c.fillRect(x0+WICK_SMOKE[i]*u,y0+WICK_SMOKE[i+1]*u,u,u);}
function pixWard(c,t,tm){
  if(t.type==='bellwire')return pixBellWire(c,t,tm);
  const k=t.kit||kit();
  const A=t.type==='candle'?WARD_PX['candle:'+k]:WARD_PX[t.type]; if(!A||!A.ready)return false;
  const x=t.x, y=t.y, u=WARD_U, S=WARD_FS*wardBig(A), out=!!t.dark, still=reduceMotion||out;
  c.save(); c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high';
  const C=WARD_CAP; if(hasCap(t)&&C.ready){const s=C.img.width*wardBig(C); c.drawImage(C.big,0,0,s,C.img.height*C.up,x-C.ox*u,y+.12-C.oy*u,C.img.width*u,C.img.height*u);}
  if(t.type!=='salt'&&t.type!=='trap'&&t.type!=='grasp'&&!t.icon)wardShadow(c,x,y,t.type==='lance'||t.type==='tocsin'?.34:.3);
  if(t.type==='harpoon'||t.type==='lance'){
    /* each kit's own drum and turret, its bolt head and foot pixelled on (a harpoon from no kit's hand is the plain one, painted head and foot) */
    const KF=t.type==='harpoon'&&A.kits[k];
    wardPut(c,A,KF?KF[0]:0,x,y);
    c.save(); c.translate(x,y+A.ty); c.rotate(t.ang||0); c.scale(1,.86); if(t.type==='lance'&&t.recoil>0)c.translate(-t.recoil*.4,0);
    c.drawImage(A.big,(KF?KF[1]:A.turret)*S,0,S,S,-A.piv[0]*A.tu,-A.piv[1]*A.tu,WARD_FS*A.tu,WARD_FS*A.tu);
    /* the flare canister's glow stays a glow, as harpoonHead draws it */
    if(KF&&k==='lamplighter'){c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,90,40,'+(.25+.15*(reduceMotion?0:Math.sin((tm||0)*8)))+')'; c.beginPath(); c.arc(.3,0,.09,0,TAU2); c.fill(); c.globalCompositeOperation='source-over';}
    /* the Lightning Rod's spark at its copper point stays a spark */
    else if(KF&&k==='galvanist'){c.globalCompositeOperation='lighter'; c.fillStyle='rgba(170,215,255,'+(.35+.3*(reduceMotion?0:Math.sin((tm||0)*23)))+')'; c.beginPath(); c.arc(.54,0,.05,0,TAU2); c.fill(); c.globalCompositeOperation='source-over';}
    else if(!KF&&t.type==='harpoon')harpoonHead(c,t,tm,false,k);
    c.restore();
    if(!KF&&t.type==='harpoon')harpoonFoot(c,x,y,t,tm,false,k);
    /* the Clapper's little bell at the foot, swinging as it fires */
    if(KF&&k==='bellringer'){const sw=t.recoil>0&&!reduceMotion?Math.sin((tm||0)*30)*.3:0; c.save(); c.translate(x+.27,y-.02); c.rotate(sw);
      for(let j=0;j<3;j++){c.fillStyle=j?'#b8874a':'#d8a868'; c.fillRect(-(1+j*.5)*u,j*u,(2+j)*u,u);} c.fillStyle='#5a3a1a'; c.fillRect(-2*u,3*u,4*u,u); c.restore();}
  }else if(t.type==='candle'){
    /* a kit's candle: its flame (redder with the Burner; the Corpse Candle's the pale green of marsh-light), or snuffed, the wick
       smoking. The Arc Lamp's bulb goes grey when it is cut off and while it flickers out in a wave (arcOff), and has no wick to smoke.
       Each glow stays a glow, as drawWard's does */
    const ember=t.br&&t.br.ember>0&&A.ember, off=out||(!!A.bulb&&arcOff(t));
    if(!off&&A.bulb){const fl=reduceMotion?1:.85+.15*Math.sin((tm||0)*37+x*9), gx=x+(A.bulb[0]-A.ox)*u, gy=y+(A.bulb[1]-A.oy)*u, gl=c.createRadialGradient(gx,gy,0,gx,gy,.6);
      gl.addColorStop(0,'rgba(170,215,255,'+(.42*fl)+')'); gl.addColorStop(1,'rgba(90,140,255,0)'); c.globalCompositeOperation='lighter'; c.fillStyle=gl; c.beginPath(); c.arc(gx,gy,.6,0,TAU2); c.fill(); c.globalCompositeOperation='source-over';}
    else if(!off){const pale=k==='occultist', gy=y+(A.wick[1]-A.oy)*u-.06, gl=c.createRadialGradient(x,gy,0,x,gy,.45); gl.addColorStop(0,pale?'rgba(170,230,170,.3)':ember?'rgba(255,120,50,.35)':'rgba(255,190,90,.32)'); gl.addColorStop(1,pale?'rgba(120,200,140,0)':'rgba(255,150,60,0)');
      c.globalCompositeOperation='lighter'; c.fillStyle=gl; c.beginPath(); c.arc(x,gy,.45,0,TAU2); c.fill(); c.globalCompositeOperation='source-over';}
    wardPut(c,A,off?A.dark:wardF(A,tm,1,still)+(ember?A.ember:0),x,y);
    if(out&&A.wick)wardSmoke(c,A,x,y);
  }else if(t.type==='pylon'){
    /* the mast; lit, its jar of lightning pulses, its ball glows and now and then a crackle leaps down to the top insulator */
    wardPut(c,A,out?A.dark:0,x,y);
    if(!out){const ph=(tm||0)*2.3+x*3, bx=x+(A.ball[0]-A.ox)*u, by=y+(A.ball[1]-A.oy)*u, J=A.jar; c.globalCompositeOperation='lighter';
      const gl=c.createRadialGradient(bx,by,0,bx,by,.42); gl.addColorStop(0,'rgba(150,200,255,'+(.35+.12*(reduceMotion?0:Math.sin(ph*3)))+')'); gl.addColorStop(1,'rgba(80,130,255,0)'); c.fillStyle=gl; c.beginPath(); c.arc(bx,by,.42,0,TAU2); c.fill();
      c.fillStyle='rgba(140,190,255,'+(.4+.25*(reduceMotion?0:Math.sin(ph*5)))+')'; c.fillRect(x+(J[0]-A.ox)*u,y+(J[1]-A.oy)*u,J[2]*u,J[3]*u);
      if(!still&&hash(Math.floor((tm||0)*7),x,y)>.6){const sd=Math.floor((tm||0)*30); c.fillStyle='rgba(210,230,255,.9)';
        for(let j=1;j<=8;j++){const q=j/8; c.fillRect(Math.round((bx+(hash(Math.ceil(j/2),sd,x)-.5)*.12*q*2)/u)*u,Math.round((by+.03+q*.16)/u)*u,u,u);}}
      c.globalCompositeOperation='source-over';}
  }else if(t.type==='risen'){
    /* the dead stood up, swaying; it lunges at what it bites; its eyes burn the Corpse Candle's green */
    const lunge=t.snap>0?.06:0, lx=Math.cos(t.ang||0)*lunge, bob=still?0:Math.round(Math.sin((tm||0)*2.5+x)*.015/u)*u, e=A.eyes;
    wardPut(c,A,wardF(A,tm,1,still),x+lx,y+bob);
    c.fillStyle='rgba(170,230,170,'+(reduceMotion?.7:.55+.3*Math.sin((tm||0)*5+x))+')';
    for(let j=0;j<4;j+=2)c.fillRect(x+lx+(e[j]-A.ox)*u,y+bob+(e[j+1]-A.oy)*u,2*u,2*u);
  }else if(t.type==='grasp'){
    /* the arms of the dead up out of the path, one for every grip and a half it has left; they close on what they seize. The back
       ones first, and those on the left turned so every hand leans in */
    const n=Math.max(1,Math.min(4,Math.ceil((t.grips||GRASP_GRIPS)/1.5))), shut=t.snap>0;
    c.fillStyle='rgba(20,16,12,.55)'; c.beginPath(); c.ellipse(x,y+.06,.36,.2,0,0,TAU2); c.fill();
    for(let pass=0;pass<2;pass++)for(let j=0;j<n;j++){const a=(j/n)*TAU2+.4, sa=Math.sin(a); if((sa<0)!==(pass===0))continue;
      const bx=Math.round((x+Math.cos(a)*.2)/u)*u, by=Math.round((y+.04+sa*.11)/u)*u, f=shut?A.clench:wardF(A,(tm||0)+j*.55,1,still);
      if(Math.cos(a)<0){c.save(); c.translate(2*bx,0); c.scale(-1,1); wardPut(c,A,f,bx,by); c.restore();} else wardPut(c,A,f,bx,by);}
  }else if(t.type==='fork'){
    /* the fork on its box; ringing, its tines are flung wide and blur, and its ring spreads; cut off from the lamp's sound it is dull */
    const rg=t.ring>0?Math.min(1,t.ring*2):0;
    wardPut(c,A,out?A.dark:rg&&!reduceMotion?A.ring[Math.floor((tm||0)*30)%2]:rg?A.ring[0]:0,x,y);
    if(rg){c.globalCompositeOperation='lighter'; c.fillStyle='rgba(214,228,236,'+(.7*rg)+')';
      for(const sg of [-1,1])for(let j=0;j<2;j++){const R=.16+j*.1+(1-rg)*.12; pixArc(c,x,y-.5,R,R,sg<0?Math.PI*.7:-Math.PI*.3,sg<0?Math.PI*1.3:Math.PI*.3,1,0,1,u);}
      c.globalCompositeOperation='source-over';}
  }else if(t.type==='tocsin'){
    /* the carriage, then the bell-mortar tipped toward its last target and kicking back as it fires, from its foot; a shell waits in
       its mouth with the fuse spitting, or while it reloads, the reload creeps round the mouth */
    const B=WARD_PX['tocsin:bell'], ang=t.ang===undefined?-Math.PI/2:t.ang, kick=t.recoil>0?t.recoil*.25:0, tilt=clamp(Math.cos(ang)*.5,-.5,.5);
    wardPut(c,A,0,x,y);
    if(B.ready){wardBig(B); c.save(); c.translate(x,y-.1+kick*.3); c.rotate(tilt); c.translate(0,kick); wardPut(c,B,0,0,0);
      if(t.ammo>0){c.fillStyle='#2a2826'; for(let j=0;j<4;j++){const w=Math.round(Math.sqrt(16-j*j)); c.fillRect(-w*u,-.35-(j+1)*u,2*w*u,u);}
        c.fillStyle='rgba(255,170,80,'+(reduceMotion?.7:.5+.4*Math.sin((tm||0)*14))+')'; c.fillRect(Math.round(.03/u)*u,-.42-u,2*u,2*u);}
      else{const f=clamp(1-(t.cd||0)/wstat(t).reload,0,1); c.fillStyle='rgba(226,196,140,.7)'; pixArc(c,0,-.34,.12,.12,-Math.PI/2,-Math.PI/2+f*TAU2,1,0,1,u);}
      c.restore();}
  }else if(t.type==='mirror'){
    /* the stand (its ring dimmed while a wave holds it), then the glass turned as it truly stands, with a glint while it is lit */
    const lock=F&&F.phase==='wave', rot=t.rot!=null?t.rot:0, gx=x+(A.piv[0]-A.ox)*u, gy=y+(A.piv[1]-A.oy)*u;
    wardPut(c,A,lock?A.lock:0,x,y);
    c.save(); c.translate(gx,gy); c.rotate(rot);
    c.drawImage(A.big,(out?A.glassDark:A.glass)*S,0,S,S,-A.piv[0]*u,-A.piv[1]*u,WARD_FS*u,WARD_FS*u);
    if(!out){c.fillStyle='rgba(255,250,230,'+(reduceMotion?.6:.4+.35*Math.sin((tm||0)*6+x))+')'; c.fillRect(-6*u,-2*u,3*u,u);}
    c.restore();
  }else if(t.type==='trypot'){
    /* the fire under it (out when it is cut off), the oil in its mouth by the measure, the measures below and the render creeping round */
    const m=Math.min(POT_MAX,t.meas||0);
    wardPut(c,A,out?A.dark:wardF(A,tm,1,still),x,y);
    if(m)wardPut(c,A,A.oil+Math.max(0,Math.round(m/POT_MAX*4)-1),x,y);
    if(!t.icon)for(let j=0;j<POT_MAX;j++){c.fillStyle=j<m?'#e8c060':'rgba(120,110,100,.5)'; c.fillRect(x-.18+j*.12-1.5*u,y+.3-1.5*u,3*u,3*u);}
    const pr=clamp((t.render||0)/POT_MEASURE,0,1); if(pr>0){c.strokeStyle='rgba(232,192,96,.7)'; c.lineWidth=.03; c.beginPath(); c.arc(x,y-.05,.4,-Math.PI/2,-Math.PI/2+pr*TAU2); c.stroke();}
    if(!out&&!gfxLite&&!t.icon){const ph=reduceMotion?.3:((tm||0)*.6)%1; c.fillStyle='rgba(160,150,140,.35)';
      for(let j=0;j<6;j++){const q=j/6, a=1-q, b=q, px=a*a*(x+.05)+2*a*b*(x+.15)+b*b*x, py=a*a*(y-.25)+2*a*b*(y-.4-ph*.2)+b*b*(y-.55-ph*.25);
        c.fillRect(Math.round(px/u)*u,Math.round(py/u)*u,2*u,2*u);}}
    if(t.ping>0){c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,210,110,'+(.5*t.ping)+')'; c.beginPath(); c.ellipse(x,y-.22,.3,.09,0,0,TAU2); c.fill(); c.globalCompositeOperation='source-over';}
  }else if(t.type==='salt'){
    const a=clamp(t.dur/t.max,.25,1); c.globalAlpha*=a; wardPut(c,A,0,x,y);
    if(!still){const tw=(Math.sin(tm*3+x*5)+1)/2, n=Math.floor(tm*.7+x)%16, ang=n/16*TAU2, sx=x+Math.cos(ang)*.34, sy=y+.04+Math.sin(ang)*.25;
      c.fillStyle='rgba(255,255,255,'+(.8*tw)+')'; c.fillRect(sx-2.5*u,sy-.5*u,5*u,u); c.fillRect(sx-.5*u,sy-2.5*u,u,5*u);}
  }else if(t.type==='chime'){
    wardPut(c,A,wardF(A,tm,t.ring>0?5:1,still),x,y);
    if(t.ring>0){c.strokeStyle='rgba(236,232,222,'+(t.ring*1.5)+')'; c.lineWidth=.02; c.beginPath(); c.arc(x,y-.25,.45+(.3-t.ring),0,TAU2); c.stroke();}
  }else if(t.type==='trap'){
    const armed=!(t.cd>0);
    if(armed)wardPut(c,A,0,x,y);
    else{const jit=t.snap>0&&!reduceMotion?Math.sin(tm*90)*.02:0, f=t.snap>0&&!reduceMotion?Math.min(A.shut,1+Math.floor((1-t.snap/.4)*A.shut*1.6)):A.shut;
      wardPut(c,A,f,x+jit,y);
      const pr=1-clamp(t.cd/wstat(t).reset,0,1); c.strokeStyle='rgba(237,180,90,.6)'; c.lineWidth=.025; c.beginPath(); c.arc(x,y+.02,.36,-Math.PI/2,-Math.PI/2+pr*TAU2); c.stroke();}
  }else if(t.type==='tithe'){
    wardPut(c,A,wardF(A,tm,1,still),x,y);
    if(t.ping>0){c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x,y-.25,0,x,y-.25,.5); gl.addColorStop(0,'rgba(255,210,110,'+(.5*t.ping)+')'); gl.addColorStop(1,'rgba(255,190,80,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,y-.25,.5,0,TAU2); c.fill(); c.globalCompositeOperation='source-over';
      for(let j=0;j<3;j++){const pp=1-t.ping/.6; c.fillStyle='rgba(255,230,150,'+t.ping+')'; c.fillRect(x-.15+j*.15,y-.3-pp*.35-j*.05,.03,.03);}}
  }else if(t.type==='effigy'){
    wardPut(c,A,out?A.dark:wardF(A,tm,1,still),x,y);
    if(!out){const pulse=reduceMotion?1:.75+.25*Math.sin(tm*3+x); c.globalCompositeOperation='lighter';
      for(let j=-1;j<=1;j+=2){const ex=.045*j, eg=c.createRadialGradient(x+ex,y-.39,0,x+ex,y-.39,.08); eg.addColorStop(0,'rgba(150,255,110,'+(.55*pulse)+')'); eg.addColorStop(1,'rgba(120,255,90,0)'); c.fillStyle=eg; c.beginPath(); c.arc(x+ex,y-.39,.08,0,TAU2); c.fill();}
      c.globalCompositeOperation='source-over';}
  }else if(t.type==='censer'){
    if(!out){c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x,y-.15,0,x,y-.15,.4); gl.addColorStop(0,'rgba(255,120,40,.25)'); gl.addColorStop(1,'rgba(255,90,30,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,y-.15,.4,0,TAU2); c.fill(); c.globalCompositeOperation='source-over';}
    wardPut(c,A,out?A.dark:wardF(A,tm,1,still),x,y);
    if(!still)for(let j=0;j<4;j++){const p=(tm*.45+j/4)%1; c.fillStyle='rgba(120,110,104,'+(.32*(1-p))+')'; c.beginPath(); c.arc(x+Math.sin(tm*.9+j*2)*.1*p,y-.35-p*.6,.06+p*.12,0,TAU2); c.fill();}
  }else if(t.type==='coil'){
    wardPut(c,A,out?A.dark:wardF(A,tm,t.ring>0?3:1,still),x,y);
    if(!out){const on=t.ring>0?1:reduceMotion?.5:.45+.15*Math.sin(tm*20); c.globalCompositeOperation='lighter';
      const gl=c.createRadialGradient(x,y-.5,0,x,y-.5,.42); gl.addColorStop(0,'rgba(150,180,255,'+(.42*on)+')'); gl.addColorStop(1,'rgba(120,140,255,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,y-.5,.42,0,TAU2); c.fill();
      if(!reduceMotion||t.ring>0){const n=t.ring>0?4:2, sd=Math.floor(tm*14); c.strokeStyle='rgba(210,225,255,'+(.5+.5*on)+')'; c.lineWidth=.014;
        for(let j=0;j<n;j++){const a=hash(sd,j,x)*TAU2; let px=x+Math.cos(a)*.1, py=y-.5+Math.sin(a)*.1; c.beginPath(); c.moveTo(px,py); for(let m=0;m<3;m++){px+=Math.cos(a)*.07+(hash(sd,m,j)-.5)*.08; py+=Math.sin(a)*.07+(hash(j,sd,m)-.5)*.08; c.lineTo(px,py);} c.stroke();}}
      c.globalCompositeOperation='source-over';}
  }
  c.globalAlpha=1;
  const n=brSum(t); if(n){c.fillStyle='#EDB45A'; for(let i=0;i<n;i++)c.fillRect(x-(n-1)*.055+i*.11-1.5*u,y+.4-1.5*u,3*u,3*u);}
  c.restore(); return true;
}
