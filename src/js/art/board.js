/* what the floor is laid from: the board's size and scale, the path, the lamp, the floor's look and numbers */
function floorOpts(){const s=T*DPR, land=ORIENT==='land'; return {cols:COLS,rows:ROWS,s,path:F.pathTiles,lamp:[F.lx,F.ly],theme:run.floor%THEMES.length,seed:run.floor+1,glow:[],canon:(x,y)=>land?[y,x]:[x,y]};}
/* the rift a Herald or a boss will climb out of, on a pixel floor (step 11): the same red ring and sign as the paint, in art pixels, set
   just outside the floor's rift however big it is drawn (riftW), so it frames the entrance evenly and never cuts across its rim; a boss's has a second dashed ring and two marks. Still under Reduce Motion */
function pixRiftDue(due,tm){
  const D=PIX_FLOOR[THEMES[run.floor%THEMES.length].deco]||{}, w=(D.riftW||1.5)/2, pul=reduceMotion?.5:.5+.5*Math.sin(tm*3), rot=reduceMotion?0:-tm*.6;
  for(let i=0;i<due.length;i++){const R=due[i], [x,y]=F.paths[R.gate].start, r=w+.05+.03*pul;
    g.fillStyle='rgba(218,90,75,'+(.55+.35*pul)+')'; pixArc(g,x,y,r,r,0,TAU,1,0,2);
    g.fillStyle='rgba(218,90,75,.8)'; pixArc(g,x,y,r+.13,r+.13,rot,rot+TAU,3,3,1); if(R.boss)pixArc(g,x,y,r+.24,r+.24,-rot,TAU-rot,3,3,1);
    g.fillStyle='rgba(218,90,75,.95)'; const n=R.boss?2:1, top=y-r-.42;
    for(let m=0;m<n;m++){const cx=Math.round((x+(n>1?(m?.09:-.09):0))/PXU)*PXU; g.fillRect(cx-PXU,Math.round(top/PXU)*PXU,2*PXU,8*PXU); g.fillRect(cx-PXU,Math.round(top/PXU)*PXU+10*PXU,2*PXU,2*PXU);}}}
/* something climbs out of a rift on a pixel floor (step 11): a puff of the floor's own colour bursts out of it once, under the creature,
   the second row of its rift's sheet (a PixelLab effect). Not in Lite or under Reduce Motion, and never on the painted board */
function riftEmerge(gate){
  if(gfxLite||reduceMotion||!pixOn()||!F.paths[gate])return; const deco=THEMES[run.floor%THEMES.length].deco; if(!PIX.rifts[deco])return;
  const [x,y]=F.paths[gate].start; F.fx.push({k:'emerge',x,y,t:0,dur:.8,deco,w:(PIX_FLOOR[deco].riftW||1.5)});}
/* the forks' marks: at each fork two gold chevrons show which way the crowd will go, pulsing (still under Reduce Motion). On a pixel
   floor (step 11, Criss's marker 1) the same chevrons in art pixels, outlined dark */
