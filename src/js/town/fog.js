/* ---- map expansion, M3 (MAP_EXPANSION.md §5): the fog, and the outer dark ----
   The fog lies over the shore (the drowned strand, the shingle, the Try-Works' slip and the dock) and over the cemetery with the north
   acre below it, and nowhere else (Criss on #154). It is laid after the dark at low strength (TOWN_FOG.a), so it shows as pale mist
   whether or not a light falls there. Banks of it (FOG_ROWS, drifting sideways in their own loop) stand on a lattice over each
   area, each a step of the loop on from its neighbours, so no two breathe together; a mask the shape of the areas, feathered and
   dithered at its edges, cuts them off, and the Hearth Beacon's circle thins it as it thins the rain. Each area's every frame is
   baked once with the square's art (townFogBake(); the Hearth's level is part of it), so a frame draws one picture an area. Lite
   and Reduce Motion show the still, frame 0.
   areas: r, its tiles [x, y, w, h], and dy, how far apart its rows of banks lie (the cemetery's thinner); pad: how far past them the
   mist reaches (art px); feather: how far in it thins to nothing; dx: the lattice's step; dt: a frame of the loop */
const TOWN_FOG={areas:{shore:{r:[[1,30,34,3],[27,33,2,3]],dy:15},cemetery:{r:[[1,1,13,8],[1,9,4,4]],dy:23}},a:.17,pad:6,feather:14,dx:76,dt:.22};
let FOG_ART=null;
function fogArt(){
  if(FOG_ART)return FOG_ART;
  const fr=FOG_ROWS.map(R=>{const rows=R.map(r=>r.replace(/(\D)(\d+)/g,(m,c,n)=>c.repeat(+n))), [cv,c]=tCanvas(rows[0].length,rows.length); tRows(c,rows,0,0,RAIN_PAL); return cv;});
  const FW=fr[0].width, FH=fr[0].height, W=TOWN_W*16, H=TOWN_H*16, P=TOWN_FOG.pad, FE=TOWN_FOG.feather;
  /* the mask: how far each pixel lies inside the areas (a chamfer distance, worked out once), thinned to nothing at the edge by
     the ordered dither, so the mist ends in the town's own stepped pixels and never in a straight line */
  const D=new Float32Array(W*H), inA=(x,y)=>{for(const k in TOWN_FOG.areas)for(const [a,b,w,h] of TOWN_FOG.areas[k].r)if(x>=a*16-P&&y>=b*16-P&&x<(a+w)*16+P&&y<(b+h)*16+P)return true; return false;};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)D[y*W+x]=inA(x,y)?1e4:0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x; if(!D[i])continue; let v=D[i];
    if(x>0)v=Math.min(v,D[i-1]+1); if(y>0)v=Math.min(v,D[i-W]+1); if(x>0&&y>0)v=Math.min(v,D[i-W-1]+1.41); if(x<W-1&&y>0)v=Math.min(v,D[i-W+1]+1.41); D[i]=v;}
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x; if(!D[i])continue; let v=D[i];
    if(x<W-1)v=Math.min(v,D[i+1]+1); if(y<H-1)v=Math.min(v,D[i+W]+1); if(x<W-1&&y<H-1)v=Math.min(v,D[i+W+1]+1.41); if(x>0&&y<H-1)v=Math.min(v,D[i+W-1]+1.41); D[i]=v;}
  const [mask,mc]=tCanvas(W,H), img=mc.createImageData(W,H), d=img.data;
  for(let i=0;i<W*H;i++)if(D[i]&&Math.min(1,D[i]/FE)>tBayer(i%W,(i/W)|0)){d[i*4+3]=255;}
  mc.putImageData(img,0,0);
  /* the banks: rows dy apart over each area's box, each row a lattice dx apart and half a step on from the one above, from a bank's
     width before the area to past its end (span) */
  const areas=[];
  for(const k in TOWN_FOG.areas){const R=TOWN_FOG.areas[k].r, DY=TOWN_FOG.areas[k].dy, x0=Math.min(...R.map(r=>r[0]))*16-P, y0=Math.min(...R.map(r=>r[1]))*16-P,
      x1=Math.max(...R.map(r=>r[0]+r[2]))*16+P, y1=Math.max(...R.map(r=>r[1]+r[3]))*16+P, n=Math.ceil((x1-x0+FW)/TOWN_FOG.dx), span=n*TOWN_FOG.dx, b=[];
    for(let y=y0-FH+6,j=0;y<y1-6;y+=DY,j++)for(let i=0;i<n;i++){
      /* a bank only where some of it falls inside the area */
      let hit=false; for(const [a,bb,w,h] of R)if(y+FH>bb*16-P&&y<(bb+h)*16+P)hit=true; if(!hit)continue;
      b.push({x:i*TOWN_FOG.dx+((j&1)?TOWN_FOG.dx>>1:0)+((thash(i,j,91)*9)|0),y,ph:(thash(i,j,92)*fr.length)|0});}
    areas.push({k,x0,y0,x1,y1,span,b,fw:FW,fh:FH});}
  return (FOG_ART={fr,mask,areas,fw:FW,fh:FH});
}
/* the fog over the view, after the dark: the frame of each area's loop in view, laid faintly on bc (still: frame 0). TWN.fogN
   counts the areas drawn and TWN.fogK the frame, for the tests */
