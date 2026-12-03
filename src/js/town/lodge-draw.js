/* kelp and barnacles on a piece the tide reached (n: art pixels from its feet to the high-water line; 0: nothing), drawn only on
   the piece's own pixels: strands of kelp hang from the line, barnacles crust the wood under it. Where along the piece each goes is
   fixed by seed (its tile), so a piece keeps its own growth. Made once per piece and tide (lodgeArt()'s cache) */
/* the kelp's own near-blacks lost on dark wood (Criss's Fold is dim): each drawn a step greener, letters of the town's palette */
const KELP_LIFT={'0':PX.y,'1':PX.y,'3':PX.u,y:PX.f,u:PX.f};
let KELP_ART=null;
function lodgeKelp(src,n,seed){
  if(!n)return src;
  const K=KELP_ART||(KELP_ART=Object.fromEntries(Object.keys(KELP_ROWS).map(k=>{const R=KELP_ROWS[k], [cv,c]=tCanvas(R[0].length,R.length); tRows(c,R,0,0,k[0]==='k'?KELP_LIFT:null); return [k,cv];})));
  const w=src.width, h=src.height, [cv,c]=tCanvas(w,h); c.drawImage(src,0,0);
  const d=src.getContext('2d').getImageData(0,0,w,h).data;
  let low=-1; for(let y=h-1;y>=0&&low<0;y--)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]){low=y; break;}
  if(low<0)return src;
  const top=Math.max(0,low-n+1);
  c.save(); c.beginPath(); c.rect(0,top,w,low-top+1); c.clip(); c.globalCompositeOperation='source-atop';
  for(let x=1,i=0;x<w-2;i++){
    const r=thash(seed,i,190), kind=r<.6?'k'+((thash(seed,i,191)*4)|0):r<.95?'b'+((thash(seed,i,192)*3)|0):null, sw=4+((thash(seed,i,193)*3)|0);
    if(kind){const im=K[kind], sx=Math.floor(thash(seed,i,194)*(im.width-sw+1)), y=kind[0]==='k'?top:Math.max(top+1,low-im.height+2+((thash(seed,i,195)*3)|0));
      c.drawImage(im,sx,0,sw,im.height,x,y,sw,im.height);}
    x+=sw+((thash(seed,i,196)*2)|0);
  }
  c.restore(); return cv;
}
/* the brine round your feet as you wade the Cellar: a ripple line and the water over the boots */
/* deeper as the tide rises (Expansion 4, step 9): n art pixels of it, one per depth, kept */
const LODGE_WADE={};
function lodgeWade(n){
  n=Math.max(3,n|0); if(LODGE_WADE[n])return LODGE_WADE[n];
  const [cv,c]=tCanvas(12,n); tp(c,2,0,'f',8,1); tp(c,0,1,'f',2,1); tp(c,10,1,'f',2,1); tp(c,3,1,'y',6,n-1); tp(c,1,n-1,'t',2,1); tp(c,9,n-1,'t',2,1);
  for(let y=2;y<n-1;y++){tp(c,2,y,'t',1,1); tp(c,9,y,'t',1,1); if(y&1)tp(c,4+(y&2),y,'u',1,1);}
  return (LODGE_WADE[n]=cv);
}
/* where the brine catches the light: fixed spots on the Cellar's floor that glint in turn (lodgeGlints()) */
const LODGE_GLINTS=[[30,52],[58,70],[100,48],[124,88],[40,110],[84,96],[118,130],[66,134],[22,84],[138,60],[96,118],[50,90]];
let LODGE_GLINT=null;
function lodgeGlints(bc,cx,cy,tq){
  if(reduceMotion)return;
  const g=LODGE_GLINT||(LODGE_GLINT=(()=>{const [cv,c]=tCanvas(3,1); tp(c,0,0,'e',3,1); tp(c,1,0,'g'); return cv;})());
  for(let i=0;i<LODGE_GLINTS.length;i++){const P=LODGE_GLINTS[i]; if(((tq>>1)+i*5)%11<2)bc.drawImage(g,P[0]-cx,P[1]-cy);}
}
/* the rain outside the Attic's window, falling past the glass, as a loop (art pass A1): each drop keeps its own column and
   falls once or twice a loop, and PixelLab's drops run down the pane (LODGE_WIN_STREAK). Made once; only what is inside the
   glass, drawn before the frame goes over it. Still with Lite or Reduce Motion */
