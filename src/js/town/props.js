/* a loop's frame now: 0 when still */
function loopK(n,dt,ph){return reduceMotion||gfxLite||n<2?0:(Math.max(0,Math.floor(TWN.t/dt))+(ph|0))%n;}
/* x, y, letter triplets (T64) painted at (x0, y0) */
function tPts(c,s,x0,y0){for(let i=0;i+2<s.length;i+=3)tp(c,x0+T64.indexOf(s[i]),y0+T64.indexOf(s[i+1]),s[i+2]);}
/* a flame's frames in the order they show: hold, how many of the flame's steps each lasts (the street-lamp and the hurricane
   lantern burn slower: Criss on #141, where they blinked) */
function fireHold(F,list){return F.hold>1?list.flatMap(x=>Array(F.hold).fill(x)):list;}
/* a flame's frames, as canvases of its zone */
function fireFrames(F,pal){return fireHold(F,F.f.map(rows=>{const [cv,c]=tCanvas(rows[0].length,rows.length); tRows(c,rows,0,0,pal); return cv;}));}
/* how bright each frame of a flame is against the others, -1 to 1 (its pixels of b and c): the light beside it swells and
   shrinks with it, by amp of its full swing (a lantern's glass steadies its light). Kept on the flame */
function fireFk(F){
  if(F.fk)return F.fk;
  const n=F.f.map(rows=>{let k=0; for(const r of rows)for(const ch of r)if(ch==='b'||ch==='c')k++; return k;}), m=n.reduce((a,b)=>a+b,0)/n.length||1, A=F.amp||1;
  return (F.fk=fireHold(F,n.map(k=>Math.max(-1,Math.min(1,(k-m)/m*2))*A)));
}
/* the brazier's fire: PixelLab's frames over the bowl, all glow */
function townFlames(){return fireFrames(TOWN_FIRE.brazier);}
/* the Hearth Beacon (Expansion 4, step 8): its body, and for each level its fire, frames of 32 by 24 whose (16, 22) stands on the
   coals; made once each */
let HEARTH_ART=null;
function hearthArt(lv){
  const K=HEARTH_ART||(HEARTH_ART={});
  if(!K.body){const [cv,c]=tCanvas(HEARTH_ROWS[0].length,HEARTH_ROWS.length); tRows(c,HEARTH_ROWS,0,0); K.body=cv;}
  if(!(lv in K)){const F=TOWN_FIRE.brazier.f, L=HEARTH_FLAMES[lv]||[];
    K[lv]=L.length?F.map((_,k)=>{const [cv,c]=tCanvas(32,24);
      for(let i=0;i<L.length;i++){const [dx,dy,sh]=L[i], rows=F[(k+i*2)%F.length]; tRows(c,sh?rows.slice(6):rows,8+dx,8+dy+(sh?6:0));}
      return cv;}):null;}
  return K;
}
/* the carving as far as the fire has dried it (a ring of HEARTH_SHOW[lv], its edge a dithered cut in the cobbles), only where the
   ground is stone and no path is laid over it. Made when the Hearth is fed or a path changes (townDecoSync), never per frame */
