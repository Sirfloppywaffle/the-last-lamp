/* ---- Expansion 4, step 1: placing freely, and storage ---- */
/* a piece's footprint in art pixels: where it stands freely (x, y), or else its tiles; as turned (Expansion 4, step 2) */
function pieceRect(d,I){const F=pieceFoot(I,d.f); return {x:d.x!=null?d.x:d.c*16,y:d.y!=null?d.y:d.r*16,w:F.w*16,h:F.h*16};}
function rectsOver(a,b){return a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;}
/* the footprint with its top-left at (x, y), as rectangles: one, or one a tile where a diagonal's mask leaves gaps */
function footRects(x,y,F){return F.full?[{x,y,w:F.w*16,h:F.h*16}]:F.t.map(([a,b])=>({x:x+a*16,y:y+b*16,w:16,h:16}));}
function pieceRects(d,I){const R=pieceRect(d,I); return footRects(R.x,R.y,pieceFoot(I,d.f));}
function rectsHit(A,B){return A.some(a=>B.some(b=>rectsOver(a,b)));}
function footTiles(RS){const out=[]; for(const R of RS)for(const t of rectTiles(R))out.push(t); return out;}
/* every tile a footprint in pixels touches, even by one pixel */
function rectTiles(R){const out=[]; for(let y=Math.floor(R.y/16);y<=Math.floor((R.y+R.h-1)/16);y++)for(let x=Math.floor(R.x/16);x<=Math.floor((R.x+R.w-1)/16);x++)out.push([x,y]); return out;}
/* the ground a free footprint may hang over: the square's open ground (never the deck, never under the tower), the room's floor */
function townTouchOK(x,y){const ch=townCh(x,y); return (ch==='.'||ch===','||ch===':')&&!townUnderFrame(x,y);}
function lodgeTouchOK(x,y,m){return lodgeCh(x,y,m)==='.';}
/* a piece placed freely keeps x, y (its top-left in art pixels) beside c, r, the tiles it covers most of (Math.round): those
   are the tiles it makes solid, so a free piece blocks as many tiles as it would on the grid, and everything that walks or keeps
   a place clear works on c, r as before. A saved x, y that doesn't match its tiles, hangs over ground that takes nothing, or
   overlaps a piece kept before it falls back to the grid */
function freeFix(d,I,kept,touch){
  const x=d.x, y=d.y; delete d.x; delete d.y;
  if(I.snap||!Number.isInteger(x)||!Number.isInteger(y)||Math.round(x/16)!==d.c||Math.round(y/16)!==d.r)return d;
  const RS=footRects(x,y,pieceFoot(I,d.f)), tab=I.k?LODGE_ITEMS:TOWN_DECOS;
  if(!footTiles(RS).every(([tx,ty])=>touch(tx,ty))||kept.some(e=>!!tab[e.id].flat===!!I.flat&&rectsHit(RS,pieceRects(e,tab[e.id]))))return d;
  d.x=x; d.y=y; return d;
}
/* ll-town.store: pieces put away, each with the scene it belongs to (s), and what it cost, which Salvage gives back. A stored
   headstone keeps the name it carries (g) */
function storeFix(a){
  const out=[];
  for(const e of Array.isArray(a)?a:[]){
    if(!e||typeof e!=='object')continue;
    const s=e.s==='lodge'||e.s==='town'?e.s:null, I=s==='lodge'?LODGE_ITEMS[e.id]:s==='town'?TOWN_DECOS[e.id]:null;
    if(!I||(s==='lodge'&&!lodgePiece(I)))continue;
    const o={s,id:e.id,cost:haulFix(e.cost&&typeof e.cost==='object'?e.cost:I.cost)}, f=faceFix(e.f,I);
    /* it keeps the way it faced (Expansion 4, step 2), the colourway it was dyed, and what stood on it (step 4) */
    if(f)o.f=f;
    if(s==='lodge'&&e.free===true)o.free=true;
    if(s==='lodge'&&dyeFix(e.dye,I))o.dye=e.dye;
    if(s==='lodge'&&I.top&&Array.isArray(e.on)){const seen=new Set(), on=[];
      for(const q of e.on){const J=q&&LODGE_ITEMS[q.id]; if(!J||!J.small||!Number.isInteger(q.s)||q.s<0||q.s>=I.top||seen.has(q.s))continue; seen.add(q.s); const e2={id:q.id,s:q.s}; if(dyeFix(q.dye,J))e2.dye=q.dye; on.push(e2);}
      if(on.length)o.on=on;}
    if(s==='town'&&I.grave&&Number.isInteger(e.g)&&e.g>0)o.g=e.g;
    out.push(o);
  }
  return out;
}
/* the tiles a piece covers when it stands at (c, r), its top-left, facing f */
function decoTiles(id,c,r,f){const t=pieceFoot(TOWN_DECOS[id],f).t, out=[]; for(const [x,y] of t)out.push([c+x,r+y]); return out;}
/* with these solid pieces standing, can every place in TOWN_KEEP be walked to from where you climb out? Its own walk over the
   map and the pieces (8 ways, no cutting corners), so it can run before the town is loaded */
