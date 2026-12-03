/* a canvas mirrored left to right (the east side drawn from the west) */
function tFlip(src){const [cv,c]=tCanvas(src.width,src.height); c.translate(src.width,0); c.scale(-1,1); c.drawImage(src,0,0); return cv;}
/* each piece of furniture facing f in colourway dye, painted once: a canvas, where it stands over its footprint (dx, dy from the
   footprint's top-left; by default centred on it and standing on its bottom edge), what of it glows (em, at ex, ey) and where its
   light sits (lx, ly), and, for a surface, where small things stand on it (top: one [x, y] in the canvas for each slot). A facing
   not drawn is the one faceSrc() names, mirrored where it says */
function lodgeFurnArt(id,f,dye,out){
  if(LODGE_ITEMS[id].book)return lodgeBookFA(f);
  const I=LODGE_ITEMS[id], src=faceSrc(I,f|0), F=pieceFoot(I,f|0), a=lodgeFurnDraw(id,src[0],dye,out);
  if(src[1]){const w=a.cv.width; a.cv=tFlip(a.cv); if(a.em){a.ex=w-a.ex-a.em.width; a.em=tFlip(a.em);} if(a.lx!=null)a.lx=w-a.lx; if(a.top)a.top=a.top.map(p=>[w-p[0],p[1]]);
    if(a.fr){a.fr=a.fr.map(tFlip); a.emf=a.emf.map(tFlip);}}
  a.dx=Math.round((F.w*16-a.cv.width)/2);
  if(a.dy==null)a.dy=F.h*16-a.cv.height;
  return a;
}
/* every piece is rows of PX letters (LODGE_ROWS, from PixelLab through tools/png2rows.py, EXPANSION4_RUNBOOK.md §3), drawn with
   tRows(), a colourway as a swap of its letters. glow: the letters that burn, drawn again after the dark, the middle of them where
   its light sits; a mount hangs at the height of the wall's face; a surface's lane for small things is LODGE_TOPS: its two ends in
   the canvas, and the slots are the middles of top equal parts of it, half a tile apart */
/* put out (Expansion 4, step 5), what burned goes to soot and ash: each of its glow letters drawn as the one here */
const LODGE_SNUFF={9:'6',a:'7',b:'4',c:'3',v:'6',k:'6',8:'6',g:'u',f:'y',x:'n'};
function lodgeFurnDraw(id,s,dye,out){
  const I=LODGE_ITEMS[id], R=id==='chair'?LODGE_CHAIR:LODGE_ROWS[id], rows=R[s]||R[0], [cv,c]=tCanvas(rows[0].length,rows.length), o={cv};
  let pal=dyePal(dye);
  if(out&&I.glow){pal=Object.assign({},pal); for(const ch of I.glow)pal[ch]=PX[LODGE_SNUFF[ch]||'3'];}
  tRows(c,rows,0,0,pal);
  /* a light put out casts nothing and nothing of it glows; where its light would sit is still worked out */
  if(out&&I.glow){let sx=0, sy=0, n=0; for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)if(I.glow.indexOf(rows[y][x])>=0){sx+=x; sy+=y; n++;}
    o.lx=n?Math.round(sx/n):cv.width>>1; o.ly=n?Math.round(sy/n):Math.round(cv.height*.6); o.out=true;}
  else if(I.glow){
    let sx=0, sy=0, n=0; for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)if(I.glow.indexOf(rows[y][x])>=0){sx+=x; sy+=y; n++;}
    if(n){const [e,ec]=tCanvas(cv.width,cv.height); tRows(ec,rows,0,0,pal,I.glow); o.em=e; o.ex=0; o.ey=0;}
    o.lx=n?Math.round(sx/n):cv.width>>1; o.ly=n?Math.round(sy/n):Math.round(cv.height*.6);
    /* a flame that burns in loops (art pass A1): each frame is the piece's rows with its flame's zone put in, the whole piece and
       what of it glows; the first is the piece as it stands. Only the facing the flame was drawn for */
    const FI=s===0&&LODGE_FIRE[id];
    if(FI&&o.em){o.fr=[]; o.emf=[]; o.fk=fireFk(FI);
      for(const z of FI.f){const R2=rows.map((r,y)=>y>=FI.y&&y<FI.y+z.length?r.slice(0,FI.x)+z[y-FI.y]+r.slice(FI.x+z[0].length):r);
        const [fc,fx]=tCanvas(cv.width,cv.height), [ec2,ex2]=tCanvas(cv.width,cv.height); tRows(fx,R2,0,0,pal); tRows(ex2,R2,0,0,pal,I.glow);
        o.fr.push(fc); o.emf.push(ec2);}
      o.fr=fireHold(FI,o.fr); o.emf=fireHold(FI,o.emf);}}
  if(I.flat){o.flat=true; o.dy=0;}
  if(I.mount)o.dy=Math.max(5,Math.round(16-cv.height/2));
  if(I.top){
    const T=LODGE_TOPS[id][s]||LODGE_TOPS[id][0], n=I.top; o.top=[];
    for(let i=0;i<n;i++)o.top.push([Math.round(T[0]+(T[2]-T[0])*(i+.5)/n),Math.round(T[1]+(T[3]-T[1])*(i+.5)/n)]);}
  return o;
}
