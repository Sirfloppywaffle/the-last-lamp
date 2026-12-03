/* ---------------- the Occultist: bodies, Corpse Candles, and Unbind ---------------- */
function corpseKit(){return kit()==='occultist';}
/* every death leaves a body on the path for the rest of the floor, kept in the run as [path, distance along it] */
/* so the board never fills with bones: a death near a pile joins it (a pile holds PILE_MAX), a death beside a full pile
   scatters, and past BODY_MAX the oldest body crumbles. Piles stay a couple of tiles apart, and the fresh ones are kept */
function addCorpse(e){
  if(!corpseKit()||!F||!F.paths[e.gate])return;
  if(!run.corpses||run.corpses.floor!==run.floor)run.corpses={floor:run.floor,list:[]};
  const L=run.corpses.list, p=posAt(F.paths[e.gate],e.d);
  let pile=null, bd=PILE_GATHER+1e-6;
  for(const b of F.bodies.values()){const d=dst(p[0],p[1],b.x,b.y); if(d<=bd){bd=d; pile=b;}}
  if(pile&&pile.n>=PILE_MAX)return;
  L.push(pile?pile.ref.slice():[e.gate,Math.round(e.d*100)/100]);
  /* a body that remembers its kind (Borrowed Flesh) is the last to crumble */
  while(L.length>BODY_MAX){const i=L.findIndex(x=>!x[2]); L.splice(i>=0?i:0,1);}
  corpseSync();
}
/* the bodies, gathered by tile, where the board can find them */
function corpseSync(){
  F.bodies=new Map();
  const C=run&&run.corpses; if(!C||C.floor!==run.floor)return;
  for(const [g,d,k] of C.list){const P=F.paths[g]; if(!P)continue; const p=posAt(P,d), c=Math.floor(p[0]), r=Math.floor(p[1]), key=c+','+r, b=F.bodies.get(key);
    if(b){b.n++; if(k)b.typed=k;} else F.bodies.set(key,{x:c+.5,y:r+.5,n:1,ref:[g,d],typed:k||null});}
}
/* every Occultist descent begins with two piles of bones, left by whoever carried the lamp down here last */
function corpseSeed(){
  const P=F.paths[0], L=Math.floor(P.len);
  run.corpses={floor:run.floor,list:[[0,Math.round(L*.45)],[0,Math.round(L*.45)],[0,Math.round(L*.62)]]};
  corpseSync();
}
function bodyNear(c,r){let best=null, bd=CORPSE_REACH+1e-6; for(const [k,b] of F.bodies){const d=dst(c+.5,r+.5,b.x,b.y); if(d<=bd){bd=d; best=k;}} return best;}
/* a Corpse Candle uses up one body on that tile; it is handed back if the candle is taken down */
/* a remembered body (Borrowed Flesh, [path, distance, kind]) goes to a Corpse Candle first (typed), and last to everything else */
function takeBody(key,typed){
  const L=run.corpses&&run.corpses.list; if(!L||!key)return null;
  const at=x=>{const p=posAt(F.paths[x[0]],x[1]); return Math.floor(p[0])+','+Math.floor(p[1])===key;};
  let i=L.findIndex(x=>at(x)&&!!x[2]===!!typed);
  if(i<0)i=L.findIndex(at);
  const out=i>=0?L.splice(i,1)[0]:null; corpseSync(); return out;
}
/* when a wave breaks, the Corpse Candles go out (Wet Graves keeps the ones beside water) */
function corpseBurnOut(){
  let n=0;
  for(const t of F.towers.slice()){if(!(t.corpse||t.risen)||(t.corpse&&hasOff('graves')&&nearWater(t.x,t.y)))continue;
    removeTower(t); n++; F.fx.push({k:'ring',x:t.x,y:t.y-.2,r0:.4,r1:.05,t:0,dur:.7,col:'170,190,160'});}
  return n;
}
/* Haul Away: everything on a line is dragged back down the path at once */
/* Haul Away: a net lands where you tap; what is under it, and what is on your lines, slides back down the path and tangles */
function castHaul(x,y){
  const hit=F.foes.filter(e=>!e.dead&&(dst(e.x,e.y,x,y)<=NET_R||(e.tetherBy&&!e.tetherBy.dead)));
  F.fx.push({k:'net',x,y,r:NET_R,t:0,dur:1.1});
  let n=0;
  for(const e of hit){
    e.tangleT=TANGLE_T;
    const back=e.def.boss?0:e.def.heavy?HAUL_BACK/3:HAUL_BACK;
    if(back>0){e.haulLeft=back; e.haulT=HAUL_TIME; n++;}
    if(e.tetherBy)F.fx.push({k:'hline',x:e.tetherBy.x,y:e.tetherBy.y-.2,e,t:0,dur:HAUL_TIME+.2});
  }
  F.cd.haul=RITES.haul.cd; mode=null; AUDIO.boom(); F.shake=Math.max(F.shake,.2);
  banner('Haul Away','rite',n?n+' hauled back and tangled':hit.length?'They tangle, but hold their ground':'The net comes up empty');
  forceUI();
}
/* Raise the Dead: a pile's bones stand up on the nearest free tile beside it, and bite until the wave breaks */
function castRaise(x,y){
  let pile=null, bd=1;
  for(const [k,b] of F.bodies){const d=dst(x,y,b.x,b.y); if(d<bd){bd=d; pile=k;}}
  if(!pile){hint('Tap a pile of bones.'); return;}
  const b=F.bodies.get(pile); let spot=null, sd=1e9;
  for(let r=Math.floor(b.y)-1;r<=Math.floor(b.y)+1;r++)for(let c=Math.floor(b.x)-1;c<=Math.floor(b.x)+1;c++){
    if(c<0||r<0||c>=COLS||r>=ROWS||F.pathTiles.has(c+','+r)||towerAt(c,r)||(c===F.lampC&&r===F.lampR))continue;
    const d=dst(c+.5,r+.5,b.x,b.y); if(d<sd){sd=d; spot=[c,r];}}
  if(!spot){hint('There is no room beside those bones.'); return;}
  const bones=[]; for(let i=0,n=b.n;i<n;i++){const t=takeBody(pile); if(t)bones.push(t);}
  const t={kind:'ward',type:'risen',risen:true,bones,id:++uid,c:spot[0],r:spot[1],x:spot[0]+.5,y:spot[1]+.5,br:{},tgt:'first',invested:0,fresh:0,cd:.3,ang:0,ring:0,echo:0};
  F.towers.push(t); F.L=lightsNow();
  F.fx.push({k:'ring',x:t.x,y:t.y,r0:.6,r1:.1,t:0,dur:.6,col:'222,214,192'}); F.shake=Math.max(F.shake,.12);
  F.cd.raise=RITES.raise.cd; mode=null; AUDIO.bind();
  banner('Risen','mad',bones.length+(bones.length>1?' dead stand up':' dead thing stands up'));
  forceUI();
}
/* Unbind: the horror leaves your roster and charges down the stair from the nearest point of the path */
function castUnbind(t){
  const H=HORRORS[t.type], near=nearestPathPoint(t.x,t.y);
  if(t.townTether)run.tetherWatcher=false;
  removeTower(t); run.roster[t.type]=Math.max(0,(run.roster[t.type]||0)-1);
  addHorrorCorpse(near.gate,near.d,t.type);
  F.charges.push({type:t.type,gate:near.gate,d:near.d,x:t.x,y:t.y,dmg:UNBIND_BASE+UNBIND_PER*H.mad,hit:[]});
  F.cd.unbind=RITES.unbind.cd; mode=null;
  F.fx.push({k:'ring',x:t.x,y:t.y,r0:.1,r1:1.4,t:0,dur:.6,col:'169,124,226'}); F.shake=Math.max(F.shake,.2);
  AUDIO.shriek(); banner('Unbound','mad','The '+H.n.replace('Bound ','')+' charges down the stair');
  forceUI();
}
function updateCharges(dt){
  if(!F.charges.length)return;
  for(const ch of F.charges){
    ch.d-=UNBIND_SPD*dt; const p=posAt(F.paths[ch.gate],Math.max(0,ch.d)); ch.x=p[0]; ch.y=p[1];
    for(let i=0,n=F.foes.length;i<n;i++){const e=F.foes[i]; if(e.dead||ch.hit.includes(e.id)||dst(e.x,e.y,ch.x,ch.y)>.6)continue;
      ch.hit.push(e.id); hurt(e,ch.dmg,'unbind'); if(!e.dead&&!e.def.heavy)e.stunT=Math.max(e.stunT,e.def.boss?.3:1);
      F.fx.push({k:'burst',x:e.x,y:e.y,col:'#A97CE2',r:.4,t:0,dur:.3});}
    if(ch.d<=0){ch.done=true; F.fx.push({k:'ring',x:ch.x,y:ch.y,r0:.1,r1:1,t:0,dur:.5,col:'169,124,226'});}
  }
  F.charges=F.charges.filter(c=>!c.done);
}
/* The Ebb: everything standing in water is dragged back; it waits if the water is empty */
function castEbb(){
  const hit=F.foes.filter(e=>!e.dead&&inWater(e)&&!e.def.boss&&!e.def.heavy);
  if(!hit.length){hint('Nothing stands in her water.'); return false;}
  for(const e of hit){e.d=Math.max(0,e.d-2); const q=posAt(F.paths[e.gate],e.d); e.x=q[0]; e.y=q[1]; e.tile=Math.floor(e.x)+','+Math.floor(e.y);
    F.fx.push({k:'ring',x:e.x,y:e.y,r0:.1,r1:.7,t:0,dur:.45,col:'106,169,159'});}
  F.cd.ebb=RITES.ebb.cd; AUDIO.bell();
  banner('The Ebb','rite','The water draws back, and takes '+hit.length+' with it');
  return true;
}

