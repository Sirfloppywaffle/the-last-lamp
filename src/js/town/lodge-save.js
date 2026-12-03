/* a room just built gets the sconces it is built with: free pieces, cold, on the wall columns its own lists (lodgeFix() gives an
   old Lodge the ones it had, lit as they were). Skipped where something already hangs */
function lodgeSeed(L,m,lit){
  if(L.own)return; L.own=true;
  LODGE_ROOMS[m].own.forEach((c,i)=>{
    if(lodgeMountWhy('sconce',c,c*16,m)||L.furn.some(d=>LODGE_ITEMS[d.id].mount&&rectsHit(footRects(c*16,0,{w:1,h:2,full:true,t:[]}),pieceRects(d,LODGE_ITEMS[d.id]))))return;
    const d={id:'sconce',c,r:0,f:0,free:true}; if(!lit||!lit.includes(i))d.out=true; L.furn.push(d);});
}
/* why a piece can't be chosen from the tray: its set is not bought, or a trophy is not earned. '' if it can */
function lodgeLockWhy(id,T){
  const I=LODGE_ITEMS[id]; if(!I)return 'Choose a piece first.';
  if(!lodgeSetOpen(I.set,T))return 'The '+LODGE_SETS[I.set].n+' is locked. Ask the Peddler for its blueprint.';
  if(I.k==='trophy'&&!trophyEarned(id,T)&&I.feat)return featOf(I.feat).n+', and claim it at the Ledger. Then it is yours.';
  if(I.k==='trophy'&&!trophyEarned(id,T)&&I.deed)return I.deed+' Then it is yours.';
  if(I.k==='trophy'&&!trophyEarned(id,T))return 'Slay '+FOES[I.foe].n.replace(/^The /,'the ')+' on the stair to earn its trophy.';
  return '';
}
/* a saved colourway, or none: only one the piece has */
function dyeFix(dye,I){if(!I||!I.dyes)return null; if(I.dyes.includes(dye))return dye; const id=LODGE_ID.get(I); return id&&LODGE_DYES[dye]&&LODGE_DYES[dye].rare&&dyeTouches(id,dye)?dye:null;}
function lodgeCh(x,y,m){return x<0||y<0||x>=LODGE_W||y>=LODGE_H?'#':LODGE_ROOMS[m||lodgeCur()].map[y][x];}
function lodgeKept(x,y,m){return LODGE_ROOMS[m||lodgeCur()].kept.has(y*LODGE_W+x);}
function lodgeTiles(id,c,r,f){const t=pieceFoot(LODGE_ITEMS[id],f).t, out=[]; for(const [x,y] of t)out.push([c+x,r+y]); return out;}
/* ---- Expansion 4, step 2: turning a piece. f is where it faces: 0 S (toward you), 1 SW, 2 W, 3 NW, 4 N, 5 NE, 6 E, 7 SE; ⟳
   turns it one step clockwise, and a piece saved before turning faces 0. Its faces says how many facings it is drawn in: 1 (round:
   every facing looks the same), 2 (front and side: its back is its front), 4 (front, side and back), 8 (every one drawn). The east
   side is the west side mirrored unless it is drawn itself, and a diagonal not drawn shows the straight facing beside it that is
   nearer the front. A piece kept to the tiles (snap) turns a quarter at a time ---- */
const FACE_WORD=['south','south-west','west','north-west','north','north-east','east','south-east'];
/* FACE_SRC[faces][f]: [the drawn facing that shows f, mirrored] */
const FACE_SRC={};
for(const n of [1,2,4,8]){const has=g=>n===8||g===0||(n>1&&g===2)||(n>3&&g===4), T=[];
  for(let f=0;f<8;f++){let g=f, m=false;
    if(f&1&&n<8)g=f<4?f-1:(f+1)&7;
    if(!has(g)){if(has((8-g)&7)){g=(8-g)&7; m=true;} else g=(g+4)&7;}
    T.push([n===1?0:g,m]);}
  FACE_SRC[n]=T;}
function faceSrc(I,f){return FACE_SRC[I.faces>=8?8:I.faces>=4?4:I.faces>=2?2:1][f&7];}
/* a saved facing, or 0; a piece kept to the tiles only faces straight */
function faceFix(f,I){f=Number.isInteger(f)&&f>=0&&f<8?f:0; return I&&I.snap?f&6:f;}
/* the tiles a piece covers facing f, from its footprint's top-left ({w, h, t: [[x, y]…], full}): its w by h, a quarter turned
   (h by w) when its side shows, or on a drawn diagonal its own mask (diag: the tiles it covers facing SW, turned a quarter
   for each diagonal after). Worked out once per piece and facing */