function drawForkMarks(tm){
  if(pixOn()){for(const fk of F.forks){const k=forkPick(fk,null), dv=fk.dirs[k], cx=fk.x+dv[0]*.72, cy=fk.y+dv[1]*.72, px=-dv[1], py=dv[0], pul=reduceMotion?.75:.62+.3*Math.sin(tm*3);
    for(let n=0;n<2;n++){const o=n*.2, tx=cx+dv[0]*(o+.08), ty=cy+dv[1]*(o+.08), ax=cx+dv[0]*(o-.16), ay=cy+dv[1]*(o-.16);
      g.fillStyle='rgba(8,6,4,.78)'; pixSeg(g,ax-px*.22,ay-py*.22,tx,ty,1,0,5); pixSeg(g,tx,ty,ax+px*.22,ay+py*.22,1,0,5);
      g.fillStyle='rgba(237,180,90,'+(reduceMotion?pul:.62+.3*Math.sin(tm*3-o*8))+')'; pixSeg(g,ax-px*.22,ay-py*.22,tx,ty,1,0,3); pixSeg(g,tx,ty,ax+px*.22,ay+py*.22,1,0,3);}}
    return;}
  for(const fk of F.forks){
    const k=forkPick(fk,null), dv=fk.dirs[k], cx=fk.x+dv[0]*.75, cy=fk.y+dv[1]*.75, a=Math.atan2(dv[1],dv[0]);
    g.save(); g.translate(cx,cy); g.rotate(a);
    g.lineCap='round'; g.lineJoin='round';
    for(const o of [0,.2]){
      g.strokeStyle='rgba(8,6,4,.7)'; g.lineWidth=.16; g.beginPath(); g.moveTo(o-.16,-.22); g.lineTo(o+.08,0); g.lineTo(o-.16,.22); g.stroke();
      g.strokeStyle='rgba(237,180,90,'+(reduceMotion?.75:.6+.3*Math.sin(tm*3-o*8))+')'; g.lineWidth=.08; g.beginPath(); g.moveTo(o-.16,-.22); g.lineTo(o+.08,0); g.lineTo(o-.16,.22); g.stroke();
    }
    g.restore();
  }
}
/* the rifts they climb out of, every frame. On a pixel floor (pixel stair step 11, Criss's direction A, the wound): the floor's own rift,
   its hole churning in the floor's colour under its rim (PIX_SRC.rifts[deco]: eight frames; for a rift a Herald or a boss is about to
   climb out of, riftDue, the same churn red laid over it, PIX_SRC.fx.riftRed_<deco>), drawn where floorRifts laid it still and as big
   (riftW). Twice: under (right over the floor, so what is built beside it and what climbs out of it stand on its rim) the whole rift; and
   over the dark its hole alone (the sheet's third row) as light, added, so a rift shows in the dark as the painted swirl did and what
   climbs out of it is not hidden. In Lite only the hole,
   still; under Reduce Motion each holds its first frame. Painted: a dark well, a violet swirl turning in it and motes rising */
