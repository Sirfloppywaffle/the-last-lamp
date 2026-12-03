/* ---- the Keeper's Lodge (step 9) ---- */
/* at the Lodge's door: go in, or, while it is a ruin, see what restores it */
function townLodgeDoor(){if(lodgeBuilt())lodgeEnter(); else townLodgeCard();}
function townLodgeCard(note){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const T=townData(), built=lodgeBuilt(T), short=townShort(LODGE_COST,haulFix(T.res)), acts=[];
  const body=built?'The roof is whole again and both windows burn. Inside is one room, and it is yours.'
    :'The Keeper’s Lodge, where whoever tended the harbour lamps slept between their rounds. The roof has fallen in over the hearth, and rain stands on the floor.'
      +'<br><span class="statline">Restore it for <b>'+townCostText(LODGE_COST)+'</b>: one room to lay a floor, a wall and furniture in, a shelf that holds the Grimoire, and room for a second Keeper at a chore.'+(short?' <b>You need '+short+'.</b>':'')+'</span>';
  if(built)acts.push({label:'Enter the Lodge',primary:true,fn:()=>{closeModal(); lodgeEnter();}});
  else acts.push({label:'Restore · '+townCostText(LODGE_COST),primary:true,fn:()=>{
    if(!townRestoreLodge()){townLodgeCard('Not enough in the haul.'); return;}
    AUDIO.place&&AUDIO.place(); townLodgeCard('The Lodge stands again.');}});
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:'The Keeper’s Lodge'+(built?'':' (Ruin)'),body,note:note||'',actions:acts});
  townCardTop();
}
function townRestoreLodge(){
  const T=townData(); T.res=haulFix(T.res);
  if(lodgeBuilt(T)||!townCanAfford(LODGE_COST,T.res))return false;
  for(const k of HAUL_KEYS)if(LODGE_COST[k])T.res[k]-=LODGE_COST[k];
  T.lodge.built=true; lodgeSeed(T.lodge,'main'); grimoireEnsure(T); ledgerEnsure(T); townSave(); townArt(); townHud(); townShowTip();
  return true;
}
/* step through the door: the room takes the square's place in the same renderer, you stand just inside the door */
function lodgeEnter(){
  if(!TWN.on||!lodgeBuilt())return false;
  if(TWN.build)townBuildSet(false);
  TWN.inside=true; TWN.room='main'; lodgeSync(); lodgeArt(); townPuffClear();
  TWN.p.x=LODGE_IN.x; TWN.p.y=LODGE_IN.y; TWN.p.face='u'; TWN.p.moving=false;
  TWN.path=null; TWN.goal=null; TWN.ptr=null; TWN.mark=0; TWN.ghost=null; TWN.cx=null; TWN.lcx=null; TWN.lcy=null; TWN.tipFor=null;
  townKeepers(); $('#townAct').hidden=true;
  townShowTip();
  return true;
}
/* and out again, on the square before the Lodge's door, facing the square */
function lodgeLeave(){
  if(!TWN.inside)return false;
  if(TWN.build)townBuildSet(false);
  TWN.inside=false; TWN.room='main'; townPuffClear(); TWN.p.x=LODGE_OUT.x; TWN.p.y=LODGE_OUT.y; TWN.p.face='d'; TWN.p.moving=false;
  TWN.path=null; TWN.goal=null; TWN.ptr=null; TWN.mark=0; TWN.ghost=null; TWN.cx=null; TWN.lcx=null; TWN.lcy=null; TWN.tipFor=null;
  townKeepers(); $('#townAct').hidden=true;
  townShowTip();
  return true;
}
/* ---- Expansion 4, step 3: the Lodge's other rooms ---- */
/* a ladder or a hatch: into the room it leads to, or, while that room is shut, what opens it */
function lodgeWay(W){if(!W||W.room!==lodgeCur())return false; if(lodgeRoomBuilt(W.to))return lodgeGo(W.to); lodgeRoomCard(W.to); return false;}
function lodgeWayLabel(W){
  const open=lodgeRoomBuilt(W.to);
  return W.way==='C'?(open?'Down to the cellar':'The hatch'):W.way==='L'?(open?'Up to the attic':'The ladder'):W.way==='U'?'Up to the Lodge':'Down to the Lodge';
}
/* into another room: build mode closes (Undo forgets), and you stand beside the way back, as if just through it */
function lodgeGo(m){
  if(!TWN.on||!TWN.inside||!LODGE_ROOMS[m]||!lodgeRoomBuilt(m))return false;
  const from=lodgeCur(); if(m===from)return false;
  if(TWN.build)townBuildSet(false);
  TWN.room=m; lodgeSync(); lodgeArt(); townPuffClear();
  let at=null; for(const k in LODGE_WAYS){const W=LODGE_WAYS[k]; if(W.room===m&&W.to===from)at=W.at;}
  TWN.p.x=at?at[0]+.5:LODGE_ROOMS[m].in.x; TWN.p.y=at?at[1]+.5:LODGE_ROOMS[m].in.y; TWN.p.face='d'; TWN.p.moving=false;
  TWN.path=null; TWN.goal=null; TWN.ptr=null; TWN.mark=0; TWN.ghost=null; TWN.cx=null; TWN.lcx=null; TWN.lcy=null; TWN.tipFor=null;
  /* only the Keepers come in to a piece of this room stand in it (Expansion 4, step 9) */
  townKeepers(); TWN.near=undefined; $('#townAct').hidden=true;
  AUDIO.place&&AUDIO.place();
  townShowTip();
  return true;
}
/* what a shut room is, and what opens it; once open, the way in */
const LODGE_ROOM_TEXT={
  cellar:['A hatch in the floor, nailed down. Under it the Lodge’s cellar has stood flooded since the harbour went under: brine to the ankle, and the smell of it.',
    'Open it for','a room under the first, standing in brine, with its own floor, wall and furniture.','The hatch stands open. Brine laps at the ladder’s foot below.','Go down','Open'],
  attic:['A ladder up to a hatch in the ceiling, three rungs rotted through. Above it, under the roof, a round window looks out on the rain.',
    'Mend it for','a room under the roof, with its own floor, wall and furniture.','The ladder holds. Up there the rain is louder.','Climb up','Mend']};