const FOOT=new Map();
function pieceFoot(I,f){
  let A=FOOT.get(I); if(!A)FOOT.set(I,A=[]);
  f=(f|0)&7; if(A[f])return A[f];
  const s=faceSrc(I,f)[0];
  let t=[];
  if(s&1&&I.diag){t=I.diag.map(p=>p.slice());
    for(let q=1;q<s;q+=2){const H=Math.max(...t.map(p=>p[1]))+1; t=t.map(([x,y])=>[H-1-y,x]);}}
  else{const side=s===2||s===6, W=side?I.h||1:I.w||1, H=side?I.w||1:I.h||1; for(let y=0;y<H;y++)for(let x=0;x<W;x++)t.push([x,y]);}
  const w=Math.max(...t.map(p=>p[0]))+1, h=Math.max(...t.map(p=>p[1]))+1;
  return A[f]={w,h,t,full:t.length===w*h};
}
/* with these solid pieces standing, can the door and the shelf still be walked to from the door? Its own walk, so it runs on a
   saved Lodge before anyone is inside */
function lodgeKeepOK(pieces,m){
  m=m||lodgeCur(); const RM=LODGE_ROOMS[m];
  const W=LODGE_W, H=LODGE_H, blocked=new Set(), DX=[1,-1,0,0,1,1,-1,-1], DY=[0,0,1,-1,1,-1,1,-1];
  for(const d of pieces)for(const [x,y] of lodgeTiles(d.id,d.c,d.r,d.f))blocked.add(y*W+x);
  const solid=(x,y)=>LODGE_SOLID.indexOf(lodgeCh(x,y,m))>=0||blocked.has(y*W+x);
  const seen=new Uint8Array(W*H), q=[], s=Math.floor(RM.in.y)*W+Math.floor(RM.in.x);
  if(blocked.has(s))return false;
  seen[s]=1; q.push(s);
  for(let h=0;h<q.length;h++){const i=q[h], x=i%W, y=(i/W)|0;
    for(let k=0;k<8;k++){const dx=DX[k], dy=DY[k], nx=x+dx, ny=y+dy;
      if(solid(nx,ny)||(dx&&dy&&(solid(x+dx,y)||solid(x,y+dy))))continue;
      const j=ny*W+nx; if(!seen[j]){seen[j]=1; q.push(j);}}}
  return RM.keep.every(([x,y])=>seen[y*W+x])&&pieces.every(d=>!LODGE_ITEMS[d.id].one||lodgeRingSeen(lodgeTiles(d.id,d.c,d.r,d.f),(x,y)=>seen[y*W+x]));
}
/* can someone reach the tiles around a piece (a tile beside its footprint, diagonals too, that seen() says is walkable): a piece
   of one of a kind (the Grimoire, the Ledger) has to be readable wherever it stands */
function lodgeRingSeen(tiles,seen){
  const mine=new Set(tiles.map(([x,y])=>y*LODGE_W+x));
  for(const [x,y] of tiles)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=LODGE_W||ny>=LODGE_H||mine.has(ny*LODGE_W+nx))continue; if(seen(nx,ny))return true;}
  return false;
}
/* the Lodge as kept: the main room in ll-town.lodge itself, as it always was (an old save is the main room alone), and since
   Expansion 4, step 3, the Cellar and the Attic in lodge.rooms. A piece that no longer fits (a broken save, or one standing where
   the ladder's foot and the hatch now are) comes up and pays back into res, as the square's do */
