/* the ground round tiles whose laid path changed (Expansion 4, step 7): a path is a terrain (TOWN_LAID), so its edge reaches half a
   tile into the tiles beside it. Each pixel of that reach is worked out again from the Wang sets; one that comes out as it
   would with no path laid is taken from the ground as it was built (ground0), so the grass tufts and embers stay, and what a
   path was laid over is put back by taking it up */
function townWangRepaint(idx){
  const A=TOWN_ART, W=TOWN_W*16, H=TOWN_H*16, c=A.ground.getContext('2d'), c0=A.ground0.getContext('2d');
  for(const i of idx){
    const tx=i%TOWN_W, ty=(i/TOWN_W)|0, x0=Math.max(0,tx*16-8), y0=Math.max(0,ty*16-8), x1=Math.min(W,tx*16+24), y1=Math.min(H,ty*16+24);
    const cur=c.getImageData(x0,y0,x1-x0,y1-y0), d=cur.data, o=c0.getImageData(x0,y0,x1-x0,y1-y0).data;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const ch=TOWN_MAP[(y/16)|0][(x/16)|0]; if(ch==='^'||ch==='~'||ch==='D'||ch==='d'||ch==='/'||(ch==='='&&!TOWN_WANG.cd))continue;
      const p=townWangPx(x,y), k=((y-y0)*(x1-x0)+(x-x0))*4;
      if(p===townWangPx(x,y,false)){d[k]=o[k]; d[k+1]=o[k+1]; d[k+2]=o[k+2];}
      else{const q=PX_RGB[p]; d[k]=q[0]; d[k+1]=q[1]; d[k+2]=q[2];}
    }
    c.putImageData(cur,x0,y0);
  }
}
/* the terrain a laid path piece makes: 1 cobbles, 3 shells, 4 planks (5 turned a quarter) */
function townLaidTer(d){const D=TOWN_DECOS[d.id]; return D.terrT&&townSide(d)?D.terrT:D.terr;}
/* a path's own tile, 16 by 16: the middle of its Wang set, for the chip and for the piece while it is lifted */
function townPathTile(id,side){
  const D=TOWN_DECOS[id], R=(TERR_SET[D.terr]?TOWN_WANG[TERR_SET[D.terr]]:TOWN_WANG.ec)['1111'], turn=side&&!!D.terrT;
  const [cv,c]=tCanvas(16,16), img=c.createImageData(16,16), dd=img.data;
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){const p=PX_RGB[turn?R[15-x][y]:R[y][x]], i=(y*16+x)*4; dd[i]=p[0]; dd[i+1]=p[1]; dd[i+2]=p[2]; dd[i+3]=255;}
  c.putImageData(img,0,0); return cv;
}
/* what is built, from townData().decos: which tiles are solid, the paths in the ground, and the pieces that stand, light and
   glow. Run when the square opens and after every piece is laid or taken up; the ground itself is never repainted whole */
/* a piece lifted in build mode (Expansion 4, step 1) is left out of everything here until it is set down: it blocks nothing,
   lights nothing, and is drawn under the thumb instead (townDraw) */
