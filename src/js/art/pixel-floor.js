/* is a descent drawn in pixel art? Pixel chosen and its sheet loaded */
function dscPix(k){const A=DSC_PX[k]; return boardArt==='pixel'&&!!A&&A.ready;}
/* is the floor being played a pixel one? The Cistern, the Ossuary, the Drowned Nave and the Throat have their tiles so far */
function pixOn(){return boardArt==='pixel'&&PIX.ready&&!!(run&&F)&&!!PIX.tiles[THEMES[run.floor%THEMES.length].deco];}
/* creatures, horrors and the Keeper Below come from their sheets on every floor once Pixel is chosen (Criss, 18 Nov 2026, step 6b), so
   dev mode's floor jump shows them; a floor's tiles, wards and marks still wait for that floor's own art (pixOn) */
function pixFoes(){return boardArt==='pixel'&&PIX.ready&&!!(run&&F);}
function artOf(type){const P=ART_PX[type]; return P&&P.ready&&pixFoes()?P:ART[type];}
function boardArtSet(v){
  boardArt=v==='pixel'?'pixel':'painted'; store.set('ll-board',boardArt);
  SPRITES.clear(); spriteBytes=0; artWarmQ.length=0; for(const k in ART_ICONS)delete ART_ICONS[k]; for(const k in PIX_ICONS)delete PIX_ICONS[k];
  if(F&&run){paintFloor(); warmArt(floorTypes()); forceUI();}
}
/* one frame of a creature's sheet into a sprite's canvas. A sheet's frames are fs px (64 unless its row says), and a sprite smaller
   than that (every small creature on a folded Fold) is shrunk smoothly, so thin legs and lone eye pixels are not dropped; larger, it is
   scaled pixel for pixel. In the dark (sil) only its shape and its eyes are left, picked out on the sheet's own pixels before any
   shrinking. Only ever run while a sprite is cached, never per frame */
const PIXF=document.createElement('canvas'), PIXG=PIXF.getContext('2d',{willReadFrequently:true});
function pixFrame(c,A,fi,px,sil){
  const f=fi, fs=A.fs||64;
  let src=A.img, sx=f*fs;
  if(sil){
    if(PIXF.width!==fs)PIXF.width=PIXF.height=fs; else PIXG.clearRect(0,0,fs,fs);
    PIXG.drawImage(A.img,sx,0,fs,fs,0,0,fs,fs);
    const d=PIXG.getImageData(0,0,fs,fs), q=d.data;
    for(let i=0;i<q.length;i+=4){if(!q[i+3])continue; if(A.eye(q[i],q[i+1],q[i+2])){q[i]=Math.min(255,q[i]+30); q[i+1]=Math.min(255,q[i+1]+20);} else{q[i]=9; q[i+1]=11; q[i+2]=13; q[i+3]=Math.min(q[i+3],235);}}
    PIXG.putImageData(d,0,0); src=PIXF; sx=0;
  }
  c.imageSmoothingEnabled=px<fs; if(px<fs)c.imageSmoothingQuality='high';
  c.drawImage(src,sx,0,fs,fs,0,0,px,px);
}
/* the Cistern's floor, laid from the path (the pilot, P0; in detail since pixel stair step 6c). Each tile of the sheet sits on a corner
   of the board's grid and looks at the four squares round it; past the board's edge the squares go on as they were, so the path runs
   out under the rim. A floor turned inside out (PIX_FLOOR's inv) has the path as its raised stone, a causeway through a flooded hall,
   and a pier of the same stone under everything built in the water (PIX.piers, from F.towers). Then the floor's props, the columns'
   reflections and shadows, the dais and the columns. It is laid at its art's own size into PIX.fb, kept while the floor lasts, so that
   when a pier rises or sinks only the squares round it are laid again (pixPiers); then up to the board's size */
