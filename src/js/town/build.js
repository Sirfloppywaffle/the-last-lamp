/* ---- build mode (step 4) ---- */
function townCostText(cost){return HAUL_KEYS.filter(k=>cost[k]).map(k=>cost[k]+' '+(k==='curios'&&cost[k]===1?'curio':k)).join(', ');}
function townShort(cost,res){return HAUL_KEYS.filter(k=>(cost[k]|0)>(res[k]|0)).map(k=>(cost[k]-(res[k]|0))+' more '+k).join(' and ');}
/* a two-tile-high piece stands with its foot on the tile you tap */
function townAnchor(id,tx,ty,f){return {c:tx,r:ty-(pieceFoot(TOWN_DECOS[id],f).h-1)};}
/* '' if the piece can stand there, or why not, in the game's voice. Free placement (Expansion 4, step 1) gives x, y, the
   footprint's top-left in art pixels: the piece stands on the tiles it covers most of, and may hang over open ground beside them,
   never over the deck, a building or another piece. townFits() is where alone; townCanPlace() adds the grave and the cost. f: the
   way it faces (Expansion 4, step 2), which turns its footprint */
function townFits(id,c,r,x,y,f){
  const D=TOWN_DECOS[id], free=x!=null&&y!=null&&!D.snap, sx=Math.floor(TOWN_SPAWN.x), sy=Math.floor(TOWN_SPAWN.y);
  if(free){c=Math.round(x/16); r=Math.round(y/16);}
  const tiles=decoTiles(id,c,r,f), RS=footRects(free?x:c*16,free?y:r*16,pieceFoot(D,f));
  for(const [x,y] of free?footTiles(RS):tiles){
    const ch=townCh(x,y);
    if(ch==='=')return 'Not on the deck: it is the way down.';
    /* map expansion, M2: a plot's ground takes a piece only once its gate is open and what grew there is cleared */
    if(ch==='x'||ch==='G')return 'That ground is shut behind its gate.';
    if(ch==='X')return 'Clear it first: tap it with nothing chosen.';
    if(ch==='g')return 'Not in the gateway: keep it clear.';
    if(ch==='d')return 'Not on the dock.';
    if(townUnderFrame(x,y)&&(ch==='.'||ch===','))return 'Nothing would show under the Head-frame.';
    if(!townTouchOK(x,y))return 'There is no open ground there.';
  }
  for(const [x,y] of tiles){
    if(!D.path&&x===sx&&y===sy)return 'Keep this ground clear: you climb out here.';
    if(townKept(x,y))return 'A Keeper’s place. Keep it clear.';
    if(!D.path&&townKeeperOn(x,y))return 'Someone stands there.';
    if(!townBuildable(x,y,!D.path))return 'There is no open ground there.';
    if(townDecoAt(x,y,!!D.path))return 'Something stands there already.';
  }
  if(townData().decos.some(d=>d!==BLD_SKIP&&!!TOWN_DECOS[d.id].path===!!D.path&&rectsHit(RS,pieceRects(d,TOWN_DECOS[d.id]))))return 'Something stands there already.';
  /* a Keeper's hut (step 7): its door is a place kept like a station: open ground, walkable, and nothing else may stand on one */
  const doors=townHutDoors();
  for(const [x,y] of free?footTiles(RS):tiles)if(doors.some(q=>q[0]===x&&q[1]===y))return 'A Keeper’s door. Keep it clear.';
  let door=null;
  if(D.hut){
    const K=KITS[D.hut], nm=K.who||K.n, dx=c+1, dy=r+D.h;
    if(townData().decos.some(e=>e!==BLD_SKIP&&TOWN_DECOS[e.id].hut===D.hut))return nm+' has a hut already.';
    if(!townTouchOK(dx,dy)||!townBuildable(dx,dy,false)||townDecoAt(dx,dy,false))return 'The door needs open ground before it.';
    door=[dx,dy];}
  /* something solid may not stand on you, or shut you or the square away from the Head-frame */
  if(!D.path){
    for(const [x,y] of tiles)TOWN_BLOCK.add(y*TOWN_W+x);
    const P=TWN.p, onYou=!townFree(P.x,P.y);
    const ex=door?[door]:null, cut=!onYou&&(!townReaches(sx,sy,ex)||!townReaches(clamp(Math.floor(P.x),0,TOWN_W-1),clamp(Math.floor(P.y),0,TOWN_H-1),ex));
    for(const [x,y] of tiles)TOWN_BLOCK.delete(y*TOWN_W+x);
    if(onYou)return 'You are standing there.';
    if(cut)return 'That would wall off the Head-frame.';
  }
  return '';
}
function townCanPlace(id,c,r,x,y){
  const D=TOWN_DECOS[id], T=townData(), lk=townLockWhy(id,T); if(lk)return lk;
  const why=townFits(id,c,r,x,y); if(why)return why;
  if(D.grave&&!gravesWaiting(T).length)return 'No grave waits for a stone yet.';
  const short=townShort(D.cost,T.res); if(short)return 'You need '+short+'.';
  return '';
}
function townPlace(id,c,r,x,y){
  const why=townCanPlace(id,c,r,x,y); if(why)return why;
  const T=townData(), D=TOWN_DECOS[id], d=bldAt({id,c,r},D,x,y);
  if(D.grave)d.g=gravesWaiting(T)[0].n;
  for(const k in D.cost)T.res[k]-=D.cost[k];
  T.decos.push(d); bldDid({a:'place',d,cost:D.cost}); townSave(); townDecoSync(); townHud(); townTrayUI(); townPuffAt(d,D);
  /* a walk that now runs into it is given up */
  if(!D.path&&TWN.path&&TWN.path.some(p=>townSolid(Math.floor(p.x),Math.floor(p.y)))){TWN.path=null; TWN.goal=null;}
  return '';
}
/* a piece taken straight up, and all it cost comes back (what Salvage does to a stored piece) */
function townTakeUp(d){
  if(!d)return false;
  const T=townData(), D=TOWN_DECOS[d.id], i=T.decos.indexOf(d); if(i<0)return false;
  T.decos.splice(i,1); for(const k in D.cost)T.res[k]+=D.cost[k];
  townSave(); townDecoSync(); townHud(); townTrayUI();
  townSay('You take up the '+D.n+': '+townCostText(D.cost)+' back.');
  return true;
}
function townBuildTap(tx,ty){bldTap(tx,ty);}
/* where the thumb is, while it is down: the footprint, green or red. Worked out once per tile (or, placing freely, per art
   pixel the thumb crosses), never per frame */