function hearthCarve(A){
  const lv=A.hearth.lv, R=HEARTH_SHOW[lv]; A.carveLv=lv; A.carve=null; A.glyph0=null;
  if(!R)return;
  const rows=HEARTH_CARVE, h=rows.length, w=rows[0].length, x0=HEARTH.kx-(w>>1), y0=HEARTH.ky-(h>>1);
  const [cv,c]=tCanvas(w,h), img=c.createImageData(w,h), d=img.data, [gv,gx]=tCanvas(w,h), gim=gx.createImageData(w,h), g=gim.data;
  const G=HEARTH_GLYPH, GB=PX_RGB[G.blue], GV=PX_RGB[G.violet];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const ch=rows[y][x]; if(ch==='.')continue;
    const wx=x0+x, wy=y0+y, tx=wx>>4, ty=wy>>4, m=townCh(tx,ty);
    if((m!==','&&m!=='o'&&m!=='B')||TOWN_LAID.has(ty*TOWN_W+tx))continue;
    const q=Math.hypot(wx-HEARTH.cx,wy-HEARTH.cy)+(tBayer(wx,wy)-.5)*6; if(q>=R)continue;
    const p=PX_RGB[q>=R-1.5?'1':ch], i=(y*w+x)*4; d[i]=p[0]; d[i+1]=p[1]; d[i+2]=p[2]; d[i+3]=255;
    /* the letters in the ring glow blue, the writing round its rim violet (map expansion, M1: Criss on #155) */
    if(q>=R-1.5)continue;
    const k=Math.hypot(x-(w>>1),y-(h>>1)), col=k>=G.ring[0]&&k<G.ring[1]&&ch!=='q'?GB:k>=G.rim[0]&&k<G.rim[1]&&ch==='0'?GV:null;
    if(col){g[i]=col[0]; g[i+1]=col[1]; g[i+2]=col[2]; g[i+3]=255;}}
  c.putImageData(img,0,0); cv.x0=x0; cv.y0=y0; A.carve=cv;
  gx.putImageData(gim,0,0); A.glyph0=gv;
}
/* the glow of the carving's letters, with what stands on the square cut out of it (a lamp or a brazier in front of a letter
   hides it), and a soft halo round it. Made with the carving and whenever what stands changes (townDecoSync), never per frame */
function hearthGlow(A){
  A.glyph=null; A.glyphHalo=null;
  const g0=A.glyph0, C=A.carve; if(!g0||!C)return;
  const w=g0.width, h=g0.height, [gv,gx]=tCanvas(w,h); gx.drawImage(g0,0,0);
  gx.globalCompositeOperation='destination-out';
  for(const o of A.props){if(o.x>C.x0+w||o.y>C.y0+h||o.x+o.c.width<C.x0||o.y+o.c.height<C.y0)continue; gx.drawImage(o.c,o.x-C.x0,o.y-C.y0);}
  gx.globalCompositeOperation='source-over';
  /* the halo: the letters spread by a box blur, three pixels each way, once */
  const P=HEARTH_GLYPH.halo, W=w+P*2, H=h+P*2, src=gx.getImageData(0,0,w,h).data, [hv,hx]=tCanvas(W,H), im=hx.createImageData(W,H), o=im.data;
  const acc=new Float32Array(W*H*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4; if(!src[i+3])continue;
    for(let dy=-P;dy<=P;dy++)for(let dx=-P;dx<=P;dx++){const j=((y+P+dy)*W+x+P+dx)*4; acc[j]+=src[i]; acc[j+1]+=src[i+1]; acc[j+2]+=src[i+2]; acc[j+3]+=1;}}
  const n=(P*2+1)*(P*2+1);
  for(let j=0;j<acc.length;j+=4){const a=acc[j+3]; if(!a)continue; o[j]=acc[j]/a; o[j+1]=acc[j+1]/a; o[j+2]=acc[j+2]/a; o[j+3]=Math.min(255,a/n*255*2.2);}
  hx.putImageData(im,0,0);
  gv.x0=C.x0; gv.y0=C.y0; hv.x0=C.x0-P; hv.y0=C.y0-P; A.glyph=gv; A.glyphHalo=hv;
}
/* the trees (art pass A3): three from PixelLab, two in leaf and one dead, picked by where each stands; 32 wide, standing on
   their tile's foot */
function townTree(tx,ty){const R=TOWN_TREE_ROWS[(thash(tx,ty,64)*TOWN_TREE_ROWS.length)|0], [cv,c]=tCanvas(32,R.length); tRows(c,R,(32-R[0].length)>>1,0); return cv;}
/* a headstone (art pass A3): four kinds, a cross, a ringed cross, a skull and a broken stone, picked by where it stands */
function townGrave(tx,ty){const R=TOWN_GRAVE_ROWS[(thash(tx,ty,70)*TOWN_GRAVE_ROWS.length)|0], [cv,c]=tCanvas(16,R.length); tRows(c,R,(16-R[0].length)>>1,0); return cv;}
/* the cemetery's railings (art pass A3): one PixelLab piece, a post with a ball on it and a run of spiked bars, cut in two. A run
   east to west is bars, a 16 px repeat, with a post at each open end; one north to south is seen end on, a post a tile; a fence
   standing alone runs east to west, or north to south when turned (side) */