function drawRifts(tm,due,under){
  const deco=THEMES[run.floor%THEMES.length].deco, im=pixOn()&&PIX.rifts[deco];
  if(im){if(under&&gfxLite)return;
    const D=PIX_FLOOR[deco], red=PIX.fx['riftRed_'+deco], w=D.riftW||1.5, f=reduceMotion||gfxLite?0:Math.floor(tm*8)%8, row=under?0:192, sm=g.imageSmoothingEnabled;
    g.imageSmoothingEnabled=false; if(!under)g.globalCompositeOperation='lighter';
    for(let pi=0;pi<F.nRoots;pi++){let warn=0; for(let j=0;j<due.length;j++)if(due[j].gate===pi)warn=1;
      const [x,y]=F.paths[pi].start; if(under||!warn||!red)g.drawImage(im,f*96,row,96,96,x-w/2,y-w/2,w,w);
      if(warn&&red)g.drawImage(red,f*96,0,96,96,x-w/2,y-w/2,w,w);}
    g.globalCompositeOperation='source-over';
    /* under: something climbing out of a rift, its burst under the creature (riftEmerge; the sheet's second row) */
    if(under)for(let i=0;i<F.fx.length;i++){const e=F.fx[i]; if(e.k!=='emerge')continue; g.drawImage(im,Math.min(7,Math.floor(e.t/e.dur*8))*96,96,96,96,e.x-e.w/2,e.y-e.w/2,e.w,e.w);}
    g.imageSmoothingEnabled=sm; return;}
  if(under)return;
  for(let pi=0;pi<F.nRoots;pi++){const P=F.paths[pi];
    const [x,y]=P.start;
    g.save(); g.translate(x,y); g.scale(1,.78);
    const vg=g.createRadialGradient(0,0,0,0,0,.48);
    vg.addColorStop(0,'rgba(0,0,0,.95)'); vg.addColorStop(.55,'rgba(30,8,48,.75)'); vg.addColorStop(.85,'rgba(150,90,220,.25)'); vg.addColorStop(1,'rgba(150,90,220,0)');
    g.fillStyle=vg; g.beginPath(); g.arc(0,0,.48,0,TAU); g.fill();
    g.rotate(reduceMotion?0:tm*.9); g.lineCap='round';
    for(let k=0;k<4;k++){
      g.strokeStyle='rgba(190,140,255,'+(.5-k*.08)+')'; g.lineWidth=.03;
      g.beginPath(); for(let j=0;j<=12;j++){const a=k/4*TAU+j*.32, rr=.06+j*.028; const px=Math.cos(a)*rr, py=Math.sin(a)*rr; j?g.lineTo(px,py):g.moveTo(px,py);} g.stroke();
    }
    g.restore();
    const rt=reduceMotion?0:tm;   /* the swirl and its motes hold still under Reduce Motion (rule 18) */
    for(let k=0;k<4;k++){const p=(rt*.6+k/4+x*.13)%1; g.fillStyle='rgba(200,160,255,'+(.7*(1-p))+')'; g.fillRect(x+Math.sin(k*2.3+rt)*.25*p-.012,y-p*.7,.024,.024);}
  }
}
/* the rifts they crawl out of are holes in the floor */
function floorRifts(pixel){
  const s=T*DPR;
  fg.setTransform(s,0,0,s,0,0);
  for(let pi=0;pi<F.nRoots;pi++){const P=F.paths[pi]; const [x,y]=P.start; if(pixel){fg.setTransform(1,0,0,1,0,0); const ok=pixRift(fg,x,y,s); fg.setTransform(s,0,0,s,0,0); if(ok)continue;} const pg=fg.createRadialGradient(x,y,0,x,y,.5); pg.addColorStop(0,'rgba(0,0,0,1)'); pg.addColorStop(.6,'rgba(6,3,10,.9)'); pg.addColorStop(1,'rgba(0,0,0,0)'); fg.fillStyle=pg; fg.beginPath(); fg.ellipse(x,y,.5,.4,0,0,TAU2); fg.fill();}
  fg.setTransform(1,0,0,1,0,0);
}
function paintFloor(){
  const o=floorOpts(), s=o.s, theme=o.theme, glow=o.glow;
  fg.setTransform(1,0,0,1,0,0); fg.clearRect(0,0,floorCv.width,floorCv.height);
  PIX.water=null; PIX.inv=false; PIX.track=false;
  const pixel=pixOn()&&paintBoardPixel(fg,o);
  if(!pixel){PIX.glows.length=0; PIX.anims.length=0; PIX.voids.length=0; PIX.vfx=null; paintBoard(fg,o);}
  floorRifts(pixel);
  stainsAgain();
  if(pixel&&pixGlow(s)){}
  else if(glow.length){if(!glowCv)glowCv=document.createElement('canvas'); glowCv.width=floorCv.width; glowCv.height=floorCv.height; paintGlow(glowCv.getContext('2d'),o,glow); glowCv.getContext('2d').setTransform(1,0,0,1,0,0);}
  else glowCv=null;
  if(!fogCv)fogCv=document.createElement('canvas');
  fogCv.width=Math.max(8,Math.ceil((COLS+2)*s/2)); fogCv.height=Math.max(8,Math.ceil((ROWS+2)*s/2));
  paintFog(fogCv.getContext('2d'),fogCv.width,fogCv.height,THEMES[theme].fog,run.floor+3);
}
/* the floor laid again where it lies (a pier rose or sank, pierSig): the board and its rifts, then the stains the dead left on it.
   Not the glow or the fog, which do not change */
function floorAgain(){
  fg.setTransform(1,0,0,1,0,0); fg.clearRect(0,0,floorCv.width,floorCv.height);
  const o=floorOpts(); PIX.water=null;
  const pixel=paintBoardPixel(fg,o); if(!pixel){PIX.inv=false; PIX.track=false; paintBoard(fg,o);}
  floorRifts(pixel); stainsAgain();
}
/* creatures leave their ichor on the stones for the rest of the floor. Each stain is kept (where, its colour, its size and the seed of
   its shape), so when the floor is laid again under it (a pier, a turned phone, the board art changed) it comes back as it was */
let STAIN_F=null; const STAINS=[];
function stainFloor(x,y,col,r){
  if(!F||!floorCv.width)return;
  if(STAIN_F!==F){STAINS.length=0; STAIN_F=F;}
  if(STAINS.length>=2000)STAINS.splice(0,5);
  const seed=(Math.random()*4294967296)>>>0; STAINS.push(x,y,col,r,seed); stainDraw(x,y,col,r,seed);
}
function stainDraw(x,y,col,r,seed){
  const s=T*DPR, A=lit(hexRGB(col),-.55); let q=seed||1; const rn=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0; return q/4294967296;};
  fg.setTransform(s,0,0,s,0,0);
  const n=4+Math.floor(r*8);
  for(let k=0;k<n;k++){const a=rn()*TAU2, d=rn()*r*1.1, rr=r*(.12+rn()*.35);
    fg.fillStyle=rgba(A,.28+rn()*.25); fg.beginPath(); fg.ellipse(x+Math.cos(a)*d,y+Math.sin(a)*d*.75+r*.3,rr,rr*.7,a,0,TAU2); fg.fill();}
  fg.setTransform(1,0,0,1,0,0);
}
function stainsAgain(){if(STAIN_F!==F){STAINS.length=0; STAIN_F=F; return;} for(let i=0;i<STAINS.length;i+=5)stainDraw(STAINS[i],STAINS[i+1],STAINS[i+2],STAINS[i+3],STAINS[i+4]);}
/* small icons in the tray and wave preview paint creatures directly; with Pixel chosen (Criss, 18 Nov 2026: "replace icons with new")
   the wave preview, the Grimoire and the lesson cards show the creature's own sheet instead, run or no run */
