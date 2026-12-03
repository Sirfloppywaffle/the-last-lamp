/* ---- lore chalk ---- */
/* ll-town.chalk: {kit: {x, y, read}}, where each Keeper's note lies (once left, it stays) and whether you have read it */
function chalkFix(c){c=c&&typeof c==='object'?c:{}; const o={};
  for(const k in TOWN_STAND){const q=c[k]; if(q&&Number.isInteger(q.x)&&Number.isInteger(q.y)&&q.x>=0&&q.y>=0&&q.x<TOWN_W&&q.y<TOWN_H)o[k]={x:q.x,y:q.y,read:q.read===true};}
  return o;}
/* a Keeper's post: their hut's door if it stands, else their footing */
function keeperPost(k,T){return townHutDoorOf(k,T)||TOWN_STAND[k].st;}
/* where the note goes: open ground a tile or two from the post, nearest first (below, then beside, then above), never on a kept place,
   a door, the stairs or under a piece; null if none */
function chalkSpot(px,py,C,T){
  const doors=townHutDoors(T), used=new Set(Object.values(C).map(q=>q.y*TOWN_W+q.x));
  for(let r=1;r<=2;r++)for(const [dx,dy] of [[0,r],[-r,r],[r,r],[-r,0],[r,0],[-r,-r],[r,-r],[0,-r],[-1,r],[1,r]]){
    const x=px+dx, y=py+dy;
    if(x<1||y<1||x>=TOWN_W-1||y>=TOWN_H-1||townSolidOut(x,y)||'/=dgGxX'.indexOf(townCh(x,y))>=0||townKept(x,y)||townDecoAt(x,y,false)||used.has(y*TOWN_W+x)||doors.some(q=>q[0]===x&&q[1]===y))continue;
    return [x,y];}
  return null;
}
/* run from townKeepers(): a freed Keeper (not the one you carry) with no note yet and one of their square favourites within CHALK_R
   tiles of their post leaves it, once. Developer mode leaves it in its own copy (townSave() writes nothing there) */
function chalkCheck(T){
  const C=T.chalk&&typeof T.chalk==='object'?T.chalk:(T.chalk={}), car=carriedKit(); let made=false;
  for(const k in TOWN_STAND){
    if(C[k]||k===car||kitLocked(k))continue;
    const [px,py]=keeperPost(k,T), F=KEEPER_FAV[k].town;
    if(!T.decos.some(d=>d!==BLD_SKIP&&F.includes(d.id)&&decoTiles(d.id,d.c,d.r,d.f).some(([x,y])=>Math.max(Math.abs(x-px),Math.abs(y-py))<=CHALK_R)))continue;
    const s=chalkSpot(px,py,C,T); if(!s)continue;
    C[k]={x:s[0],y:s[1],read:false}; made=true;}
  if(made){townSave(); if(TWN.on)TWN.tipFor='townchalk';}
  chalkArt(T);
  return made;
}
/* the notes as the square draws them (made when a note is left or read, never per frame): each centred on its tile */
let CHALK_CV=null;
function chalkArt(T){
  const C=(T||townData()).chalk||{}, out=[];
  const K=CHALK_CV||(CHALK_CV=Object.fromEntries(Object.keys(CHALK_ROWS).map(k=>{const R=CHALK_ROWS[k], [cv,c]=tCanvas(R[0].length,R.length); tRows(c,R,0,0); return [k,cv];})));
  for(const k in C){const q=C[k], cv=K[k]; if(!cv)continue; out.push({k,tx:q.x,ty:q.y,read:!!q.read,cv,x:q.x*16+8-(cv.width>>1),y:q.y*16+8-(cv.height>>1)});}
  TWN.chalk=out;
}
/* the offer at a note, one per Keeper, kept */
const CHALK_ACT={}; for(const k in TOWN_STAND)CHALK_ACT[k]={chalk:k};
function townChalkAt(tx,ty){const L=TWN.chalk; if(!L)return null; for(let i=0;i<L.length;i++)if(L[i].tx===tx&&L[i].ty===ty)return L[i]; return null;}
/* read it: the card, and it is marked read (its faint shine goes) */
function townChalk(k){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const T=townData(), q=T.chalk&&T.chalk[k], N=KEEPER_CHALK[k]; if(!q||!N)return false;
  const K=KITS[k], who=K.who||K.n;
  showModal({title:'Chalk on the stones',body:'<span class="statline">Left by '+who+', '+N.hand+'.</span><br>'+N.lines.map(l=>'“'+l+'”').join('<br>'),
    actions:[{label:'Leave it',primary:true,fn:closeModal}]});
  townCardTop();
  if(!q.read){q.read=true; townSave(); chalkArt(T);}
  return true;
}
/* the kit that carries the lamp: what the Roster last chose (ll-meta). Developer mode may swap it in the square, but only in
   its own copy of the town (rule 24) */
function carriedKit(){const c=devOn&&townData().carry; return c&&KITS[c]?c:meta().lastKit;}