function townFog(bc,cx,cy,vw,vh,still,A){
  const k=still?0:Math.max(0,Math.floor(TWN.t/TOWN_FOG.dt)); let n=0;
  for(let j=0;j<A.fog.length;j++){const a=A.fog[j], x0=Math.max(a.x,cx), y0=Math.max(a.y,cy), x1=Math.min(a.x+a.w,cx+vw), y1=Math.min(a.y+a.h,cy+vh);
    if(x1<=x0||y1<=y0)continue;
    bc.globalAlpha=TOWN_FOG.a; bc.drawImage(a.fr[k%a.fr.length],x0-a.x,y0-a.y,x1-x0,y1-y0,x0-cx,y0-cy,x1-x0,y1-y0); n++;}
  bc.globalAlpha=1; TWN.fogN=n; TWN.fogK=k;
}
/* each area's fog, every frame of its loop, baked once when the square's art is made (its Hearth level is part of what makes it):
   the banks at their places on the lattice, each showing the loop a step on from its neighbours, cut to the mask and thinned round
   the Hearth. [{k, x, y, w, h, fr}] in art px */
function townFogBake(HS){
  const F=fogArt(), MW=TOWN_W*16, MH=TOWN_H*16, nf=F.fr.length, out=[];
  for(const a of F.areas){const x=Math.max(0,a.x0), y=Math.max(0,a.y0), w=Math.min(MW,a.x1)-x, h=Math.min(MH,a.y1)-y, fr=[];
    for(let f=0;f<nf;f++){const [cv,c]=tCanvas(w,h);
      for(const b of a.b)c.drawImage(F.fr[(f+b.ph)%nf],a.x0-a.fw+(b.x%a.span)-x,b.y-y);
      c.globalCompositeOperation='destination-in'; c.drawImage(F.mask,x,y,w,h,0,0,w,h);
      /* the Hearth Beacon's circle (Expansion 4, step 8) thins the mist as it thins the rain: as much as it keeps of the rain stays */
      if(HS&&HS.r){c.globalCompositeOperation='destination-out'; c.globalAlpha=1-HS.keep; c.drawImage(townStamp(HS.r,false),HS.x-HS.r-x,HS.y-HS.r-y); c.globalAlpha=1;}
      c.globalCompositeOperation='source-over'; fr.push(cv);}
    out.push({k:a.k,x,y,w,h,fr});}
  return out;
}
/* the outer dark: a plot that is shut, or open with nothing built in it that burns, lies at full night, darker than the square
   (TOWN_NIGHT); lights built in it lift it toward the square's dark, all the way at TOWN_OUTER.warm of their weight (a light's
   radius over 36, as in the Lodge), and each still carves its own pool. night: how dark it is at full night; feather: how far in from
   its edge it thins (dithered), so a plot's dark never ends in a straight line. PLOT_DARK: each plot's dark, made once; townOuter()
   works out how deep each lies from the lights there, when what is built changes (townDecoSync()), never per frame */
const TOWN_OUTER={night:.95,warm:2,feather:10};
let PLOT_DARK=null;
function plotDark(){
  if(PLOT_DARK)return PLOT_DARK; PLOT_DARK={};
  const FE=TOWN_OUTER.feather;
  for(const k of PLOT_KEYS){const L=TOWN_PLOTS[k], R=L.rects, x0=Math.min(...R.map(r=>r[0])), y0=Math.min(...R.map(r=>r[1])), x1=Math.max(...R.map(r=>r[0]+r[2])), y1=Math.max(...R.map(r=>r[1]+r[3]));
    const W=(x1-x0)*16, H=(y1-y0)*16, [cv,c]=tCanvas(W,H), img=c.createImageData(W,H), d=img.data;
    /* in: a tile of the plot, or the rock round the map, which never shows a plot's edge */
    const own=(tx,ty)=>TOWN_MAP0[ty]&&(PLOT_TILE.get(ty*TOWN_W+tx)===k&&!(tx===L.gate[0]&&ty===L.gate[1])||TOWN_MAP0[ty][tx]==='^'&&(tx===0||ty===0||tx===TOWN_W-1));
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const tx=x0+(x>>4), ty=y0+(y>>4); if(!own(tx,ty))continue;
      /* how far this pixel is from a tile that is not the plot's, over the tiles round it */
      let e=FE; const lx=x&15, ly=y&15;
      for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){if(!a&&!b||own(tx+a,ty+b))continue;
        const ex=a<0?lx+1:a>0?16-lx:0, ey=b<0?ly+1:b>0?16-ly:0; e=Math.min(e,a&&b?Math.hypot(ex,ey):a?ex:ey);}
      if(e/FE>tBayer(x,y))d[(y*W+x)*4+3]=255;}
    c.putImageData(img,0,0); PLOT_DARK[k]={cv,x:x0*16,y:y0*16,R:R.map(([a,b,w,h])=>[a*16,b*16,(a+w)*16,(b+h)*16])};}
  return PLOT_DARK;
}
/* how deep each plot's dark lies over the square's, from the lights standing in it (A.lightsD: what is built and the town's own;
   no light of the town's own stands in a plot): [{k, cv, x, y, a}], a the alpha its dark goes on with over TOWN_NIGHT's */
const NIGHT_A=+TOWN_NIGHT.match(/[\d.]+\)$/)[0].slice(0,-1);
function townOuter(A){
  const P=plotDark(), out=[];
  for(const k of PLOT_KEYS){const D=P[k]; let w=0;
    for(const L of A.lightsD)if(D.R.some(([a,b,c,d])=>L.x>=a&&L.x<c&&L.y>=b&&L.y<d))w+=L.r/36*(L.col==='cold'?.5:1);
    const night=TOWN_OUTER.night-(TOWN_OUTER.night-NIGHT_A)*Math.min(1,w/TOWN_OUTER.warm), a=(night-NIGHT_A)/(1-NIGHT_A);
    out.push({k,cv:D.cv,x:D.x,y:D.y,a,w,night});}
  A.outer=out;
}
