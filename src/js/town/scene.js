/* everything compiled for the square, once */
let TOWN_ART=null;
function townArt(){
  if(townSyncBuildings())TOWN_ART=null;
  if(TOWN_ART)return TOWN_ART;
  const props=[], lights=[], em=[];
  const add=(cv,x,y,base)=>props.push({c:cv,x,y,base});
  /* each building stands on its footprint's foot, centred on it (art pass A3); its lit panes glow and throw a little light */
  for(const b of TOWN_HOUSES){
    const H=townHouse(b), base=(b.y+b.h)*16, x=b.x*16+((b.w*16-H.cv.width)>>1), y=base-H.cv.height;
    add(H.cv,x,y,base); if(H.em)em.push({c:H.em,x,y,base});
    for(const [lx,ly] of H.wl)lights.push({x:x+lx,y:y+ly,r:26,f:.5});
  }
  {const F=townFrame0(), fb=(TOWN_FRAME_AT.y+TOWN_FRAME_AT.h)*16, x=TOWN_FRAME_AT.x*16+((TOWN_FRAME_AT.w*16-F.cv.width)>>1), y=fb-F.cv.height; add(F.cv,x,y,fb); em.push({c:F.em,x,y,base:fb}); lights.push({x:x+F.lx,y:y+F.ly,r:60,f:.6});}
  const brz=townBrazier(), fl=townFlames();
  for(let ty=0;ty<TOWN_H;ty++)for(let tx=0;tx<TOWN_W;tx++){
    const ch=TOWN_MAP[ty][tx];
    if(ch==='o'){add(brz,tx*16,ty*16+BRZ_Y,(ty+1)*16); em.push({fl,x:tx*16,y:ty*16+BRZ_FLAME,base:(ty+1)*16,ph:tx*3+ty}); lights.push({x:tx*16+8,y:ty*16+2,r:50,f:1,fk:fireFk(TOWN_FIRE.brazier),ph:tx*3+ty});}
    if(ch==='T'){const t=townTree(tx,ty); add(t,tx*16-8,(ty+1)*16-t.height,(ty+1)*16);}
    if(ch==='+'){const g=townGrave(tx,ty); add(g,tx*16,(ty+1)*16-g.height,(ty+1)*16);}
    if(ch==='|'){const f=townFence(tx,ty); add(f,tx*16,(ty+1)*16-f.height,(ty+1)*16-1);}
    /* a patron's shrine (step 8): ruined until raised; its candle burns only while it is the one carried */
    if(ch==='S'){const k=SHRINE_AT[ty*TOWN_W+tx], S=TOWN_SHRINES[k], built=townShrineBuilt(k), lit=built&&townData().gift===S.gift;
      add(townShrineArt(S.p,built),tx*16,ty*16-12,(ty+1)*16);
      if(lit){em.push({c:townShrineFlame(S.p),x:tx*16+7,y:ty*16-10,base:(ty+1)*16}); lights.push({x:tx*16+8,y:ty*16-4,r:18,f:.6});}}
  }
  /* map expansion, M2: each plot's gate, shut or open, and the debris in it not yet cleared, each on its tiles' foot, centred */
  {const T=townData(), PL=plotsFix(T.plots);
    for(const k of PLOT_KEYS){const L=TOWN_PLOTS[k], S=PL[k], cl=new Set(S.cleared), [gx,gy]=L.gate, G=townRowsArt(TOWN_GATE_ROWS[k][S.open?1:0]).cv, gb=(gy+1)*16;
      add(G,gx*16+((16-G.width)>>1),gb-G.height,gb);
      L.debris.forEach((d,i)=>{if(cl.has(i))return; const a=townDebrisArt(d), b=(d.r+1)*16; add(a,d.c*16+((d.w*16-a.width)>>1),b-a.height,b);});}
    /* the dock: its planks flat over the sea, drawn before anyone on them; the boat at its side. Restored, the lamp on the pier and
       the one in the boat's bow burn */
    const K=TOWN_DOCK, up=dockBuilt(T), P=townRowsArt(TOWN_DOCK_ROWS[up?'pier':'ruin']), B=townRowsArt(TOWN_DOCK_ROWS[up?'boat':'sunk']);
    const px=K.x*16+((K.w*16-P.cv.width)>>1), py=K.y*16-DOCK_UP, [bx,by,bw,bh]=K.boat, bxx=bx*16+((bw*16-B.cv.width)>>1)+BOAT_DX, byy=(by+bh)*16-B.cv.height;
    props.push({c:P.cv,x:px,y:py,base:py}); props.push({c:B.cv,x:bxx,y:byy,base:(by+bh)*16});
    for(const [A,x,y,base] of [[P,px,py,py],[B,bxx,byy,(by+bh)*16]])if(up&&A.em){em.push({c:A.em,x,y,base}); lights.push({x:x+A.lx,y:y+A.ly,r:30,f:.5});}
    TOWN_DOCK.art=[[P.cv,px,py],[B.cv,bxx,byy]];}
  /* the tide-pools (step 8): flat on the ground, drawn before anyone standing by them */
  {const pg=townPoolGlint(), pools=poolsFix(townData().pools);
    TOWN_POOLS.forEach(([x,y],i)=>{const q=pools[i], fr=TOWN_POOL_WATER.map((w,k)=>townPool(q,k)); props.push({c:fr[0],fr,wk:1,ph:i*2,x:x*16,y:y*16,base:y*16+8}); if(q){em.push({c:pg,x:x*16+7,y:y*16+7,base:y*16+8}); lights.push({x:x*16+8,y:y*16+9,r:16,f:.35});}});}
  /* the Toothmonger's stall (step 7): its counter's foot on the bottom of its row; open, its lantern burns */
  {const S=TOWN_SOULS.toothmonger, [bx,by,bw,bh]=S.box, x=bx*16, base=(by+bh)*16, open=townRescued('toothmonger');
    add(townStall(open),x,base-24,base);
    if(open){em.push({c:townStallGlass(),x:x+25,y:base-22,base}); lights.push({x:x+26,y:base-20,r:30,f:.4});}}
  /* the Peddler's barrow (Expansion 4, step 6): its foot on the bottom of its row; open, a glass float glows faintly green on it */
  {const S=TOWN_SOULS.peddler, [bx,by,bw,bh]=S.box, x=bx*16, base=(by+bh)*16, open=townRescued('peddler'), B=townBarrow(open);
    add(B.cv,x+((bw*16-B.cv.width)>>1),base-B.cv.height,base);
    if(open&&B.em){em.push({c:B.em,x:x+((bw*16-B.cv.width)>>1),y:base-B.cv.height,base}); lights.push({x:x+bw*8,y:base-12,r:26,f:.3});}}
  /* the Hearth Beacon (Expansion 4, step 8): it stands on its footprint's foot, centred; fed, its basket burns, with more fire and
     a wider light at each level */
  const hlv=hearthLv();
  {const K=hearthArt(hlv), base=(HEARTH.y+HEARTH.h)*16, x=HEARTH.x*16+((HEARTH.w*16-K.body.width)>>1), y=base-K.body.height;
    add(K.body,x,y,base);
    if(hlv){const fx=x+HEARTH_FIRE_AT[0], fy=y+HEARTH_FIRE_AT[1]; em.push({fl:K[hlv],x:fx-16,y:fy-22,base,ph:0}); lights.push({x:fx,y:fy-4,r:HEARTH_LIGHT[hlv],f:1,fk:fireFk(TOWN_FIRE.brazier),ph:0});}}
  /* the Keepers' places (step 5): a footing at every station and workplace, drawn flat before anyone standing on it */
  const foot=townFooting();
  for(const k in TOWN_STAND)for(const [x,y] of [TOWN_STAND[k].st,TOWN_STAND[k].wk])add(foot,x*16,y*16+8,y*16+8);
  /* the fixed square is kept apart (props0, lights0, em0, and an untouched ground0) so what is built can be laid over it and
     taken up again: townDecoSync() rebuilds the lists and repaints only the tiles whose paths changed */
  TOWN_LAID.clear();
  const ground=townGround(), [g0,gc]=tCanvas(ground.width,ground.height); gc.drawImage(ground,0,0);
  TOWN_ART={mw:TOWN_W*16,mh:TOWN_H*16,ground,ground0:g0,props0:props,lights0:lights,em0:em,props:props.slice(),lights:lights.slice(),em:em.slice(),
    paths:new Map(),cache:{brz,fl},hearth:{lv:hlv,x:HEARTH.cx,y:HEARTH.cy,r:HEARTH_RAIN[hlv],keep:HEARTH_KEEP[hlv],lift:HEARTH_LIFT[hlv]},sea:townSea(),spr:townSprites(),shade:{},ring:townRing(10),dot:townRing(1),mark:townRing(4),shadow:townShadow()};
  TOWN_ART.surf=townSurf(TOWN_ART.sea);
  /* map expansion, M3: the fog over the shore and the cemetery, baked for the Hearth's level */
  TOWN_ART.fog=townFogBake(TOWN_ART.hearth);
  /* the surf is drawn after the dark over the whole sea; where the dock and its boat stand over the water it would wash across them,
     so they are cut out of every frame of it (map expansion, M2) */
  for(const sf of TOWN_ART.surf){const c=sf.getContext('2d'); c.globalCompositeOperation='destination-out'; for(const [cv,x,y] of TOWN_DOCK.art)c.drawImage(cv,x,y-sf.y0); c.globalCompositeOperation='source-over';}
  townDecoSync();
  return TOWN_ART;
}
/* the sea along the south shore, moving (art pass A1): each frame the pixels that move on a tile of it, laid along the whole shore
   (the two rows of ~ at the map's foot), over the ground's still sea */