let LODGE_WIN_FR=null;
function lodgeWinFrames(W){
  if(LODGE_WIN_FR)return LODGE_WIN_FR;
  const N=LODGE_WIN_STREAK.length, D=W.r*2+1;
  return (LODGE_WIN_FR=LODGE_WIN_STREAK.map((st,k)=>{const [cv,c]=tCanvas(D,D);
    for(let i=0;i<12;i++){
      const dx=Math.round((thash(i,1,170)*2-1)*(W.r-1)), hh=Math.floor(Math.sqrt(W.r*W.r-dx*dx)), len=2+((thash(i,2,171)*3)|0), span=2*hh+len+8;
      const y=((k/N*(1+(i&1))+thash(i,4,173))%1)*span-hh-len-4, y0=Math.max(Math.round(y),-hh), y1=Math.min(Math.round(y)+len,hh);
      if(y1>y0)tp(c,W.r+dx,W.r+y0,i%3?'#6d8494':'#33424e',1,y1-y0);}
    tPts(c,st,W.r-8,W.r-8);
    /* nothing outside the glass */
    const img=c.getImageData(0,0,D,D), d=img.data;
    for(let y=0;y<D;y++)for(let x=0;x<D;x++)if(Math.hypot(x-W.r,y-W.r)>W.r-.2)d[(y*D+x)*4+3]=0;
    c.putImageData(img,0,0); return cv;}));
}
function lodgeWinRain(bc,W,cx,cy){
  const F=lodgeWinFrames(W); bc.drawImage(F[loopK(F.length,WIN_DT)],W.x-W.r-cx,W.y-W.r-cy);
}
/* the Cellar's brine, moving (art pass A1): each frame the ripples of LODGE_BRINE laid over the floor in tiles, inside its edge's
   ripple line. Made once */
let LODGE_BRINE_FR=null;
function lodgeBrine(){
  if(LODGE_BRINE_FR)return LODGE_BRINE_FR;
  const W=LODGE_W*16-34, H=LODGE_H*16-50;
  return (LODGE_BRINE_FR=LODGE_BRINE.map(s=>{const [cv,c]=tCanvas(W,H); for(let y=0;y<H;y+=64)for(let x=0;x<W;x+=64)tPts(c,s,x,y); return cv;}));
}
/* everything compiled for the room, rebuilt only when what is in it changes (its floor, wall, furniture, or the shelf's spines).
   The renderer asks again only after lodgeSync() marks it stale (on coming in, and after any change), never per frame */