function foeShape(c,type,x,y,r,t,sil){
  const P=ART_PX[type];
  if(P&&P.ready&&boardArt==='pixel'&&PIX.ready){pixIcon(c,P,x,y,r,sil); return;}
  const A=ART[type]; if(!A)return;
  const rr=Math.min(r,.5/A.ext*1.3);
  c.save(); c.translate(x,y); c.scale(rr,rr); c.lineCap='round'; c.lineJoin='round';
  const w=(t/A.period)*TAU2;
  A.draw(c,w,{sil:!!sil}); if(A.post)A.post(c,w,{sil:!!sil},[-.5,.2]);
  c.restore();
}
/* a creature's icon from its sheet: its first frame, fitted by what it covers (worked out once, A.bb) so its longer side is r*2.7
   across, as big against the others as the painted icons stand; for a creature not yet met (sil) only its shape and its eyes */
function pixIcon(c,A,x,y,r,sil){
  const fs=A.fs||64, f=A.seq[0];
  if(!A.bb){
    if(PIXF.width!==fs)PIXF.width=PIXF.height=fs; else PIXG.clearRect(0,0,fs,fs);
    PIXG.drawImage(A.img,f*fs,0,fs,fs,0,0,fs,fs); const q=PIXG.getImageData(0,0,fs,fs).data; let x0=fs, y0=fs, x1=0, y1=0;
    for(let yy=0;yy<fs;yy++)for(let xx=0;xx<fs;xx++)if(q[(yy*fs+xx)*4+3]>40){if(xx<x0)x0=xx; if(xx>x1)x1=xx; if(yy<y0)y0=yy; if(yy>y1)y1=yy;}
    A.bb=x1>=x0?[x0,y0,x1+1-x0,y1+1-y0]:[0,0,fs,fs];
  }
  const bx=A.bb[0], by=A.bb[1], bw=A.bb[2], bh=A.bb[3], s=r*2.7/Math.max(bw,bh);
  let src=A.img, sx=f*fs;
  if(sil){
    if(PIXF.width!==fs)PIXF.width=PIXF.height=fs; else PIXG.clearRect(0,0,fs,fs);
    PIXG.drawImage(A.img,sx,0,fs,fs,0,0,fs,fs);
    const d=PIXG.getImageData(0,0,fs,fs), q=d.data;
    for(let i=0;i<q.length;i+=4){if(!q[i+3])continue; if(!A.eye(q[i],q[i+1],q[i+2])){q[i]=9; q[i+1]=11; q[i+2]=13;}}
    PIXG.putImageData(d,0,0); src=PIXF; sx=0;
  }
  const sm=c.imageSmoothingEnabled; c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high';
  c.drawImage(src,sx+bx,by,bw,bh,x-bw*s/2,y-bh*s/2,bw*s,bh*s);
  c.imageSmoothingEnabled=sm;
}
function floorTypes(){
  const set=new Set(['skitter']);
  for(const wv of F.def.waves)for(const gq of wv)set.add(gq[0]);
  for(const k in run.roster)if(run.roster[k]>0)set.add(k);
  for(const k of mouthTypes())set.add(k);
  return [...set];
}
const MOTES=[]; for(let i=0;i<48;i++)MOTES.push({x:Math.random(),y:Math.random(),s:.3+Math.random()*.9,ph:Math.random()*TAU2,z:.4+Math.random()*.6});

function towerRange(t){
  if(t.isLamp){const f=lstat().fire; return f?f.r:0;}
  if(t.kind==='ward'){const st=wstat(t); return st.range||st.light||st.hum||0;}
  return HORRORS[t.type].range||0;
}