let FENCE_PARTS=null;
function townFence(tx,ty,isF,side){
  isF=isF||((x,y)=>townCh(x,y)==='|');
  const R=TOWN_FENCE_ROWS, P=FENCE_PARTS||(FENCE_PARTS={post:R.map(r=>r.slice(0,6)),bars:R.map(r=>r.slice(6,22))});
  const w=isF(tx-1,ty), e=isF(tx+1,ty), ew=w||e, ns=isF(tx,ty-1)||isF(tx,ty+1)||(side&&!ew), [cv,c]=tCanvas(16,R.length);
  if(ew||!ns){tRows(c,P.bars,0,0); if(!w&&!ns)tRows(c,P.post,0,0); if(!e&&!ns)tRows(c,P.post,10,0);}
  if(ns)tRows(c,P.post,5,0);
  return cv;
}
/* the Toothmonger's stall (step 7), 2 tiles wide, seen from the front: a counter of boards and a post at its left. Open, the
   post hangs a string of teeth, jars of them stand on the counter and a small lantern burns at its end (its glass is in the
   glow pass). Shut, the boards are salt-grey and split, the post bare, and nothing is for sale */
function townStall(open){
  const [cv,c]=tCanvas(32,24), w=open?['5','6','7']:['1','2','3'];
  tp(c,1,23,'0',30,1);
  /* the front: upright boards with dark seams, a kick-rail at the foot */
  for(let y=11;y<23;y++)for(let x=2;x<30;x++)tp(c,x,y,(x-2)%5===4?w[0]:thash(x>>2,y>>1,91)<.18?w[0]:w[1]);
  tp(c,2,21,w[0],28,1);
  /* the counter top, a lip of light on its near edge */
  tp(c,1,8,w[1],30,3); tp(c,1,8,w[2],30,1); tp(c,1,10,w[0],30,1);
  /* the post */
  tp(c,0,0,w[0],2,23); tp(c,0,0,w[2],1,23);
  if(open){
    /* a string of teeth from the post's arm */
    tp(c,2,1,'6',9,1); tp(c,2,2,'1',9,1);
    for(const [x,y] of [[3,3],[5,4],[7,3],[9,4]]){tp(c,x,y,'d'); tp(c,x,y+1,'4');}
    /* two jars of teeth: a dark glass outline, pale teeth packed inside */
    for(const jx of [8,15]){tp(c,jx,2,'2',5,1); tp(c,jx,3,'1',1,5); tp(c,jx+4,3,'1',1,5); tp(c,jx,7,'1',5,1);
      for(let y=4;y<7;y++)for(let x=jx+1;x<jx+4;x++)tp(c,x,y,thash(x,y,92+jx)<.55?'d':'4');}
    /* the lantern: a cap, a cage round its glass (the glass glows) */
    tp(c,24,0,'1',5,1); tp(c,25,1,'4',3,1); tp(c,24,2,'1',1,6); tp(c,28,2,'1',1,6); tp(c,24,7,'1',5,1);
  }else{
    /* split boards: dark gaps in the top and front, one board fallen against the post */
    tp(c,11,8,'0',3,2); tp(c,21,9,'0',4,1); tp(c,17,12,'0',1,8); tp(c,25,14,'0',1,6);
    for(let i=0;i<10;i++)tp(c,2+i,12+i,'2',2,1);
  }
  return cv;
}
/* the Peddler's barrow (Expansion 4, step 6), from PixelLab ("S6 Peddler's stall", candidate 1 of 64, 30 by 31 on its two tiles;
   edge 5): a driftwood counter under a sailcloth awning, glass floats on it. Shut, it is the same barrow with nothing on it, its
   cloth gone grey and torn at the hem. He stands beside it, not behind, so the awning never hides him. em: the floats' glass */
