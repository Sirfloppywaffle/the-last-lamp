/* ================= creature art: painted in code =================
   Every creature is drawn in its own unit space (body radius = 1), facing right,
   seen from a high three-quarter angle. Forms are shaded as volumes lit from above,
   wet surfaces get specular glints, and eyes are glossy. In the dark (sil) the same
   shapes are drawn as near-black masses with only their eyes (and lures) burning.
   Sprites are rendered once per animation frame and cached; bosses paint live. */
const SILC=[9,11,13];
function hexRGB(h){const n=parseInt(h.slice(1),16); return [n>>16,(n>>8)&255,n&255];}
function mixc(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function rgba(A,a){return 'rgba('+(A[0]|0)+','+(A[1]|0)+','+(A[2]|0)+','+(a===undefined?1:a)+')';}
const WARMW=[255,236,205];
function lit(A,f){return f>=0?mixc(A,WARMW,f):mixc(A,[0,0,0],-f);}
/* a shaded volume: highlight high and to the left, core shadow low and right */
function vol(c,M,A,cx,cy,rx,ry,o){
  o=o||{};
  if(M.sil){
    const g=c.createLinearGradient(cx,cy-ry,cx,cy+ry);
    g.addColorStop(0,rgba(o.silTop||[30,36,42])); g.addColorStop(.32,rgba(SILC)); g.addColorStop(1,rgba(SILC));
    return g;
  }
  const R=Math.max(rx,ry)*1.3, hx=cx-rx*(o.hx===undefined?.32:o.hx), hy=cy-ry*(o.hy===undefined?.48:o.hy);
  const g=c.createRadialGradient(hx,hy,R*.04,cx+rx*.08,cy+ry*.12,R);
  g.addColorStop(0,rgba(lit(A,o.hi===undefined?.5:o.hi)));
  g.addColorStop(.3,rgba(lit(A,.06)));
  g.addColorStop(.7,rgba(lit(A,-.42)));
  g.addColorStop(1,rgba(lit(A,-.78)));
  return g;
}
function ell(c,x,y,rx,ry,rot){c.beginPath(); c.ellipse(x,y,Math.max(1e-4,rx),Math.max(1e-4,ry),rot||0,0,Math.PI*2);}
function blob(c,M,A,x,y,rx,ry,o){ell(c,x,y,rx,ry,o&&o.rot); c.fillStyle=vol(c,M,A,x,y,rx,ry,o); c.fill();}
/* glossy glint */
function spec(c,M,x,y,rx,ry,a,rot){
  if(M.sil)return;
  const R=Math.max(rx,ry);
  const g=c.createRadialGradient(x,y,0,x,y,R);
  g.addColorStop(0,'rgba(255,250,240,'+a+')'); g.addColorStop(1,'rgba(255,250,240,0)');
  c.save(); c.translate(x,y); c.rotate(rot||0); c.scale(rx/R,ry/R); c.translate(-x,-y);
  c.fillStyle=g; c.beginPath(); c.arc(x,y,R,0,Math.PI*2); c.fill(); c.restore();
}
/* soft contact darkness under a form */
function occl(c,M,x,y,rx,ry,a){
  if(M.sil)return;
  const R=Math.max(rx,ry), g=c.createRadialGradient(x,y,0,x,y,R);
  g.addColorStop(0,'rgba(0,0,0,'+a+')'); g.addColorStop(1,'rgba(0,0,0,0)');
  c.save(); c.translate(x,y); c.scale(rx/R,ry/R); c.translate(-x,-y); c.fillStyle=g; c.beginPath(); c.arc(x,y,R,0,Math.PI*2); c.fill(); c.restore();
}
/* tapered limb or tendril along a polyline, shaded across its width */
function tendril(c,M,P,w0,w1,A,o){
  o=o||{};
  const n=P.length; if(n<2)return;
  const L=[],Rr=[];
  for(let i=0;i<n;i++){
    const a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)];
    let dx=b[0]-a[0], dy=b[1]-a[1]; const d=Math.hypot(dx,dy)||1; dx/=d; dy/=d;
    const w=(w0+(w1-w0)*(i/(n-1)))/2;
    L.push([P[i][0]-dy*w,P[i][1]+dx*w]); Rr.push([P[i][0]+dy*w,P[i][1]-dx*w]);
  }
  c.beginPath(); c.moveTo(L[0][0],L[0][1]);
  for(let i=1;i<n;i++)c.lineTo(L[i][0],L[i][1]);
  if(o.round!==false){c.arc(P[n-1][0],P[n-1][1],Math.max(w1/2,1e-4),0,Math.PI*2); c.moveTo(Rr[n-1][0],Rr[n-1][1]);}
  for(let i=n-1;i>=0;i--)c.lineTo(Rr[i][0],Rr[i][1]);
  c.closePath();
  if(M.sil){c.fillStyle=rgba(SILC); c.fill(); return;}
  c.fillStyle=rgba(lit(A,o.base===undefined?-.25:o.base)); c.fill();
  /* a highlight ridge along the upper side, a darker belly line below */
  c.lineCap='round'; c.lineJoin='round';
  c.strokeStyle=rgba(lit(A,o.ridge===undefined?.35:o.ridge),.75); c.lineWidth=Math.max(w0,w1)*.22;
  c.beginPath(); for(let i=0;i<n-1;i++){const p=P[i], q=L[i], t=.45; const x=p[0]+(q[0]-p[0])*t, y=p[1]+(q[1]-p[1])*t; i?c.lineTo(x,y):c.moveTo(x,y);} c.stroke();
  if(o.suckers){c.fillStyle=rgba(lit(A,.45),.8); for(let i=1;i<n-1;i+=1){const p=P[i], q=Rr[i]; const x=p[0]+(q[0]-p[0])*.45, y=p[1]+(q[1]-p[1])*.45, w=(w0+(w1-w0)*(i/(n-1)))*.14; c.beginPath(); c.arc(x,y,w,0,Math.PI*2); c.fill();}}
}
/* a polyline that sways: base point, direction angle, length, segments, bend function */
function swayPath(x,y,ang,len,seg,bend){
  const P=[[x,y]]; let a=ang, px=x, py=y;
  for(let i=1;i<=seg;i++){a+=bend(i/seg); px+=Math.cos(a)*len/seg; py+=Math.sin(a)*len/seg; P.push([px,py]);}
  return P;
}
/* a jointed leg: hip -> knee -> foot */
function leg(c,M,hx,hy,kx,ky,fx,fy,w,A){
  tendril(c,M,[[hx,hy],[kx,ky]],w,w*.8,A,{round:true});
  tendril(c,M,[[kx,ky],[(kx+fx)/2,(ky+fy)/2],[fx,fy]],w*.8,w*.25,A,{round:true});
}
/* eyes: glossy in the light, burning embers in the dark */
function eyeG(c,M,x,y,rad,o){
  o=o||{};
  if(M.sil||o.emissive){
    const gc=o.glow||[255,118,46];
    const g=c.createRadialGradient(x,y,0,x,y,rad*3.2);
    g.addColorStop(0,rgba(gc,.55)); g.addColorStop(.35,rgba(gc,.18)); g.addColorStop(1,rgba(gc,0));
    c.fillStyle=g; c.beginPath(); c.arc(x,y,rad*3.2,0,Math.PI*2); c.fill();
    c.fillStyle=rgba(gc); c.beginPath(); c.arc(x,y,rad*.85,0,Math.PI*2); c.fill();
    c.fillStyle=rgba(mixc(gc,[255,250,225],.7)); c.beginPath(); c.arc(x,y,rad*.38,0,Math.PI*2); c.fill();
    if(o.pupil==='slit'&&!M.sil){c.fillStyle='rgba(10,4,2,.85)'; ell(c,x,y,rad*.12,rad*.6); c.fill();}
    return;
  }
  const lk=o.look||[0,0];
  c.fillStyle='rgba(0,0,0,.5)'; ell(c,x,y+rad*.12,rad*1.22,rad*1.12); c.fill();
  const sc=o.sclera||[226,214,186];
  const g=c.createRadialGradient(x-rad*.3,y-rad*.35,rad*.1,x,y,rad);
  g.addColorStop(0,rgba(lit(sc,.3))); g.addColorStop(.7,rgba(sc)); g.addColorStop(1,rgba(lit(sc,-.45)));
  c.fillStyle=g; c.beginPath(); c.arc(x,y,rad,0,Math.PI*2); c.fill();
  if(o.veins){c.strokeStyle='rgba(150,30,25,.55)'; c.lineWidth=rad*.07; for(let i=0;i<5;i++){const a=i*1.31+.4; c.beginPath(); c.moveTo(x+Math.cos(a)*rad*.95,y+Math.sin(a)*rad*.95); c.quadraticCurveTo(x+Math.cos(a+.3)*rad*.7,y+Math.sin(a+.3)*rad*.7,x+Math.cos(a)*rad*.55,y+Math.sin(a)*rad*.55); c.stroke();}}
  const ir=o.iris||[196,120,40], ix=x+lk[0]*rad*.28, iy=y+lk[1]*rad*.28, irR=rad*(o.irisR||.62);
  const gi=c.createRadialGradient(ix,iy,0,ix,iy,irR);
  gi.addColorStop(0,rgba(lit(ir,.45))); gi.addColorStop(.6,rgba(ir)); gi.addColorStop(1,rgba(lit(ir,-.6)));
  c.fillStyle=gi; c.beginPath(); c.arc(ix,iy,irR,0,Math.PI*2); c.fill();
  c.fillStyle='#070302';
  if(o.pupil==='slit'){ell(c,ix,iy,irR*.16,irR*.82); c.fill();}
  else if(o.pupil!=='none'){c.beginPath(); c.arc(ix,iy,irR*.42,0,Math.PI*2); c.fill();}
  c.fillStyle='rgba(255,252,240,.9)'; c.beginPath(); c.arc(x-rad*.34,y-rad*.38,rad*.2,0,Math.PI*2); c.fill();
  if(o.lid){c.fillStyle=rgba(o.lidCol||[60,50,40]); c.beginPath(); c.ellipse(x,y-rad*(1-o.lid*1.1),rad*1.15,rad*.9,0,Math.PI,0); c.fill();}
}
/* a row of needle teeth between two points, pointing along (nx,ny) */
function fangs(c,M,x0,y0,x1,y1,n,len,nx,ny,o){
  o=o||{};
  for(let i=0;i<n;i++){
    const t=(i+.5)/n, x=x0+(x1-x0)*t, y=y0+(y1-y0)*t;
    const L=len*(o.vary?(.55+.45*Math.abs(Math.sin(i*2.7+1.3))):1), w=Math.hypot(x1-x0,y1-y0)/n*.48;
    const tx=(x1-x0)/Math.hypot(x1-x0,y1-y0), ty=(y1-y0)/Math.hypot(x1-x0,y1-y0);
    c.beginPath(); c.moveTo(x-tx*w,y-ty*w); c.lineTo(x+nx*L+tx*w*.15,y+ny*L+ty*w*.15); c.lineTo(x+tx*w,y+ty*w); c.closePath();
    if(M.sil){c.fillStyle='rgba(40,46,50,.9)'; c.fill(); continue;}
    const g=c.createLinearGradient(x,y,x+nx*L,y+ny*L);
    g.addColorStop(0,o.root||'#8f8468'); g.addColorStop(.35,o.col||'#e8dfc6'); g.addColorStop(1,'#fffaf0');
    c.fillStyle=g; c.fill();
  }
}
/* a dark open mouth cavity */
function maw(c,M,x,y,rx,ry,o){
  o=o||{};
  ell(c,x,y,rx,ry,o.rot);
  if(M.sil){c.fillStyle='#030405'; c.fill(); return;}
  const g=c.createRadialGradient(x,y+ry*.25,0,x,y,Math.max(rx,ry));
  g.addColorStop(0,'#000'); g.addColorStop(.55,o.inner||'#2a0705'); g.addColorStop(1,o.rim||'#5a1610');
  c.fillStyle=g; c.fill();
}
/* a deterministic random for decorative scatter */
function srand(i,s){const h=Math.sin(i*127.1+(s||0)*311.7)*43758.5453; return h-Math.floor(h);}