function lodgeRoomCard(m,note){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const R=LODGE_ROOMS[m], X=LODGE_ROOM_TEXT[m], T=townData(), built=lodgeRoomBuilt(m,T), short=townShort(R.cost,haulFix(T.res)), acts=[];
  const body=built?X[3]:X[0]+'<br><span class="statline">'+X[1]+' <b>'+townCostText(R.cost)+'</b>: '+X[2]+(short?' <b>You need '+short+'.</b>':'')+'</span>';
  if(built)acts.push({label:X[4],primary:true,fn:()=>{closeModal(); lodgeGo(m);}});
  else acts.push({label:X[5]+' · '+townCostText(R.cost),primary:true,fn:()=>{
    if(!lodgeBuyRoom(m)){lodgeRoomCard(m,'Not enough in the haul.'); return;}
    AUDIO.place&&AUDIO.place(); lodgeRoomCard(m,m==='cellar'?'The nails come up. The hatch opens on the dark, and the brine.':'New rungs, lashed in. The ladder holds.');}});
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:R.n+(built?'':' (Shut)'),body,note:note||'',actions:acts});
  townCardTop();
}
/* buy a room: the whole cost, once, and only with the Lodge standing */
function lodgeBuyRoom(m){
  const T=townData(), R=LODGE_ROOMS[m]; T.res=haulFix(T.res);
  if(!R||!R.cost||!lodgeBuilt(T)||lodgeRoomBuilt(m,T)||!townCanAfford(R.cost,T.res))return false;
  for(const k of HAUL_KEYS)if(R.cost[k])T.res[k]-=R.cost[k];
  lodgeRoom(T,m).built=true; lodgeSeed(lodgeRoom(T,m),m); townSave(); LODGE_STALE=true; TWN.near=undefined; townHud();
  return true;
}
/* the Grimoire shelf: the book itself, opened over the room; closing it leaves you where you stood */
function lodgeShelf(){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  TWN.tipFor='lodgeshelf'; townShowTip();
  openBook('town');
}