let BLD_SKIP=null;
function townDecoSync(){
  const T=townData(), W=TOWN_W;
  TOWN_BLOCK.clear(); TOWN_AT.clear(); TOWN_PAT.clear();
  for(const d of T.decos)if(d!==BLD_SKIP){const pa=!!TOWN_DECOS[d.id].path; for(const [x,y] of decoTiles(d.id,d.c,d.r,d.f)){(pa?TOWN_PAT:TOWN_AT).set(y*W+x,d); if(!pa)TOWN_BLOCK.add(y*W+x);}}
  const A=TOWN_ART; if(!A)return;
  const want=new Map();
  /* a path turned to its side (Expansion 4, step 2) runs the other way: its tile is painted with the pattern on its side */
  for(const d of T.decos)if(TOWN_DECOS[d.id].path&&d!==BLD_SKIP)want.set(d.r*W+d.c,townLaidTer(d));
  /* Expansion 4, step 7: a laid path is a terrain, so what it meets takes its Wang edge */
  const changed=[];
  for(const [i,t] of A.paths)if(want.get(i)!==t)changed.push(i);
  for(const [i,t] of want)if(A.paths.get(i)!==t)changed.push(i);
  TOWN_LAID.clear(); for(const [i,t] of want)TOWN_LAID.set(i,t);
  if(changed.length)townWangRepaint(changed);
  A.paths=want;
  /* the carving under the square (step 8) shows only where no path is laid */
  if(changed.length||A.carveLv!==A.hearth.lv)hearthCarve(A);
  const props=A.props0.slice(), lights=A.lights0.slice(), em=A.em0.slice();
  for(const d of T.decos)if(d!==BLD_SKIP){const R=pieceRect(d,TOWN_DECOS[d.id]); townDecoProps(d,R.x,R.y,props,lights,em);}
  props.sort((a,b)=>a.base-b.base); em.sort((a,b)=>a.base-b.base);
  A.props=props; A.lightsD=lights; A.em=em;
  /* map expansion, M3: how deep each plot's dark lies, from what burns in it */
  townOuter(A);
  hearthGlow(A);
  townKeepers();
}
/* what a built piece puts in the scene with its footprint's top-left at (x, y) in art pixels: what stands, what glows, its light.
   Its look comes from its tiles (c, r), so a tree or a stone keeps its own shape wherever it is drawn */
/* does a two-way piece (a path, a fence) show its side: turned a quarter (Expansion 4, step 2) */
function townSide(d){return faceSrc(TOWN_DECOS[d.id],d.f|0)[0]===2;}
/* Expansion 4, step 7: the drawn facing a piece from PixelLab shows, and whether mirrored ([g, m]): its own facing whenever
   TOWN_PIECE_TURN draws it (a real east, not the west flipped), else faceSrc()'s fallback, drawn the right way round when it can be */
function townPieceFace(d){const D=TOWN_DECOS[d.id], f=(d.f|0)&7, T=TOWN_PIECE_TURN[D.art]||{}; if(!f||T[f])return [f,false];
  const [g,m]=faceSrc(D,f); return m&&T[(8-g)&7]?[(8-g)&7,false]:[g,m];}
function townDecoProps(d,x,y,props,lights,em,held){
  const K=TOWN_ART.cache, base=y+pieceFoot(TOWN_DECOS[d.id],d.f).h*16;
  if(d.id==='lamp'){K.post=K.post||townLampPost(); K.glass=K.glass||townLampGlass(); const ph=d.c*5+d.r;
    props.push({c:K.post,x,y:y-18,base}); em.push({fl:K.glass,x:x+5,y:y-14,base,ph}); lights.push({x:x+8,y:y-11,r:TOWN_DECOS.lamp.light,f:.25,fk:fireFk(TOWN_FIRE.lamp),ph});}
  else if(d.id==='brazier'){const ph=d.c*3+d.r; props.push({c:K.brz,x,y:y+BRZ_Y,base}); em.push({fl:K.fl,x,y:y+BRZ_FLAME,base,ph}); lights.push({x:x+8,y:y+2,r:TOWN_DECOS.brazier.light,f:1,fk:fireFk(TOWN_FIRE.brazier),ph});}
  else if(d.id==='tree'){const k='t'+d.c+','+d.r, t=K[k]||(K[k]=townTree(d.c,d.r)); props.push({c:t,x,y:base-t.height,base});}
  else if(d.id==='stone'){const k='g'+d.c+','+d.r, g=K[k]||(K[k]=townGrave(d.c,d.r)); props.push({c:g,x,y:base-g.height,base});}
  else if(d.id==='fence'){const f=townFence(d.c,d.r,(fx,fy)=>townCh(fx,fy)==='|'||(TOWN_AT.get(fy*TOWN_W+fx)||{}).id==='fence',townSide(d)); props.push({c:f,x,y:base-f.height,base:base-1});}
  /* a piece from PixelLab (step 7): its picture stands on its footprint's foot, centred; a lantern's glass burns through the dark. A
     long piece turned end-on (a bench, a trough, a fence running north to south) is a short picture on a footprint two tiles deep, so
     it stands half a tile up, across both */
  else if(TOWN_DECOS[d.id].art){const D=TOWN_DECOS[d.id], a=townPieceArt(d.id,...townPieceFace(d)), F=pieceFoot(D,d.f), px=x+((F.w*16-a.cv.width)>>1), py=base-a.cv.height-(F.h-(D.h||1))*8, ph=d.c*5+d.r;
    props.push({c:a.cv,x:px,y:py,base});
    if(D.light){if(a.em)em.push({c:a.em,x:px,y:py,base}); lights.push({x:px+a.lx,y:py+a.ly,r:D.light,f:D.hut?.35:.25,fk:D.hut?undefined:fireFk(TOWN_FIRE.lamp),ph});}}
  /* a path is laid into the ground; lifted, it is drawn as a patch of it */
  else if(TOWN_DECOS[d.id].path&&held){const sd=townSide(d), k='p'+d.id+sd; props.push({c:K[k]||(K[k]=townPathPatch(d.id,sd)),x,y,base:y});}
}
function townPathPatch(id,side){return townPathTile(id,side);}
/* who stands where (step 5), from what is unlocked, who you carry and who is set to a chore: the Keepers you can talk to, and a
   dark shade at the footing of each you have not freed. Run when the square opens and whenever one of those changes, never per
   frame. They are kept sorted by where their feet stand, so townDraw() can slot them in among the props. A Keeper has a small
   pool of light about them; a shade has none */