function townKeepOK(pieces){
  const W=TOWN_W, H=TOWN_H, blocked=new Set(), DX=[1,-1,0,0,1,1,-1,-1], DY=[0,0,1,-1,1,-1,1,-1];
  for(const d of pieces)for(const [x,y] of decoTiles(d.id,d.c,d.r,d.f))blocked.add(y*W+x);
  const solid=(x,y)=>x<0||y<0||x>=W||y>=H||TOWN_SOLID.indexOf(TOWN_MAP[y][x])>=0||blocked.has(y*W+x);
  const seen=new Uint8Array(W*H), q=[], s=Math.floor(TOWN_SPAWN.y)*W+Math.floor(TOWN_SPAWN.x);
  if(blocked.has(s))return false;
  seen[s]=1; q.push(s);
  for(let h=0;h<q.length;h++){const i=q[h], x=i%W, y=(i/W)|0;
    for(let k=0;k<8;k++){const dx=DX[k], dy=DY[k], nx=x+dx, ny=y+dy;
      if(solid(nx,ny)||(dx&&dy&&(solid(x+dx,y)||solid(x,y+dy))))continue;
      const j=ny*W+nx; if(!seen[j]){seen[j]=1; q.push(j);}}}
  return TOWN_KEEP.concat(pieces.filter(d=>TOWN_DECOS[d.id].hut).map(d=>[d.c+1,d.r+TOWN_DECOS[d.id].h])).every(([x,y])=>seen[y*W+x]);
}
/* the Head-frame's tower stands over these: nothing built there would show */
function townUnderFrame(x,y){return x>=TOWN_FRAME_AT.x&&x<TOWN_FRAME_AT.x+TOWN_FRAME_AT.w&&y>=TOWN_FRAME_AT.y-3&&y<TOWN_FRAME_AT.y;}
/* ground that takes a piece: open earth or cobbles, never the deck or under the tower; nothing solid where you climb out */
function townBuildable(x,y,solid){
  const ch=townCh(x,y); if(ch!=='.'&&ch!==','&&ch!==':')return false;
  if(townUnderFrame(x,y)||townKept(x,y))return false;
  return !(solid&&x===Math.floor(TOWN_SPAWN.x)&&y===Math.floor(TOWN_SPAWN.y));
}
/* graves with no stone, oldest first */
function gravesWaiting(T){
  T=T||townData(); const bound=new Set(); for(const d of T.decos)if(d.id==='stone')bound.add(d.g);
  for(const e of T.store||[])if(e.g)bound.add(e.g);
  return T.graves.filter(g=>!bound.has(g.n)).sort((a,b)=>a.n-b.n);
}
/* keep the last TOWN_GRAVES deaths that have no stone; a death with a stone stays */
function graveTrim(T){
  const w=gravesWaiting(T); if(w.length<=TOWN_GRAVES)return;
  const drop=new Set(w.slice(0,w.length-TOWN_GRAVES).map(g=>g.n));
  T.graves=T.graves.filter(g=>!drop.has(g.n));
}
/* a lamp goes out: the town keeps its name. Called from defeat(); developer mode keeps it only in its own copy (rule 24) */
function graveAdd(){
  if(!run||run.graved)return null;
  run.graved=true;
  const T=townData(), n=(T.graveN|0)+1; T.graveN=n;
  const g={n,kit:run.kit,floor:run.floor+1,wave:F?F.wave|0:0,foe:F&&F.taker||null,seed:typeof run.seed==='number'?run.seed>>>0:null,date:Date.now(),depth:run.depth|0};
  T.graves.push(g); graveTrim(T); townSave();
  return g;
}
/* developer mode reads the town but writes only to its own copy (rule 24): turning it off puts ll-town back as it was. The map
   follows whichever town is in use (map expansion, M2: its plots and its dock, townMapSync()) */
function townData(){
  if(devOn){if(!TOWN_DEV)TOWN_DEV=townFix(JSON.parse(JSON.stringify(store.get('ll-town',null)))); if(MAP_FOR!==TOWN_DEV)townMapSync(TOWN_DEV); return TOWN_DEV;}
  TOWN_DEV=null;
  if(!TOWN){const raw=store.get('ll-town',null); TOWN=townFix(raw);
    /* an old town is kept as it grew (map expansion, M1), so the move is made once */
    if(raw&&typeof raw==='object'&&!(raw.v>=2))store.set('ll-town',TOWN);}
  if(MAP_FOR!==TOWN)townMapSync(TOWN);
  return TOWN;
}
