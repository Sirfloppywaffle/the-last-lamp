/* ---------------- Trials ---------------- */
function trialOn(k){return !!(F&&F.trial===k);}
/* Rationed counts what is built beside the path: not salt, traps, Bell Wires, Weirs or the Grasping Dead on it, nor the Risen
   (a rite raises them), nor horrors. A burnt-out pylon no longer counts */
function rationCounts(type){const W=WARDS[type]; return !!W&&!W.path&&!W.raised;}
function rationN(){let n=0; for(const t of F.towers)if(t.kind==='ward'&&!t.dead&&rationCounts(t.type))n++; return n;}
function rationFull(){return trialOn('rationed')&&rationN()>=RATION_MAX;}
/* Sealed: two wards from your arsenal, drawn once as the floor begins and kept with the save (run.seal, like run.hallow) */
function sealable(){return run.wards.filter(w=>WARDS[w]&&!WARDS[w].raised&&w!=='harpoon'&&!TRIAL_SPARE.includes(w));}
function sealSeed(){run.seal={floor:run.floor,w:seeded(SALT.seal,0,()=>shuffle(sealable()).slice(0,SEAL_N))};}
function sealedW(type){return trialOn('sealed')&&!!run.seal&&run.seal.floor===run.floor&&run.seal.w.includes(type);}
/* One of Each: a kind that already stands can't stand again, except what makes your light (or what a rite raises) */
function onceTaken(type){if(!trialOn('once')||TRIAL_SPARE.includes(type)||!WARDS[type]||WARDS[type].raised)return false;
  for(const t of F.towers)if(t.kind==='ward'&&!t.dead&&t.type===type)return true; return false;}
/* Bare Hands: every rite is silent but the Bellringer's Toll, which is how she sees */
function riteSilent(k){return trialOn('bare')&&k!=='toll';}
/* the tray: a ward the Trial bars right now */
function trialBarred(i){return i.kind==='ward'&&((rationCounts(i.type)&&rationFull())||sealedW(i.type)||onceTaken(i.type));}
/* the Hallowed Ground: four patches, each the ground around one tile of the path, so a patch holds wards on both sides of it
   (and a Galvanist's wire can cross it). One always lies around the lamp; the others are spread along the stair, one way
   after another. Worked out in the board's present orientation, kept the way FLOORS writes it (flipPt undoes itself) */
function hallowSeed(){seeded(SALT.hallow,0,hallowDraw);}
function hallowDraw(){
  const pathT=F.pathTiles, lampK=F.lampC+','+F.lampR, used=new Set(), centres=[[F.lampC,F.lampR]], patches=[];
  const around=(c,r)=>{const o=[]; for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const x=c+dc, y=r+dr, k=x+','+y;
    if((dc||dr)&&x>=0&&y>=0&&x<COLS&&y<ROWS&&!pathT.has(k)&&k!==lampK&&!used.has(k))o.push([x,y]);} return o;};
  const take=(c,r)=>{const o=shuffle(around(c,r)); if(o.length<HALLOW_SIZE)return false; const got=[o.shift()];
    /* each next tile is the farthest from those taken, so the patch reaches across the path */
    while(got.length<HALLOW_SIZE&&o.length){let bi=0, bd=-1; o.forEach((p,i)=>{let d=1e9; for(const q of got)d=Math.min(d,Math.hypot(p[0]-q[0],p[1]-q[1])); if(d>bd){bd=d; bi=i;}}); got.push(o.splice(bi,1)[0]);}
    got.forEach(p=>used.add(p[0]+','+p[1])); patches.push(got); return true;};
  take(F.lampC,F.lampR);
  for(let k=0,tries=0;patches.length<HALLOW_PATCHES&&tries<300;tries++){
    const P=F.paths[k%F.paths.length], sep=tries<150?4:2.5;
    const q=posAt(P,P.len*(.15+RNG()*.6)), c=Math.floor(q[0]), r=Math.floor(q[1]);
    if(!pathT.has(c+','+r)||centres.some(z=>Math.hypot(z[0]-c,z[1]-r)<sep))continue;
    if(take(c,r)){centres.push([c,r]); k++;}
  }
  run.hallow={floor:run.floor,p:patches.map(g=>g.map(flipPt))};
}
/* the patches in this orientation, and the outline drawn round them */
function hallowSync(){
  if(!F||F.trial!=='hallowed'||!run.hallow||run.hallow.floor!==run.floor){if(F){F.hallow=null; F.hallowG=null;} return;}
  const set=new Set(), tiles=[], edges=[];
  for(const g of run.hallow.p)for(const p of g){const q=flipPt(p); set.add(q[0]+','+q[1]); tiles.push(q);}
  for(const [c,r] of tiles){
    if(!set.has(c+','+(r-1)))edges.push([c,r,c+1,r]);
    if(!set.has(c+','+(r+1)))edges.push([c,r+1,c+1,r+1]);
    if(!set.has((c-1)+','+r))edges.push([c,r,c,r+1]);
    if(!set.has((c+1)+','+r))edges.push([c+1,r,c+1,r+1]);
  }
  F.hallow=set; F.hallowG={tiles,edges};
}
function hallowAt(c,r){return !!(F.hallow&&F.hallow.has(c+','+r));}
function hallowT(t){return hallowAt(t.c,t.r);}
function beaconAt(x,y){const g=has('glass')?1.15:1; for(const c of F.cands) if(c.st.beacon&&dst(x,y,c.x,c.y)<=c.st.light) return 1.2*g; return g;}