let LODGE_ART=null, LODGE_STALE=true;
function lodgeArt(){
  LODGE_STALE=false;
  /* Expansion 4, step 9: the Cellar's brine stands as high as its tide, and what the tide reached wears kelp and barnacles */
  const T=townData(), m=lodgeCur(), RM=LODGE_ROOMS[m], L=lodgeRoom(T,m), S=lodgeSpines(), wet=m==='cellar'?tideBrine(T):RM.brine|0, kelp=m==='cellar'?tideKelp(T):0;
  const sig=m+'|'+LODGE_ROOM_KEYS.map(k=>lodgeRoom(T,k).built?1:0).join('')+'|'+L.floor+'|'+L.wall+'|'+L.furn.map(d=>d===BLD_SKIP?'':d.id+d.c+','+d.r+'/'+(d.f|0)+(d.x!=null?'@'+d.x+','+d.y:'')+(d.dye?'~'+d.dye:'')+(d.out?'!':'')+(d.on?'['+d.on.map(o=>o===BLD_SKIP?'':o.id+o.s+(o.dye||'')+(o.out?'!':'')).join(',')+']':'')).join(';')+'|'+S.n+'/'+S.cap+'|'+wet+'/'+kelp+'|'+ledgerCount(T)+'/'+ledgerWaiting(T).length;
  if(LODGE_ART&&LODGE_ART.sig===sig)return LODGE_ART;
  const TA=townArt(), props=[], lights=[], em=[], solids=[], acts=[];
  /* what a tap outside Build acts on (step 5): a light to light or put out, a trophy to look at. n is the button's offer (kept
     one per piece, so it stays the same frame to frame), t the tiles it is reached from (a rectangle in tiles), h where the tap
     lands on it (art pixels), s the tile to walk to */
  const act=(n,tx0,ty0,tx1,ty1,hx,hy,hw,hh,base)=>acts.push({n,t:[tx0,ty0,tx1,ty1],h:[hx-2,hy-2,hx+hw+2,hy+hh+2],s:[clamp(Math.floor((tx0+tx1)/2),1,LODGE_W-2),clamp(Math.ceil(ty1),2,LODGE_H-2)],base});
  /* A light's w is its share of the room's warmth (its radius over 36; a cold light half that, the window and the hatch none), and
     fx, fy the point on the floor under it, which its shadows run from; own is what holds it, which casts no shadow from it */
  /* the ways between the rooms (Expansion 4, step 3): a ladder against the back wall, its feet just over the floor's edge, or a
     hatch lying in the floor. The main room's are shut until the room they lead to is bought */
  const ladder=(tx,ok)=>props.push({c:lodgeWayArt('ladder',ok,wet),x:tx*16,y:34-LODGE_LADDER.length,base:33});
  const hatch=(tx,ty,st)=>props.push({c:lodgeWayArt('hatch',st),x:tx*16,y:ty*16,base:ty*16});
  let spines=0, bookAt=null;
  if(m==='main'){
    ladder(2,lodgeRoom(T,'attic').built); hatch(1,6,lodgeRoom(T,'cellar').built?'open':'shut');
  }else if(m==='cellar'){
    /* the Lodge's light falling through the hatch at the ladder's head */
    ladder(7,true); lights.push({x:120,y:4,r:30,f:.3,w:0,fx:120,fy:34});
  }else{
    /* the round window: the night outside lights it, cold, and the hatch back down */
    const w=lodgeWindowArt(); props.push({c:w,x:LODGE_WIN.x-(w.width>>1),y:LODGE_WIN.y-(w.height>>1),base:30});
    lights.push({x:LODGE_WIN.x,y:LODGE_WIN.y+6,r:40,f:0,col:'cold',w:0,fx:LODGE_WIN.x,fy:34});
    hatch(2,2,'open');
  }
  const K=LODGE_ART&&LODGE_ART.cache||{};
  let rumble=null;
  for(const d of L.furn){
    if(d===BLD_SKIP)continue;
    /* in the Cellar every piece stands in the brine: its feet (all of it, lying flat) under the water; a mount hangs above it */
    const I=LODGE_ITEMS[d.id], dry=lodgeFA(d.id,d.f,d.dye,d.out), k=d.id+(d.f|0)+(d.dye||'')+(d.out?'!':'')+'/'+wet+'/'+kelp+'@'+d.c+','+d.r, kl=kelp&&!dry.flat?kelp:0,
      a=!wet||I.mount?dry:K['w'+k]||(K['w'+k]=Object.assign({},dry,{cv:lodgeWet(lodgeKelp(dry.cv,kl,d.c*7+d.r*13),wet,dry.flat),fr:dry.fr&&dry.fr.map(c=>lodgeWet(lodgeKelp(c,kl,d.c*7+d.r*13),wet,dry.flat))}));
    const R=pieceRect(d,I), x=R.x+a.dx, y=R.y, base=I.mount?30:a.flat?y:y+R.h, ph=(x*7+y*3)|0;
    const pr={c:a.cv,fr:a.fr,ph,x,y:y+a.dy,base}; props.push(pr);
    if(I.rumble)rumble=pr;
    if(I.book){
      /* the book floats over the desk, its own prop drawn just after the podium; its aura goes in the glow layer (it lights and
         shades nothing). What you stand near decides how open it is (townDraw()) */
      spines=S.n; const by=y+a.dy-14, g=a.g, cx=x+8, bk=lodgeBookFrame(0,0,0);
      props.push({book:true,g,n:S.n,c:bk,x,y:by,base:base+.2});
      em.push({book:true,g,n:S.n,c:bk,x:x-BOOK_PAD[0],y:by-BOOK_PAD[1],base:base+.2});
      bookAt={cx,gx:R.x+8,gy:R.y+R.h-8};
      act('shelf',R.x/16,R.y/16,(R.x+R.w)/16,(R.y+R.h)/16,x,by,16,y+a.dy+22-by,base);}
    /* the Keeper's Ledger (Expansion 5, step 1): tapped, its card; over the open book, a gold mote for each feat done */
    if(d.id==='ledger'){act('ledger',R.x/16,R.y/16,(R.x+R.w)/16,(R.y+R.h)/16,x,y+a.dy,a.cv.width,a.cv.height,base);
      const mf=ledgerMotes(ledgerCount(T)); if(mf)em.push({c:mf[0],fl:mf,ph,x:x+8-(LEDGER_MOTE_W>>1),y:y+a.dy-8,base:base+.2});
      /* a feat waiting to be claimed: the lectern calls you over */
      if(ledgerWaitN(T)){const lc=ledgerCall(); em.push({c:lc[0],fl:lc,ph:0,x:x+8-(LEDGER_CALL_W>>1),y:y+a.dy+a.cv.height-LEDGER_CALL_H+6,base:base+.3});}}
    if(I.light||I.k==='trophy')act(lodgeActOf(d),R.x/16,I.mount?2:R.y/16,(R.x+R.w)/16,I.mount?2:(R.y+R.h)/16,x,y+a.dy,a.cv.width,a.cv.height,base);
    /* what stands on the floor throws a shadow away from each light, and stands dark against one behind it (step 5) */
    const sol=!I.mount&&!a.flat?{cv:dry.cv,x,y:y+a.dy,base:y+R.h}:null; if(sol)solids.push(sol);
    /* a lamp turned away still lights the room; only what can be seen of its flame glows */
    if(a.em)em.push({c:a.em,fl:a.emf,ph,x:x+a.ex,y:y+a.dy+a.ey,base:I.mount?30:y+R.h});
    if(I.light&&!d.out){const lx=x+a.lx; lights.push({x:lx,y:y+a.dy+a.ly,r:I.light,f:I.steady||I.green?.2:.8,col:I.col||(I.green?'green':''),fk:a.fk,ph,
      w:I.light/36*(I.col==='cold'?.5:1),fx:lx,fy:I.mount?34:y+R.h,own:sol});}
    /* what stands on it (Expansion 4, step 4), one canvas each, drawn just after it; a candle or a lantern lights the room */
    for(const q of d.on||[]){
      if(q===BLD_SKIP)continue;
      const J=LODGE_ITEMS[q.id], qa=lodgeFA(q.id,0,q.dye,q.out), t=a.top[q.s], qx=x+t[0]-(qa.cv.width>>1), qy=y+a.dy+t[1]-qa.cv.height, qp=(qx*7+qy*3)|0;
      props.push({c:qa.cv,fr:qa.fr,ph:qp,x:qx,y:qy,base:base+.5});
      if(J.light)act(lodgeActOf(q,d),(qx+qa.lx)/16,(y+R.h)/16-.5,(qx+qa.lx)/16,(y+R.h)/16,qx,qy,qa.cv.width,qa.cv.height,base+.5);
      if(qa.em)em.push({c:qa.em,fl:qa.emf,ph:qp,x:qx,y:qy,base:base+.5});
      if(J.light&&!q.out)lights.push({x:qx+qa.lx,y:qy+qa.ly,r:J.light,f:J.steady?.2:.8,col:J.col||'',fk:qa.fk,ph:qp,w:J.light/36*(J.col==='cold'?.5:1),fx:qx+qa.lx,fy:base,own:sol});
    }
  }
  props.sort((a,b)=>a.base-b.base); em.sort((a,b)=>a.base-b.base);
  /* how dark the room is: its night with nothing burning, lifting toward its dim as the warm light in it grows (step 5) */
  let warm=0; for(const l of lights)warm+=l.w||0;
  const dark=RM.night-(RM.night-RM.dim)*Math.min(1,warm/LODGE_WARM);
  LODGE_ART={sig,room:m,dark,warm,night:'rgba(3,4,8,'+dark.toFixed(3)+')',mw:LODGE_W*16,mh:LODGE_H*16,ground:lodgeGround(L.floor,L.wall,m),props,lights,em,spines,bookAt,cache:K,
    sil:lodgeShade(solids,lights,m),rumble,acts,
    win:m==='attic'?LODGE_WIN:null,wade:wet?lodgeWade(wet):null,glints:wet?LODGE_GLINTS:null,brine:wet?lodgeBrine():null,
    spr:TA.spr,shade:TA.shade,ring:TA.ring,dot:TA.dot,mark:TA.mark,shadow:TA.shadow};
  return LODGE_ART;
}
/* ---- Expansion 4, step 5: sharp silhouettes. Worked out once each time the room changes, never per frame: every light throws
   each piece's shadow across the floor away from it, column by column from the piece's feet, longer the nearer the light, and a
   piece with a light behind it stands dark against it, its top edge still caught by the light. Drawn into the dark after the
   room's light is carved out of it (townDraw()), so a shadow is the dark coming back; the Keeper's own lantern lights it away.
   Stepped and dithered like every pool of light. null when there is nothing to throw ---- */