function paintBoardPixel(c,o){
  const TH=THEMES[o.theme]||THEMES[0], deco=TH.deco, img=PIX.tiles[deco], AT=PIX_AT[deco]; if(!img||!AT)return false;
  const D=PIX_FLOOR[deco]||{}, A=D.at||{}, at=PIX.props[deco];
  const {cols,rows,s}=o, P=o.path, TS=PIX.TS=D.ts||32, lx=o.lamp[0], ly=o.lamp[1];
  const sq=(x,y)=>clamp(x,0,cols-1)+','+clamp(y,0,rows-1), onP=(x,y)=>P.has(sq(x,y));
  const piers=PIX.piers; piers.clear(); PIX.inv=!!D.inv;
  /* what stands on the board is followed wherever the floor turns on it: a pier under each thing built on a floor turned inside out, and
     on any floor with columns, the column beside it broken to its base (PIX.piers holds the squares either way) */
  PIX.track=!!(D.inv||D.cols);
  if(PIX.track&&F)for(let i=0,n=F.towers.length;i<n;i++){const t=F.towers[i]; if(!t.dead)piers.add(t.c+','+t.r);}
  PIX.pierSig=PIX.track&&F?pierSig():0;
  const up=D.inv?(x,y)=>onP(x,y)||piers.has(sq(x,y)):(x,y)=>!onP(x,y);
  const H=(x,y,k)=>{const q=o.canon?o.canon(x,y):[x,y]; return srand(q[0]*31.7+q[1]*17.3+k*7.13,o.seed);};
  const b=PIX.fb||(PIX.fb=document.createElement('canvas')); b.width=cols*TS; b.height=rows*TS; const g=b.getContext('2d');
  /* the rifts' squares and the dais's: nothing is laid on them */
  const rf=[]; if(F)for(let pi=0;pi<F.nRoots;pi++)rf.push(F.paths[pi].start);
  const nearRift=(x,y,d)=>{for(const r of rf)if(Math.hypot(x-r[0],y-r[1])<d)return true; return false;};
  /* the columns: a lattice on every second corner, each corner touching no square of the path, clear of the lamp and the rifts; of the
     lattice's offsets, the one that stands the most (the layout decides, so a map always has the same hall, and building moves none) */
  const CO=D.cols, CR=A.col, CL=[];
  /* gap (the Ossuary's pyramids; Criss, 1 Dec 2026: spread them past the lattice): any free corner, in the layout's own shuffled order,
     kept gap squares from every one already stood, so the narrow floor between the lower aisles gets its share too */
  if(at&&CO&&CR&&CO.gap){const C=[];
    for(let vy=1;vy<rows;vy++)for(let vx=1;vx<cols;vx++){if(onP(vx-1,vy-1)||onP(vx,vy-1)||onP(vx-1,vy)||onP(vx,vy))continue;
      if(Math.hypot(vx-lx,vy-ly)<CO.clear||nearRift(vx,vy,1.5))continue; C.push([H(vx,vy,23),vx,vy]);}
    C.sort((a,b)=>a[0]-b[0]);
    for(const [,vx,vy] of C){let ok=true; for(let i=0;i<CL.length;i+=2)if(Math.hypot(CL[i]-vx,CL[i+1]-vy)<CO.gap){ok=false; break;} if(ok)CL.push(vx,vy);}}
  else if(at&&CO&&CR){const st=CO.step||2; let best=-1;
    for(let oy=0;oy<st;oy++)for(let ox=0;ox<st;ox++){const L=[];
      for(let vy=1;vy<rows;vy++)for(let vx=1;vx<cols;vx++){
        if((vx-ox)%st||(vy-oy)%st)continue; if(onP(vx-1,vy-1)||onP(vx,vy-1)||onP(vx-1,vy)||onP(vx,vy))continue;
        if(Math.hypot(vx-lx,vy-ly)<CO.clear||nearRift(vx,vy,1.5))continue;
        /* hug: only corners a square off the path, so the piers line it as a nave's arcade lines its aisle (the Drowned Nave) */
        if(CO.hug&&!(onP(vx-2,vy-2)||onP(vx-1,vy-2)||onP(vx,vy-2)||onP(vx+1,vy-2)||onP(vx-2,vy+1)||onP(vx-1,vy+1)||onP(vx,vy+1)||onP(vx+1,vy+1)||onP(vx-2,vy-1)||onP(vx-2,vy)||onP(vx+1,vy-1)||onP(vx+1,vy)))continue;
        L.push(vx,vy);}
      if(L.length>best){best=L.length; CL.length=0; for(const v of L)CL.push(v);}}}
  PIX.cols=CL;
  const colI=(vx,vy)=>Math.floor(H(vx,vy,21)*CR.length)%CR.length, colR=(vx,vy)=>CR[colI(vx,vy)];
  /* a column with something built on a square its shaft rises through (the two above its corner, and the two above those) shows only its
     broken base, so it never stands up among the wards; it is whole again when they are gone */
  const stumpy=(vx,vy)=>PIX.track&&(piers.has((vx-1)+','+(vy-1))||piers.has(vx+','+(vy-1))||piers.has((vx-1)+','+(vy-2))||piers.has(vx+','+(vy-2)));
  /* what laying again round a square (x,y) must cover: the squares round it, and every column it can turn whole or broken, with that
     column's reflection and its longest shadow */
  PIX.dirtyFor=(x,y)=>{let x0=x-1, y0=y-1, x1=x+2, y1=y+2;
    for(let i=0;i<CL.length;i+=2){const vx=CL[i], vy=CL[i+1]; if(!((vx===x||vx===x+1)&&(vy===y+1||vy===y+2)))continue;
      const dx=vx-lx, dy=vy-ly, d=Math.hypot(dx,dy)||1, L=Math.min(CO.shLen,1.5+d*.9)+CO.shW*2;
      x0=Math.min(x0,vx-1,vx+dx/d*L-1); x1=Math.max(x1,vx+1,vx+dx/d*L+1); y0=Math.min(y0,vy-2,vy+dy/d*L-1); y1=Math.max(y1,vy+2,vy+dy/d*L+1);}
    return [Math.floor(x0),Math.floor(y0),Math.ceil(x1),Math.ceil(y1)];};
  const put=(r,cx,cy,q,fl)=>{g.save(); g.translate(Math.round(cx),Math.round(cy)); if(q)g.rotate(q*Math.PI/2); if(fl)g.scale(-1,1); g.drawImage(at,r[0],r[1],r[2],r[3],-(r[2]>>1),-(r[3]>>1),r[2],r[3]); g.restore();};
  /* a floor of slabs (at.slab, since step 7): one a square, its joints on the square's edges, a variant by the square's own number, laid
     under the sheet, whose floor is cut away to its walls; and the slabs a little darker or lighter, in the floor's own tint */
  const SL=at&&A.slab, TN=D.tint||[[4,8,14,.38],[150,190,200,.09]];
  /* lay the floor, all of it or (x0,y0,x1,y1, in squares) only that much of it: the tiles there, then everything over them, clipped */
  const lay=(x0,y0,x1,y1)=>{
    const whole=x0===undefined; if(whole){PIX.glows.length=0; PIX.anims.length=0; PIX.animR=null;}
    g.save(); g.imageSmoothingEnabled=false;
    if(x0!==undefined){g.beginPath(); g.rect(x0*TS,y0*TS,(x1-x0)*TS,(y1-y0)*TS); g.clip();} else{x0=0; y0=0; x1=cols; y1=rows;}
    if(SL)for(let y=Math.max(0,Math.floor(y0));y<Math.min(rows,Math.ceil(y1));y++)for(let x=Math.max(0,Math.floor(x0));x<Math.min(cols,Math.ceil(x1));x++){
      if(!up(x,y))continue; const r=SL[Math.floor(H(x,y,9)*SL.length)%SL.length]; g.drawImage(at,r[0],r[1],r[2],r[3],x*TS,y*TS,TS,TS);}
    for(let vy=Math.max(0,Math.floor(y0));vy<=Math.min(rows,Math.ceil(y1));vy++)for(let vx=Math.max(0,Math.floor(x0));vx<=Math.min(cols,Math.ceil(x1));vx++){
      const key=(up(vx-1,vy-1)?8:0)|(up(vx,vy-1)?4:0)|(up(vx-1,vy)?2:0)|(up(vx,vy)?1:0), t=AT[key], dx=vx*TS-TS/2, dy=vy*TS-TS/2;
      if(SL&&key===15)continue;
      /* a plain tile (the stone, and the hall's water) is turned and flipped by its corner's own number, so neither is a wallpaper */
      if(key===15||(D.inv&&!key)){const h=H(vx,vy,key?7:8), fx=h<.5?-1:1, fy=(h*2%1)<.5?-1:1; g.save(); g.translate(dx+TS/2,dy+TS/2); g.scale(fx,fy); g.drawImage(img,t[0],t[1],TS,TS,-TS/2,-TS/2,TS,TS); g.restore();}
      else g.drawImage(img,t[0],t[1],TS,TS,dx,dy,TS,TS);
    }
    /* slabs darker and lighter in broad patches, so the eye finds places on it (a floor of slabs, not the hall's water) */
    if(!D.inv)for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){if(!up(x,y))continue; const h=H(x,y,1), q=h<.5?TN[0]:TN[1]; g.fillStyle='rgba('+q[0]+','+q[1]+','+q[2]+','+(Math.abs(h-.5)*q[3]).toFixed(3)+')'; g.fillRect(x*TS,y*TS,TS,TS);}
    /* the floor's props, one a square at most, by the square's own numbers: on the floor (the causeway when the floor is turned inside
       out), or on the path when the prop says so; pick [salt,n,i] keeps a prop to the squares whose number in n ways is i, so props can
       share one draw as the painted floor's do (decoProp: one in six squares, then which of three) */
    /* a floor's borders (step 7: skulls and crossed bones along the Ossuary's aisles, as over Sedlec's door): along each side of a floor
       square that meets the path, a strip (edges: h for its top and bottom, v for its sides, set in from that side's wall by inset
       [N,S,W,E]) */
    const EG=D.edges; let ne=0;
    if(at&&EG){const h=A[EG.h]&&A[EG.h][0], v=A[EG.v]&&A[EG.v][0], n=EG.inset||[2,2,2,2], mf=EG.flip?-1:1;
      /* with flip, a strip is drawn for the path above it (h) or left of it (v) and mirrored for the other side, so what it shows (the
         Throat's teeth) always faces the path */
      const eput=(r,X,Y,sx,sy)=>{g.save(); g.translate(X+(sx<0?r[2]:0),Y+(sy<0?r[3]:0)); g.scale(sx,sy); g.drawImage(at,r[0],r[1],r[2],r[3],0,0,r[2],r[3]); g.restore();};
      for(let y=Math.max(0,Math.floor(y0)-1);y<Math.min(rows,Math.ceil(y1)+1);y++)for(let x=Math.max(0,Math.floor(x0)-1);x<Math.min(cols,Math.ceil(x1)+1);x++){
        if(!up(x,y))continue; const X=x*TS, Y=y*TS;
        if(h&&onP(x,y-1)){eput(h,X+(TS-h[2]>>1),Y+n[0],1,1); ne++;}
        if(h&&onP(x,y+1)){eput(h,X+(TS-h[2]>>1),Y+TS-h[3]-n[1],1,mf); ne++;}
        if(v&&onP(x-1,y)){eput(v,X+n[2],Y+(TS-v[3]>>1),1,1); ne++;}
        if(v&&onP(x+1,y)){eput(v,X+TS-v[2]-n[3],Y+(TS-v[3]>>1),mf,1); ne++;}}}
    PIX.edged=ne;
    let nl=0;
    if(at&&D.props)for(let y=Math.max(0,Math.floor(y0)-1);y<Math.min(rows,Math.ceil(y1)+1);y++)for(let x=Math.max(0,Math.floor(x0)-1);x<Math.min(cols,Math.ceil(x1)+1);x++){
      const fl=D.inv?onP(x,y):up(x,y), pa=onP(x,y);
      if(Math.abs(x+.5-lx)<1.1&&Math.abs(y+.5-ly)<1.1)continue; if(nearRift(x+.5,y+.5,1.2))continue;
      for(const L of D.props){const R=A[L.k]; if(!R||!(L.path?pa:fl)||(!L.path&&!L.flat&&PIX.track&&piers.has(x+','+y))||H(x,y,L.salt)>L.p)continue; if(L.pick&&Math.floor(H(x,y,L.pick[0])*L.pick[1])!==L.pick[2])continue;
        const h1=H(x,y,L.salt+1), h2=H(x,y,L.salt+2), h3=H(x,y,L.salt+3), j=L.jit||0, ri=Math.min(R.length-1,Math.floor(h1*R.length)), cx=(x+.5+(h2-.5)*j)*TS, cy=(y+.5+(h3-.5)*j)*TS, q=L.rot?Math.floor(h2*4)%4:0;
        put(R[ri],cx,cy,q,h3<.5);
        /* a prop that glows in the dark (the Throat's veins) leaves its glow, the same size and turn, for the glow layer (pixGlow) */
        const GR=whole&&L.glow&&A[L.glow]; if(GR)PIX.glows.push(GR[ri%GR.length],cx,cy,q,h3<.5);
        /* a prop that moves (the Heart's eyes, which open and look about): its still frame is laid here, and render() draws the frames
           that move over it (pixAnim), for the square x,y */
        if(whole&&L.anim&&A[L.anim]){PIX.animR=A[L.anim]; PIX.anims.push(cx,cy,h3<.5?1:0,h1,x,y);}
        nl++; break;}
    }
    PIX.laid=nl;
    if(CL.length){
      /* each column's reflection, upside down in the water under it, only on the squares there that are water (a dry floor's refl is 0) */
      if(CO.refl)for(let i=0;i<CL.length;i+=2){const vx=CL[i], vy=CL[i+1], r=colR(vx,vy), foot=vy*TS+(r[3]-CO.ay), st=stumpy(vx,vy)&&stumpOf(at,r,CO.stump,colI(vx,vy));
        g.save(); g.beginPath(); let any=false;
        for(let yy=vy;yy<vy+2;yy++)for(let xx=vx-1;xx<=vx;xx++)if(!up(xx,yy)){g.rect(xx*TS,yy*TS,TS,TS); any=true;}
        if(any){g.clip(); g.globalAlpha=CO.refl; g.translate(vx*TS-(r[2]>>1),foot*2); g.scale(1,-1);
          if(st)g.drawImage(st,0,foot-st.height); else g.drawImage(at,r[0],r[1],r[2],r[3],0,foot-r[3],r[2],r[3]);}
        g.restore();}
      /* and its shadow, thrown away from the lamp */
      for(let i=0;i<CL.length;i+=2){const vx=CL[i], vy=CL[i+1], dx=vx-lx, dy=vy-ly, d=Math.hypot(dx,dy)||1, ux=dx/d, uy=dy/d, L=Math.min(CO.shLen,1.5+d*.9)*(stumpy(vx,vy)?.3:1), w=CO.shW;
        const ax=vx*TS, ay=vy*TS, px=-uy*w*TS, py=ux*w*TS, bx=ax+ux*L*TS, by=ay+uy*L*TS, gr=g.createLinearGradient(ax,ay,bx,by);
        gr.addColorStop(0,'rgba(0,0,0,'+CO.shA+')'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr;
        g.beginPath(); g.moveTo(ax+px,ay+py); g.lineTo(bx+px*1.8,by+py*1.8); g.lineTo(bx-px*1.8,by-py*1.8); g.lineTo(ax-px,ay-py); g.closePath(); g.fill();}
    }
    /* the lamp's dais, and its glow (the violet ring round the Heart's plinth) */
    const dr=A.dais&&A.dais[0]; if(at&&dr)g.drawImage(at,dr[0],dr[1],dr[2],dr[3],Math.round(lx*TS-dr[2]/2),Math.round(ly*TS-dr[3]/2+2),dr[2],dr[3]);
    const dg=whole&&A.daisG&&A.daisG[0]; if(dg)PIX.glows.push(dg,Math.round(lx*TS-dr[2]/2)+(dg[2]>>1),Math.round(ly*TS-dr[3]/2+2)+(dg[3]>>1),0,false);
    /* the columns themselves, the nearer over the farther, their tops lost in the dark */
    for(let i=0;i<CL.length;i+=2){const vx=CL[i], vy=CL[i+1], r=colR(vx,vy);
      if(stumpy(vx,vy)){const st=stumpOf(at,r,CO.stump,colI(vx,vy)); g.drawImage(st,vx*TS-(r[2]>>1),vy*TS-CO.ay+r[3]-st.height);}
      else g.drawImage(at,r[0],r[1],r[2],r[3],vx*TS-(r[2]>>1),vy*TS-CO.ay,r[2],r[3]);}
    PIX.stumps=0; for(let i=0;i<CL.length;i+=2)if(stumpy(CL[i],CL[i+1]))PIX.stumps++;
    g.restore();
  };
  lay();
  PIX.lay=lay; PIX.fo=o;
  /* the void under the Heart (D.void): the squares of the path, each with its own numbers, for the stars twinkling far down in it and the
     motes rising out of it (pixAnim); none under the lamp's island */
  PIX.voids.length=0; PIX.vfx=null;
  if(D.void&&at&&A[D.void.twk]){PIX.vfx={twk:A[D.void.twk],mote:A[D.void.mote],motes:D.void.motes};
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(onP(x,y)&&Math.hypot(x+.5-lx,y+.5-ly)>1.3&&!nearRift(x+.5,y+.5,1))PIX.voids.push(x,y,H(x,y,60),H(x,y,61));}
  /* a dry floor (the Ossuary's aisle is dust, not water) has no lamplight glinting on its path */
  pixWaterList(D.dry?()=>true:up,H,cols,rows);
  /* up to the board's own size: by a whole number first, so every art pixel is the same size, then the small step down */
  pixToBoard(c,0,0,cols,rows,s);
  return true;
}
/* where the water is, for the lamplight on it (pixWater) */
function pixWaterList(up,H,cols,rows){PIX.water=[]; for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!up(x,y))PIX.water.push(x,y,H(x,y,3),H(x,y,4)); PIX.wup=up; PIX.wH=H;}
/* squares x0..x1, y0..y1 of the floor at its art's size (PIX.fb) onto the board's canvas: by a whole number first, so every art pixel is
   the same size, then the small step down, then the pit's edge falling away into dark. A part of it is drawn from a square more of the
   floor round it and clipped, so the smoothing at its edge matches what the whole board drew there */
