/* ---- map expansion, M2: the plots and the dock ---- */
/* ll-town.plots: each plot {open, cleared}, open once and for good, cleared the indices of its debris taken away (only an open plot
   has any, never a fixed piece), so nothing ever grows back */
function plotsFix(p){p=p&&typeof p==='object'?p:{}; const o={};
  for(const k of PLOT_KEYS){const L=TOWN_PLOTS[k], q=p[k]&&typeof p[k]==='object'?p[k]:{}, open=q.open===true;
    const cl=open&&Array.isArray(q.cleared)?[...new Set(q.cleared.filter(i=>Number.isInteger(i)&&i>=0&&i<L.debris.length&&!TOWN_DEBRIS[L.debris[i].k].fixed))].sort((a,b)=>a-b):[];
    o[k]={open,cleared:cl};}
  return o;}
function dockFix(d){return {lv:d&&typeof d==='object'&&d.lv>=1?1:0};}
/* read every frame (townNearAct()), so they read the saved shape as it is and make nothing (rule 17) */
function plotOpen(k,T){const P=(T||townData()).plots, q=P&&P[k]; return !!(q&&q.open===true);}
function dockBuilt(T){const d=(T||townData()).dock; return !!(d&&d.lv>=1);}
/* the map as the town in use has made it: TOWN_MAP0 is the town as drawn; an open plot's x tiles become its ground and its gate g,
   debris not yet cleared is X, a restored dock d. Everything that walks, builds or paints reads TOWN_MAP, so it all follows. MAP_N
   counts the rewrites, for townDressSig(), so the square's art is made again whenever the map changes */
const TOWN_MAP0=TOWN_MAP.slice();
let MAP_FOR=null, MAP_N=0;
function townMapSync(T){
  MAP_FOR=T; MAP_N++;
  const P=plotsFix(T&&T.plots), rows=TOWN_MAP0.map(r=>r.split(''));
  for(const k of PLOT_KEYS){const L=TOWN_PLOTS[k], S=P[k], cl=new Set(S.cleared);
    if(S.open){for(const [x,y,w,h] of L.rects)for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(rows[j][i]==='x')rows[j][i]=L.ground;
      rows[L.gate[1]][L.gate[0]]='g';}
    L.debris.forEach((d,i)=>{if(!cl.has(i))for(let a=0;a<d.w;a++)rows[d.r][d.c+a]='X';});}
  if(dockBuilt(T||{}))for(let j=0;j<TOWN_DOCK.h;j++)for(let i=0;i<TOWN_DOCK.w;i++)rows[TOWN_DOCK.y+j][TOWN_DOCK.x+i]='d';
  for(let y=0;y<TOWN_H;y++){const r=rows[y].join(''); if(TOWN_MAP[y]!==r)TOWN_MAP[y]=r;}
}
/* the piece of debris on a tile, as {p, i} (one object per piece, made once), or null; and a gate's plot */
const DEBRIS_REF=new Map();
function townDebrisAt(tx,ty){if(townCh(tx,ty)!=='X')return null; const q=PLOT_DEBRIS_AT.get(ty*TOWN_W+tx); if(!q)return null;
  const key=q[0]+q[1]; return DEBRIS_REF.get(key)||(DEBRIS_REF.set(key,{p:q[0],i:q[1]}),DEBRIS_REF.get(key));}
/* the dock's tiles, its boat's, or the shingle at its foot; and where you stand to deal with it (the foot nearest you while it is a
   ruin, the plank by the boat once restored) */
function townDockAt(tx,ty){const K=TOWN_DOCK, [bx,by,bw,bh]=K.boat;
  return (tx>=K.x&&tx<K.x+K.w&&ty>=K.y&&ty<K.y+K.h)||(tx>=bx&&tx<bx+bw&&ty>=by&&ty<by+bh)||K.front.some(([x,y])=>x===tx&&y===ty);}
function townDockStand(){return dockBuilt()?TOWN_DOCK.stand:TOWN_DOCK.front[TWN.p.x<TOWN_DOCK.front[1][0]?0:1];}
function townGateAt(tx,ty){return tx<0||ty<0||tx>=TOWN_W||ty>=TOWN_H?null:GATE_AT.get(ty*TOWN_W+tx)||null;}
/* a gate opened, once, with the haul; a piece cleared (what it costs is paid, what it gives comes back). Both rebuild the map and
   the square's art, and neither can be taken back: nothing grows again */
