/* ---- the pixel compiler: palette-indexed rows to canvases, once, on the first walk ---- */
const TOWN_BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function tBayer(x,y){return (TOWN_BAYER[(y&3)*4+(x&3)]+.5)/16;}
function thash(x,y,s){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul((s|0)+1,2246822519); h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296;}
function tNoise(x,y,s){const xi=Math.floor(x), yi=Math.floor(y), fx=x-xi, fy=y-yi, u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy);
  const a=thash(xi,yi,s), b=thash(xi+1,yi,s), c=thash(xi,yi+1,s), d=thash(xi+1,yi+1,s);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function tCanvas(w,h){const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.imageSmoothingEnabled=false; return [c,x];}
/* one pixel, or a run of them, in a palette colour */
function tp(c,x,y,ch,w,h){if(ch==null||ch==='.')return; c.fillStyle=PX[ch]||ch; c.fillRect(x|0,y|0,w||1,h||1);}
/* rows of characters to pixels; pal maps the letters that aren't in PX */
function tRows(c,rows,x0,y0,pal,only){
  for(let y=0;y<rows.length;y++){const r=rows[y]; for(let x=0;x<r.length;x++){const ch=r[x]; if(ch==='.')continue;
    if(only&&only.indexOf(ch)<0)continue; const col=(pal&&pal[ch])||PX[ch]; if(!col)continue; c.fillStyle=col; c.fillRect(x0+x,y0+y,1,1);}}
}
/* a dark outline round everything opaque (characters only, 0.4); pixels are either fully there or not at all */
function tOutline(cv){
  const c=cv.getContext('2d'), w=cv.width, h=cv.height, img=c.getImageData(0,0,w,h), d=img.data, on=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++)on[i]=d[i*4+3]>0?1:0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x; if(on[i])continue;
    if((x>0&&on[i-1])||(x<w-1&&on[i+1])||(y>0&&on[i-w])||(y<h-1&&on[i+w])){d[i*4]=7; d[i*4+1]=9; d[i*4+2]=12; d[i*4+3]=255;}}
  c.putImageData(img,0,0);
}
/* one Keeper, one facing, one step: the sprite, and the parts that glow */
function townKeeper(k,face,legs){
  const K=TOWN_KITS[k]||(TOWN_SOULS[k]&&TOWN_SOULS[k].art)||TOWN_KITS.lamplighter, f=face==='l'?'r':face, pal=K.pal;
  const [cv,c]=tCanvas(16,24), [em,e]=tCanvas(16,24);
  const draw=(x,only)=>{
    const L=K.robe?TOWN_LEGS.robe[legs]:TOWN_LEGS[f==='r'?'r':'d'][legs];
    /* a tool held behind the body (back view) is drawn first */
    if(f==='u')for(const [tx,ty,s] of K.tool.u)tRows(x,[s],tx,ty,pal,only);
    tRows(x,TOWN_BODY[f],0,12,pal,only); tRows(x,L,0,20,pal,only);
    for(const [tx,ty,s] of K.body[f])tRows(x,[s],tx,ty,pal,only);
    tRows(x,K.head[f],0,0,pal,only);
    if(f!=='u')for(const [tx,ty,s] of K.tool[f])tRows(x,[s],tx,ty,pal,only);
  };
  draw(c,null); tOutline(cv);
  let lit=false; if(K.em){draw(e,K.em); lit=true;}
  if(face==='l'){
    const [m,mc]=tCanvas(16,24); mc.translate(16,0); mc.scale(-1,1); mc.drawImage(cv,0,0);
    const [n,nc]=tCanvas(16,24); nc.translate(16,0); nc.scale(-1,1); nc.drawImage(em,0,0);
    return {c:m,em:lit?n:null};
  }
  return {c:cv,em:lit?em:null};
}
/* one whole figure from PixelLab (art pass A2): its rows stood on the canvas's bottom row and centred, outlined already; the glowing
   letters again on their own layer; l is r mirrored */
