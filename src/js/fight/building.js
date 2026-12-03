/* ---------------- building ---------------- */
function towerAt(c,r){return F.towers.find(t=>t.c===c&&t.r===r);}
function placeProblem(item,c,r){
  if(c<0||r<0||c>=COLS||r>=ROWS)return 'off';
  if(c===F.lampC&&r===F.lampR)return 'lamp';
  if(towerAt(c,r))return 'taken';
  const onPath=F.pathTiles.has(c+','+r);
  /* Rationed: six wards beside the path, no more (what lies on the path, and horrors, are free of it) */
  if(item.kind==='ward'&&rationCounts(item.type)&&rationFull())return 'Rationed: six wards stand already. Sell one to build another.';
  if(item.kind==='ward'&&sealedW(item.type))return 'Sealed: the Trial has locked this ward for the floor.';
  if(item.kind==='ward'&&onceTaken(item.type))return 'One of Each: that ward stands already. Sell it to build another.';
  if(item.kind==='ward'&&item.type==='weir'&&!F.forks.some(f=>f.c===c&&f.r===r))return 'A weir only fits where the stair forks.';
  if(item.kind==='ward'&&WARDS[item.type].path){if(!onPath)return item.type==='salt'?'Salt has to be poured on the path.':item.type==='grasp'?'The Grasping Dead rise from bones on the path.':item.type==='bellwire'?'A Bell Wire is strung across the path.':'Traps are set on the path.';}
  else if(onPath)return 'Nothing can stand on the path.';
  /* the Hallowed Ground: beside the path, only the marked patches take anything, lit or dark */
  const holy=hallowAt(c,r);
  if(F.hallow&&!onPath&&!holy)return 'This ground is not hallowed. Build only on the marked patches.';
  if(item.kind==='ward'&&item.type==='mirror'&&dst(c+.5,r+.5,F.lx,F.ly)>lampBase()&&!mirrorCatch(c+.5,r+.5))
    return F.beams&&F.beams.some(b=>b.bounce&&segDist(c+.5,r+.5,b.x0,b.y0,b.x1,b.y1)<=MIRROR_HIT)?'The light bounces only twice. A mirror here would catch nothing.':'A Signal Mirror has to stand in the lamp’s own light, or in another mirror’s beam, to catch it.';
  if(item.kind==='ward'&&item.type==='grasp'){const b=F.bodies.get(c+','+r); return b&&b.n>=PILE_MAX?'':'The Grasping Dead rise from a full pile: three bodies on one tile of the path.';}
  if(item.kind==='ward'&&item.type==='candle'&&corpseKit())return bodyNear(c,r)?'':'A Corpse Candle burns on the dead. It stands beside the path, next to a body from this floor.';
  if(item.kind==='ward'&&item.type==='bellwire'&&F.towers.filter(t=>t.type==='bellwire').length>=BELLWIRE_MAX)return 'Three Bell Wires at most. Take one down to string another.';
  if(item.kind==='ward'&&item.type==='fork')return holy||forkReach(c+.5,r+.5)?'':'A Tuning Fork has to stand within '+FORK_LAMP+' tiles of the lamp, or '+FORK_REACH+' of a fork the sound already reaches.';
  /* a Bell Wire is strung by ear: it is the one thing that can go in the dark */
  if(item.kind==='ward'&&WARDS[item.type].dark)return '';
  if(holy)return '';
  if(!buildLit(c,r)&&!(item.kind==='ward'&&item.type==='candle'&&signalReach(c+.5,r+.5)))
    return signalKit()&&item.kind==='ward'&&item.type==='candle'?'Too dark, and too far from a lit Signal Candle. Their light leaps 4 tiles, more with the Signal branch.':'Too dark to build there. Bring light first.';
  return '';
}
function spend(o,cost){
  run.ess-=cost; o.invested+=cost;
  if(F.phase==='build')o.fresh+=cost;
}
function tryPlace(c,r){
  const it=sel;
  if(!it)return;
  const prob=placeProblem(it,c,r);
  if(prob==='off')return;
  if(prob==='lamp'){selTower=F.lamp; sel=null; forceUI(); return;}
  if(prob==='taken'){selTower=towerAt(c,r); sel=null; forceUI(); return;}
  if(prob){hint(prob); return;}
  let cost;
  if(it.kind==='ward')cost=wardCost(it.type);
  else{cost=horrorCost(it.type); if(avail(it.type)<=0){hint('No more of those are bound to you.'); return;}}
  if(run.ess<cost){hint('Not enough essence. You need '+cost+'.'); return;}
  const t={kind:it.kind,type:it.type,id:++uid,c,r,x:c+.5,y:r+.5,br:newBranches(it.type),tgt:'first',invested:0,fresh:0,cd:.3,ang:-.7,ring:0,echo:0};
  /* Unpaid Teeth: a free horror is marked, so it never counts toward the tiers that open more */
  if(it.kind==='horror'&&!cost&&freeOpen())t.free=true;
  if(it.kind==='horror'&&it.type==='watcher'&&run.gift==='tether'&&!run.replay&&!F.trial&&run.tetherWatcher&&!F.towers.some(h=>h.townTether))t.townTether=true;
  /* Choir in the Walls: a horror fielded under it is sung, and goes into the walls when it leaves the board (wallsTake) */
  if(it.kind==='horror'&&has('choirwalls'))t.sung=true;
  spend(t,cost);
  if(!run.replay&&run.gift==='dip'&&!(F&&F.trial)&&run.floor===0&&it.kind==='ward'&&it.type==='candle'&&!run.dipUsed){run.dipUsed=true; t.townDip=true;}
  /* a Corpse Candle takes a remembered body first, and Borrowed Flesh raises its phantom on the candle */
  if(it.kind==='ward'&&it.type==='candle'&&corpseKit()){t.corpse=true; t.body=takeBody(bodyNear(c,r),true); if(t.body&&t.body[2]&&HORRORS[t.body[2]])t.ph=t.body[2];}
  if(it.kind==='ward'&&it.type==='mirror'){const d=mirrorIn(t); t.rot=Math.atan2(d[1],d[0])+Math.PI/4;}
  if(it.kind==='ward'&&it.type==='grasp'){t.bones=[]; for(let i=0;i<PILE_MAX;i++){const b=takeBody(c+','+r); if(b)t.bones.push(b);} t.grips=GRASP_GRIPS;}
  if(it.kind==='ward'&&it.type==='salt'){t.max=t.dur=14; F.salt.set(c+','+r,t);}
  F.towers.push(t);
  if(it.kind==='ward'&&it.type==='salt')bridgeSync();
  quietAct();
  F.L=lightsNow();
  F.fx.push({k:'ring',x:t.x,y:t.y,r0:.1,r1:.6,t:0,dur:.35,col:it.kind==='horror'?'169,124,226':'237,180,90'});
  AUDIO.place();
  /* one tap, one ward: placing puts the choice away, so a stray tap never builds a second (Criss) */
  sel=null;
  forceUI();
}
function removeTower(t){
  t.dead=true;
  if(t.townDip)run.dipUsed=false;
  F.towers=F.towers.filter(x=>x!==t);
  if(t.kind==='ward'&&t.type==='salt'){F.salt.delete(t.c+','+t.r); bridgeSync();}
  if(selTower===t)selTower=null;
  F.L=lightsNow();
}
function refund(t){
  const rate=t.kind==='ward'?.7:.5, fresh=Math.min(t.fresh||0,t.invested);
  return fresh+Math.floor((t.invested-fresh)*rate);
}
function towerName(v){return v.kind==='ward'?wdef(v.type).n:HORRORS[v.type].n;}
function sellTower(t,confirmed){
  if(t.sealed&&has('wax')){hint('Sealing Wax holds it. It cannot be sold this floor.'); return;}
  const victims=cutVictims(t);
  if(victims.length&&!confirmed){
    paused=true;
    const names={};
    victims.forEach(v=>{const n=towerName(v); names[n]=(names[n]||0)+1;});
    const list=Object.keys(names).map(n=>names[n]+' × '+n).join(', ');
    showModal({title:'Cut the light?',bad:true,
      body:'Taking this '+(t.type==='candle'?'candle':'Watcher')+' away leaves '+victims.length+' thing'+(victims.length>1?'s':'')+' with no light leading back to the lamp: '+list+'. They will be lost, and nothing comes back for them.',
      actions:[{label:'Keep it',primary:true,fn:()=>{closeModal(); paused=held;}},
               {label:'Dismantle and lose them',fn:()=>{closeModal(); paused=held; sellTower(t,true);}}]});
    return;
  }
  const back=refund(t);
  if(t.corpse&&t.body&&run.corpses){run.corpses.list.push(t.body); corpseSync();}
  if(t.bones&&t.bones.length&&run.corpses&&t.grips===GRASP_GRIPS){run.corpses.list.push(...t.bones); corpseSync();}
  run.ess+=back; removeTower(t); const walled=wallsTake(t);
  F.fx.push({k:'float',x:t.x,y:t.y-.2,txt:'+'+back,col:PAL.tallow,t:0,dur:.9,size:.3});
  if(walled)hint('The '+walled+' goes into the walls. It is not yours to field again.');
  for(const v of victims){
    removeTower(v); wallsTake(v);
    F.fx.push({k:'ring',x:v.x,y:v.y,r0:.45,r1:.05,t:0,dur:.6,col:'218,90,75'});
  }
  if(victims.length){banner('The light is cut','',victims.length+' lost to the dark'); AUDIO.slip();}
  AUDIO.place(); forceUI();
}
function buyBranch(o,bi){
  const s=branchState(o,bi);
  if(s.max||s.lock)return;
  if(run.ess<s.cost){hint('Not enough essence.'); return;}
  const B=treeOf(o.type)[bi];
  spend(o,s.cost); quietAct();
  o.br[B.k]=(o.br[B.k]||0)+1;
  if(o.isLamp&&B.k==='reservoir'&&o.br.reservoir<=2)gainOil(3);
  F.L=lightsNow();
  F.fx.push({k:'ring',x:o.x,y:o.y,r0:.1,r1:o.isLamp?1.2:.7,t:0,dur:.45,col:s.cap?'169,124,226':'237,180,90'});
  if(s.cap)banner(B.t[2][1].split(':')[0],'',(o.isLamp?'The lamp':wdef(o.type).n)+' reaches its capstone');
  AUDIO.buy(); forceUI();
}
function refillSalt(t){
  const c=refillCost();
  if(t.dur>=t.max)return;
  if(run.ess<c){hint('Not enough essence.'); return;}
  spend(t,c); t.dur=t.max;
  /* Salt Flats: a bridged pair is refilled together */
  if(F.bridgePairs)for(const [a,b] of F.bridgePairs){if(a===t)b.dur=b.max; else if(b===t)a.dur=a.max;}
  AUDIO.place(); forceUI();
}