function townOpenPlot(k){
  const L=TOWN_PLOTS[k], T=townData(); if(!L)return false;
  const P=plotsFix(T.plots); if(P[k].open)return false;
  T.res=haulFix(T.res); if(!townCanAfford(L.cost,T.res))return false;
  for(const m of HAUL_KEYS)if(L.cost[m])T.res[m]-=L.cost[m];
  P[k].open=true; T.plots=P; townSave(); townMapSync(T); townArt(); townHud();
  return true;
}
function townClearDebris(k,i){
  const L=TOWN_PLOTS[k], T=townData(); if(!L||!L.debris[i])return false;
  const P=plotsFix(T.plots), S=P[k], D=TOWN_DEBRIS[L.debris[i].k], c=D.clear||{}, g=D.gives||{};
  if(!S.open||D.fixed||S.cleared.includes(i))return false;
  T.res=haulFix(T.res); if(!townCanAfford(c,T.res))return false;
  for(const m of HAUL_KEYS){if(c[m])T.res[m]-=c[m]; if(g[m])T.res[m]+=g[m];}
  S.cleared.push(i); S.cleared.sort((a,b)=>a-b); T.plots=P; townSave(); townMapSync(T); townArt(); townHud();
  return true;
}
function townRestoreDock(){
  const T=townData(); if(dockBuilt(T))return false;
  T.res=haulFix(T.res); if(!townCanAfford(TOWN_DOCK.cost,T.res))return false;
  for(const m of HAUL_KEYS)if(TOWN_DOCK.cost[m])T.res[m]-=TOWN_DOCK.cost[m];
  T.dock={lv:1}; townSave(); townMapSync(T); townArt(); townHud();
  return true;
}
function townSave(){if(devOn)return; store.set('ll-town',townData());}
function townCh(x,y){return x<0||y<0||x>=TOWN_W||y>=TOWN_H?'^':TOWN_MAP[y][x];}
/* tiles a built piece stands on (y*TOWN_W+x), and which piece covers each tile; both rebuilt by townDecoSync() */
const TOWN_BLOCK=new Set(), TOWN_AT=new Map(), TOWN_PAT=new Map();
function townSolidOut(x,y){return TOWN_SOLID.indexOf(townCh(x,y))>=0||(x>=0&&y>=0&&x<TOWN_W&&y<TOWN_H&&TOWN_BLOCK.has(y*TOWN_W+x));}
/* inside the Lodge (step 9) the walk, the paths and every check run on the room instead of the square */
function townSolid(x,y){return TWN.inside?lodgeSolid(x,y):townSolidOut(x,y);}
/* the Lodge's furniture that stands (y*LODGE_W+x), and which piece covers each tile; rebuilt by lodgeSync() */
const LODGE_BLOCK=new Set(), LODGE_AT=new Map();
function lodgeSolid(x,y){return LODGE_SOLID.indexOf(lodgeCh(x,y))>=0||LODGE_BLOCK.has(y*LODGE_W+x);}
function lodgeAt(x,y){return x<0||y<0||x>=LODGE_W||y>=LODGE_H?null:LODGE_AT.get(y*LODGE_W+x)||null;}
/* what stands on a tile: a piece, else the path laid there. A path is a floor (Expansion 4, step 7), so a bench may stand on it:
   townDecoAt(x, y, true) asks only for a path, (x, y, false) only for what stands */
function townDecoAt(x,y,path){if(x<0||y<0||x>=TOWN_W||y>=TOWN_H)return null; const i=y*TOWN_W+x;
  return path===true?TOWN_PAT.get(i)||null:path===false?TOWN_AT.get(i)||null:TOWN_AT.get(i)||TOWN_PAT.get(i)||null;}
/* the feet: a small box round where you stand, in tiles */
function townFree(x,y,S){
  const a=x-.28, b=x+.28, t=y-.22, d=y+.06; S=S||townSolid;
  return !S(Math.floor(a),Math.floor(t))&&!S(Math.floor(b),Math.floor(t))&&!S(Math.floor(a),Math.floor(d))&&!S(Math.floor(b),Math.floor(d));
}