function townFigFrame(k,face,rows){
  const K=TOWN_KITS[k]||(TOWN_SOULS[k]&&TOWN_SOULS[k].art), pal=K.pal;
  const [cv,c]=tCanvas(16,24), [em,e]=tCanvas(16,24), x0=(16-rows[0].length)>>1, y0=24-rows.length;
  if(face==='l'){c.translate(16,0); c.scale(-1,1); e.translate(16,0); e.scale(-1,1);}
  tRows(c,rows,x0,y0,pal); if(K.em)tRows(e,rows,x0,y0,pal,K.em);
  return {c:cv,em:K.em?em:null};
}
/* every Keeper's frames, and the rescued souls' (step 7), compiled once and kept: 7 figures × 4 facings × 3 steps. A figure drawn
   whole (TOWN_FIG) also keeps its walk and its idle on each facing's list (.walk, .idle); its three steps are the idle's first frame
   and two of the walk, so anything that reads a step still finds him */
let TOWN_SPR=null;
function townSprites(){
  if(TOWN_SPR)return TOWN_SPR;
  TOWN_SPR={};
  for(const k of Object.keys(TOWN_KITS).concat(Object.keys(TOWN_SOULS))){TOWN_SPR[k]={}; const G=TOWN_FIG[k];
    for(const f of TOWN_FACES){
      if(!G){TOWN_SPR[k][f]=[0,1,2].map(i=>townKeeper(k,f,i)); continue;}
      const g=f==='l'?'r':f, walk=G.walk[g].map(r=>townFigFrame(k,f,r)), idle=G.idle[g].map(r=>townFigFrame(k,f,r)), n=walk.length;
      const L=TOWN_SPR[k][f]=[idle[0],walk[1%n],walk[(1+(n>>1))%n]]; L.walk=walk; L.idle=idle;}}
  return TOWN_SPR;
}
/* which frame a figure shows: walking, the walk's frame from how far it has walked (one stride pair as the old four steps took);
   standing, its idle by the clock (frame 0 with Lite or Reduce Motion, which is how it stands still) */
function townFigPick(L,moving,wt,t,still){
  /* a clock below zero (loops.test.js) still picks a frame: never a negative index */
  if(moving)return L.walk[Math.max(0,Math.floor(wt*TOWN_SPEED*2.4*L.walk.length/4))%L.walk.length];
  return still?L.idle[0]:L.idle[Math.max(0,Math.floor(t/FIG_IDLE_DT))%L.idle.length];
}
/* the ground, painted once: Blood Forest's purple-brown earth in big dithered patches, the graveyard's rounded cobbles, the
   cliff and the black sea below it. Dark, and close in value, so that only what is lit stands out */
/* one ground pixel, by what the tile is. Build mode (step 4) lays paths with the same rule, so a placed cobble meets the
   square's own cobbles stone for stone. '_' is a laid boardwalk: planks running north to south, iron nails at their ends */