const PEDDLER_BARROW=['....nn......................yn','....m4n...................rr4m','....meu4444..........444u4eeu5','....meueeeerrrrrrrrru4ueuerr.n','....neueeuueeeeeeeeeeeueee3..n','....neeueeeeeeeeeeeeuueeee3.nm','...33eeueeeeeeeeeeuueeeeer..nm','6..3eeeeeeeeeeuueueeeeeeu4..nm','6.mueeeeeeeeeeeeeeeeeeeeu4.mnm','mmeuuueeeeeeeeeeeeeeeeeuu4nu6n','mm4reefeeeeeeeeeeeeeeeeeunm6nn','mn..n44r3eeeeeeeeeuuurrr3..nmn','.n...nn..ren333n3333y.....6nnm','.6n..nm...................nonn','666..nm.y2............66..nomn','.6n..mm.3u........5.m.n7..monn','.6n..mmnggy7y.....l.n.n6..mo6n','.nnm.mmyufuufl...mgyo5d7.n5m6n','..mm.mugf33ggem6yngyonynymm.nn','..nm.mgfgn3fff67u5y2u6yefmm.nn','..nmn2ufyny3yy6u7d76u6fenmm.n6','..nm7eyy3ooyuuuoune7oou3onm.66','..nmuyuoooooooooooooo7uoonm.66','..nm.nnmnmmnnnnnnnnnmnmnn7m.66','...6.n7577n7m77n7m77n7mun7m..n','...n.mu6uunu6uunu6uu6unu77m...','...m.mu6uununu76unu66unu76....','...n6nu6uunu6u76u6u67unu7n....','...2emnnnnnnnnnnnnnnnnn666....','...2n...................66....','........................n.....'];
const BARROW_SHUT={g:'6',f:'6',y:'5',d:'6',e:'u'};
function townBarrow(open){
  if(TOWN_BARROW[open?1:0])return TOWN_BARROW[open?1:0];
  let rows=PEDDLER_BARROW;
  if(!open)rows=rows.map((r,y)=>[...r].map((ch,x)=>y>=8&&y<=12&&ch!=='.'&&thash(x,y,93)<(y-7)*.12?'.':BARROW_SHUT[ch]||ch).join(''));
  const [cv,c]=tCanvas(rows[0].length,rows.length); tRows(c,rows,0,0);
  const o={cv};
  if(open){const [e,ec]=tCanvas(cv.width,cv.height); tRows(ec,rows,0,0,null,'g'); o.em=e;}
  return TOWN_BARROW[open?1:0]=o;
}
const TOWN_BARROW=[null,null];
function townStallGlass(){const [cv,c]=tCanvas(3,5); tp(c,0,0,'a',3,5); tp(c,1,1,'b',1,3); return cv;}
/* a patron's shrine (step 8), a tile wide and tall. Ruined: a cracked slab and a broken stub of stone. Raised: a plinth with its
   patron's mark cut in it (her water, the Sun's disc, the Mouths' teeth) and a black candle on a ledge. The flame is its own
   canvas, drawn in the glow pass, and only while that candle is the one carried. Violet is the Many-Mouthed's alone */
const SHRINE_COL={mother:['f','g','i'],sun:['a','b','c'],mouths:['#6b3a8c','#a569d6','#e2c4fa']};
function townShrineArt(p,built){
  const [cv,c]=tCanvas(16,28), m=SHRINE_COL[p];
  tp(c,2,26,'0',12,1);
  if(!built){
    tp(c,2,24,'3',12,1); tp(c,2,25,'1',12,1); tp(c,3,23,'2',8,1);
    tp(c,4,17,'2',5,6); tp(c,4,17,'3',1,6); tp(c,8,17,'1',1,6); tp(c,5,16,'3',3,1);
    tp(c,10,21,'2',3,2); tp(c,11,20,'3',2,1); tp(c,13,24,'1',2,1);
    tp(c,6,19,'1',1,3); tp(c,5,21,'1',2,1);
    tp(c,7,22,m[0]); tp(c,10,23,m[0]);
    return cv;
  }
  /* the candle, black against the dark, with a lit edge on one side and a cold wick */
  tp(c,7,6,'0',2,8); tp(c,7,6,'4',1,8); tp(c,8,5,'2');
  /* the ledge, then the plinth, then the slab it stands on */
  tp(c,3,14,'4',10,1); tp(c,3,15,'3',10,2); tp(c,3,17,'1',10,1);
  tp(c,4,18,'2',8,6); tp(c,4,18,'3',1,6); tp(c,11,18,'1',1,6);
  tp(c,2,24,'3',12,1); tp(c,2,25,'1',12,1);
  /* the mark cut into the plinth, in its patron's dimmest colour */
  if(p==='mother'){for(const y of [19,21]){tp(c,5,y+1,m[0],2); tp(c,7,y,m[0],2); tp(c,9,y+1,m[0],2);}}
  else if(p==='sun'){tp(c,7,20,m[0],2,2); for(const [x,y] of [[6,19],[9,19],[6,22],[9,22],[5,21],[10,21]])tp(c,x,y,m[1]);}
  else{tp(c,5,20,m[0],6,1); for(const x of [5,7,9])tp(c,x,21,m[0],1,2); for(const x of [6,8,10])tp(c,x,23,m[0]);}
  return cv;
}
function townShrineFlame(p){
  const [cv,c]=tCanvas(3,4), m=SHRINE_COL[p];
  tp(c,1,0,m[1]); tp(c,0,1,m[1],1,2); tp(c,2,1,m[1],1,2); tp(c,1,1,m[2],1,2); tp(c,1,3,m[0]);
  return cv;
}
/* a tide-pool (step 8): a rim of wet stones round dark water, with what it holds lying in it. Empty, it is only a pool. k: the
   water's frame (art pass A1, TOWN_POOL_WATER); what lies in it never moves */