function pixToBoard(c,x0,y0,x1,y1,s){
  const b=PIX.fb, TS=PIX.TS, cols=COLS, rows=ROWS, W=Math.round(cols*s), Hh=Math.round(rows*s), k=Math.max(1,Math.ceil(s/TS)), whole=!x0&&!y0&&x1===cols&&y1===rows;
  const m=whole?0:1, sx0=Math.max(0,x0-m), sy0=Math.max(0,y0-m), sx1=Math.min(cols,x1+m), sy1=Math.min(rows,y1+m);
  c.save(); c.setTransform(1,0,0,1,0,0);
  if(!whole){const X0=Math.floor(x0*W/cols), Y0=Math.floor(y0*Hh/rows), X1=Math.ceil(x1*W/cols), Y1=Math.ceil(y1*Hh/rows); c.beginPath(); c.rect(X0,Y0,X1-X0,Y1-Y0); c.clip(); c.clearRect(X0,Y0,X1-X0,Y1-Y0);}
  const dX=sx0*W/cols, dY=sy0*Hh/rows, dW=(sx1-sx0)*W/cols, dH=(sy1-sy0)*Hh/rows, sw=(sx1-sx0)*TS, sh=(sy1-sy0)*TS;
  if(Math.abs(s/TS-k)<.01){c.imageSmoothingEnabled=false; c.drawImage(b,sx0*TS,sy0*TS,sw,sh,dX,dY,dW,dH);}
  else{const b2=PIXS; b2.width=sw*k; b2.height=sh*k; const g2=b2.getContext('2d'); g2.imageSmoothingEnabled=false; g2.drawImage(b,sx0*TS,sy0*TS,sw,sh,0,0,b2.width,b2.height);
    c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high'; c.drawImage(b2,0,0,b2.width,b2.height,dX,dY,dW,dH);}
  c.imageSmoothingEnabled=true;
  const R=Math.hypot(W,Hh)/2, v=c.createRadialGradient(W/2,Hh/2,R*.45,W/2,Hh/2,R);
  v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(1,'rgba(0,0,0,.55)'); c.fillStyle=v; c.fillRect(0,0,W,Hh);
  c.restore();
}
/* something was built or taken down (a pier rose or sank, a column broke or stood whole again): the squares round each one that changed
   are laid again, in the floor at its art's size and then on the board, with the rifts and the stains there drawn back; the rest of the
   board is not touched, so building costs a few squares' drawing, not a floor */
function pixPiers(){
  if(!PIX.lay||!PIX.fb||PIX.fb.width!==COLS*PIX.TS||PIX.fb.height!==ROWS*PIX.TS){floorAgain(); return;}
  const now=PIX_PIERS_NOW; now.clear(); for(let i=0,n=F.towers.length;i<n;i++){const t=F.towers[i]; if(!t.dead)now.add(t.c+','+t.r);}
  let x0=1e9, y0=1e9, x1=-1e9, y1=-1e9;
  const grow=k=>{const i=k.indexOf(','), d=PIX.dirtyFor(+k.slice(0,i),+k.slice(i+1)); x0=Math.min(x0,d[0]); y0=Math.min(y0,d[1]); x1=Math.max(x1,d[2]); y1=Math.max(y1,d[3]);};
  for(const k of PIX.piers)if(!now.has(k))grow(k);
  for(const k of now)if(!PIX.piers.has(k))grow(k);
  PIX.piers.clear(); for(const k of now)PIX.piers.add(k); PIX.pierSig=pierSig();
  if(x1<x0)return;
  x0=Math.max(0,x0); y0=Math.max(0,y0); x1=Math.min(COLS,x1); y1=Math.min(ROWS,y1);
  PIX.lay(x0,y0,x1,y1);
  pixWaterList(PIX.wup,PIX.wH,COLS,ROWS);
  const s=T*DPR; pixToBoard(fg,x0,y0,x1,y1,s);
  /* the rifts and the stains in those squares, drawn back over them */
  fg.save(); fg.setTransform(1,0,0,1,0,0); fg.beginPath(); fg.rect(Math.floor(x0*s),Math.floor(y0*s),Math.ceil((x1-x0)*s)+1,Math.ceil((y1-y0)*s)+1); fg.clip();
  floorRifts(true); stainsAgain(); fg.restore();
}
const PIX_PIERS_NOW=new Set();
/* a column's broken base (its bottom h art pixels, the top snapped off in a jagged line, its edge catching a little light), cut from the
   floor's atlas once and kept */
const PIX_STUMPS=new Map();
function stumpOf(at,r,h,i){
  const k=r.join(',')+':'+h; let c=PIX_STUMPS.get(k); if(c)return c;
  c=document.createElement('canvas'); c.width=r[2]; c.height=h; const g=c.getContext('2d'); g.drawImage(at,r[0],r[1]+r[3]-h,r[2],h,0,0,r[2],h);
  const d=g.getImageData(0,0,r[2],h), q=d.data;
  for(let x=0;x<r[2];x++){const cut=Math.round(3+3*Math.sin(x*.9+i*1.7)+2*Math.sin(x*2.3+i)), top=Math.max(0,cut);
    for(let y=0;y<top;y++)q[(y*r[2]+x)*4+3]=0;
    const j=(top*r[2]+x)*4; if(q[j+3]){q[j]=Math.min(255,q[j]+40); q[j+1]=Math.min(255,q[j+1]+40); q[j+2]=Math.min(255,q[j+2]+40);}}
  g.putImageData(d,0,0); PIX_STUMPS.set(k,c); return c;}
/* what stands on the board, as one number. On a floor turned inside out or with columns, render() lays the floor again round what
   changed, so a pier rises under what was built and sinks where it was taken down, and a column beside it breaks and mends; whatever
   built it (a ward, a horror, the Risen), the floor follows */
function pierSig(){let h=7; for(let i=0,n=F.towers.length;i<n;i++){const t=F.towers[i]; if(!t.dead)h=(Math.imul(h,31)+t.c*977+t.r*131+1)|0;} return h;}
/* lamplight on the water (the pilot's channel; since step 6c the Cistern's flooded hall, but not under a pier): two small glints a
   square of water, each on its own slow flicker, only where the lamp's own light reaches. Drawn every frame over the floor, in board
   units; Lite leaves it out */
function pixWater(c,tm){
  const W=PIX.water, R=lampRadius(), u=1/PIX.TS;
  for(let i=0;i<W.length;i+=4){
    const x=W[i], y=W[i+1], d=dst(x+.5,y+.5,F.lx,F.ly); if(d>R)continue;
    const k=1-d/R;
    for(let j=0;j<2;j++){const h=j?W[i+3]:W[i+2], a=Math.sin(tm*(1.1+h)+h*40+j*2.1); if(a<.2)continue;
      const gx=x+.15+((h*7+j*.37)%1)*.6, gy=y+.3+((h*13+j*.61)%1)*.5;
      c.fillStyle='rgba(255,196,120,'+((a-.2)*.55*k).toFixed(3)+')'; c.fillRect(Math.round(gx*PIX.TS)*u,Math.round(gy*PIX.TS)*u,(2+(h*5|0))*u,u);}
  }
}
/* what moves on a pixel floor (pixel stair step 10, the Abyssal Heart), in board units, every frame (left out in Lite, still under Reduce
   Motion). Its art is the floor's atlas blown up once by a whole number (PIX.big), so every art pixel stays square as the floor's do.
   Under the dark (light false): each eye that opens (PIX.anims, laid shut in the floor) opens, glances left and right and shuts again, a
   cycle of EYE_T seconds that starts at its own time, and stays shut on a square something is built on. Over the dark (light true, drawn
   'lighter'): the open eyes' own light, the stars twinkling far down in the void and the motes rising out of it (PIX.voids) */
const EYE_T=13, EYE_SEQ=[1,2,3,4,5,6,7,8,8,8,9,10,11,12,13,14,15,8,8,7,6,5,4,3,2,1];
function pixBig(){
  const at=PIX.props[THEMES[run.floor%THEMES.length].deco], k=Math.max(1,Math.ceil(T*DPR/PIX.TS)); if(!at)return null;
  if(PIX.bigOf!==at||PIX.bigK!==k){const b=PIX.big||document.createElement('canvas'); b.width=at.width*k; b.height=at.height*k;
    const q=b.getContext('2d'); q.imageSmoothingEnabled=false; q.clearRect(0,0,b.width,b.height); q.drawImage(at,0,0,b.width,b.height); PIX.big=b; PIX.bigK=k; PIX.bigOf=at;}
  return PIX.big;}
function pixSprite(c,b,r,cx,cy,fl){const k=PIX.bigK, u=1/PIX.TS, w=r[2]*u, h=r[3]*u;
  if(fl){c.save(); c.translate(cx,cy); c.scale(-1,1); c.drawImage(b,r[0]*k,r[1]*k,r[2]*k,r[3]*k,-w/2,-h/2,w,h); c.restore();}
  else c.drawImage(b,r[0]*k,r[1]*k,r[2]*k,r[3]*k,cx-w/2,cy-h/2,w,h);}
function eyeFrame(i,tm){const t=(tm+PIX.anims[i+3]*EYE_T)%EYE_T, f=Math.floor(t/.22); return f<EYE_SEQ.length?EYE_SEQ[f]:0;}
function pixAnim(c,tm,light){
  const b=pixBig(); if(!b)return; const u=1/PIX.TS, A=PIX.anims, R=PIX.animR, sm=c.imageSmoothingEnabled;
  c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high';
  if(R)for(let i=0;i<A.length;i+=6){
    const f=eyeFrame(i,tm); if(!f)continue;
    let built=false; for(let j=0,n=F.towers.length;j<n;j++){const t=F.towers[j]; if(!t.dead&&t.c===A[i+4]&&t.r===A[i+5]){built=true; break;}} if(built)continue;
    if(light)c.globalAlpha=f>=4?.55:.2;
    pixSprite(c,b,R[f],A[i]*u,A[i+1]*u,A[i+2]);}
  const V=PIX.voids, X=PIX.vfx;
  if(light&&X){
    for(let i=0;i<V.length;i+=4){const h=V[i+2], tw=X.twk, f=Math.floor(tm*5+h*97)%tw.length, r=tw[f];
      c.globalAlpha=.5; pixSprite(c,b,r,V[i]+.2+V[i+3]*.6,V[i+1]+.5,h<.5);
      if(V[i+3]<X.motes){const mo=X.mote, g=Math.floor(tm*8+h*53)%mo.length; c.globalAlpha=.6; pixSprite(c,b,mo[g],V[i]+.5,V[i+1]+.45,false);}}}
  c.globalAlpha=1; c.imageSmoothingEnabled=sm;}
/* a rift on a pixel floor: the broken hole they climb out of, from the floor's atlas (since step 6c), a square and a half across */
function pixRift(c,x,y,s){
  const deco=THEMES[run.floor%THEMES.length].deco, at=PIX.props[deco], D=PIX_FLOOR[deco], r=D&&D.at&&D.at.rift&&D.at.rift[0]; if(!at||!r)return false;
  const w=(D.riftW||1.5)*s, sh=PIX.rifts[deco];
  /* laid still from the first frame of its live sheet (step 11) when it has one, so the two meet pixel for pixel, its hole centred */
  if(sh){pixScaled(c,sh,0,0,96,96,x*s-w/2,y*s-w/2,w,w); return true;}
  pixScaled(c,at,r[0],r[1],r[2],r[3],x*s-w/2,y*s-w/2,w,w*r[3]/r[2]); return true;}
/* the glow layer of a pixel floor (pixel stair step 9, the Throat's veins): each glowing prop's glow, laid at the floor's art size as the
   prop itself was, then up to the board's size as the floor is. render() adds it over the dark, pulsing, as it does the painted glow.
   Only when the floor is painted, never per frame; false when the floor has none */
function pixGlow(s){
  const G=PIX.glows, at=PIX.props[THEMES[run.floor%THEMES.length].deco]; if(!G.length||!at)return false;
  const TS=PIX.TS, b=document.createElement('canvas'); b.width=COLS*TS; b.height=ROWS*TS; const q=b.getContext('2d'); q.imageSmoothingEnabled=false;
  for(let i=0;i<G.length;i+=5){const r=G[i]; q.save(); q.translate(Math.round(G[i+1]),Math.round(G[i+2])); if(G[i+3])q.rotate(G[i+3]*Math.PI/2); if(G[i+4])q.scale(-1,1); q.drawImage(at,r[0],r[1],r[2],r[3],-(r[2]>>1),-(r[3]>>1),r[2],r[3]); q.restore();}
  if(!glowCv)glowCv=document.createElement('canvas'); glowCv.width=floorCv.width; glowCv.height=floorCv.height;
  const c=glowCv.getContext('2d'); c.setTransform(1,0,0,1,0,0); pixScaled(c,b,0,0,b.width,b.height,0,0,Math.round(COLS*s),Math.round(ROWS*s));
  return true;}
/* a piece of pixel art to any size, as the floor is: by a whole number with no smoothing, then the small step down smoothly, so its art
   pixels stay square and even. Only while a floor is laid, never per frame */
const PIXS=document.createElement('canvas');
function pixScaled(c,img,sx,sy,sw,sh,dx,dy,dw,dh){
  const f=dw/sw, k=Math.max(1,Math.ceil(f-.01));
  if(Math.abs(f-Math.round(f))<.01){c.imageSmoothingEnabled=false; c.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh);}
  else if(k===1){c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high'; c.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh);}
  else{PIXS.width=sw*k; PIXS.height=sh*k; const g=PIXS.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(img,sx,sy,sw,sh,0,0,sw*k,sh*k);
    c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high'; c.drawImage(PIXS,0,0,sw*k,sh*k,dx,dy,dw,dh);}
  c.imageSmoothingEnabled=true;
}