const SHADE_A=150, SIL_A=120;
/* what of a piece's canvas is drawn, read once per canvas (they are kept by lodgeFA()) */
const SHADE_MASK=new WeakMap();
function shadeMask(cv){
  let op=SHADE_MASK.get(cv); if(op)return op;
  const w=cv.width, h=cv.height, d=cv.getContext('2d').getImageData(0,0,w,h).data; op=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++)op[i]=d[i*4+3]>=128?1:0;
  SHADE_MASK.set(cv,op); return op;
}
function lodgeShade(sol,lights,m){
  if(!sol.length||!lights.length)return null;
  const W=LODGE_W*16, H=LODGE_H*16, S=new Uint8Array(W*H);
  for(const P of sol)P.op=shadeMask(P.cv);
  const mine=(P,X,Y)=>{const u=X-P.x, v=Y-P.y; return u>=0&&v>=0&&u<P.cv.width&&v<P.cv.height&&P.op[v*P.cv.width+u];};
  for(const P of sol){
    const w=P.cv.width, h=P.cv.height, pcx=P.x+w/2;
    /* lit from the front: how much (the nearest light before it); a silhouette shows only where that is weak */
    let front=0;
    for(const L of lights){if(L.own===P)continue; const dy=P.base-L.fy, dist=Math.hypot(pcx-L.fx,dy); if(dist<L.r&&dy<=0)front=Math.max(front,1-dist/L.r);}
    for(const L of lights){
      if(L.own===P)continue;
      const dx=pcx-L.fx, dy=P.base-L.fy, dist=Math.hypot(dx,dy), fall=1-dist/(L.r+8);
      if(dist<4||fall<=.1)continue;
      const ux=dx/dist, uy=dy/dist, A=SHADE_A*fall, k=Math.min(1.3,.45+10/dist);
      for(let cx=0;cx<w;cx++){
        let top=-1; for(let cy=0;cy<h;cy++)if(P.op[cy*w+cx]){top=cy; break;}
        if(top<0)continue;
        const len=(h-top)*k;
        for(let fd=0;fd<4;fd++)for(let t=0;t<=len;t+=.75){
          const X=Math.round(P.x+cx+ux*t), Y=Math.round(P.base-1-fd+uy*t*.7);
          if(X<0||Y<34||X>=W||Y>=H||lodgeCh(X>>4,Y>>4,m)==='#'||mine(P,X,Y))continue;
          const a=A*(1-.5*t/len), i=Y*W+X; if(a>S[i])S[i]=a;}
      }
      /* backlit: the piece dark against the light, but for the edge the light catches */
      if(uy>.3){const sa=SIL_A*uy*fall*(1-front), sx=ux>.25?1:ux<-.25?-1:0;
        if(sa>8)for(let cy=0;cy<h;cy++)for(let cx=0;cx<w;cx++){
          if(!P.op[cy*w+cx]||cy===0||!P.op[(cy-1)*w+cx]||(sx&&(cx-sx<0||cx-sx>=w||!P.op[cy*w+cx-sx])))continue;
          const X=P.x+cx, Y=P.y+cy; if(X<0||Y<0||X>=W||Y>=H)continue;
          const i=Y*W+X; if(sa>S[i])S[i]=sa;}}
    }
  }
  const [cv,c]=tCanvas(W,H), img=c.createImageData(W,H), D=img.data; let any=false;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=S[y*W+x]; if(!v)continue;
    const l=Math.min(4,Math.floor(v/SHADE_A*4+tBayer(x,y)-.25)); if(l<=0)continue;
    const i=(y*W+x)*4; D[i]=3; D[i+1]=4; D[i+2]=8; D[i+3]=l*36; any=true;}
  if(!any)return null;
  c.putImageData(img,0,0); return cv;
}
/* the furniture's solid tiles and which piece covers each, from ll-town.lodge; run after any change and on coming in */
function lodgeSync(){
  LODGE_BLOCK.clear(); LODGE_AT.clear(); LODGE_STALE=true;
  /* a rug lies under whatever stands on it: a tile's piece is the one on top, and a rug answers only where nothing else is */
  for(const d of lodgeRoom().furn)if(d!==BLD_SKIP)for(const [x,y] of lodgeTiles(d.id,d.c,d.r,d.f)){const k=y*LODGE_W+x, fl=LODGE_ITEMS[d.id].flat; if(!fl||!LODGE_AT.has(k))LODGE_AT.set(k,d); if(!fl&&!LODGE_ITEMS[d.id].mount)LODGE_BLOCK.add(k);}
  /* a Keeper by a piece that moved or went (Expansion 4, step 9) finds their place again */
  if(TWN.inside&&TWN.on&&TOWN_ART)townKeepers();
}