function townPool(q,k){
  const [cv,c]=tCanvas(16,16);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const dx=(x-7.5)/7.4, dy=(y-9)/4.2, d=dx*dx+dy*dy; if(d>1)continue;
    tp(c,x,y,d>.74?(thash(x,y,81)<.3?'4':'3'):d>.6?'1':(thash(x,y,82)<.1?'q':'t'));}
  if(k)tPts(c,TOWN_POOL_WATER[k],0,0);
  if(q&&q.bottle){tp(c,5,8,'f',5,2); tp(c,4,9,'g',1,1); tp(c,10,8,'f',3,1); tp(c,6,8,'i');}
  else if(q&&q.k==='timber'){tp(c,4,8,'7',6,2); tp(c,4,8,'6',6,1); tp(c,8,10,'7',5,1); tp(c,7,6,'6',4,1);}
  else if(q&&q.k==='iron'){tp(c,5,8,'4',3,2); tp(c,9,9,'r',3,2); tp(c,7,6,'4',2,1); tp(c,5,8,'#9aa3ab');}
  else if(q&&q.k==='tallow'){tp(c,5,8,'d',3,2); tp(c,10,9,'d',2,2); tp(c,8,6,'d',2,1);}
  else if(q&&q.k==='curios'){tp(c,7,8,'a',2,2); tp(c,7,8,'b'); tp(c,10,7,'b');}
  return cv;
}
/* a small glint on something lying in a pool, drawn in the glow pass so it can be found in the dark */
function townPoolGlint(){const [cv,c]=tCanvas(2,2); tp(c,0,0,'b',2,2); tp(c,0,0,'c'); return cv;}
/* an iron street-lamp (step 4): a capped lantern on a post, its glass in the glow pass so it burns through the dark */
function townLampPost(){
  const [cv,c]=tCanvas(16,34);
  tp(c,7,0,'1',2,1); tp(c,6,1,'4',4,1); tp(c,4,2,'3',8,1); tp(c,4,3,'1',8,1);
  tp(c,4,4,'1',1,7); tp(c,11,4,'1',1,7); tp(c,5,4,'a',6,7); tp(c,4,11,'1',8,1); tp(c,5,12,'3',6,1);
  tp(c,7,13,'3',1,16); tp(c,8,13,'1',1,16); tp(c,6,17,'1',4,1); tp(c,6,18,'3',4,1);
  tp(c,5,29,'3',6,1); tp(c,5,30,'1',6,2); tp(c,4,32,'1',8,1); tp(c,3,33,'0',10,1);
  tp(c,5,31,'y'); tp(c,9,32,'e'); tp(c,10,31,'y');
  return cv;
}
/* its glass, burning: PixelLab's frames (art pass A1), the first today's glass */
function townLampGlass(){return fireFrames(TOWN_FIRE.lamp);}
/* where a piece would go: its footprint outlined, a sparse dither inside, in the town's green or its red */
const TOWN_GHOST={};
function townGhost(ch){
  if(TOWN_GHOST[ch])return TOWN_GHOST[ch];
  const [cv,c]=tCanvas(16,16);
  tp(c,0,0,ch,16,1); tp(c,0,15,ch,16,1); tp(c,0,0,ch,1,16); tp(c,15,0,ch,1,16);
  for(let y=2;y<14;y+=2)for(let x=2+(y&2);x<14;x+=4)tp(c,x,y,ch);
  return (TOWN_GHOST[ch]=cv);
}
/* a lantern-ring for the stick, a target mark for a tap, a shadow under the Keeper */
function townRing(r){const [cv,c]=tCanvas(r*2+1,r*2+1); for(let a=0;a<r*8;a++){const t=a/(r*8)*TAU; tp(c,Math.round(r+Math.cos(t)*r),Math.round(r+Math.sin(t)*r),'a');} return cv;}
function townShadow(){const [cv,c]=tCanvas(12,4); tp(c,2,0,'0',8,4); tp(c,0,1,'0',12,2); return cv;}
/* a Keeper's footing (step 5): a worn slab on the ground where they stand or work, a shade lighter above and outlined a shade
   darker. It is there whether or not anyone stands on it, so an empty place still reads as a place */