const SEA_LIFT={t:'r',q:'r','2':'r',r:'4','3':'4','4':'e'};
function townSea(){
  const y0=TOWN_SEA_Y*16, L=SEA_LIFT;
  /* its swells a shade lighter than the water they cross, so a light by the shore shows them moving */
  const lift=s=>{let o=''; for(let i=0;i+2<s.length;i+=3)o+=s[i]+s[i+1]+(L[s[i+2]]||s[i+2]); return o;};
  /* map expansion, M3: no swell above where the water starts in its column (the shore's Wang edge) */
  return TOWN_SEA.map(s=>{const [cv,c]=tCanvas(TOWN_W*16,TOWN_H*16-y0), u=lift(s); for(let x=0;x<cv.width;x+=64)tPts(c,u,x,0);
    for(let x=0;x<cv.width;x++)if(TOWN_SEA_TOP[x]>y0)c.clearRect(x,0,1,TOWN_SEA_TOP[x]-y0);
    cv.y0=y0; return cv;});
}
/* the surf on the cliff's foot, washing up and back over a loop as long as the sea's, and the sea's swells: drawn faint after
   the dark, so the shore shows as broken pale water even where no light falls (Criss, #141). Frame 0 is the still */
const SURF_WASH=[0,1,2,2,1,0,0,1], SURF_ALPHA=.55, SURF_UP=8;
function townSurf(sea){
  /* map expansion, M3: the surf breaks where the water starts in each column, so it follows the shore's Wang edge; its canvas starts
     SURF_UP above the sea's for where that edge comes up into the shingle's row */
  return SURF_WASH.map((w,k)=>{const S=sea[k%sea.length], [cv,c]=tCanvas(S.width,S.height+SURF_UP); c.drawImage(S,0,SURF_UP);
    for(let x=0;x<cv.width;x++){const top=Math.max(0,Math.min(SURF_UP*2,TOWN_SEA_TOP[x]-S.y0+SURF_UP));
      for(let ly=0;ly<5;ly++){const d=ly===0?.6:ly<=w?.4:ly===w+1?.15:0;
        if(thash(x>>1,ly*7+k,61)<d)tp(c,x,top+ly,ly===0&&thash(x,k,62)<.35?'i':ly<2?'e':'4');}}
    cv.y0=S.y0-SURF_UP; return cv;});
}