function townKeepers(){
  const A=TOWN_ART; if(!A)return;
  const T=townData(), car=carriedKit(), crowd=[], lit=[], KS=TWN.kst||(TWN.kst={});
  /* Expansion 4, step 9: a Keeper with a favourite of theirs built near their post leaves their note now, and the places idle
     Keepers go to are worked out again (never per frame: here, whenever what stands changes) */
  chalkCheck(T);
  const wps=TWN.wps=keeperWaypoints(T);
  let i=0;
  for(const k in TOWN_STAND){
    if(k===car){delete KS[k]; continue;}
    const S=TOWN_STAND[k], shade=kitLocked(k), work=!shade&&(T.chore===k||T.chore2===k)&&!!TOWN_CHORES[k], [x,y]=work?S.wk:(!shade&&townHutDoorOf(k,T))||S.st;
    if(shade){delete KS[k]; if(!A.shade[k])A.shade[k]=townShade(k);
      crowd.push({k,tx:x,ty:y,x:x+.5,y:y+.82,base:Math.round((y+.82)*16),shade,work,face:'d',ph:(i++)*.37}); continue;}
    /* a freed Keeper keeps who they are across the visit (where they stand, where they are going), so a change in the square never
       sends them back to their post at a blink; a new place to belong (a hut, a chore) is walked to while the square is open */
    const e=KS[k]||(KS[k]=keeperNew(k,x,y,i)); e.work=work; e.ph=i*.37; i++;
    keeperHome(e,x,y,wps);
    crowd.push(e); lit.push(e.L); keeperLight(e);
  }
  /* the souls freed from cages (step 7), each by their place. Not yet freed, nobody stands there */
  for(const k in TOWN_SOULS){
    if(!townRescued(k,T))continue;
    const [x,y]=TOWN_SOULS[k].st;
    crowd.push({k,soul:true,tx:x,ty:y,x:x+.5,y:y+.82,base:Math.round((y+.82)*16),shade:false,work:false,face:'d',ph:(i++)*.37});
    lit.push({x:x*16+8,y:y*16+2,r:22,f:.35});
  }
  crowd.sort((a,b)=>a.base-b.base);
  /* inside the Lodge (step 9) only the Keepers who have gone in to a piece of this room stand about it (Expansion 4, step 9); the
     others are back in the square when you come out */
  TWN.crowd=TWN.inside?keepersInside(KS):crowd; TWN.near=undefined;
  A.lights=A.lightsD.concat(lit);
}