function townFooting(){
  const [cv,c]=tCanvas(16,8);
  for(let y=0;y<8;y++)for(let x=0;x<16;x++){
    const dx=(x-7.5)/7.6, dy=(y-3.5)/3.6, d=dx*dx+dy*dy; if(d>1)continue;
    tp(c,x,y,d>.7?'1':y<3?'3':'2');}
  tp(c,5,2,'4'); tp(c,6,2,'4'); tp(c,10,4,'1'); tp(c,4,5,'1');
  return cv;
}
/* a Keeper not yet yours, standing dark: their own silhouette (so each reads as someone), flat black with a cold rim, nothing
   lit. Whoever walks up with a light sees who is missing */
function townShade(k){
  /* a figure drawn whole (art pass A2) casts its own silhouette, the one it will have once freed */
  const [cv,c]=tCanvas(16,24); c.drawImage(TOWN_FIG[k]?townSprites()[k].d.idle[0].c:townKeeper(k,'d',0).c,0,0);
  const img=c.getImageData(0,0,16,24), d=img.data;
  for(let y=0;y<24;y++)for(let x=0;x<16;x++){const i=(y*16+x)*4; if(!d[i+3])continue;
    const edge=x===0||x===15||y===0||y===23||!d[i-4+3]||!d[i+4+3]||!d[i-64+3]||!d[i+64+3];
    d[i]=edge?44:14; d[i+1]=edge?54:18; d[i+2]=edge?68:24;}
  c.putImageData(img,0,0); return cv;
}
/* a pool of light, carved out of the dark: stepped rings, dithered where they meet (pixel art has no smooth falloff) */
const TOWN_STAMPS={}, TOWN_GLOWS={};
/* the glow's colour: warm by default; green for the Lodge's banker's lamp (step 9); cold for the night through the Attic's window */
const TOWN_GLOW_RGB={'':[255,158,72],green:[96,214,150],cold:[120,150,185]};
function townStamp(r,glow,col){
  const key=r+(glow&&col?col:''), bank=glow?TOWN_GLOWS:TOWN_STAMPS; if(bank[key])return bank[key];
  const rgb=TOWN_GLOW_RGB[col||'']||TOWN_GLOW_RGB[''];
  const n=r*2+1, [cv,c]=tCanvas(n,n), img=c.createImageData(n,n), d=img.data;
  const lv=glow?[0,5,10,15,20,26,32]:[0,70,125,170,208,238,255], top=lv.length-1;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const q=Math.hypot(x-r,y-r)/r; if(q>=1)continue;
    const a=Math.pow(1-q,glow?1.1:.75), l=Math.min(top,Math.floor(a*top+tBayer(x,y)));
    const i=(y*n+x)*4; if(glow){d[i]=rgb[0]; d[i+1]=rgb[1]; d[i+2]=rgb[2];} d[i+3]=lv[l];}
  c.putImageData(img,0,0); return (bank[key]=cv);
}