function lodgeFix(l,res){
  l=l&&typeof l==='object'?l:{};
  const o=lodgeRoomFix(l,'main',res,l.built===true), rs=l.rooms&&typeof l.rooms==='object'?l.rooms:{};
  o.rooms={};
  for(const m of LODGE_ROOM_KEYS){const r=rs[m]&&typeof rs[m]==='object'?rs[m]:{}; o.rooms[m]=lodgeRoomFix(r,m,res,o.built&&r.built===true);}
  return o;
}
function lodgeRoomFix(l,m,res,built){
  const RM=LODGE_ROOMS[m], kind=(id,k)=>LODGE_ITEMS[id]&&LODGE_ITEMS[id].k===k;
  const o={built,floor:kind(l.floor,'floor')?l.floor:RM.floor,wall:kind(l.wall,'wall')?l.wall:RM.wall,furn:[]};
  const pay=c=>{if(res)for(const k in c)res[k]+=c[k];}, used=new Set(), usedRug=new Set();
  for(const d of built&&Array.isArray(l.furn)?l.furn:[]){
    if(!d||!lodgePiece(LODGE_ITEMS[d.id]))continue;
    const I=LODGE_ITEMS[d.id], c=d.c|0, r=I.mount?0:d.r|0, f=faceFix(d.f,I), tiles=lodgeTiles(d.id,c,r,f);
    /* a small thing stands on a piece (its host's on list); one found loose comes up */
    if(I.small){pay(lodgeCostOf(d)); continue;}
    /* a mount hangs where the wall takes it (Expansion 4, step 4); anything else on floor that is free */
    const X=Number.isInteger(d.x)&&Math.round(d.x/16)===c?d.x:c*16, taken=I.flat?usedRug:used;
    if(I.mount?lodgeMountWhy(d.id,c,X,m)||tiles.some(([x,y])=>used.has(y*LODGE_W+x))
      :!tiles.every(([x,y])=>lodgeCh(x,y,m)==='.'&&(I.flat||!lodgeKept(x,y,m))&&!taken.has(y*LODGE_W+x))){pay(lodgeCostOf(d)); continue;}
    for(const [x,y] of tiles)taken.add(y*LODGE_W+x);
    const e=freeFix({id:d.id,c,r,f,x:d.x,y:I.mount?0:d.y},I,o.furn,(x,y)=>I.mount?lodgeCh(x,y,m)==='#':lodgeTouchOK(x,y,m));
    if(I.mount&&e.x!=null&&lodgeMountWhy(d.id,c,e.x,m)){delete e.x; delete e.y;}
    const dye=dyeFix(d.dye,I); if(dye)e.dye=dye;
    if(d.free===true)e.free=true;
    /* put out (Expansion 4, step 5): only something that burns */
    if(d.out===true&&I.light)e.out=true;
    /* what stands on it: only small things, one to a slot of its top; the rest come up and pay back */
    if(Array.isArray(d.on)){const seen=new Set(), on=[];
      for(const q of d.on){const J=q&&LODGE_ITEMS[q.id];
        if(!J)continue;
        if(!J.small||!I.top||!Number.isInteger(q.s)||q.s<0||q.s>=I.top||seen.has(q.s)){pay(lodgeCostOf(q)); continue;}
        seen.add(q.s); const e2={id:q.id,s:q.s}, dd=dyeFix(q.dye,J); if(dd)e2.dye=dd; if(q.out===true&&J.light)e2.out=true; on.push(e2);}
      if(on.length)e.on=on;}
    o.furn.push(e);
  }
  /* oldest first, every solid piece that still leaves the door, the shelf and the ways between the rooms in reach stays */
  const solid=o.furn.filter(d=>!LODGE_ITEMS[d.id].flat&&!LODGE_ITEMS[d.id].mount);
  if(solid.length&&!lodgeKeepOK(solid,m)){const keep=[];
    for(const d of solid.slice().sort((a,b)=>!!LODGE_ITEMS[b.id].one-!!LODGE_ITEMS[a.id].one)){if(lodgeKeepOK(keep.concat([d]),m))keep.push(d); else pay(lodgeCostOf(d));}
    o.furn=o.furn.filter(d=>LODGE_ITEMS[d.id].flat||LODGE_ITEMS[d.id].mount||keep.indexOf(d)>=0);}
  for(const k in l)if(!(k in o)&&k!=='rooms'&&k!=='sconces'&&k!=='own')o[k]=l[k];
  /* the sconces a room is built with are pieces (free ones): a Lodge from before keeps the ones it had, lit as they were. Once
     seeded, a sconce taken away stays gone */
  if(built){if(l.own===true)o.own=true; else lodgeSeed(o,m,Array.isArray(l.sconces)?l.sconces:[]);}
  return o;
}
/* why a mount can't hang with its left edge at X (art pixels) in room m: '' if it can. The wall's face runs from the left wall's
   edge to the right one's, and each room names what is already on it (hang: from, to, what) */
function lodgeMountWhy(id,c,X,m){
  const I=LODGE_ITEMS[id], R=LODGE_ROOMS[m||lodgeCur()], W=(I.w||1)*16;
  if(X<16||X+W>144)return 'The wall ends there.';
  for(const [a,b,w] of R.hang)if(X<b&&a<X+W)return 'The '+w+' is in the way.';
  for(const [tx,ty] of footTiles(footRects(X,0,{w:I.w||1,h:2,full:true,t:[]})))if(lodgeCh(tx,ty,m)!=='#')return 'There is no wall there.';
  return '';
}
function lodgeBuilt(T){T=T||townData(); return !!(T.lodge&&T.lodge.built);}
function townRescued(k,T){T=T||townData(); return Array.isArray(T.rescued)&&T.rescued.includes(k);}
/* a relic the Toothmonger will hold: any that is not cursed */
function pawnOK(k){return typeof k==='string'&&!!RELICS[k]&&!RELICS[k].curse;}
/* can this gift be carried: its workshop restored, or (step 7) its soul home, and for the Pawned Relic, a relic named */
function townGiftOpen(g,T){
  const G=TOWN_GIFTS[g]; if(!G)return false; T=T||townData();
  if(G.soul)return townRescued(G.soul,T)&&(g!=='pawn'||pawnOK(T.pawn));
  if(G.shrine)return townShrineBuilt(G.shrine,T);
  return !!buildingsFix(T.buildings)[G.workshop];
}
