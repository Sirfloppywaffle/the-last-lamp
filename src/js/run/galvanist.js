/* ---------------- the Galvanist's grid ----------------
   Nodes are pylons and planted Lightning Rods. Each links to its nearest neighbours in reach (pylons hold PYLON_LINKS wires,
   rods never link to rods). Power flows from the mains, the pylons in the lamp's own light; a wire is live when both ends
   have power and nothing has snapped it this wave. */
let rodUid=0;
function gridKit(){return kit()==='galvanist';}
function gridBuild(ex){
  const nodes=[];
  for(const t of F.towers)if(t.type==='pylon'&&!t.dead&&t!==ex)nodes.push({id:t.id,x:t.x,y:t.y,t,st:wstat(t),mains:dst(t.x,t.y,F.lx,F.ly)<=lampBase()||hallowT(t)});
  for(const r of F.rods)nodes.push({id:r.id,x:r.x,y:r.y,rod:r,st:null,mains:false});
  /* Wired Specimens: your fielded horrors join the grid. They carry current but never make it (no mains), never fry, and only
     take a wire from a pylon, after the pylons have linked to each other, so a horror never cuts a pylon off */
  if(hasOff('mouth_arc'))for(const t of F.towers)if(t.kind==='horror'&&!t.dead&&t!==ex)nodes.push({id:t.id,x:t.x,y:t.y,horror:t,st:null,mains:false});
  const cap=n=>n.st?n.st.links:PYLON_LINKS, reach=n=>n.st?n.st.link:PYLON_LINK, deg=new Map(), pairs=[], edges=[];
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i], b=nodes[j]; if(a.rod&&b.rod)continue;
    const hz=!!(a.horror||b.horror); if(hz&&!(a.t||b.t))continue;
    const d=dst(a.x,a.y,b.x,b.y); if(d<=Math.max(reach(a),reach(b)))pairs.push([d,a,b,hz?1:0]);}
  pairs.sort((p,q)=>p[3]-q[3]||p[0]-q[0]);
  for(const [d,a,b] of pairs){if((deg.get(a)||0)>=cap(a)||(deg.get(b)||0)>=cap(b))continue;
    deg.set(a,(deg.get(a)||0)+1); deg.set(b,(deg.get(b)||0)+1); edges.push({a,b,key:Math.min(a.id,b.id)+'|'+Math.max(a.id,b.id)});}
  const on=new Set(nodes.filter(n=>n.mains)); let grew=true;
  while(grew){grew=false; for(const e of edges){if(on.has(e.a)!==on.has(e.b)){on.add(e.a); on.add(e.b); grew=true;}}}
  for(const e of edges){e.live=on.has(e.a)&&on.has(e.b)&&!F.wireBroken.has(e.key);
    /* a wire is as strong as the better pylon at either end */
    const S=[e.a.st,e.b.st].filter(Boolean);
    e.dmg=Math.max(...S.map(x=>x.dmg)); e.stun=Math.max(...S.map(x=>x.stun)); e.recharge=Math.min(...S.map(x=>x.recharge));}
  /* the Grounding Anchor: every powered node in reach is forced to link to it, past any cap. Its wires never shock;
     the triangles it closes with a live wire between two of its neighbours are the cage */
  const tris=[];
  if(F.anchor){const A={id:ANCHOR_ID,x:F.anchor.x,y:F.anchor.y,anchor:true}, ns=[];
    for(const n of nodes)if(on.has(n)&&dst(n.x,n.y,A.x,A.y)<=PYLON_LINK){ns.push(n); edges.push({a:A,b:n,key:ANCHOR_ID+'|'+n.id,live:true,anchor:true});}
    for(const e of edges)if(!e.anchor&&e.live&&ns.includes(e.a)&&ns.includes(e.b))tris.push([A,e.a,e.b]);
    nodes.push(A);}
  return {nodes,edges,on,tris};
}
/* worked out with the light; an unpowered pylon is dark like a ward cut off from the lamp */
function gridSync(){
  if(!F.towers.some(t=>t.type==='pylon')&&!F.rods.length&&!F.anchor){F.grid=null; return;}
  F.grid=gridBuild(null);
  for(const n of F.grid.nodes)if(n.t)n.t.dark=window.devNoDark?false:!F.grid.on.has(n);
}
/* an Arc Lamp flickers out for a moment every few seconds of a wave (the Steady Current capstone keeps it lit) */
function arcOff(t){if(kit()!=='galvanist'||!F||F.phase!=='wave'||(t.br&&t.br.spark>=3))return false; return ((F.time+hash(t.id,3,7)*ARC_PERIOD)%ARC_PERIOD)<ARC_OFF;}
function plantRod(x,y,h){
  const st=h.st||wstat(h), mine=F.rods.filter(r=>r.by===h.id);
  while(mine.length>=st.rodMax){const o=mine.shift(); F.rods=F.rods.filter(r=>r!==o);}
  F.rods.push({id:--rodUid,x,y,t:st.rodT,max:st.rodT,by:h.id,thunder:st.thunder});
  F.L=lightsNow(); AUDIO.rod();
}
/* a shock from the grid: harm, a stun, and a moment's light on whatever it touched */
function gridShock(e,dmg,stun){
  hurt(e,dmg,'grid'); e.revealT=WIRE_REVEAL;
  if(!e.dead&&!e.def.heavy)e.stunT=Math.max(e.stunT,e.def.boss?Math.min(.15,stun):stun);
}
function updateGrid(dt){
  if(!F.grid)return;
  F.heat=Math.max(0,(F.heat||0)-dt/HEAT_COOL*(hasOff('ground')&&F.towers.some(t=>t.type==='pylon'&&nearWater(t.x,t.y))?2:1));
  let regrid=false;
  for(const r of F.rods){r.t-=dt; if(r.t<=0){r.gone=true; regrid=true; if(r.thunder)burst(r.x,r.y,1.5,15,'150,200,255');}}
  if(regrid){F.rods=F.rods.filter(r=>!r.gone); F.L=lightsNow(); if(!F.grid)return;}
  if(F.anchor){F.anchor.t-=dt; if(F.anchor.t<=0){F.anchor=null; F.L=lightsNow(); if(!F.grid)return;}}
  for(const e of F.grid.edges){
    if(!e.live||e.anchor)continue;
    let cd=F.wireCd.get(e.key)||0; if(cd>0){cd-=dt; F.wireCd.set(e.key,cd);}
    for(let i=0,n=F.foes.length;i<n;i++){const f=F.foes[i];
      if(f.dead||f.def.fly||segDist(f.x,f.y,e.a.x,e.a.y,e.b.x,e.b.y)>.3||(e.a.t&&e.a.t.dazeT>0)||(e.b.t&&e.b.t.dazeT>0)||(e.a.horror&&e.a.horror.dazeT>0)||(e.b.horror&&e.b.horror.dazeT>0))continue;
      f.revealT=WIRE_REVEAL;
      /* a Behemoth snaps the wire for the rest of the wave */
      if(f.def.heavy){F.wireBroken.add(e.key); e.live=false; hurt(f,e.dmg,'grid'); F.fx.push({k:'fry',x:(e.a.x+e.b.x)/2,y:(e.a.y+e.b.y)/2,t:0,dur:.7}); AUDIO.fry(); break;}
      if(cd>0)continue;
      gridShock(f,e.dmg,e.stun);
      if(!f.dead)thunder(e.a.t||e.b.t,f);
      /* Live Water: a wire that touches water shocks everything standing in it */
      if(hasOff('livewater')&&F.water.size)for(let fI=0,fN=F.foes.length;fI<fN;fI++){const w=F.foes[fI]; if(w!==f&&!w.dead&&inWater(w)&&wireWet(e))gridShock(w,e.dmg,e.stun);}
      for(const nd of [e.a,e.b]){if(nd.t)nd.t.zaps=(nd.t.zaps||0)+1;
        /* Wired Specimens: a shock on a horror's wire sheds half a second of its wait */
        if(nd.horror)nd.horror.cd=Math.max(0,(nd.horror.cd||0)-ARC_SHED);}
      cd=e.recharge; F.wireCd.set(e.key,cd);
      F.fx.push({k:'arc',pts:[[e.a.x,e.a.y-.35],[f.x,f.y],[e.b.x,e.b.y-.35]],t:0,dur:.22,seed:Math.random()*99});
      AUDIO.spark();
    }
  }
}
function wireWet(e){const w=F.waterPts; if(!w)return false; for(let i=0;i<w.length;i+=2)if(segDist(w[i],w[i+1],e.a.x,e.a.y,e.b.x,e.b.y)<=.6)return true; return false;}
/* inside a triangle of the Anchor's cage? */
function inCage(x,y){
  if(!F.grid||!F.grid.tris)return false;
  for(const [A,B,C] of F.grid.tris){const s1=(B.x-A.x)*(y-A.y)-(B.y-A.y)*(x-A.x), s2=(C.x-B.x)*(y-B.y)-(C.y-B.y)*(x-B.x), s3=(A.x-C.x)*(y-C.y)-(A.y-C.y)*(x-C.x);
    if((s1>=0&&s2>=0&&s3>=0)||(s1<=0&&s2<=0&&s3<=0))return true;}
  return false;
}
function castAnchor(x,y){
  F.anchor={x,y,t:ANCHOR_T,max:ANCHOR_T}; F.cd.anchor=RITES.anchor.cd; mode=null;
  F.L=lightsNow(); AUDIO.rod(); AUDIO.static(); F.shake=Math.max(F.shake,.15);
  const n=F.grid?F.grid.edges.filter(e=>e.anchor).length:0;
  banner('Grounding Anchor','rite',n?n+' pylon'+(n>1?'s':'')+' forced to it':'No powered pylon in reach');
  forceUI();
}
/* the Galvanist cages what dies in the Anchor's circuit, instead of a sigil */
function cageCatch(e,key){
  if(!F.anchor||!inCage(e.x,e.y))return false;
  F.souls.push({x:e.x,y:e.y,type:key,t:CAGE_T,max:CAGE_T,cage:true});
  F.anchor=null; F.L=lightsNow();
  AUDIO.cage(); banner('Caught','rite','Tap the cage to capture it');
  return true;
}
/* how many pylons the next Overload would fry */
function overloadFry(){return Math.max(0,Math.floor((F.heat||0)+1e-9)+1-(HEAT_FRY-1));}
function castOverload(){
  const live=F.grid?F.grid.edges.filter(e=>e.live&&!e.anchor):[];
  if(!live.length){hint('Your grid has no live wire to overload.'); return false;}
  if(run.oil<=OVER_OIL){hint('The lamp has too little oil left to feed an Overload.'); return false;}
  run.oil-=OVER_OIL; F.fx.push({k:'float',x:F.lx,y:F.ly-.65,txt:'−'+OVER_OIL+' oil',col:PAL.wound,t:0,dur:1.2,size:.3});
  const fry=overloadFry(); F.heat=(F.heat||0)+1;
  for(const e of live){
    for(let fI=0,fN=F.foes.length;fI<fN;fI++){const f=F.foes[fI]; if(!f.dead&&!f.def.fly&&segDist(f.x,f.y,e.a.x,e.a.y,e.b.x,e.b.y)<=.45)gridShock(f,e.dmg*OVER_MUL,e.stun*2);}
    F.wireCd.set(e.key,0);
  }
  F.fx.push({k:'surge',segs:live.map(e=>[e.a.x,e.a.y-.35,e.b.x,e.b.y-.35]),t:0,dur:.7,seed:Math.random()*99});
  /* run hot, and the hardest-worked pylons burn out */
  let fried=0;
  if(fry){const ps=F.towers.filter(t=>t.type==='pylon'&&!t.dead&&!wstat(t).insulated&&!(hasOff('ground')&&nearWater(t.x,t.y))).sort((a,b)=>(b.zaps||0)-(a.zaps||0));
    for(const t of ps.slice(0,fry)){removeTower(t); fried++; F.fx.push({k:'fry',x:t.x,y:t.y-.3,t:0,dur:1.1});}}
  F.L=lightsNow(); F.shake=Math.max(F.shake,.3); AUDIO.overload(); if(fried)setTimeout(()=>AUDIO.fry(),350);
  banner('Overload','rite','−'+OVER_OIL+' oil'+(fried?' · '+fried+' pylon'+(fried>1?'s':'')+' fried':' · heat '+Math.floor(F.heat)));
  if(run.oil<=0){run.oil=0; defeat();}
  forceUI(); return true;
}
/* the Dynamo's capstone: the lamp discharges when something comes close */
function updateStatic(dt){
  if(!lstat().staticBurst)return;
  if((F.staticCd||0)>0){F.staticCd-=dt; return;}
  if(!F.foes.some(e=>!e.dead&&dst(e.x,e.y,F.lx,F.ly)<=STATIC_TRIG))return;
  for(let fI=0,fN=F.foes.length;fI<fN;fI++){const e=F.foes[fI]; if(e.dead||dst(e.x,e.y,F.lx,F.ly)>STATIC_R)continue; hurt(e,10,'grid'); e.revealT=WIRE_REVEAL; if(!e.dead&&!e.def.heavy)e.stunT=Math.max(e.stunT,e.def.boss?.4:STATIC_STUN);}
  F.fx.push({k:'static',x:F.lx,y:F.ly,r:STATIC_R,t:0,dur:.6,seed:Math.random()*99}); F.staticCd=STATIC_CD; AUDIO.static(); F.shake=Math.max(F.shake,.2);
}