function townGroundPx(x,y,ch,rt,soft){
  const ty0=(y/TOWN_T)|0, B=tBayer(x,y); let ty=ty0;
  /* the sea (art pass A1, made lighter on Criss's #141 playtest, where the black sea read as a wall): foam where it breaks on the
     cliff's foot, then dark blue water with long low swells, deepening away from the shore */
  if(ch==='~'){const ly=y-TOWN_SEA_Y*TOWN_T;
    /* soft: water inside a Wang edge (map expansion, M3), which draws its own line of foam */
    if(ly<3&&ly>=0&&!soft)return thash(x>>1,ly,4)<[.7,.45,.2][ly]?(ly?'4':'e'):'q';
    if((y+(x>>4))%6===0&&thash(x>>2,y,5)<.55)return ly<20?'r':'q';
    return ly<10?'q':ly<20?(B>.5?'q':'t'):(thash(x>>2,y,4)<.15?'q':'t');}
  if(ch==='^'){
    /* rt: the rock tile a pixel of an edge belongs to (map expansion, M3); soft: inside a Wang edge, which draws its own foot. The lip
       stays the cliff's own (Criss on #159: the set's lip let the face rise into the Rise's ground, as if the wall clipped through it) */
    const tx=rt?rt[0]:(x/TOWN_T)|0; if(rt)ty=rt[1]; const ly=y-ty*TOWN_T;
    /* map expansion, M1: the cliff between the shelves (rock inside the border). Where the Rise ends, a lip of wet earth over the
       drop; down the face, rock in tall ribs, lit on their west edge; at its foot, the dark it throws */
    if(tx>0&&tx<TOWN_W-1&&ty>0&&ty<TOWN_SEA_Y-1){
      const top=townCh(tx,ty-1)!=='^', foot=townCh(tx,ty+1)!=='^';
      if(top&&ly<3)return ly===0?(B>.5?'n':'m'):ly===1?'4':'3';
      if(foot&&ly>12&&!soft)return ly>14?'s':(x+ly)%4===0?'1':'0';
      const r=x+((thash(y>>3,ty,71)*3)|0), band=(r/5)|0, bx=r%5, h=thash(band,y>>4,72);
      let p=bx===0?'3':bx===4?'0':h<.35?'1':'2';
      if(bx===1&&h>.7)p='3';
      if(thash(x>>1,y,73)<.05)p='0';
      if(foot&&ly>9&&!soft&&p!=='0')p=p==='3'?'2':'1';
      return p;}
    const n=tNoise(x/6,y/6,3)+(B-.5)*.3; return n<.3?'0':n<.52?'1':n<.78?'2':'3';}
  /* a stair up the cliff (map expansion, M1): stone steps between walls of rock, lit on each tread's lip */
  if(ch==='/'){
    const tx=(x/TOWN_T)|0, lx=x-tx*TOWN_T, ly=y%4, wl=townCh(tx-1,ty)!=='/', wr=townCh(tx+1,ty)!=='/';
    if((wl&&lx<2)||(wr&&lx>13))return (wl&&lx===1)||(wr&&lx===14)?'0':'2';
    let p=ly===0?'4':ly===1?'3':ly===2?'2':'1';
    if(ly===3&&thash(x>>2,y>>2,74)<.3)p='0';
    if(ly===0&&thash(x>>1,y>>2,75)<.2)p='3';
    return p;}
  if(ch===','||ch==='o'||ch==='H'||ch==='B'){
    const band=Math.floor(y/5), sy=y%5, off=((thash(band,0,6)*7)|0), col=Math.floor((x+off)/7), sx=(x+off)%7, h=thash(col,band,7), sw=4+((thash(col,band,8)*3)|0);
    if(sy===4||sx>=sw||((sx===0||sx===sw-1)&&(sy===0||sy===3)))return '1';
    const dark=h<.3; let p=dark?'q':'2';
    if(sy===0&&sx>0&&sx<sw-1)p=dark?'2':'3'; else if(sy===3&&sx>1)p='1';
    if(sx===1&&sy===1&&thash(col,band,9)<.14)p='4';
    return p;}
  if(ch==='='){const ly=y%TOWN_T, lx=x%TOWN_T; let p=ly%4===3?'5':ly%4===0?'7':'6'; if(ly%4===1&&(lx===2||lx===13))p='4'; if(ly%4!==3&&thash(x>>3,ly>>2,11)<.15)p='5'; return p;}
  if(ch==='_'){const lx=x%TOWN_T, ly=y%TOWN_T, k=lx&3, pl=(x>>2), end=(thash(pl,ty,13)*16)|0; let p=k===3?'5':k===0?'7':'6';
    if(k!==3&&ly===end)p='5'; else if(k===1&&(ly===(end+2)%16||ly===(end+14)%16))p='4'; else if(k!==3&&thash(pl,y>>2,12)<.12)p='5'; return p;}
  const n=tNoise(x/22,y/22,1)*.65+tNoise(x/7,y/7,2)*.35+(B-.5)*.22;
  return n<.42?'l':n<.6?'m':'n';
}