function townGhostAt(tx,ty,wx,wy){
  if(TWN.lift)return;
  /* a small thing is set on a surface (its slot is found when it is set down): no footprint to show */
  if(TWN.inside&&TWN.pick&&LODGE_ITEMS[TWN.pick]&&LODGE_ITEMS[TWN.pick].small){TWN.ghost=null; return;}
  /* over a piece already built, the thumb would lift it: that piece's footprint, in gold. Inside the Lodge, its furniture */
  const d=TWN.build?bldPieceAt(tx,ty,wx,wy):null;
  if(!TWN.build||(!TWN.pick&&!d)){TWN.ghost=null; return;}
  const id=d?d.id:TWN.pick, R=d&&pieceRect(d,bldTab()[id]), a=d?{c:d.c,r:d.r,x:R.x,y:R.y,f:d.f|0}:bldAnchor(id,tx,ty,wx,wy,bldPickFace(id)), g=TWN.ghost;
  if(g&&g.id===id&&g.x===a.x&&g.y===a.y&&g.f===a.f&&g.t<0&&g.up===!!d)return;
  TWN.ghost={id,c:a.c,r:a.r,x:a.x,y:a.y,f:a.f,why:d?'':bldWhyNew(id,a),t:-1,up:!!d};
}
function townSay(t){const el=$('#townTmsg'); if(el)el.textContent=t;}
function townPickLine(id){
  if(!id)return 'Choose a piece, or tap one you built to lift it.';
  const D=TOWN_DECOS[id], n=D.grave?gravesWaiting().length:0;
  return D.n+' · '+townCostText(D.cost)+(D.grave?' · '+(n?n+(n===1?' grave waits':' graves wait'):'no grave waits'):'');
}
/* the tray: one chip per piece, its picture painted by the same painters, at a whole number of device pixels an art pixel */
function townIcon(id){
  const [cv,c]=tCanvas(16,20), A=townArt(), K=A.cache;
  if(TOWN_DECOS[id].path)c.drawImage(townPathTile(id,false),0,4);
  else if(TOWN_DECOS[id].art){const a=townPieceArt(id).cv, k=Math.min(1,16/a.width,20/a.height), w=Math.max(1,Math.round(a.width*k)), h=Math.max(1,Math.round(a.height*k)); c.drawImage(a,0,0,a.width,a.height,(16-w)>>1,20-h,w,h);}
  else if(id==='lamp'){c.drawImage(townLampPost(),0,0); c.drawImage(townLampGlass()[0],5,4);}
  /* the brazier (art pass A3a) is taller than a chip: its flame and its basket, the post below cut off (CodeRabbit on #149) */
  else if(id==='brazier'){c.drawImage(K.brz,0,BRZ_Y-BRZ_FLAME); c.drawImage(K.fl[0],0,0);}
  /* the railing and the headstone (art pass A3a) are taller than a chip: drawn 1:1 from their first drawn row, so the railing's
     ball and the stone's top show and only their foot is cut (CodeRabbit on #149) */
  else if(id==='fence'){const f=townFence(-9,-9); c.drawImage(f,0,-townTopRow(f));}
  else if(id==='tree'){const t=townTree(5,5); c.drawImage(t,0,0,32,t.height,0,20-(t.height>>1),16,t.height>>1);}
  else if(id==='stone'){const g=townGrave(1,1); c.drawImage(g,0,Math.max(20-g.height,-townTopRow(g)));}
  return cv.toDataURL();
}
/* the first row of a canvas with anything drawn on it (for a chip's crop; painted once, never per frame) */
function townTopRow(cv){const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++)if(d[(y*cv.width+x)*4+3])return y; return 0;}
/* chip pictures, painted once each */
const BLD_ICON={};
function bldIcon(scene,id){const k=scene+id; return BLD_ICON[k]||(BLD_ICON[k]=scene==='lodge'?lodgeIcon(id):townIcon(id));}
/* the set on show in the Lodge's tray, and a padlock for a set not yet bought (painted once) */
function lodgeSetCur(){return LODGE_SETS[TWN.set]?TWN.set:'rooms';}
let BLD_LOCK=null;
function bldLockIcon(){
  if(BLD_LOCK)return BLD_LOCK;
  const [cv,c]=tCanvas(7,9); tRows(c,['..444..','.4...4.','.4...4.','4444444','4aaaaa4','4aa0aa4','4aa0aa4','4aaaaa4','4444444'],0,0,{4:'#7a8a74',a:'#4f3829',0:'#07090c'});
  return (BLD_LOCK=cv.toDataURL());
}
function townTrayBuild(){
  /* the square's pieces, or inside the Lodge (step 9) its floors, walls and furniture: the tray is rebuilt when the place changes.
     The Storage tab (Expansion 4, step 1) is rebuilt whenever it is asked for: what waits there changes as you build */
  const row=$('#townTrow'), scene=TWN.inside?'lodge':'town', store=TWN.tab==='store', paint=TWN.tab==='paint'&&!TWN.inside, set=lodgeSetCur(), key=scene+(store?'|store':paint?'|paint'+townPaintList().map(B=>B.art).join(','):TWN.inside?'|'+set:'|'+townGroupCur()+townGroupIds(townGroupCur()).map(id=>townLockWhy(id)?1:0).join(''));
  if(!store&&row.childElementCount&&row.dataset.scene===key)return;
  row.textContent=''; row.dataset.scene=key;
  const dpr=Math.min(3,window.devicePixelRatio||1), s=Math.max(1,Math.round(2*dpr))/dpr;
  if(store){
    const sv=document.createElement('button'); sv.type='button'; sv.id='townSalvage'; sv.className='town-chip town-salv';
    sv.setAttribute('aria-label','Salvage the chosen piece for all it cost'); sv.innerHTML='<span>Salvage</span>'; row.appendChild(sv);
    const n={}; for(const e of bldStored())n[e.id]=(n[e.id]|0)+1;
    for(const id in n){const I=bldTab()[id];
      const b=document.createElement('button'); b.type='button'; b.className='town-chip town-stored'; b.dataset.stored=id; b.setAttribute('aria-label',I.n+', '+n[id]+' stored');
      const im=document.createElement('img'); im.alt=''; im.src=bldIcon(scene,id); im.style.width=(16*s)+'px'; im.style.height=(20*s)+'px';
      const t=document.createElement('span'); t.textContent=I.s; const c=document.createElement('b'); c.textContent='×'+n[id];
      b.append(im,t,c); row.appendChild(b);}
  }
  else if(paint){
    /* Expansion 4, step 7: a chip for each building that stands: tap it for its next colourway (the icon and the colourway's name
       are set in townTrayUI) */
    for(const B of townPaintList()){
      const b=document.createElement('button'); b.type='button'; b.className='town-chip'; b.dataset.paint=B.art; b.setAttribute('aria-label',B.n+': repaint');
      const im=document.createElement('img'); im.alt=''; im.style.width=(16*s)+'px'; im.style.height=(20*s)+'px';
      const t=document.createElement('span'); t.textContent=B.s; const c=document.createElement('b');
      b.append(im,t,c); row.appendChild(b);}
  }
  else if(TWN.inside){
    /* Expansion 4, step 4: the first chip is the set on show (tap it for the next); then that set's pieces, the ones of a set not
       yet bought shown shut, with a padlock */
    const S=LODGE_SETS[set], open=lodgeSetOpen(set), sb=document.createElement('button'); sb.type='button'; sb.className='town-chip town-setchip'+(open?'':' locked'); sb.id='townSet'; sb.dataset.lodgeset=set;
    sb.setAttribute('aria-label','Set: '+S.n+(open?'':', locked')+'. Tap for the next set');
    const sim=document.createElement('img'); sim.alt=''; sim.src=bldIcon('lodge',S.rep); sim.style.width=(16*s)+'px'; sim.style.height=(20*s)+'px';
    const st=document.createElement('span'); st.textContent=S.s; const sn=document.createElement('b'); sn.textContent=(LODGE_SET_KEYS.indexOf(set)+1)+'/'+LODGE_SET_KEYS.length;
    sb.append(sim,st,sn); row.appendChild(sb);
    for(const id in LODGE_ITEMS){
      const I=LODGE_ITEMS[id]; if(I.set!==set||I.one)continue;
      /* a trophy not yet earned (Expansion 4, step 5) shows shut like a set not bought */
      const shut=!!lodgeLockWhy(id), b=document.createElement('button'); b.type='button'; b.className='town-chip'+(shut?' locked':''); b.dataset.lodge=id;
      b.setAttribute('aria-label',I.n+(!shut?'':open?', locked: not yet earned':', locked: ask the Peddler'));
      const im=document.createElement('img'); im.alt=''; im.src=bldIcon('lodge',id); im.style.width=(16*s)+'px'; im.style.height=(20*s)+'px';
      const t=document.createElement('span'); t.textContent=I.s;
      b.append(im,t);
      if(shut){const lk=document.createElement('img'); lk.alt=''; lk.className='town-lock'; lk.src=bldLockIcon(); lk.style.width=(7*s)+'px'; lk.style.height=(9*s)+'px'; b.appendChild(lk);}
      row.appendChild(b);
    }
  }
  else{
    /* Expansion 4, step 7: the first chip is the group on show (tap it for the next); then that group's pieces, a variant whose pack
       is not bought or a hut whose Keeper is not freed shown shut, with a padlock */
    const g=townGroupCur(), G=TOWN_GROUPS[g], gb=document.createElement('button'); gb.type='button'; gb.className='town-chip town-setchip'; gb.id='townGrp'; gb.dataset.townset=g;
    gb.setAttribute('aria-label','Pieces: '+G.n+'. Tap for the next group');
    const gi=document.createElement('img'); gi.alt=''; gi.src=bldIcon('town',G.rep); gi.style.width=(16*s)+'px'; gi.style.height=(20*s)+'px';
    const gs=document.createElement('span'); gs.textContent=G.s; const gn=document.createElement('b'); gn.textContent=(TOWN_GROUP_KEYS.indexOf(g)+1)+'/'+TOWN_GROUP_KEYS.length;
    gb.append(gi,gs,gn); row.appendChild(gb);
    for(const id of townGroupIds(g)){
      const shut=!!townLockWhy(id), b=document.createElement('button'); b.type='button'; b.className='town-chip'+(shut?' locked':''); b.dataset.deco=id; b.setAttribute('aria-label',TOWN_DECOS[id].n+(shut?', '+townLockWhy(id).toLowerCase():''));
      const im=document.createElement('img'); im.alt=''; im.src=bldIcon('town',id); im.style.width=(16*s)+'px'; im.style.height=(20*s)+'px';
      const t=document.createElement('span'); t.textContent=TOWN_DECOS[id].s;
      b.append(im,t);
      if(shut){const lk=document.createElement('img'); lk.alt=''; lk.className='town-lock'; lk.src=bldLockIcon(); lk.style.width=(7*s)+'px'; lk.style.height=(9*s)+'px'; b.appendChild(lk);}
      row.appendChild(b);
    }
  }
  const b=document.createElement('button'); b.type='button'; b.id='townMaterials'; b.className='town-chip'; b.hidden=!devOn;
  b.setAttribute('aria-label','Dev: add 100 timber, iron, tallow and curios');
  b.innerHTML='<span>Dev</span><b>+100</b><span>each</span>'; row.prepend(b);
  /* developer mode: the dark off, to see what is being built (the pause menu's Darkness switch, but for the town) */
  const dk=document.createElement('button'); dk.type='button'; dk.id='townLight'; dk.className='town-chip'; dk.hidden=!devOn;
  dk.setAttribute('aria-label','Dev: turn the darkness off or on'); dk.setAttribute('aria-pressed',window.devNoDark?'true':'false');
  dk.innerHTML='<span>Dev</span><b>Dark</b><span>'+(window.devNoDark?'off':'on')+'</span>'; b.after(dk);
}
function townTrayUI(){
  const T=townData();
  if(TWN.build){
    /* a stored piece chosen and then used up, or the other scene's, is chosen no longer */
    if(TWN.tab==='store'&&TWN.pick&&!bldStored(TWN.pick,T).length)TWN.pick=null;
    townTrayBuild();
    const L=TWN.lift, U=TWN.undo||[];
    $('#townTools').hidden=!!L; $('#townLiftBar').hidden=!L; $('#townTrow').classList.toggle('held',!!L);
    /* Dye is the Lodge's (the square's pieces have one colour); a small thing does not turn */
    const dyed=L&&TWN.inside&&LODGE_ITEMS[L.id]&&LODGE_ITEMS[L.id].dyes&&LODGE_ITEMS[L.id].dyes.length;
    $('#townDye').hidden=!TWN.inside; $('#townDye').disabled=!dyed; $('#townTurn').disabled=!!(L&&L.item);
    $('#townStoreN').textContent=bldStored(null,T).length;
    $('#townTools [data-tab="paint"]').hidden=TWN.inside;
    for(const b of $('#townTrow').querySelectorAll('[data-paint]')){const k=townPaintOf(b.dataset.paint,T); b.querySelector('img').src=townPaintIcon(b.dataset.paint,k); b.querySelector('b').textContent=k?TOWN_PAINTS[k].n:'Own'; b.classList.toggle('on',!!k); b.classList.toggle('poor',!k&&!!townShort(PAINT_COST,T.res));}
    for(const b of $('#townTools').querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===(TWN.tab||'pieces')?'true':'false');
    for(const b of $('#townTools').querySelectorAll('[data-snap]'))b.setAttribute('aria-pressed',(b.dataset.snap==='free')===(T.free===true)?'true':'false');
    $('#townUndo').disabled=!U.length||U[U.length-1].s!==bldScene();
    $('#townScrap').disabled=!!(L&&TWN.inside&&LODGE_ITEMS[L.id]&&LODGE_ITEMS[L.id].one);
    for(const b of $('#townTrow').querySelectorAll('[data-stored]')){const on=TWN.tab==='store'&&TWN.pick===b.dataset.stored; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');}
    const sv=$('#townSalvage'); if(sv)sv.classList.toggle('poor',!(TWN.tab==='store'&&TWN.pick));
  }
  const grant=$('#townMaterials'); if(grant)grant.hidden=!devOn;
  const dkb=$('#townLight'); if(dkb)dkb.hidden=!devOn;
  for(const b of $('#townTrow').querySelectorAll('[data-deco]')){const id=b.dataset.deco, D=TOWN_DECOS[id];
    b.classList.toggle('on',TWN.pick===id); b.setAttribute('aria-pressed',TWN.pick===id?'true':'false');
    b.classList.toggle('poor',!!(townShort(D.cost,T.res)||(D.grave&&!gravesWaiting(T).length)));}
  /* the Lodge's chips: the floor and the wall laid now are marked, as is the piece chosen */
  for(const b of $('#townTrow').querySelectorAll('[data-lodge]')){const id=b.dataset.lodge, I=LODGE_ITEMS[id], L=lodgeRoom(T), on=lodgePiece(I)?TWN.pick===id:L[I.k]===id;
    b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
    b.classList.toggle('poor',!on&&!!lodgeShort(id,T));}
}
/* Build: the tray takes the bottom of the screen (the Head-frame's button is hidden while it shows), the HUD's button reads
   Done. Nothing else moves */
function townBuildSet(on){
  on=!!on&&TWN.on;
  /* a piece still lifted goes back where it stood; Undo forgets this session */
  if(TWN.lift)bldCancel();
  TWN.build=on; TWN.pick=null; TWN.ghost=null; TWN.undo=[]; TWN.tab='pieces'; TWN.bldTip=false;
  const b=$('#townBuild'); b.textContent=on?'Done':'Build'; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
  if(on){townTrayBuild(); townTrayUI(); townSay(TWN.inside?lodgePickLine(null):townPickLine(null));}
  $('#townTray').hidden=!on;
  TWN.near=undefined; $('#townAct').hidden=true;
  townShowTip();
}
