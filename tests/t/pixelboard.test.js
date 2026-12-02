// The pixel board (pilot): Settings turns it on and keeps it; on the Cistern the floor is laid in pixel tiles from the path (every
// map of the floor; since step 6c turned inside out: a path square is the causeway's stone, every other square the flooded hall's water,
// with columns standing in it and a pier rising under each ward built there) and the five piloted creatures come from their sheets,
// lit, dark and as echoes (every creature, steps 6, 6b, 10 and 11); the Ossuary is laid too (step 7: slabs a
// square, a sunken aisle, its forks), and the Drowned Nave (step 8: a checkered aisle under water, slate and pews, Gothic piers lining
// the aisle, its forks), the Throat (step 9: a gullet lined with teeth, great fangs, veins that glow) and the Abyssal Heart (step 10:
// the path a starry void, shattered glass, eyes that open, the Primordial's sheet and its aura); a floor with no pixel tiles keeps its
// painted tiles, wards and marks, and its creatures come from their sheets too (step 6b); turning it off puts the paint back.
const {chromium}=require('playwright');
const fails=[]; const ok=(c,m,d)=>{if(!c)fails.push(m+(d!==undefined?' '+JSON.stringify(d):''));};
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:412,height:860},hasTouch:true});
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(600);
  /* pixel is what a new player sees (v21.0.0, Criss 2 Dec 2026); Settings still turns it to painted and back and keeps the choice, and
     whoever chose painted finds it painted when they come back */
  const set=await p.evaluate(()=>{const T=__t, o={a0:T.boardArt,st0:localStorage.getItem('ll-board')}; document.getElementById('settingsBtn').click(); const bt=document.getElementById('artBtn'); o.l0=bt.textContent; o.note=bt.nextElementSibling.textContent; bt.click(); o.l1=bt.textContent; o.a1=T.boardArt; o.st=localStorage.getItem('ll-board');
    bt.click(); o.l2=bt.textContent; o.a2=T.boardArt; o.st2=localStorage.getItem('ll-board');
    [...document.querySelectorAll('#mActions button')].find(x=>/Close|Back/.test(x.textContent)).click(); return o;});
  ok(set.a0==='pixel'&&!set.st0&&/Pixel$/.test(set.l0),'a new player sees the pixel stair',set);
  ok(/Painted/.test(set.l1)&&set.a1==='painted'&&/painted/.test(set.st||'')&&/Pixel$/.test(set.l2)&&set.a2==='pixel'&&/pixel/.test(set.st2||''),'Settings turns it to painted and back, and keeps the choice',set);
  ok(!/pilot/i.test(set.note+set.l0),'nothing calls it a pilot',set);
  {const c9=await b.newContext({viewport:{width:412,height:860}}), p9=await c9.newPage(); await p9.goto('file://'+process.argv[2]); await p9.evaluate(()=>__t.boardArtSet('painted')); await p9.reload(); await p9.waitForTimeout(200);
    const k=await p9.evaluate(()=>__t.boardArt); ok(k==='painted','whoever chose painted keeps it',k); await c9.close();}
  for(const mv of [0,1,2]){
    const r=await p.evaluate((mv)=>{const T=__t; T.setMapV(mv); T.newRun('lamplighter',0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(false); T.F.phase='wave'; T.F.queue=[{t:1e9,type:'crawler',gate:0}];
      const o={pix:T.pixOn()}, cv=T.floorPx.canvas, g=T.floorPx, s=cv.width/T.COLS;
      const at=(x,y)=>{const d=g.getImageData(Math.round((x+.5)*s),Math.round((y+.5)*s),1,1).data; return [d[0],d[1],d[2]];};
      /* turned inside out (pixel stair step 6c): the path is the causeway's stone, every other square the hall's dark water. Read at each
         square's middle, so a prop or a joint here and there is allowed for */
      const P=T.F.pathTiles, Lu=c=>c[0]*.299+c[1]*.587+c[2]*.114, ps=[], ws=[];
      for(let y=0;y<T.ROWS;y++)for(let x=0;x<T.COLS;x++){const c=at(x,y); (P.has(x+','+y)?ps:ws).push(c);}
      const med=a=>a.map(Lu).sort((u,v)=>u-v)[a.length>>1];
      o.pathStone=ps.filter(c=>Lu(c)>20).length/ps.length; o.hallWater=ws.filter(c=>c[2]>=c[0]&&Lu(c)<=26).length/ws.length; o.medP=med(ps); o.medW=med(ws);
      o.n=T.PIX.water?T.PIX.water.length/4:0; o.paths=P.size; o.squares=T.COLS*T.ROWS;
      /* a hall of columns on the grid's corners, none touching the path */
      const C=T.PIX.cols||[]; o.cols=C.length/2; o.colOnPath=0;
      for(let i=0;i<C.length;i+=2){const x=C[i], y=C[i+1]; if(P.has((x-1)+','+(y-1))||P.has(x+','+(y-1))||P.has((x-1)+','+y)||P.has(x+','+y))o.colOnPath++;}
      /* every creature, the Keeper Below, the Primordial and the Heralds is a sheet (pixel stair steps 6, 6b, 10 and 11) */
      const kinds=['crawler','skitter','gnasher','watcher','shade','wretch','shrieker','elite','stalker','behemoth','gibberer','gorger','husk','keeper'];
      o.px=kinds.every(k=>T.artOf(k).pix)&&!!T.artOf('boss').pix&&!!T.artOf('boss2').pix; o.other=['lastkeeper','tithetaker','bellfather'].every(k=>T.artOf(k).pix);
      const L=T.F.paths[0]; kinds.filter(k=>k!=='keeper').forEach((k,i)=>{const e=T.spawnFoe(k,0,L.len*(.05+.065*i)); e.hp=e.max=1e6;});
      for(let i=0;i<40;i++){T.update(1/30); T.render();} o.sprites=T.nSprites;
      return o;},mv);
    ok(r.pix,'map '+mv+': the Cistern is a pixel floor',r);
    ok(r.pathStone>=.75&&r.medP>=r.medW+10,'map '+mv+': the path is the causeway\'s stone',r);
    ok(r.hallWater>=.9,'map '+mv+': every other square is the hall\'s dark water',r);
    ok(r.n===r.squares-r.paths&&r.n>10,'map '+mv+': the lamplight on the water falls on every square but the path',[r.n,r.squares,r.paths]);
    ok(r.cols>=10&&!r.colOnPath,'map '+mv+': a hall of columns stands in the water, none on the path',[r.cols,r.colOnPath]);
    ok(r.px&&r.other,'map '+mv+': every creature, the Keeper Below, the Primordial and the Heralds come from their sheets',r);
    ok(r.sprites>0,'map '+mv+': they draw, lit and dark',r.sprites);
  }
  /* piers (pixel stair step 6c): building in the hall raises a square of the causeway's stone under the ward, laid again only round it;
     the floor laid a pier at a time is the floor laid whole; taken down, the square floods again */
  const pr=await p.evaluate(()=>{const T=__t, o={}; T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true); T.run.ess=9999; T.render();
    const g=T.floorPx, s=g.canvas.width/T.COLS, P=T.F.pathTiles, L=(x,y)=>{const d=g.getImageData(Math.round((x+.5)*s),Math.round((y+.5)*s),1,1).data; return d[0]*.299+d[1]*.587+d[2]*.114;};
    let spot=null; for(let y=0;y<T.ROWS&&!spot;y++)for(let x=0;x<T.COLS;x++){if(P.has(x+','+y))continue; const d=Math.hypot(x+.5-T.F.lx,y+.5-T.F.ly); if(d>1.6&&d<3){spot=[x,y]; break;}}
    o.spot=spot; o.before=L(spot[0],spot[1]); o.water0=T.PIX.water.length/4;
    T.setSel({kind:'ward',type:'harpoon'}); T.tryPlace(spot[0],spot[1]); T.setSel(null); o.built=T.F.towers.length; T.render();
    o.after=L(spot[0],spot[1]); o.pier=T.PIX.piers.has(spot.join(',')); o.water1=T.PIX.water.length/4;
    const W=g.canvas.width, H=g.canvas.height, a=g.getImageData(0,0,W,H).data.slice(); T.boardArtSet('pixel'); const c=g.getImageData(0,0,W,H).data;
    let n=0; for(let i=0;i<a.length;i++)if(Math.abs(a[i]-c[i])>4)n++; o.diff=n;
    T.sellTower(T.F.towers[T.F.towers.length-1],true); T.render(); o.sold=L(spot[0],spot[1]); o.pier2=T.PIX.piers.has(spot.join(','));
    return o;});
  ok(pr.built&&pr.pier&&pr.after>pr.before+8&&pr.water1===pr.water0-1,'a ward built in the hall stands on a pier of stone, and the lamplight leaves its square',pr);
  ok(pr.diff<50,'the floor laid round a pier is the floor laid whole',pr.diff);
  ok(!pr.pier2&&pr.sold<pr.after-8,'taken down, its square floods again',pr);
  /* a column with a ward on a square its shaft rises through shows only its broken base, and stands whole again when the ward is gone
     (Criss, 19 Nov 2026: a column "seems to overlap anything that's placed next to it") */
  const st=await p.evaluate(()=>{const T=__t, o={}; T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true); T.run.ess=9999; T.render();
    const C=T.PIX.cols, P=T.F.pathTiles; o.s0=T.PIX.stumps;
    let best=null; for(let i=0;i<C.length;i+=2){const d=Math.hypot(C[i]-T.F.lx,C[i+1]-T.F.ly); if(!best||d<best[2])best=[C[i],C[i+1],d];}
    const q=[best[0],best[1]-1]; o.q=q; o.free=!P.has(q.join(','));
    T.setSel({kind:'ward',type:'harpoon'}); T.tryPlace(q[0],q[1]); T.setSel(null); T.render(); o.s1=T.PIX.stumps; o.built=T.F.towers.length;
    T.sellTower(T.F.towers[T.F.towers.length-1],true); T.render(); o.s2=T.PIX.stumps;
    return o;});
  ok(st.free&&st.built&&st.s1===st.s0+1&&st.s2===st.s0,'a column beside a ward shows only its broken base, and stands whole again when the ward is gone',st);
  /* a horror faces the path it guards: with the path beside it on the left it faces left, on the right it faces right (Criss, 19 Nov
     2026: a bound Gnasher only ever faced one way), on every map */
  const hf=await p.evaluate(()=>{const T=__t, o={left:0,right:0,bad:[]};
    for(const mv of [0,1,2]){T.setMapV(mv); T.newRun('lamplighter',0,{seed:9}); T.run.floor=0; T.beginFloor(null);
      const P=T.F.pathTiles, isP=(x,y)=>P.has(x+','+y);
      for(let y=1;y<T.ROWS-1;y++)for(let x=1;x<T.COLS-1;x++){if(isP(x,y))continue;
        const L=isP(x-1,y)&&!isP(x+1,y)&&!isP(x,y-1)&&!isP(x,y+1), R=isP(x+1,y)&&!isP(x-1,y)&&!isP(x,y-1)&&!isP(x,y+1); if(!L&&!R)continue;
        const f=T.horrorFace({kind:'horror',type:'gnasher',c:x,r:y,x:x+.5,y:y+.5});
        if(L){o.left++; if(f!==-1)o.bad.push([mv,x,y,'L',f]);} else{o.right++; if(f!==1)o.bad.push([mv,x,y,'R',f]);}}}
    return o;});
  ok(hf.left>3&&hf.right>3&&!hf.bad.length,'a horror faces the path beside it, left or right, on every map',hf);
  /* the Ossuary (pixel stair step 7), on all three maps, Sedlec's chapel (Criss, 26 Nov 2026: "number 2's design with the borders of
     1"): a floor of hex tiles in three colours, laid a square at a time under the set, whose floor is cut away to its walls; pyramids of
     skulls on pedestals on every third corner clear of the path; the path a sunken aisle of dust and bone between walls packed with skulls,
     and every fork's detour the same aisle; skulls and crossed bones along every side of the floor that meets the aisle; bone chips in the
     aisle; and no lamplight glinting on it, as it is dry. Read at each square's middle, so a prop here and there is allowed */
  for(const mv of [0,1,2]){
    const r=await p.evaluate((mv)=>{const T=__t; T.setMapV(mv); T.newRun('lamplighter',0,{seed:9}); T.run.floor=1; T.beginFloor(null); T.setP(false);
      const o={pix:T.pixOn()}, g=T.floorPx, s=g.canvas.width/T.COLS, P=T.F.pathTiles, isP=(x,y)=>P.has(x+','+y);
      const Lu=(x,y,w,h)=>{const d=g.getImageData(Math.floor(x),Math.floor(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))).data; let t=0; for(let i=0;i<d.length;i+=4)t+=d[i]*.299+d[i+1]*.587+d[i+2]*.114; return t/(d.length/4);};
      const mid=(x,y)=>Lu((x+.3)*s,(y+.3)*s,.4*s,.4*s), ps=[], fs=[];
      for(let y=0;y<T.ROWS;y++)for(let x=0;x<T.COLS;x++)(isP(x,y)?ps:fs).push(mid(x,y));
      const med=a=>a.slice().sort((u,v)=>u-v)[a.length>>1]; o.medP=med(ps); o.medF=med(fs); o.aisle=ps.filter(v=>v<o.medF-15).length/ps.length;
      o.forks=T.F.forks.length; o.fork=0; o.forkLit=0;
      for(let k=T.F.nRoots;k<T.F.paths.length;k++){const Q=T.F.paths[k];
        for(let d=0;d<Q.len;d+=.25){const q=T.posAt(Q,d), x=Math.floor(q[0]), y=Math.floor(q[1]); if(x<0||y<0||x>=T.COLS||y>=T.ROWS)continue; o.fork++; if(mid(x,y)>=o.medF-15)o.forkLit++;}}
      const C=T.PIX.cols||[]; o.cols=C.length/2; o.colOnPath=0;
      for(let i=0;i<C.length;i+=2){const x=C[i], y=C[i+1]; if(isP(x-1,y-1)||isP(x,y-1)||isP(x-1,y)||isP(x,y))o.colOnPath++;}
      o.water=T.PIX.water?T.PIX.water.length:-1; o.laid=T.PIX.laid; o.edged=T.PIX.edged;
      o.sides=0; for(let y=0;y<T.ROWS;y++)for(let x=0;x<T.COLS;x++){if(isP(x,y))continue; for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){const X=x+dx, Y=y+dy; if(X>=0&&Y>=0&&X<T.COLS&&Y<T.ROWS&&isP(X,Y))o.sides++;}}
      return o;},mv);
    ok(r.pix,'map '+mv+': the Ossuary is a pixel floor',r);
    ok(r.aisle>=.8&&r.medP<r.medF-20,'map '+mv+': the path is the sunken aisle, darker than the slabs',r);
    ok(r.forks>=1&&r.fork>10&&r.forkLit<=r.fork*.1,'map '+mv+': every fork\'s detour is the aisle too',r);
    ok(r.cols>=3&&!r.colOnPath,'map '+mv+': pyramids of skulls stand on the floor, none on the path',[r.cols,r.colOnPath]);
    ok(r.water===0,'map '+mv+': the aisle is dry, with no lamplight glinting on it',r.water);
    ok(r.edged>=r.sides&&r.sides>20,'map '+mv+': skulls and crossed bones line every side of the floor that meets the aisle',[r.edged,r.sides]);
    ok(r.laid>=2,'map '+mv+': bone chips lie in the aisle',r.laid);
  }
  /* a pyramid with a ward on a square it rises through shows only its broken base, and stands whole again when the ward is gone, as the
     Cistern's columns do; the floor laid again round it matches the floor laid whole */
  const ost=await p.evaluate(()=>{const T=__t, o={}; T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=1; T.beginFloor(null); T.setP(true); T.run.ess=9999; T.render();
    const C=T.PIX.cols, P=T.F.pathTiles; o.s0=T.PIX.stumps; o.track=T.PIX.track;
    let best=null; for(let i=0;i<C.length;i+=2){const q=[C[i],C[i+1]-1]; if(P.has(q.join(',')))continue; const d=Math.hypot(C[i]-T.F.lx,C[i+1]-T.F.ly); if(!best||d<best[2])best=[C[i],C[i+1],d];}
    const q=[best[0],best[1]-1]; o.q=q;
    T.setSel({kind:'ward',type:'harpoon'}); T.tryPlace(q[0],q[1]); T.setSel(null); T.render(); o.s1=T.PIX.stumps; o.built=T.F.towers.length;
    const g=T.floorPx, W=g.canvas.width, H=g.canvas.height, a=g.getImageData(0,0,W,H).data.slice(); T.boardArtSet('pixel'); const c=g.getImageData(0,0,W,H).data;
    let n=0; for(let i=0;i<a.length;i++)if(Math.abs(a[i]-c[i])>4)n++; o.diff=n;
    T.sellTower(T.F.towers[T.F.towers.length-1],true); T.render(); o.s2=T.PIX.stumps;
    return o;});
  ok(ost.track&&ost.built&&ost.s1===ost.s0+1&&ost.s2===ost.s0,'on the Ossuary, a pyramid beside a ward shows only its broken base, and stands whole again when the ward is gone',ost);
  ok(ost.diff<50,'the Ossuary laid again round a ward is the Ossuary laid whole',ost.diff);
  /* the Drowned Nave (pixel stair step 8), on all three maps, a Gothic nave (Criss, 28 Nov 2026: direction D from his photos, glazing 1):
     the aisle a checker of pale and black marble under a sheet of water, sunk a step, and every fork's detour the same; the rest plain
     dark slate under rows of pews; Gothic piers lining the aisle a square back from it (hug), none on it; lamplight glinting on the aisle's
     water and nowhere else. A square's checker is read at the middles of its sixteen cells, so a prop on a square here and there is
     allowed for */
  for(const mv of [0,1,2]){
    const r=await p.evaluate((mv)=>{const T=__t; T.setMapV(mv); T.newRun('lamplighter',0,{seed:9}); T.run.floor=2; T.beginFloor(null); T.setP(false);
      const o={pix:T.pixOn()}, g=T.floorPx, s=g.canvas.width/T.COLS, P=T.F.pathTiles, isP=(x,y)=>P.has(x+','+y);
      const L=(x,y)=>{const d=g.getImageData(Math.floor(x*s),Math.floor(y*s),1,1).data; return d[0]*.299+d[1]*.587+d[2]*.114;};
      const chk=(x,y)=>{let a=0,b=0; for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=L(x+(i+.5)/4,y+(j+.5)/4); if((i+j)%2)b+=v; else a+=v;} return Math.abs(a-b)/8;};
      let pc=0,pn=0,fc=0,fn=0; for(let y=0;y<T.ROWS;y++)for(let x=0;x<T.COLS;x++){const c=chk(x,y); if(isP(x,y)){pn++; if(c>6)pc++;} else{fn++; if(c>6)fc++;}}
      o.aisle=pc/pn; o.plain=1-fc/fn;
      o.forks=T.F.forks.length; o.fork=0; o.forkChk=0;
      for(let k=T.F.nRoots;k<T.F.paths.length;k++){const Q=T.F.paths[k], seen=new Set();
        for(let d=0;d<Q.len;d+=.25){const q=T.posAt(Q,d), x=Math.floor(q[0]), y=Math.floor(q[1]); if(x<0||y<0||x>=T.COLS||y>=T.ROWS||seen.has(x+','+y))continue; seen.add(x+','+y); o.fork++; if(chk(x,y)>6)o.forkChk++;}}
      const C=T.PIX.cols||[]; o.cols=C.length/2; o.colOnPath=0; o.colAway=0;
      for(let i=0;i<C.length;i+=2){const x=C[i], y=C[i+1]; if(isP(x-1,y-1)||isP(x,y-1)||isP(x-1,y)||isP(x,y))o.colOnPath++;
        let near=false; for(let dy=-2;dy<=1;dy++)for(let dx=-2;dx<=1;dx++)if(isP(x+dx,y+dy))near=true; if(!near)o.colAway++;}
      o.water=T.PIX.water?T.PIX.water.length/4:-1; o.paths=P.size; o.laid=T.PIX.laid;
      return o;},mv);
    ok(r.pix,'map '+mv+': the Drowned Nave is a pixel floor',r);
    ok(r.aisle>=.75&&r.plain>=.85,'map '+mv+': the path is the checkered aisle, the rest plain slate',r);
    ok(r.forks>=1&&r.fork>4&&r.forkChk>=r.fork*.75,'map '+mv+': every fork\'s detour is the checkered aisle too',r);
    ok(r.cols>=4&&!r.colOnPath&&!r.colAway,'map '+mv+': Gothic piers line the aisle a square back from it, none on it',[r.cols,r.colOnPath,r.colAway]);
    ok(r.water===r.paths,'map '+mv+': the lamplight glints on the aisle\'s water and nowhere else',[r.water,r.paths]);
    ok(r.laid>=20,'map '+mv+': rows of pews stand on the floor',r.laid);
  }
  /* a pew gives way to a ward built on its square and stands again when the ward is gone; a pier beside a ward breaks to its base; the
     floor laid again round them is the floor laid whole */
  const nv=await p.evaluate(()=>{const T=__t, o={}; T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=2; T.beginFloor(null); T.setP(true); T.run.ess=9999; T.render();
    const n0=T.PIX.laid, P=T.F.pathTiles, it={kind:'ward',type:'harpoon'}; o.n0=n0; o.track=T.PIX.track;
    for(let r=0;r<T.ROWS&&!o.q;r++)for(let c=0;c<T.COLS&&!o.q;c++){if(P.has(c+','+r)||T.placeProblem(it,c,r))continue;
      T.setSel(it); T.tryPlace(c,r); T.setSel(null); T.render(); T.boardArtSet('pixel');
      if(T.PIX.laid===n0-1)o.q=[c,r]; else{T.sellTower(T.F.towers[T.F.towers.length-1],true); T.render();}}
    if(o.q){T.boardArtSet('pixel'); const g=T.floorPx, W=g.canvas.width, H=g.canvas.height; o.n1=T.PIX.laid;
      T.sellTower(T.F.towers[T.F.towers.length-1],true); T.render(); const a=g.getImageData(0,0,W,H).data.slice(); T.boardArtSet('pixel'); const c=g.getImageData(0,0,W,H).data;
      let n=0; for(let i=0;i<a.length;i++)if(Math.abs(a[i]-c[i])>4)n++; o.diff=n; o.n2=T.PIX.laid;}
    const C=T.PIX.cols; o.s0=T.PIX.stumps; let best=null;
    for(let i=0;i<C.length;i+=2){const q=[C[i],C[i+1]-1]; if(P.has(q.join(','))||T.placeProblem(it,q[0],q[1]))continue; const d=Math.hypot(C[i]-T.F.lx,C[i+1]-T.F.ly); if(!best||d<best[2])best=[C[i],C[i+1],d];}
    T.setSel(it); T.tryPlace(best[0],best[1]-1); T.setSel(null); T.render(); o.s1=T.PIX.stumps;
    T.sellTower(T.F.towers[T.F.towers.length-1],true); T.render(); o.s2=T.PIX.stumps;
    return o;});
  ok(nv.track&&nv.q&&nv.n1===nv.n0-1&&nv.n2===nv.n0,'on the Nave, a pew gives way to a ward built on its square and stands again when it is gone',nv);
  ok(nv.diff<50,'the Nave laid again round a ward is the Nave laid whole',nv.diff);
  ok(nv.s1===nv.s0+1&&nv.s2===nv.s0,'on the Nave, a pier beside a ward shows only its broken base, and stands whole again when the ward is gone',nv);
  /* the Throat (pixel stair step 9), on both maps, the Gullet (Criss, 29 Nov 2026: direction 1, with the Ribcage's ribs turned to fangs):
     the path a sunken gullet of wet red flesh, darker than the pads of the floor; teeth along every side of the floor that meets it; great
     fangs lining it a square back from it, none on it; lamplight glinting on the gullet; veins across the floor whose glow is laid in
     the glow layer, on floor squares only */
  for(const mv of [0,1]){
    const r=await p.evaluate((mv)=>{const T=__t; T.setMapV(mv); T.newRun('lamplighter',0,{seed:9}); T.run.floor=3; T.beginFloor(null); T.setP(false);
      const o={pix:T.pixOn()}, g=T.floorPx, s=g.canvas.width/T.COLS, P=T.F.pathTiles, isP=(x,y)=>P.has(x+','+y);
      const Lu=(x,y,w,h)=>{const d=g.getImageData(Math.floor(x),Math.floor(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))).data; let t=0; for(let i=0;i<d.length;i+=4)t+=d[i]*.299+d[i+1]*.587+d[i+2]*.114; return t/(d.length/4);};
      const mid=(x,y)=>Lu((x+.3)*s,(y+.3)*s,.4*s,.4*s), ps=[], fs=[];
      for(let y=0;y<T.ROWS;y++)for(let x=0;x<T.COLS;x++)(isP(x,y)?ps:fs).push(mid(x,y));
      const med=a=>a.slice().sort((u,v)=>u-v)[a.length>>1]; o.medP=med(ps); o.medF=med(fs); o.gullet=ps.filter(v=>v<o.medF-10).length/ps.length;
      const C=T.PIX.cols||[]; o.cols=C.length/2; o.colOnPath=0; o.colAway=0;
      for(let i=0;i<C.length;i+=2){const x=C[i], y=C[i+1]; if(isP(x-1,y-1)||isP(x,y-1)||isP(x-1,y)||isP(x,y))o.colOnPath++;
        let near=false; for(let dy=-2;dy<=1;dy++)for(let dx=-2;dx<=1;dx++)if(isP(x+dx,y+dy))near=true; if(!near)o.colAway++;}
      o.water=T.PIX.water?T.PIX.water.length/4:-1; o.paths=P.size; o.edged=T.PIX.edged;
      o.sides=0; for(let y=0;y<T.ROWS;y++)for(let x=0;x<T.COLS;x++){if(isP(x,y))continue; for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){const X=x+dx, Y=y+dy; if(X>=0&&Y>=0&&X<T.COLS&&Y<T.ROWS&&isP(X,Y))o.sides++;}}
      const G=T.PIX.glows, ts=T.PIX.TS; o.veins=G.length/5; o.veinOnPath=0; for(let i=0;i<G.length;i+=5)if(isP(Math.floor(G[i+1]/ts),Math.floor(G[i+2]/ts)))o.veinOnPath++;
      const gc=T.glowCv; o.glowSize=!!gc&&gc.width===g.canvas.width&&gc.height===g.canvas.height;
      if(gc){const d=gc.getContext('2d').getImageData(0,0,gc.width,gc.height).data; let n=0; for(let i=0;i<d.length;i+=4)if(d[i+3]&&d[i]>150&&d[i+1]<80)n++; o.red=n;}
      return o;},mv);
    ok(r.pix,'map '+mv+': the Throat is a pixel floor',r);
    ok(r.gullet>=.8&&r.medP<r.medF-10,'map '+mv+': the path is the sunken gullet, darker than the pads of flesh',r);
    ok(r.edged>=r.sides&&r.sides>20,'map '+mv+': teeth line every side of the floor that meets the gullet',[r.edged,r.sides]);
    ok(r.cols>=4&&!r.colOnPath&&!r.colAway,'map '+mv+': great fangs line the gullet a square back from it, none on it',[r.cols,r.colOnPath,r.colAway]);
    ok(r.water===r.paths,'map '+mv+': the lamplight glints on the wet gullet and nowhere else',[r.water,r.paths]);
    ok(r.veins>=6&&!r.veinOnPath&&r.glowSize&&r.red>200,'map '+mv+': veins cross the floor, and their glow is laid in the glow layer, the board\'s size',r);
  }
  /* a fang beside a ward breaks to its base and stands whole again when the ward is gone; a vein under a ward stays (flat), so the glow
     layer, laid once a floor, still matches; the floor laid again round them is the floor laid whole */
  const th=await p.evaluate(()=>{const T=__t, o={}; T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=3; T.beginFloor(null); T.setP(true); T.run.ess=9999; T.render();
    const P=T.F.pathTiles, it={kind:'ward',type:'harpoon'}, C=T.PIX.cols, g=T.floorPx, W=g.canvas.width, H=g.canvas.height; o.track=T.PIX.track; o.s0=T.PIX.stumps; let best=null;
    for(let i=0;i<C.length;i+=2){const q=[C[i],C[i+1]-1]; if(P.has(q.join(','))||T.placeProblem(it,q[0],q[1]))continue; const d=Math.hypot(C[i]-T.F.lx,C[i+1]-T.F.ly); if(!best||d<best[2])best=[C[i],C[i+1],d];}
    const v0=T.PIX.glows.length;
    T.setSel(it); T.tryPlace(best[0],best[1]-1); T.setSel(null); T.render(); o.s1=T.PIX.stumps;
    T.sellTower(T.F.towers[T.F.towers.length-1],true); T.render(); o.s2=T.PIX.stumps;
    const a=g.getImageData(0,0,W,H).data.slice(); T.boardArtSet('pixel'); const c=g.getImageData(0,0,W,H).data;
    let n=0; for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-c[i])>4)n++; o.diff=n; o.veinsSame=T.PIX.glows.length===v0;
    let vq=null; const G=T.PIX.glows, ts=T.PIX.TS; for(let i=0;i<G.length&&!vq;i+=5){const x=Math.floor(G[i+1]/ts), y=Math.floor(G[i+2]/ts); if(!P.has(x+','+y)&&!T.placeProblem(it,x,y))vq=[x,y];}
    if(vq){T.setSel(it); T.tryPlace(vq[0],vq[1]); T.setSel(null); T.render(); o.vein=T.PIX.glows.length===v0;}
    return o;});
  ok(th.track&&th.s1===th.s0+1&&th.s2===th.s0,'on the Throat, a fang beside a ward shows only its broken base, and stands whole again when the ward is gone',th);
  ok(th.diff<50&&th.veinsSame,'the Throat laid again round a ward is the Throat laid whole',th);
  ok(th.vein,'a vein under a ward stays, so its glow still matches the floor',th);
  /* the Abyssal Heart (pixel stair step 10), on both maps, the Abyss (Criss, 30 Nov 2026: direction 2, "go all out on it"): the path is
     the void itself, darker than the shattered glass of the floor; the glass broken off along every side of the floor that meets it; no
     lamplight glinting on the void; stars and motes over the path's squares only; eyes in the floor, none on the path, and the frames
     they open with; fissures whose glow (and the plinth's violet ring) is laid in the glow layer, on floor squares only */
  for(const mv of [0,1]){
    const r=await p.evaluate((mv)=>{const T=__t; T.setMapV(mv); T.newRun('lamplighter',0,{seed:9}); T.run.floor=4; T.beginFloor(null); T.setP(false);
      const o={pix:T.pixOn()}, g=T.floorPx, s=g.canvas.width/T.COLS, P=T.F.pathTiles, isP=(x,y)=>P.has(x+','+y);
      const Lu=(x,y,w,h)=>{const d=g.getImageData(Math.floor(x),Math.floor(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))).data; let t=0; for(let i=0;i<d.length;i+=4)t+=d[i]*.299+d[i+1]*.587+d[i+2]*.114; return t/(d.length/4);};
      const mid=(x,y)=>Lu((x+.3)*s,(y+.3)*s,.4*s,.4*s), ps=[], fs=[];
      for(let y=0;y<T.ROWS;y++)for(let x=0;x<T.COLS;x++)(isP(x,y)?ps:fs).push(mid(x,y));
      const med=a=>a.slice().sort((u,v)=>u-v)[a.length>>1]; o.medP=med(ps); o.medF=med(fs); o.void=ps.filter(v=>v<o.medF*.6).length/ps.length;
      o.cols=(T.PIX.cols||[]).length; o.water=T.PIX.water?T.PIX.water.length:-1; o.paths=P.size; o.edged=T.PIX.edged;
      o.sides=0; for(let y=0;y<T.ROWS;y++)for(let x=0;x<T.COLS;x++){if(isP(x,y))continue; for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){const X=x+dx, Y=y+dy; if(X>=0&&Y>=0&&X<T.COLS&&Y<T.ROWS&&isP(X,Y))o.sides++;}}
      const V=T.PIX.voids; o.voids=V.length/4; o.voidOff=0; for(let i=0;i<V.length;i+=4)if(!isP(V[i],V[i+1]))o.voidOff++;
      const A=T.PIX.anims; o.eyes=A.length/6; o.eyeOnPath=0; for(let i=0;i<A.length;i+=6)if(isP(A[i+4],A[i+5]))o.eyeOnPath++; o.frames=(T.PIX.animR||[]).length;
      const G=T.PIX.glows, ts=T.PIX.TS; o.glows=G.length/5; o.glowOnPath=0;
      for(let i=0;i<G.length;i+=5){const x=Math.floor(G[i+1]/ts), y=Math.floor(G[i+2]/ts); if(isP(x,y)&&Math.hypot(x+.5-T.F.lx,y+.5-T.F.ly)>1.5)o.glowOnPath++;}
      const gc=T.glowCv; o.glowSize=!!gc&&gc.width===g.canvas.width&&gc.height===g.canvas.height;
      if(gc){const d=gc.getContext('2d').getImageData(0,0,gc.width,gc.height).data; let n=0; for(let i=0;i<d.length;i+=4)if(d[i+3]&&d[i+2]>150&&d[i]>80&&d[i+1]<110)n++; o.violet=n;}
      return o;},mv);
    ok(r.pix,'map '+mv+': the Abyssal Heart is a pixel floor',r);
    ok(r.void>=.8&&r.medP<r.medF*.6,'map '+mv+': the path is the void, darker than the glass of the floor',r);
    ok(r.edged>=r.sides&&r.sides>20,'map '+mv+': the glass is broken off along every side of the floor that meets the void',[r.edged,r.sides]);
    ok(!r.cols&&r.water===0,'map '+mv+': no columns, and no lamplight glinting on the void',[r.cols,r.water]);
    ok(r.voids>=r.paths-12&&r.voids<=r.paths&&!r.voidOff,'map '+mv+': stars and motes over the void\'s squares, and nowhere else',[r.voids,r.paths,r.voidOff]);
    ok(r.eyes>=2&&!r.eyeOnPath&&r.frames===16,'map '+mv+': eyes lie shut in the floor, none on the path, with the frames they open in',r);
    ok(r.glows>=5&&!r.glowOnPath&&r.glowSize&&r.violet>200,'map '+mv+': fissures and the plinth\'s ring glow in the glow layer, the board\'s size',r);
  }
  /* what moves (pixAnim): an eye opens in its own time and shuts again; the board drawn with it open differs from the board drawn with it
     shut; under Reduce Motion and in Lite it stays as the floor laid it. A ward on its square keeps it shut. The Primordial is its sheet
     (256 px, eight frames), its frames move, and its aura draws round it, but not in Lite */
  const he=await p.evaluate(()=>{const T=__t, o={}; T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=4; T.beginFloor(null); T.setP(false); T.setLite(false);
    const A=T.PIX.anims, cv=document.getElementById('board'), c=cv.getContext('2d'), u=cv.width/T.COLS, ts=T.PIX.TS;
    const x=A[0]/ts, y=A[1]/ts, h=A[3], E=T.EYE_T, at=t=>((t-h*E)%E+E)%E;
    const shot=t=>{T.F.time=t; T.render(); const d=c.getImageData(Math.round((x-.4)*u),Math.round((y-.3)*u),Math.round(.8*u),Math.round(.6*u)).data; let k=0; for(let i=0;i<d.length;i+=4)k=(k*31+d[i]+d[i+1]*3+d[i+2]*7)>>>0; return k;};
    o.f0=T.eyeFrame(0,at(10)); o.f8=T.eyeFrame(0,at(1.9)); o.shut=shot(at(10)+26); o.open=shot(at(1.9)+26);
    /* held still: the board at the open time is the board with no eyes drawn over the floor at all */
    const bare=t=>{const keep=A.slice(); A.length=0; const k=shot(t); for(const v of keep)A.push(v); return k;};
    T.setLite(true); o.liteOpen=shot(at(1.9)+26); o.liteBare=bare(at(1.9)+26); T.setLite(false);
    const B=T.ART_PX.boss2; o.prim=!!T.artOf('boss2').pix&&B.fs===256&&B.n===8&&B.img.width===256*8; o.fx=!!T.PIX.fx.primB&&!!T.PIX.fx.primF;
    const pc=document.createElement('canvas'); pc.width=pc.height=200; const q=pc.getContext('2d');
    const draw=(tm)=>{q.setTransform(1,0,0,1,0,0); q.clearRect(0,0,200,200); q.setTransform(30,0,0,30,100,100); T.drawCreature(q,'boss2',0,0,.75,tm,{}); q.setTransform(1,0,0,1,0,0); const d=q.getImageData(0,0,200,200).data; let k=0; for(let i=0;i<d.length;i+=4)k=(k*31+d[i]+d[i+1]*3+d[i+2]*7+d[i+3])>>>0; return k;};
    o.p0=draw(0); o.p1=draw(1.3); T.setLite(true); o.pl0=draw(0); T.setLite(false);
    return o;});
  ok(he.f0===0&&he.f8===8,'an eye is shut most of its cycle and wide open in it',he);
  ok(he.open!==he.shut,'an eye opening in the floor is drawn over it',he);
  ok(he.liteOpen===he.liteBare,'in Lite the eyes stay shut, as the floor laid them',he);
  {const p2=await b.newPage({viewport:{width:412,height:860},reducedMotion:'reduce'}); await p2.goto('file://'+process.argv[2]); await p2.waitForTimeout(600);
    const rm=await p2.evaluate(()=>{const T=__t, o={}; T.boardArtSet('pixel'); T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=4; T.beginFloor(null); T.setP(false); T.setLite(false);
      const A=T.PIX.anims, cv=document.getElementById('board'), c=cv.getContext('2d'), u=cv.width/T.COLS, ts=T.PIX.TS, x=A[0]/ts, y=A[1]/ts, h=A[3], E=T.EYE_T, t=((1.9-h*E)%E+E)%E+26;
      const shot=()=>{T.F.time=t; T.render(); const d=c.getImageData(Math.round((x-.4)*u),Math.round((y-.3)*u),Math.round(.8*u),Math.round(.6*u)).data; let k=0; for(let i=0;i<d.length;i+=4)k=(k*31+d[i]+d[i+1]*3+d[i+2]*7)>>>0; return k;};
      o.open=shot(); const keep=A.slice(); A.length=0; o.bare=shot(); for(const v of keep)A.push(v); return o;});
    ok(rm.open===rm.bare,'under Reduce Motion the eyes stay shut, as the floor laid them',rm);
    await p2.close();}
  ok(he.prim&&he.fx,'the Primordial is a 256 px sheet of eight frames, and its aura is loaded',he);
  ok(he.p0!==he.p1&&he.pl0!==he.p0,'the Primordial moves, and its aura is left out in Lite',he);
  /* the rifts alive (pixel stair step 11, Criss's direction A, the wound): on every pixel floor the floor's own rift is drawn as big as it
     needs to span the path (riftW), and every frame its hole churns in the floor's colour under its rim (PIX_SRC.rifts); a rift a Herald
     or a boss is about to climb out of churns red, ringed in red pixels with its sign; something climbing out bursts out of it once.
     The painted board keeps the painted swirl; Lite and Reduce Motion are tested below */
  const rf=await p.evaluate(()=>{const T=__t, o={floors:[]}, cv=document.getElementById('board'), c=cv.getContext('2d');
    const at=(x,y,u)=>{const d=c.getImageData(Math.max(0,Math.round((x-.9)*u)),Math.max(0,Math.round((y-.9)*u)),Math.round(1.8*u),Math.round(1.8*u)).data; let k=0; for(let i=0;i<d.length;i+=4)k=(k*31+d[i]+d[i+1]*3+d[i+2]*7)>>>0; return k;};
    for(let fl=0;fl<5;fl++){T.boardArtSet('pixel'); T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=fl; T.beginFloor(null); T.setP(false);
      const deco=T.THEMES?T.THEMES[fl].deco:['cistern','ossuary','nave','throat','heart'][fl], im=T.PIX.rifts[deco], u=cv.width/T.COLS, [x,y]=T.F.paths[0].start, q={deco};
      q.sheet=!!im&&im.width===768&&im.height===288; q.w=T.PIX_FLOOR[deco].riftW;
      const only=t=>{c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cv.width,cv.height); c.setTransform(u,0,0,u,0,0); T.drawRifts(t,[],true); T.drawRifts(t,[],false); c.setTransform(1,0,0,1,0,0); return at(x,y,u);};
      q.a=only(5); q.b=only(5.26); q.empty=(()=>{c.clearRect(0,0,cv.width,cv.height); return at(x,y,u);})();
      o.floors.push(q);}
    /* a Herald or a boss due: the Throat's last wave is the Keeper Below's */
    T.newRun('lamplighter',0,{seed:9}); T.run.floor=3; T.beginFloor(null); T.setP(false); const u=cv.width/T.COLS;
    const bw=T.F.def.waves.findIndex(w=>w.some(g=>T.FOES[g[0]]&&T.FOES[g[0]].boss)); const gate=Math.min(T.F.def.waves[bw].find(g=>T.FOES[g[0]].boss)[4]||0,T.F.nRoots-1), [gx,gy]=T.F.paths[gate].start;
    T.F.wave=bw-1>=0?bw-1:0; T.F.time=5; T.render(); o.calm=at(gx,gy,u); T.F.wave=bw; T.render(); o.due=at(gx,gy,u);
    /* something climbs out */
    T.F.phase='wave'; T.F.waveT=0; T.F.queue=[{t:0,type:'crawler',gate:0}]; T.update(1/30); o.emerge=T.F.fx.filter(f=>f.k==='emerge').length;
    T.boardArtSet('painted'); T.newRun('lamplighter',0,{seed:9}); T.run.floor=3; T.beginFloor(null); T.setP(false); T.F.phase='wave'; T.F.waveT=0; T.F.queue=[{t:0,type:'crawler',gate:0}]; T.update(1/30);
    o.paintedEmerge=T.F.fx.filter(f=>f.k==='emerge').length; T.F.time=5; T.render(); o.painted=at(gx,gy,u); T.boardArtSet('pixel');
    return o;});
  ok(rf.floors.every(q=>q.sheet&&q.w>=1.7),'every floor\'s rift has its sheet, and is drawn big enough to span the path',rf.floors);
  ok(rf.floors.every(q=>q.a!==q.b&&q.a!==q.empty),'on every pixel floor the rift churns',rf.floors);
  ok(rf.calm!==rf.due,'a rift a Herald or a boss is about to climb out of is marked',rf);
  ok(rf.emerge===1&&rf.paintedEmerge===0,'something climbing out of a rift bursts out of it on a pixel floor, not on the painted board',rf);
  {const p2=await b.newPage({viewport:{width:412,height:860},reducedMotion:'reduce'}); await p2.goto('file://'+process.argv[2]); await p2.waitForTimeout(600);
    await p2.waitForFunction(()=>__t.PIX.ready&&Object.keys(__t.PIX.rifts).length===5,null,{timeout:20000});   /* the art loads after the page: under load it can be later than 600 ms */
    const rm=await p2.evaluate(()=>{const T=__t, o={}, cv=document.getElementById('board'), c=cv.getContext('2d'); T.boardArtSet('pixel'); T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=3; T.beginFloor(null); T.setP(false); T.setLite(false);
      const u=cv.width/T.COLS, [x,y]=T.F.paths[0].start, at=()=>{const d=c.getImageData(Math.max(0,Math.round((x-.9)*u)),Math.max(0,Math.round((y-.9)*u)),Math.round(1.8*u),Math.round(1.8*u)).data; let k=0; for(let i=0;i<d.length;i+=4)k=(k*31+d[i]+d[i+1]*3+d[i+2]*7)>>>0; return k;};
      /* the rifts alone (the fog drifts with time under Reduce Motion too, older than this): a cleared board, the rifts drawn on it, under
         and over the dark, at two times */
      const only=t=>{c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cv.width,cv.height); const s=cv.width/T.COLS; c.setTransform(s,0,0,s,0,0); T.drawRifts(t,[],true); T.drawRifts(t,[],false); c.setTransform(1,0,0,1,0,0); return at();};
      o.a=only(5); o.b=only(5.26); c.clearRect(0,0,cv.width,cv.height); o.empty=at();
      T.F.phase='wave'; T.F.waveT=0; T.F.queue=[{t:0,type:'crawler',gate:0}]; T.update(1/30); o.emerge=T.F.fx.filter(f=>f.k==='emerge').length; return o;});
    ok(rm.a===rm.b&&rm.a!==rm.empty&&rm.emerge===0,'under Reduce Motion the rifts hold still and nothing bursts out of them',rm);
    await p2.close();}
  /* the Heralds (pixel stair step 11; Criss: the Last Keeper 7, the Bellfather 4, a new Tithe-taker): each a sheet of 128 px frames that
     walks; the Bellfather's hammer swings into its bell over the moment before it tolls and back after; the Last Keeper's light is
     corrupted (faint, cold) with the sheets on */
  const hr=await p.evaluate(()=>{const T=__t, o={}; T.boardArtSet('pixel'); T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=1; T.beginFloor(null); T.setP(false);
    o.sheets=['lastkeeper','tithetaker','bellfather'].map(k=>{const A=T.ART_PX[k]; return A.ready&&A.fs===128&&A.img.width===128*A.n&&!!A.wseq;});
    const L=T.F.paths[0]; const b=T.spawnFoe('bellfather',0,L.len*.3), k=T.spawnFoe('lastkeeper',0,L.len*.5); const A=T.ART_PX.bellfather;
    b.bellT=2; b.tollT=0; o.walk=A.act(b); b.bellT=.2; o.swing=A.act(b); b.bellT=.01; o.hit=A.act(b); b.bellT=5; b.tollT=.45; o.back=A.act(b); b.tollT=.05; o.rest=A.act(b);
    o.corrupt=T.lightsNow().some(l=>l.corrupt);
    return o;});
  ok(hr.sheets.every(Boolean),'the three Heralds are sheets that walk',hr);
  ok(hr.walk===-1&&hr.swing>8&&hr.swing<14&&hr.hit>=13&&hr.back>=12&&hr.rest<=9,'the Bellfather swings its hammer into the bell as it tolls, and back',hr);
  ok(hr.corrupt,'the Last Keeper carries a corrupted light',hr);
  /* the Weir and the fork's marks (pixel stair step 11; Criss: B5, standing straight across the way it shuts, either way; marker 1):
     on a pixel floor the Weir is its sheet, seen from the front across a way up or down and end-on across one left or right, dark when it is
     out and wrecked when a Behemoth has smashed it; the chevrons are art pixels */
  const wr=await p.evaluate(()=>{const T=__t, o={}; T.boardArtSet('pixel'); T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=1; T.beginFloor(null); T.setP(false);
    const A=T.WEIR_PX, fk=T.F.forks[0]; o.ready=A.ready&&A.img.width===A.cell*6;
    const cv=document.createElement('canvas'); cv.width=cv.height=256; const c=cv.getContext('2d');
    const draw=t=>{c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,256,256); c.setTransform(64,0,0,64,128-fk.x*64,128-fk.y*64); const r=T.pixWeir(c,t); c.setTransform(1,0,0,1,0,0);
      const d=c.getImageData(0,0,256,256).data; let k=0, n=0, y0=999, x0=999, x1=-1; for(let i=0;i<d.length;i+=4)if(d[i+3]){k=(k*31+d[i]+d[i+1]*3)>>>0; n++; const q=i/4, x=q%256, y=q/256|0; y0=Math.min(y0,y); x0=Math.min(x0,x); x1=Math.max(x1,x);} return {r,k,n,w:x1-x0,h:256-y0};};
    const t={c:fk.c,r:fk.r,x:fk.x,y:fk.y,open:0}; o.a=draw(t); t.open=1; o.b=draw(t); t.dark=true; o.dark=draw(t); t.dark=false; t.smashed=true; o.sm=draw(t);
    o.dirs=fk.dirs; return o;});
  const horiz=(d)=>d[0]!==0;
  ok(wr.ready&&wr.a.r&&wr.b.r,'the Weir is drawn from its sheet on a pixel floor',wr);
  ok(wr.a.k!==wr.b.k&&(horiz(wr.dirs[1])?wr.a.w<wr.b.w:wr.a.w>wr.b.w),'it stands across the way it shuts: from the front across a way up or down, end-on across one left or right',wr);
  ok(wr.dark.k!==wr.b.k&&wr.sm.k!==wr.b.k&&wr.sm.k!==wr.dark.k,'gone dark it is dark, and smashed its doors lie wrecked',wr);
  {const p2=await b.newPage({viewport:{width:412,height:860},reducedMotion:'reduce'}); await p2.goto('file://'+process.argv[2]); await p2.waitForFunction(()=>__t.PIX.ready,null,{timeout:20000});
    const rm=await p2.evaluate(()=>{const T=__t, o={}, cv=document.getElementById('board'), c=cv.getContext('2d'); T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=1; T.beginFloor(null); T.setP(false);
      const u=cv.width/T.COLS, at=()=>{const d=c.getImageData(0,0,cv.width,cv.height).data; let k=0; for(let i=0;i<d.length;i+=4)k=(k*31+d[i]+d[i+1]*3+d[i+3])>>>0; return k;};
      const only=(art,t)=>{T.boardArtSet(art); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cv.width,cv.height); c.setTransform(u,0,0,u,0,0); T.drawForkMarks(t); c.setTransform(1,0,0,1,0,0); return at();};
      o.px=[only('pixel',5),only('pixel',5.4)]; o.pt=[only('painted',5),only('painted',5.4)]; T.boardArtSet('pixel'); return o;});
    ok(rm.px[0]===rm.px[1]&&rm.pt[0]===rm.pt[1],'under Reduce Motion the fork\'s chevrons hold still, pixel and painted',rm);
    await p2.close();}
  /* the Ossuary redone with PixelLab (Criss, 1 Dec 2026: B): its floor squares are PixelLab's hexes, a hex across a square's edge the
     same in every square, so any square meets any other with no seam; four pyramids of skulls, spread over the whole floor */
  const os=await p.evaluate(async()=>{const T=__t; for(let i=0;i<50&&!T.PIX.props.ossuary;i++)await new Promise(r=>setTimeout(r,100));
    const im=T.PIX.props.ossuary, D=T.PIX_FLOOR.ossuary, cv=document.createElement('canvas'); cv.width=im.width; cv.height=im.height;
    const c=cv.getContext('2d'); c.drawImage(im,0,0); const ring=r=>{const d=c.getImageData(r[0],r[1],r[2],r[3]).data, w=r[2]; let s='';
      for(let y=0;y<r[3];y++)for(let x=0;x<w;x++)if(!x||!y||x===w-1||y===r[3]-1){const i=(y*w+x)*4; s+=d[i]+','+d[i+1]+','+d[i+2]+';';} return s;};
    const rings=D.at.slab.map(ring), low=[];
    for(const mv of [0,1,2]){T.boardArtSet('pixel'); T.setMapV(mv); T.newRun('lamplighter',0,{seed:9}); T.run.floor=1; T.beginFloor(null); T.setP(false); T.render();
      const C=T.PIX.cols; let n=0, near=99; for(let i=1;i<C.length;i+=2){if(C[i]>T.ROWS/2)n++; for(let j=i+2;j<C.length;j+=2)near=Math.min(near,Math.hypot(C[i-1]-C[j-1],C[i]-C[j]));} low.push([n,C.length/2,near]);}
    return {n:D.at.slab.length, same:rings.every(r=>r===rings[0]), cols:D.at.col.length, low};});
  ok(os.n===8&&os.same&&os.cols===4,'the Ossuary floor squares all share their edges, so any meets any; four pyramids',os);
  ok(os.low.every(([n,t,near])=>n>=3&&near>=2.2)&&os.low.reduce((s,v)=>s+v[1],0)>=26,'the pyramids of the Ossuary spread down the floor too, not only along its top (Criss, 1 Dec 2026)',os);
  const rest=await p.evaluate(()=>{const T=__t, o={}; T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); const HT=T.PIX.tiles.heart; delete T.PIX.tiles.heart; T.run.floor=4; T.beginFloor(null); o.nave=T.pixOn(); o.art=!!T.artOf('gnasher').pix; T.PIX.tiles.heart=HT;
    T.run.floor=0; T.beginFloor(null); T.boardArtSet('painted'); o.off=T.pixOn(); o.artOff=!!T.artOf('gnasher').pix; o.st=localStorage.getItem('ll-board'); T.setP(false); for(let i=0;i<5;i++)T.render(); return o;});
  ok(!rest.nave&&rest.art,'a floor with no pixel tiles (since step 10 every floor has them, so the test takes away the Heart tiles) keeps its painted tiles; its creatures come from their sheets (step 6b)',rest);
  ok(!rest.off&&!rest.artOff&&/painted/.test(rest.st||''),'turned off, the paint is back',rest);
  /* the five kit lamps (pixel stair step 1): on a pixel Cistern the board's lamp is drawn from its kit's sheet, each unlike the others
     and unlike the paint; icons and the descent map (no board flag) stay painted; another floor, or the painted board, is untouched;
     the Bellringer's bell swings as it tolls; under Reduce Motion the flame holds one frame */
  const lampProbe=()=>{const T=__t, cv=document.createElement('canvas'); cv.width=cv.height=120; const c=cv.getContext('2d');
    window.__lampImg=(k,board,tm)=>{c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,120,120); c.setTransform(60,0,0,60,60,72); T.drawLamp(c,0,0,tm,1,k,board);
      c.setTransform(1,0,0,1,0,0); const d=c.getImageData(0,0,120,120).data; let h=0, n=0; for(let i=0;i<d.length;i+=4){h=(h*31+d[i]+d[i+1]*3+d[i+2]*7+d[i+3]*11)>>>0; if(d[i+3])n++;} return h+':'+n;};};
  const kits=['lamplighter','whaler','occultist','galvanist','bellringer'];
  const lamps=await p.evaluate(([kits,probe])=>{eval('('+probe+')')(); const T=__t, o={px:{},pt:{},ready:{},anim:{}}; T.setMapV(0); T.boardArtSet('pixel');
    for(const k of kits){T.newRun(k,0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true); T.F.lampRing=0; o.on=T.pixOn(); o.ready[k]=T.LAMP_PX[k].ready;
      o.px[k]=__lampImg(k,true,1); o.pt[k]=__lampImg(k,false,1); o.anim[k]=new Set([.1,.3,.5,.7,.9].map(tm=>__lampImg(k,true,tm))).size;
      for(let i=0;i<5;i++)T.render();}
    T.F.lampRing=1; o.toll=__lampImg('bellringer',true,1.2); T.F.lampRing=0;
    T.newRun('galvanist',0,{seed:9}); const HT=T.PIX.tiles.heart; delete T.PIX.tiles.heart; T.run.floor=4; T.beginFloor(null); o.oss=T.pixOn(); o.ossSame=__lampImg('galvanist',true,1)===__lampImg('galvanist',false,1); T.PIX.tiles.heart=HT;
    T.run.floor=0; T.beginFloor(null); T.boardArtSet('painted'); o.offSame=__lampImg('galvanist',true,1)===__lampImg('galvanist',false,1); return o;},[kits,lampProbe.toString()]);
  ok(lamps.on&&kits.every(k=>lamps.ready[k]),'the five kit lamps load',lamps.ready);
  ok(new Set(kits.map(k=>lamps.px[k])).size===5,'on a pixel Cistern each kit draws its own lamp',lamps.px);
  ok(kits.every(k=>lamps.px[k]!==lamps.pt[k]),'the board\'s lamp is the sheet, not the paint; a call without the board flag is painted',lamps);
  ok(kits.every(k=>lamps.anim[k]>1),'every lamp moves: the flame flickers',lamps.anim);
  ok(lamps.toll!==lamps.px.bellringer,'the Bellringer\'s bell swings and its crack burns as it tolls',lamps.toll);
  ok(!lamps.oss&&lamps.ossSame,'a floor with no pixel tiles draws the painted lamp',lamps);
  ok(lamps.offSame,'with the painted board chosen, the lamp is painted',lamps);
  {const p2=await b.newPage({viewport:{width:412,height:860},reducedMotion:'reduce'}); await p2.goto('file://'+process.argv[2]); await p2.waitForTimeout(600);
    const rm=await p2.evaluate(([kits,probe])=>{eval('('+probe+')')(); const T=__t, o={}; T.boardArtSet('pixel');
      for(const k of kits){T.newRun(k,0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true); T.F.lampRing=1; o[k]=new Set([.1,.3,.5,.7,.9].map(tm=>__lampImg(k,true,tm))).size;} return o;},[kits,lampProbe.toString()]);
    ok(kits.every(k=>rm[k]===1),'under Reduce Motion each lamp holds one frame, and the bell does not swing',rm);
    await p2.close();}
  /* the base wards (pixel stair step 2): on a pixel Cistern each draws from its sheet, unlike its paint; cut off from the light it
     holds still, and the effigy, censer and coil show their dark frame; the trap snaps shut; a capstone lays its ring; every candle is a
     kit's own and stays painted (steps 3 and 4) while every kit's harpoon is the pixel ballista; tray icons, other floors and the
     painted board are untouched; under Reduce Motion each holds one frame */
  const wardProbe=()=>{const T=__t;
    /* a fresh canvas each time: the painted wards leave line caps and joins behind them */
    window.__wardImg=(type,o,tm,icon)=>{const cv=document.createElement('canvas'); cv.width=cv.height=120; const c=cv.getContext('2d'), t=Object.assign({kind:'ward',type,x:0,y:0,c:0,r:0,ang:-.7,dur:1,max:1,ring:0,br:{},cd:0,snap:0,ping:0,recoil:0},o||{});
      c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,120,120); c.setTransform(90,0,0,90,60,70); T.drawWard(c,t,tm,!!icon);
      c.setTransform(1,0,0,1,0,0); const d=c.getImageData(0,0,120,120).data; let h=0, n=0; for(let i=0;i<d.length;i+=4){h=(h*31+d[i]+d[i+1]*3+d[i+2]*7+d[i+3]*11)>>>0; if(d[i+3])n++;} return h+':'+n;};};
  const W10=['harpoon','salt','chime','trap','tithe','effigy','censer','coil','lance'], LOOPS=['chime','tithe','effigy','censer','coil'], DARKS=['effigy','censer','coil'], KITS5=['lamplighter','whaler','occultist','galvanist','bellringer'];
  const wards=await p.evaluate(([W10,LOOPS,DARKS,KITS5,probe])=>{eval('('+probe+')')(); const T=__t, o={ready:{},px:{},pt:{},icon:{},dark:{},darkStill:{},anim:{}}; T.setMapV(0);
    const at=(art,kit,floor)=>{T.boardArtSet(art); T.newRun(kit,0,{seed:9}); T.run.floor=floor; T.beginFloor(null); T.setP(true);};
    at('painted','bellringer',0); for(const w of W10){o.pt[w]=__wardImg(w,null,1); o.icon[w]=__wardImg(w,null,1,true);}
    o.ptCandle={}; for(const k of KITS5)o.ptCandle[k]=__wardImg('candle',{kit:k},1); o.ptHarpLamp=__wardImg('harpoon',{kit:'lamplighter'},1);
    at('pixel','bellringer',0); o.on=T.pixOn(); o.cap=T.WARD_CAP.ready;
    for(const w of W10){o.ready[w]=T.WARD_PX[w].ready; o.px[w]=__wardImg(w,null,1); o.icon[w]=o.icon[w]===__wardImg(w,null,1,true);
      o.dark[w]=__wardImg(w,{dark:true},1); o.darkStill[w]=new Set([.1,.3,.5,.7,.9].map(tm=>__wardImg(w,{dark:true},tm))).size;
      o.anim[w]=new Set([.1,.3,.5,.7,.9,1.3,1.7].map(tm=>__wardImg(w,null,tm))).size;}
    o.capOn=__wardImg('chime',{br:{a:3}},1)!==__wardImg('chime',{br:{a:2}},1);
    o.sprung=__wardImg('trap',{cd:2},1)!==o.px.trap; o.snap=__wardImg('trap',{cd:2,snap:.3},1)!==__wardImg('trap',{cd:2},1);
    o.turn=__wardImg('harpoon',{ang:1.2},1)!==o.px.harpoon&&__wardImg('lance',{ang:1.2},1)!==o.px.lance; o.kick=__wardImg('lance',{recoil:.3},1)!==o.px.lance;
    o.fade=__wardImg('salt',{dur:.3},1)!==o.px.salt; o.ring=__wardImg('chime',{ring:.3},1)!==o.px.chime;
    o.candles=__wardImg('candle',{kit:'bellringer'},1)===o.ptCandle.bellringer&&['occultist','galvanist'].every(k=>__wardImg('candle',{kit:k},1)!==o.ptCandle[k]); o.lampHarp=__wardImg('harpoon',{kit:'lamplighter'},1)!==o.ptHarpLamp;
    /* all nine on the board through a stretch of a wave, near the lamp, salt and trap on the channel */
    for(const type of W10){const it={kind:'ward',type}; let best=null,bd=1e9;
      for(let r=0;r<T.ROWS;r++)for(let c=0;c<T.COLS;c++){if(T.placeProblem(it,c,r)||T.F.towers.some(t=>t.c===c&&t.r===r))continue; const d=Math.hypot(c+.5-T.F.lx,r+.5-T.F.ly); if(d>1.2&&d<bd){bd=d; best=[c,r];}}
      if(best){T.run.ess=9999; T.setSel(it); T.tryPlace(best[0],best[1]); T.setSel(null);}}
    o.placed=W10.filter(w=>T.F.towers.some(t=>t.type===w)).length;
    T.setP(false); T.F.phase='wave'; T.F.queue=[{t:0,type:'crawler',gate:0},{t:.5,type:'crawler',gate:0}];
    for(let i=0;i<120;i++){T.update(1/30); T.render();}
    T.F.towers.length=0; for(let i=0;i<5;i++)T.render();
    {const HT=T.PIX.tiles.heart; delete T.PIX.tiles.heart; at('pixel','bellringer',4); o.oss=T.pixOn(); o.ossSame=W10.every(w=>__wardImg(w,null,1)===o.pt[w]); T.PIX.tiles.heart=HT;}
    at('painted','bellringer',0); o.offSame=W10.every(w=>__wardImg(w,null,1)===o.pt[w]); return o;},[W10,LOOPS,DARKS,KITS5,wardProbe.toString()]);
  ok(wards.on&&wards.cap&&W10.every(w=>wards.ready[w]),'the nine base wards load',wards.ready);
  ok(W10.every(w=>wards.px[w]!==wards.pt[w]),'on a pixel Cistern each base ward draws from its sheet, not its paint',{px:wards.px,pt:wards.pt});
  ok(W10.every(w=>wards.icon[w]),'the painted icon painter is untouched (a painted board\'s tray)',wards.icon);
  /* the tray's icons (Criss, 2 Dec 2026: match the new looks): with Pixel chosen every ward a kit can hold and its lamp are drawn from the
     board's sheets, on any floor and with no floor at all (the Grimoire from the title); a creature's icon still has its creature; painted
     when off, exactly as it was */
  const tray=await p.evaluate(()=>{const T=__t, o={same:[],empty:[],back:[],foe:[]};
    const pic=i=>{const cv=document.createElement('canvas'); cv.width=cv.height=78; T.drawIcon(cv,i); const d=cv.getContext('2d').getImageData(0,0,78,78).data; let h=0,n=0; for(let q=0;q<d.length;q+=4){h=(h*31+d[q]+d[q+1]*3+d[q+2]*7+d[q+3]*11)>>>0; if(d[q]+d[q+1]+d[q+2]>90)n++;} return [h,n];};
    const list=[]; for(const k of ['lamplighter','whaler','occultist','galvanist','bellringer']){T.boardArtSet('painted'); T.newRun(k,0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true);
      const own=T.run.wards.concat(['chime','trap','tithe','effigy','censer','coil','lance','weir']), its=[...new Set(own)].map(w=>({kind:'ward',type:w})).concat([{kind:'lamp',type:'lamp'}]);
      const pt=its.map(i=>pic(i)[0]); T.boardArtSet('pixel'); const px=its.map(pic); T.run.floor=3; const fl=its.map(pic); T.boardArtSet('painted'); const pb=its.map(i=>pic(i)[0]);
      its.forEach((i,n)=>{const id=k+':'+i.type; list.push(id); if(px[n][0]===pt[n]||fl[n][0]!==px[n][0])o.same.push(id); if(px[n][1]<120)o.empty.push(id+' '+px[n][1]); if(pb[n]!==pt[n])o.back.push(id);});}
    T.boardArtSet('pixel'); for(const f of ['crawler','skitter','gnasher','watcher','shade','wretch','behemoth','boss'])if(pic({kind:'foe',type:f})[1]<120)o.foe.push(f);
    o.n=list.length; return o;});
  ok(tray.n>60&&!tray.same.length,'with Pixel chosen every ward and lamp in the tray is drawn from its sheet, whatever the floor',tray);
  ok(!tray.empty.length&&!tray.foe.length,'no icon is empty: the wards, the lamps and the creatures',tray);
  ok(!tray.back.length,'with Pixel off the tray is painted as it was',tray);
  /* the last things painted (Criss, 2 Dec 2026: fix them first): the six descents' pictures in the Grimoire, the plain Candle Ward's, the
     lamp on the map (the kit's, from its sheet, beside the board's own blown-up one) and the Tithe-taker's sack */
  const last=await p.evaluate(async()=>{const T=__t, o={}; const open=async art=>{T.boardArtSet(art); T.newRun('lamplighter',0,{seed:9}); T.run.floor=1; T.beginFloor(null); T.setP(false); document.getElementById('bookBtn').click(); await new Promise(r=>setTimeout(r,60)); [...document.querySelectorAll('[data-book]')].find(x=>x.textContent==='Descents').click();
      const h=[...document.querySelectorAll('canvas[data-dicon]')].map(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let v=0,n=0; for(let q=0;q<d.length;q+=4){v=(v*31+d[q]+d[q+1]*3+d[q+2]*7)>>>0; if(d[q]+d[q+1]+d[q+2]>90)n++;} return [v,n];});
      const cl=[...document.querySelectorAll('#modal button')].find(x=>/^(Close|Back)$/.test(x.textContent)); if(cl)cl.click(); return h;};
    const a=await open('painted'), b2=await open('pixel'); o.n=b2.length; o.same=b2.filter((v,i)=>v[0]===a[i][0]).length; o.empty=b2.filter(v=>v[1]<300).length;
    const cv=document.createElement('canvas'); cv.width=cv.height=72; const one=()=>{T.drawIcon(cv,{kind:'ward',type:'candle',kit:'plain'}); const d=cv.getContext('2d').getImageData(0,0,72,72).data; let v=0; for(let q=0;q<d.length;q+=4)v=(v*31+d[q]+d[q+1]*3)>>>0; return v;};
    const px=one(); T.boardArtSet('painted'); o.candle=one()!==px; T.boardArtSet('pixel');
    T.newRun('lamplighter',0,{seed:9}); T.run.floor=1; T.beginFloor(null); T.render(); const up=T.LAMP_PX.lamplighter.up; document.getElementById('pauseBtn').click(); await new Promise(r=>setTimeout(r,60));
    [...document.querySelectorAll('button')].find(x=>/View map/i.test(x.textContent)&&x.offsetParent).click(); await new Promise(r=>setTimeout(r,400)); const L=T.LAMP_PX.lamplighter; o.map=L.mapUp>0&&!!L.mapBig; o.board=L.up===up&&L.big!==L.mapBig; document.getElementById('mapOverlay').click(); await new Promise(r=>setTimeout(r,200));
    let err=''; T.newRun('lamplighter',0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true); const e=T.spawnFoe('crawler',0,3); e.sack=40; try{T.render();}catch(x){err=String(x);} o.sack=err; return o;});
  ok(last.n===6&&!last.same&&!last.empty,'with Pixel chosen the six descents’ pictures come from their sheets',last);
  ok(last.candle,'the plain Candle Ward has its pixel picture',last);
  ok(last.map&&last.board,'the map draws the kit’s pixel lamp, and the board’s own is left as it was',last);
  ok(!last.sack,'a Tithe-taker’s sack draws in pixels with no hitch',last);
  {const p0=await b.newPage(); const e0=[]; p0.on('pageerror',e=>e0.push(e.message)); await p0.goto('file://'+process.argv[2]); await p0.waitForFunction(()=>__t.PIX.ready,null,{timeout:30000});
    const bad=await p0.evaluate(()=>{const T=__t, cv=document.createElement('canvas'), out=[]; cv.width=cv.height=72; T.boardArtSet('pixel'); for(const [k,t,kt] of [['ward','candle','plain'],['ward','harpoon','plain'],['ward','candle','galvanist'],['ward','mirror','lamplighter'],['ward','weir','plain'],['ward','bellwire','bellringer'],['ward','tocsin','bellringer'],['ward','risen','occultist'],['lamp','lamp']])try{T.drawIcon(cv,{kind:k,type:t,kit:kt});}catch(e){out.push(t+': '+e);} return out;});
    ok(!bad.length&&!e0.length,'the icons draw with no run begun, as the Grimoire on the title does',{bad,e0}); await p0.close();}
  ok(DARKS.every(w=>wards.dark[w]!==wards.px[w]),'cut off from the light, the effigy, censer and coil go out',wards.dark);
  ok(W10.every(w=>wards.darkStill[w]===1),'a dark ward holds still',wards.darkStill);
  ok(LOOPS.every(w=>wards.anim[w]>1),'the chime, tithe, effigy, censer and coil move',wards.anim);
  ok(wards.capOn,'a capstone lays its ring under the ward',wards.capOn);
  ok(wards.sprung&&wards.snap,'the trap shows sprung, and snaps',wards);
  ok(wards.turn&&wards.kick,'the harpoon and the whaling gun turn to aim; the gun kicks back',wards);
  ok(wards.fade&&wards.ring,'salt fades as it dissolves; the chime rings',wards);
  ok(wards.candles&&wards.lampHarp,'the Corpse Candle and the Arc Lamp are pixel (step 4); a plain candle, which no kit builds, stays painted; every harpoon is the pixel ballista',wards);
  ok(!wards.oss&&wards.ossSame,'a floor with no pixel tiles draws the painted wards',wards);
  ok(wards.placed===9,'all nine stand on a pixel Cistern through a wave',wards.placed);
  ok(wards.offSame,'with the painted board chosen, the wards are painted',wards.offSame);
  {const p2=await b.newPage({viewport:{width:412,height:860},reducedMotion:'reduce'}); await p2.goto('file://'+process.argv[2]); await p2.waitForTimeout(600);
    const rm=await p2.evaluate(([LOOPS,probe])=>{eval('('+probe+')')(); const T=__t, o={}; T.boardArtSet('pixel'); T.newRun('bellringer',0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true);
      for(const w of LOOPS)o[w]=new Set([.1,.3,.5,.7,.9,1.3,1.7].map(tm=>__wardImg(w,null,tm))).size;
      for(const [n,w,x] of [['sig','candle',{kit:'lamplighter'}],['blub','candle',{kit:'whaler'}],['pot','trypot',{meas:2}],['mirror','mirror',{}]])o[n]=new Set([.1,.3,.5,.7,.9].map(tm=>__wardImg(w,x,tm))).size;
      return o;},[LOOPS,wardProbe.toString()]);
    ok(Object.values(rm).every(n=>n===1),'under Reduce Motion each ward holds one frame, the kit wards too',rm);
    await p2.close();}
  /* the Lamplighter's and the Whaler's own wards and marks (pixel stair step 3): the Signal Candle (redder with the Burner) and the
     Blubber Lamp from their sheets, snuffed when cut off; each kit's harpoon with its own bolt head and foot; the Signal Mirror turning, its
     glass gone dark, its ring dimmed in a wave; the Try-pot's fire, its oil by the measure; and on the board the beam, the threads, the
     line, the net, the tangle and a Kindled creature's flames in art pixels, all without a hitch through a wave */
  const kitw=await p.evaluate(([probe])=>{eval('('+probe+')')(); const T=__t, o={}; T.setMapV(0);
    const at=(art,kit)=>{T.boardArtSet(art); T.newRun(kit,0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true); T.F.phase='build';};
    const cases={sig:['candle',{kit:'lamplighter'}],blub:['candle',{kit:'whaler'}],mirror:['mirror',{rot:.4}],pot:['trypot',{meas:2}],
      hLamp:['harpoon',{kit:'lamplighter'}],hWhale:['harpoon',{kit:'whaler'}],hOcc:['harpoon',{kit:'occultist'}]};
    at('painted','lamplighter'); const pt={}; for(const k in cases)pt[k]=__wardImg(cases[k][0],cases[k][1],1);
    at('pixel','lamplighter'); o.ready=['candle:lamplighter','candle:whaler','mirror','trypot'].every(k=>T.WARD_PX[k].ready)&&T.MARK_PX.net.ready&&T.MARK_PX.tangle.ready;
    const px={}; for(const k in cases)px[k]=__wardImg(cases[k][0],cases[k][1],1);
    o.fromSheet=Object.keys(cases).filter(k=>px[k]===pt[k]);
    o.harps=new Set([px.hLamp,px.hWhale,px.hOcc]).size;
    const D=(k,extra)=>__wardImg(cases[k][0],Object.assign({},cases[k][1],extra),1);
    o.dark={sig:D('sig',{dark:true})!==px.sig,blub:D('blub',{dark:true})!==px.blub,mirror:D('mirror',{dark:true})!==px.mirror,pot:D('pot',{dark:true})!==px.pot};
    o.darkStill=['sig','blub','pot'].map(k=>new Set([.1,.3,.5,.7].map(tm=>__wardImg(cases[k][0],Object.assign({dark:true},cases[k][1]),tm))).size);
    o.anim=['sig','blub','pot'].map(k=>new Set([.1,.3,.5,.7,.9].map(tm=>__wardImg(cases[k][0],cases[k][1],tm))).size);
    o.burner=D('sig',{br:{ember:1}})!==px.sig;
    o.turn=D('mirror',{rot:1.3})!==px.mirror; T.F.phase='wave'; o.lock=D('mirror',{})!==px.mirror; T.F.phase='build';
    o.oil=new Set([0,1,2,3,4].map(m=>D('pot',{meas:m}))).size;
    /* the marks, drawn on a probe canvas */
    const cv=document.createElement('canvas'); cv.width=cv.height=160; const c=cv.getContext('2d');
    const ink=fn=>{c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,160,160); c.setTransform(40,0,0,40,80,80); const r=fn(); c.setTransform(1,0,0,1,0,0); const d=c.getImageData(0,0,160,160).data; let n=0; for(let i=3;i<d.length;i+=4)if(d[i])n++; return [r,n];};
    o.net=ink(()=>T.pixNet(c,{x:0,y:0,r:1.6},.5)); o.tangle=ink(()=>T.pixTangle(c,0,0,.3,.9)); o.rope=ink(()=>{T.pixRope(c,-1,-1,0,.3,1,1,true); return true;}); o.kindle=ink(()=>{T.pixKindle(c,0,0,.3,1); return true;});
    /* on the board through a wave: a beam, threads (one burning), a line, a net and a tangle and a Kindled creature */
    T.setP(false); T.F.phase='wave'; T.F.queue=[{t:1e9,type:'crawler',gate:0}];
    const L=T.F.paths[0], e=T.spawnFoe('crawler',0,L.len*.3); e.hp=e.max=1e6; e.kindleT=5; e.tangleT=2;
    const A={x:T.F.lx+1,y:T.F.ly,br:{signal:3}}, B={x:T.F.lx+1,y:T.F.ly+3,br:{}};
    let errs=0;
    /* update() works the beams and threads out afresh, so they are laid after it, as a mirror and two Signal Candles would lay them */
    const lay=()=>{T.F.beams=[{x0:T.F.lx+.5,y0:T.F.ly,x1:T.F.lx+4,y1:T.F.ly+2,ux:.87,uy:.5,bounce:0}]; T.F.links=[[A,B]]; T.F.threads=[[A,B]];};
    for(let i=0;i<30;i++){
      if(i===2)T.F.fx.push({k:'net',x:e.x,y:e.y,r:1.6,t:0,dur:1.1}); if(i===3)T.F.fx.push({k:'hline',x:A.x,y:A.y,e,t:0,dur:.5});
      try{T.update(1/30); lay(); T.render();}catch(err){errs++; o.err=String(err);}}
    o.errs=errs; o.beam=!!T.BEAM.cv&&T.BEAM.cv.width===T.COLS*32; const cvB=T.BEAM.cv, k0=T.BEAM.k.slice(); lay(); T.render(); o.beamCached=T.BEAM.cv===cvB&&T.BEAM.k.length===9&&T.BEAM.k.every((v,i)=>v===k0[i]);
    return o;},[wardProbe.toString()]);
  ok(kitw.ready,'the kit wards and marks load',kitw);
  ok(!kitw.fromSheet.length,'on a pixel Cistern the Signal Candle, Blubber Lamp, Signal Mirror, Try-pot and every kit harpoon draw from their sheets, not the paint',kitw.fromSheet);
  ok(kitw.harps===3,'the Lamplighter\'s, the Whaler\'s and the Occultist\'s harpoons each carry their own bolt head and foot',kitw.harps);
  ok(Object.values(kitw.dark).every(Boolean)&&kitw.darkStill.every(n=>n===1),'cut off from the light, each goes dark and holds still',kitw);
  ok(kitw.anim.every(n=>n>1),'the two kit candles flicker and the Try-pot\'s fire licks',kitw.anim);
  ok(kitw.burner,'the Burner turns the Signal Candle\'s flame red',kitw.burner);
  ok(kitw.turn&&kitw.lock,'the Signal Mirror turns, and its ring dims while a wave holds it',kitw);
  ok(kitw.oil===5,'the Try-pot shows its oil by the measure',kitw.oil);
  ok(kitw.net[0]&&kitw.net[1]>200&&kitw.tangle[0]&&kitw.tangle[1]>50&&kitw.rope[1]>30&&kitw.kindle[1]>4,'the net, the tangle, the line and Kindle\'s flames draw in art pixels',kitw);
  ok(!kitw.errs&&kitw.beam&&kitw.beamCached,'beam, threads, line, net, tangle and flames on the board through a wave; the beam is built once and reused',kitw);

  /* the Occultist's, the Galvanist's and the Bellringer's own wards and marks (pixel stair step 4): the Corpse Candle and the Arc Lamp
     (grey while it flickers out), the Pylon, the Risen, the Grasping Dead, the Tuning Fork, the Tocsin, the Bell Wire and each kit's
     harpoon from their sheets, unlike the paint; dark when cut off and still; what each does when it acts; and on the board the bones,
     the grid (rods, the Anchor and its cage, wires, arcs, Overload, Static, a pylon frying), a caught specimen's cage, the path she
     hears, the hums, tolls, cracks, shells and the beat in art pixels, through a wave for each kit with no hitch */
  const k4=await p.evaluate(([probe])=>{eval('('+probe+')')(); const T=__t, o={}; T.setMapV(0);
    const at=(art,kit)=>{T.boardArtSet(art); T.newRun(kit,0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true); T.F.phase='build';};
    const cases={corpse:['candle',{kit:'occultist'}],arc:['candle',{kit:'galvanist'}],pylon:['pylon',{}],risen:['risen',{}],grasp:['grasp',{grips:6}],
      fork:['fork',{}],tocsin:['tocsin',{ammo:1}],wire:['bellwire',{wireAng:0}],hOcc:['harpoon',{kit:'occultist'}],hGal:['harpoon',{kit:'galvanist'}],hBell:['harpoon',{kit:'bellringer'}]};
    at('painted','galvanist'); const pt={}; for(const k in cases)pt[k]=__wardImg(cases[k][0],cases[k][1],1);
    at('pixel','galvanist'); o.ready=['candle:occultist','candle:galvanist','pylon','risen','grasp','fork','tocsin','tocsin:bell','galv:rod','galv:anchor','occ:bones'].filter(k=>!T.WARD_PX[k].ready);
    const px={}; for(const k in cases)px[k]=__wardImg(cases[k][0],cases[k][1],1);
    o.fromPaint=Object.keys(cases).filter(k=>px[k]===pt[k]);
    o.harps=new Set(['lamplighter','whaler','occultist','galvanist','bellringer'].map(k=>__wardImg('harpoon',{kit:k},1))).size;
    const D=(k,extra,tm)=>__wardImg(cases[k][0],Object.assign({},cases[k][1],extra),tm===undefined?1:tm);
    o.dark=['corpse','arc','pylon','fork'].filter(k=>D(k,{dark:true})===px[k]);
    o.darkStill=['corpse','arc','pylon','fork'].filter(k=>new Set([.1,.3,.5,.7].map(tm=>D(k,{dark:true},tm))).size!==1);
    o.anim=['corpse','arc','risen','grasp','pylon'].filter(k=>new Set([.1,.3,.5,.7,.9,1.3,1.7].map(tm=>D(k,{},tm))).size<2);
    /* the Arc Lamp in a wave: at a moment it flickers out its bulb is grey, at another it burns */
    T.F.phase='wave'; const arcT={kind:'ward',type:'candle',kit:'galvanist',id:77,br:{}}; let off=null, on=null;
    for(let i=0;i<400&&(off===null||on===null);i++){T.F.time=i*.05; if(T.arcOff(arcT)){if(off===null)off=D('arc',{id:77});} else if(on===null)on=D('arc',{id:77});}
    o.arcFlicker=off!==null&&on!==null&&off===D('arc',{dark:true})&&on!==off; T.F.phase='build';
    o.acts={fork:D('fork',{ring:.3})!==px.fork, tocsinTurn:D('tocsin',{ang:0})!==px.tocsin, tocsinKick:D('tocsin',{recoil:.4})!==px.tocsin, reload:D('tocsin',{ammo:0,cd:1})!==px.tocsin,
      clench:D('grasp',{snap:.3})!==px.grasp, grips:D('grasp',{grips:2})!==px.grasp, lunge:D('risen',{snap:.3,ang:0})!==px.risen,
      wireRing:D('wire',{ring:.4})!==px.wire, wireCut:D('wire',{cut:true})!==px.wire, clapper:D('hBell',{recoil:.3},1.01)!==px.hBell};
    /* the marks on a probe canvas */
    const cv=document.createElement('canvas'); cv.width=cv.height=160; const c=cv.getContext('2d');
    const ink=fn=>{c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,160,160); c.setTransform(40,0,0,40,80,80); c.fillStyle='#fff'; fn(); c.setTransform(1,0,0,1,0,0); const d=c.getImageData(0,0,160,160).data; let n=0; for(let i=3;i<d.length;i+=4)if(d[i])n++; return n;};
    o.ink={seg:ink(()=>T.pixSeg(c,-1,-1,1,1,1,0,3)),arc:ink(()=>T.pixArc(c,0,0,1,.6,0,6.3,2,2,1)),quad:ink(()=>T.pixQuad(c,-1,0,0,1,1,0,1)),disc:ink(()=>T.pixDisc(c,0,0,.5)),bolt:ink(()=>T.pixBolt(c,-1,0,1,0,3,.2,1))};
    /* each kit on the board through a wave, every mark it lays */
    o.errs=[]; o.drawn={};
    for(const kit of ['occultist','galvanist','bellringer']){at('pixel',kit); const F=T.F, L=F.paths[0]; T.setP(false); F.phase='wave'; F.queue=[{t:1e9,type:'crawler',gate:0}];
      const free=[]; for(let r=0;r<T.ROWS;r++)for(let cc=0;cc<T.COLS;cc++){const d=Math.hypot(cc+.5-F.lx,r+.5-F.ly); if(d>1&&d<3.5&&!F.pathTiles.has(cc+','+r))free.push([d,cc,r]);} free.sort((a,b)=>a[0]-b[0]);
      let id=500; const put=(type,x)=>{const q=free.shift(); F.towers.push(Object.assign({kind:'ward',type,id:++id,c:q[1],r:q[2],x:q[1]+.5,y:q[2]+.5,br:{},tgt:'first',invested:0,fresh:0,cd:0,ang:-.7,ring:0,echo:0},x||{}));};
      const e=T.spawnFoe('crawler',0,L.len*.5); e.hp=e.max=1e6;
      if(kit==='occultist'){put('candle'); put('risen'); put('harpoon');
        const P=[...F.pathTiles].slice(0,3); P.forEach((k,i)=>{const [cx,cy]=k.split(',').map(Number); F.bodies.set(k,{x:cx+.5,y:cy+.5,n:i+1,ref:[0,0],typed:i?null:'gnasher'});});
        const [gx,gy]=[...F.pathTiles][5].split(',').map(Number); F.towers.push({kind:'ward',type:'grasp',id:++id,c:gx,r:gy,x:gx+.5,y:gy+.5,br:{},grips:6,cd:0,ang:0,ring:0,echo:0});}
      if(kit==='galvanist'){put('candle'); put('pylon'); put('pylon'); put('pylon'); put('harpoon'); F.rods.push({id:-1,x:F.lx+1,y:F.ly+1,t:3,max:3});}
      if(kit==='bellringer'){put('fork'); put('fork'); put('tocsin',{ammo:1}); put('harpoon'); const [wx,wy]=[...F.pathTiles][4].split(',').map(Number); F.towers.push({kind:'ward',type:'bellwire',id:++id,c:wx,r:wy,x:wx+.5,y:wy+.5,br:{},cd:0,ang:0,ring:0,echo:0});
        e.cracks=2; F.shots.push({k:'tocsin',sx:F.lx+1,sy:F.ly,tx:F.lx-2,ty:F.ly+1,t:.2,dur:2,r:.8});}
      for(let i=0;i<45;i++){
        if(kit==='galvanist'&&i===5){F.anchor={x:F.lx-1,y:F.ly+1,t:6,max:8}; F.souls.push({x:F.lx+1.5,y:F.ly-1,type:'crawler',t:5,max:6,cage:true});
          F.fx.push({k:'arc',pts:[[F.lx,F.ly],[F.lx+1,F.ly+1],[F.lx+2,F.ly]],t:0,dur:.5,seed:3,big:true},{k:'surge',segs:[[F.lx,F.ly,F.lx+2,F.ly+1]],t:0,dur:.7,seed:4},{k:'static',x:F.lx,y:F.ly,r:2,t:0,dur:.6,seed:5},{k:'fry',x:F.lx+1,y:F.ly,t:0,dur:1.1});}
        if(kit==='bellringer'&&i%15===2)F.tolls.push({id:i,x:F.lx,y:F.ly,r:0,max:7,spd:3,hear:1,veil:true,stun:0,relay:false,big:i>20,gold:i>30,echo:false,cracks:0,hit:new Set()});
        try{T.update(1/30); if(kit==='bellringer')e.cracks=2; T.render();}catch(err){o.errs.push(kit+': '+String(err));}}
      if(kit==='occultist')o.drawn.bones=T.pixBodies(T.F.time);
      if(kit==='galvanist'){F.anchor={x:F.lx-1,y:F.ly+1,t:6,max:8}; o.drawn.grid=T.pixGrid(T.F.time)&&!!T.F.grid;}
      T.setP(true);}
    return o;},[wardProbe.toString()]);
  ok(!k4.ready.length,'the step 4 sheets load',k4.ready);
  ok(!k4.fromPaint.length,'on a pixel Cistern the Corpse Candle, Arc Lamp, Pylon, Risen, Grasping Dead, Tuning Fork, Tocsin, Bell Wire and the three kits\' harpoons draw from their sheets, not the paint',k4.fromPaint);
  ok(k4.harps===5,'each of the five kits\' harpoons carries its own bolt head and foot',k4.harps);
  ok(!k4.dark.length&&!k4.darkStill.length,'cut off, the Corpse Candle snuffs, the Arc Lamp and Pylon go cold, the fork goes dull, and each holds still',k4);
  ok(!k4.anim.length,'the Corpse Candle, the Arc Lamp, the Risen, the Grasping Dead and the Pylon move',k4.anim);
  ok(k4.arcFlicker,'in a wave the Arc Lamp\'s bulb goes grey while it flickers out',k4.arcFlicker);
  ok(Object.values(k4.acts).every(Boolean),'the fork rings, the Tocsin turns, kicks and reloads, the arms close and thin out, the Risen lunges, the Bell Wire rings and hangs cut, the Clapper\'s bell swings',k4.acts);
  ok(Object.values(k4.ink).every(n=>n>10),'lines, arcs, curves, discs and bolts draw in art pixels',k4.ink);
  ok(!k4.errs.length&&k4.drawn.bones&&k4.drawn.grid,'each kit\'s marks on the board through a wave: bones, grid, cage, Anchor, arcs, surge, static, fry, the path she hears, hums, tolls, cracks, shells',k4);
  {const p2=await b.newPage({viewport:{width:412,height:860},reducedMotion:'reduce'}); await p2.goto('file://'+process.argv[2]); await p2.waitForTimeout(600);
    const rm=await p2.evaluate(([probe])=>{eval('('+probe+')')(); const T=__t, o={}; T.boardArtSet('pixel'); T.newRun('galvanist',0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true);
      for(const [n,w,x] of [['corpse','candle',{kit:'occultist'}],['arc','candle',{kit:'galvanist'}],['pylon','pylon',{}],['risen','risen',{}],['grasp','grasp',{grips:6}],['fork','fork',{ring:.3}],['wire','bellwire',{wireAng:0,ring:.4}]])
        o[n]=new Set([.1,.3,.5,.7,.9,1.3].map(tm=>__wardImg(w,x,tm))).size;
      return o;},[wardProbe.toString()]);
    ok(Object.values(rm).every(n=>n===1),'under Reduce Motion each step 4 ward holds one frame',rm);
    await p2.close();}

  /* what patrons and effects lay on the floor (pixel stair step 5): on a pixel Cistern the Drowned Mother's water is a layer of art
     pixels built once (and again only when her water moves), banded from the paint's four strokes, its Phosphor glow and its sheet over
     the dark; the Wrong Sun's spots and burning pitch are banded glows; each of the rest (rings, marks on creatures, shots, effects,
     souls, the Hallowed Ground's chalk, the madness's eyes) changes the frame; all of it through a wave with no hitch; another floor and
     the painted board build none of it; under Reduce Motion the spots hold one size */
  const s5=await p.evaluate(()=>{const T=__t, o={}; T.setMapV(0);
    const at=(art,floor)=>{T.boardArtSet(art); T.newRun('lamplighter',0,{seed:9}); T.run.floor=floor; T.run.trial='hallowed'; T.run.hallow=null; T.beginFloor(null); T.setP(true); T.F.phase='build';
      const F=T.F; T.floodSeed(); T.run.spots={floor:T.run.floor,tiles:[[0,5],[0,9]]}; T.spotSync(); F.glowT=F.glowT||{}; F.glowT[0]=2; F.shake=0;
      for(const k of ['tallow','wax'])if(!T.run.relics.includes(k))T.run.relics.push(k);};
    const hash=()=>{const cv=document.getElementById('board'), d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; let h=0; for(let i=0;i<d.length;i+=16)h=(h*31+d[i]+d[i+1]*3+d[i+2]*7)>>>0; return h;};
    at('pixel',0); const F=T.F; o.on=T.pixOn(); o.water=F.waterLines.length; o.spots=F.spotPts.length/2; o.hallow=!!F.hallowG;
    F.time=3.3; T.render(); const WP=T.WATER_PX, body=WP.body; o.built=WP.lines===F.waterLines&&!!body&&body.width===T.COLS*32;
    /* the body: dark water where her channel runs, nothing on dry stone far from it */
    const W0=F.waterLines[0], bd=body.getContext('2d'), px=(x,y)=>bd.getImageData(Math.floor(x*32),Math.floor(y*32),1,1).data;
    const mid=px(W0.c[4],W0.c[5]); o.mid=[...mid]; o.dry=px(.2,.2)[3];
    o.glow=WP.glow.size>0; T.render(); o.cached=WP.body===body&&WP.lines===F.waterLines;
    /* a glow is banded: a handful of alphas, not a smooth ramp */
    const sp=T.glowPx('spot',20,1,[0,246,236,255,.95, .28,196,150,255,.72, .6,132,78,220,.3, 1,90,40,170,0],5), sd=sp.getContext('2d').getImageData(0,0,sp.width,sp.height).data, al=new Set();
    for(let i=3;i<sd.length;i+=4)if(sd[i])al.add(sd[i]); o.bands=al.size; o.spotKeys=(T.GLOW_PX.get('spot')||new Map()).size;
    /* each mark changes the frame */
    const base=hash(), ch={};
    const tryIt=(n,add,undo)=>{add(); T.render(); ch[n]=hash()!==base; undo(); T.render();};
    const e=T.spawnFoe('crawler',0,F.paths[0].len*.6); e.hp=e.max=1e6; e.x=F.lx+1.1; e.y=F.ly+.2; T.render(); const b0=hash();
    const mark=(n,k,v)=>{e[k]=v; T.render(); ch[n]=hash()!==b0; e[k]=0; T.render();};
    mark('hex','hex',1); mark('bleed','bleedT',3); mark('pin','pinT',3); mark('flense','flenseT',3); mark('poison','poisonT',3); mark('stun','stunT',3); e.hp=e.max/2; T.render(); ch.hp=hash()!==b0; e.hp=e.max; e.dead=true; F.foes.length=0; T.render();
    const nb=hash(), tryN=(n,add,undo)=>{add(); T.render(); ch[n]=hash()!==nb; undo(); T.render();};
    tryN('pool',()=>F.pools.push({x:F.lx-1,y:F.ly+1,r:.6,t:3,max:4}),()=>F.pools.length=0);
    for(const sh of [{k:'bolt',x:F.lx+1,y:F.ly-.8,ang:-.5},{k:'lance',sx:F.lx,sy:F.ly,x:F.lx-1,y:F.ly-1.2,ang:-2.2},{k:'spit',x:F.lx+.6,y:F.ly+1},{k:'tar',sx:F.lx,sy:F.ly,tx:F.lx+2,ty:F.ly+2,t:.5,dur:1}])tryN('shot:'+sh.k,()=>F.shots.push(sh),()=>F.shots.length=0);
    for(const f of [{k:'splash',x:F.lx+1,y:F.ly,r:.5},{k:'bite',x:F.lx-1,y:F.ly},{k:'beam',x:F.lx,y:F.ly,tx:F.lx+2,ty:F.ly-1},{k:'snuff',x:F.lx+1,y:F.ly},{k:'shatter',x:F.lx,y:F.ly+1,r:.3,seed:2},{k:'burst',x:F.lx+1,y:F.ly-1,r:.3,col:'#B8433A'},
      {k:'ring',x:F.lx,y:F.ly+1.5,r0:.2,r1:1,col:'214,228,236'},{k:'kbeam',x:F.lx-2,y:F.ly-1,tx:F.lx+1,ty:F.ly-1.5},{k:'tongue',x:F.lx+2,y:F.ly,tx:F.lx+.8,ty:F.ly+.2},{k:'hexlink',x:F.lx,y:F.ly,tx:F.lx+2,ty:F.ly+1},{k:'pillar',x:F.lx-1.5,y:F.ly+.5}])
      tryN('fx:'+f.k,()=>F.fx.push(Object.assign({t:.25,dur:1},f)),()=>F.fx.length=0);
    tryN('soul',()=>F.souls.push({x:F.lx-1.5,y:F.ly-1,type:'crawler',t:3,max:5.5}),()=>F.souls.length=0);
    const hg=F.hallowG; F.hallowG=null; T.render(); ch.chalk=hash()!==nb; F.hallowG=hg; T.render();
    o.unchanged=Object.keys(ch).filter(k=>!ch[k]);
    /* through a wave with all of it at once: under the water, husks and gibberers' rings, wards cut off, a soul, every shot and effect */
    T.setP(false); F.phase='wave'; F.queue=[{t:1e9,type:'crawler',gate:0}]; F.under=true; let errs=0;
    const L=F.paths[0]; ['crawler','gnasher','skitter','watcher'].forEach((k,i)=>{const f=T.spawnFoe(k,0,L.len*(.2+.15*i)); f.hp=f.max=1e6; f.hex=1; f.bleedT=f.pinT=f.flenseT=f.poisonT=f.stunT=9;}); F.named='gnasher';
    F.hlights=[{x:F.lx+2,y:F.ly-2,t:3}];
    for(let i=0;i<40;i++){if(i%10===1){F.pools.push({x:F.lx-1,y:F.ly+1,r:.6,t:3,max:4}); F.shots.push({k:'bolt',x:F.lx+1,y:F.ly-.8,ang:-.5,tx:F.lx+3,ty:F.ly}); F.fx.push({k:'ring',x:F.lx,y:F.ly,r0:.2,r1:1,col:'214,228,236',t:0,dur:.5},{k:'shatter',x:F.lx,y:F.ly+1,r:.3,seed:2,t:0,dur:.5});}
      try{T.update(1/30); T.render();}catch(err){errs++; o.err=String(err);}}
    o.errs=errs; o.cachedWave=T.WATER_PX.body===body;
    /* another floor, and the painted board, build no water of their own */
    {const HT=T.PIX.tiles.heart; delete T.PIX.tiles.heart; at('pixel',4); T.render(); o.oss=T.pixOn(); o.ossNone=T.WATER_PX.lines!==T.F.waterLines; T.PIX.tiles.heart=HT;}
    at('painted',0); T.render(); o.offNone=T.WATER_PX.lines!==T.F.waterLines;
    return o;});
  ok(s5.on&&s5.water>0&&s5.spots>0&&s5.hallow,'a pixel Cistern with her water, the Wrong Sun\'s spots and the Hallowed Ground',s5);
  ok(s5.built&&s5.cached&&s5.cachedWave,'her water is a layer of art pixels, built once and kept through a wave',s5);
  ok(s5.mid[3]>150&&s5.mid[2]>s5.mid[0]&&!s5.dry,'the layer is dark water along her channel, and nothing on dry stone',s5);
  ok(s5.glow,'a lit stretch builds its Phosphor glow',s5.glow);
  ok(s5.bands<=7&&s5.bands>=3&&s5.spotKeys>=1,'a glow is laid in bands of art pixels, not a smooth ramp',s5);
  ok(!s5.unchanged.length,'each mark, shot and effect draws on a pixel floor',s5.unchanged);
  ok(!s5.errs,'all of it at once through a wave, with no hitch',s5);
  ok(!s5.oss&&s5.ossNone&&s5.offNone,'a floor with no pixel tiles, and the painted board, build no pixel water',s5);
  {const p2=await b.newPage({viewport:{width:412,height:860},reducedMotion:'reduce'}); await p2.goto('file://'+process.argv[2]); await p2.waitForTimeout(600);
    const rm=await p2.evaluate(()=>{const T=__t; T.boardArtSet('pixel'); T.newRun('lamplighter',0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true);
      T.run.spots={floor:0,tiles:[[0,5]]}; T.spotSync(); T.GLOW_PX.clear(); for(let i=0;i<12;i++){T.F.time=i*.37; T.render();} return (T.GLOW_PX.get('spot')||new Map()).size;});
    ok(rm===1,'under Reduce Motion a spot holds one size',rm);
    await p2.close();}
  /* the rest of the creatures, and the horrors (pixel stair step 6): each new sheet loads whole; on a pixel Cistern each draws from it,
     unlike its paint, and moves; in the dark only its shape and a few eye pixels are left; a creature that faces you is not mirrored as
     it walks left; a horror stands on its sheet inside the binding laid in art pixels, its runes turning, and still under Reduce Motion;
     the tray's horror icon and the painted board are untouched. Step 6b redesigned them, gave the Keeper Below the Bound Keeper's
     drawing in red (a sheet with 128 px frames, like the Choirmaster's and the Behemoth's), redid the pilot's four the same way, and
     brought them all to every floor */
  const NEW6=['wretch','shrieker','elite','stalker','behemoth','gibberer','gorger','husk','keeper','skitter','boss','crawler','gnasher','watcher','shade'];
  const foeProbe=()=>{const T=__t;
    window.__img=(fn)=>{const cv=document.createElement('canvas'); cv.width=cv.height=160; const c=cv.getContext('2d'); c.setTransform(100,0,0,100,80,90); fn(c);
      c.setTransform(1,0,0,1,0,0); const d=c.getImageData(0,0,160,160).data; let h=0, n=0, lit=0, dark=0;
      for(let i=0;i<d.length;i+=4){h=(h*31+d[i]+d[i+1]*3+d[i+2]*7+d[i+3]*11)>>>0; if(d[i+3]){n++; if(d[i]+d[i+1]+d[i+2]>150)lit++; else dark++;}} return {h:h+':'+n,n,lit,dark};};};
  const s6=await p.evaluate(([NEW6,probe])=>{eval('('+probe+')')(); const T=__t, o={ready:{},whole:{},px:{},pt:{},anim:{},sil:{},mirror:{}};
    const at=(art,floor)=>{T.boardArtSet(art); T.newRun('occultist',0,{seed:9}); T.run.floor=floor; T.beginFloor(null); T.setP(true);};
    const one=(k,tm,o2)=>__img(c=>T.drawCreature(c,k,0,0,.3,tm,o2||{}));
    at('painted',0); for(const k of NEW6)o.pt[k]=one(k,.3).h;
    at('pixel',0); o.on=T.pixOn();
    for(const k of NEW6){const A=T.ART_PX[k], fs=A.fs||64; o.ready[k]=A.ready; o.whole[k]=A.ready&&A.img.width===A.n*fs&&A.img.height===fs&&Math.max(...A.seq)<A.n;
      o.px[k]=one(k,.3).h; o.anim[k]=new Set([.05,.25,.45,.65,.85,1.05,1.45,1.95].map(tm=>one(k,tm).h)).size;
      const sl=one(k,.3,{sil:true}); o.sil[k]=[sl.lit,sl.dark];
      o.mirror[k]=one(k,.3,{face:-1}).h!==one(k,.3,{face:1}).h;}
    /* a horror on the board: its binding in art pixels, unlike the painted ring a tray icon keeps (its creature is the sheet either way) */
    const hor=(type,tm,board)=>__img(c=>T.drawHorror(c,{type,x:0,y:0,id:3},tm,board));
    o.hBoard=hor('keeper',.3,true).h; o.hIcon=hor('keeper',.3,false).h;
    o.hTurn=new Set([.1,.9,1.7,2.5].map(tm=>__img(c=>{c.save(); T.drawHorror(c,{type:'keeper',x:0,y:0},tm,true); c.restore();}).h)).size;
    /* every horror's kind draws on the pixel board through a wave, with Unbind's charge and a phantom over a Corpse Candle */
    let errs=0; T.setP(false); T.F.phase='wave'; T.F.queue=[{t:1e9,type:'crawler',gate:0}];
    const H=Object.keys(T.HORRORS); H.forEach((k,i)=>T.F.towers.push({kind:'horror',type:k,x:T.F.lx-3+i,y:T.F.ly+2,id:90+i,c:0,r:0,br:{}}));
    T.F.charges.push({type:'gnasher',gate:0,d:1,x:T.F.lx,y:T.F.ly-1,dmg:1,hit:[]});
    for(let i=0;i<30;i++){try{T.update(1/30); T.render();}catch(err){errs++; o.err=String(err);}}
    o.errs=errs;
    /* one drawing for the Keeper: red as the Keeper Below, magenta once bound */
    o.kb=[one('keeper',.3).h,one('boss',.3).h];
    {const HT=T.PIX.tiles.heart; delete T.PIX.tiles.heart; at('pixel',4); o.oss=T.pixOn(); o.ossArt=NEW6.every(k=>T.artOf(k).pix); T.PIX.tiles.heart=HT;}
    at('painted',0); o.offArt=NEW6.some(k=>T.artOf(k).pix);
    return o;},[NEW6,foeProbe.toString()]);
  ok(s6.on&&NEW6.every(k=>s6.ready[k]&&s6.whole[k]),'every new sheet loads, its frames all there',s6.whole);
  ok(NEW6.every(k=>s6.px[k]!==s6.pt[k]),'on a pixel Cistern each creature draws from its sheet, not its paint',s6);
  ok(NEW6.every(k=>s6.anim[k]>=3),'every creature moves: its sheet plays',s6.anim);
  ok(NEW6.every(k=>s6.sil[k][0]>0&&s6.sil[k][0]*8<s6.sil[k][1]),'in the dark each is a shape with a few eye pixels left',s6.sil);
  ok(['shrieker','elite','husk','keeper','boss','watcher'].every(k=>!s6.mirror[k])&&['wretch','stalker','gorger','skitter','behemoth','gibberer','crawler','gnasher','shade'].every(k=>s6.mirror[k]),'one that faces you is not mirrored as it walks left; the others turn',s6.mirror);
  ok(s6.kb[0]!==s6.kb[1],'the Bound Keeper and the Keeper Below are one drawing in their own colours',s6.kb);
  ok(s6.hBoard!==s6.hIcon,'a horror on the pixel board stands in a binding of art pixels; the tray\'s icon keeps the painted ring',s6);
  ok(s6.hTurn>1,'the binding\'s runes turn',s6.hTurn);
  ok(!s6.errs,'every horror, a charge and the new creatures through a wave on a pixel floor, with no hitch',s6);
  ok(!s6.oss&&s6.ossArt&&!s6.offArt,'a floor with no pixel tiles keeps its painted tiles and draws these creatures from their sheets; the painted board keeps the painted ones',s6);
  /* the Abyssal Stalker's lure (step 6b): a bare lantern on its sheet, its glow laid as light over the dark, as much as the Stalker is
     seen: seen in the dark, the board round the lantern is brighter than with Lite (no glow); veiled in the dark, nothing is there */
  const lure=await p.evaluate(()=>{const T=__t, o={}; T.boardArtSet('pixel'); T.setMapV(0); T.newRun('lamplighter',0,{seed:9}); T.run.floor=0; T.beginFloor(null);
    T.setP(true); T.F.phase='wave'; const L=T.F.paths[0], e=T.spawnFoe('stalker',0,L.len*.12); e.hp=e.max=1e6; const A=T.ART_PX.stalker, cv=document.getElementById('board'), c=cv.getContext('2d');
    o.dark=!T.F.L.some(l=>Math.hypot(l.x-e.x,l.y-e.y)<l.r+.5); o.lure=!!A.lure&&A.lure.length===A.n;
    const probe=()=>{T.render(); const s=cv.width/T.COLS, E=e.def.r*A.ext, fs=A.fs||64, face=(e.face||1)<0?-1:1, x=(e.x+face*(A.lure[0][0]/fs*2-1)*E)*s, y=(e.y+(A.lure[0][1]/fs*2-1)*E)*s; let t=0;
      for(const [dx,dy] of [[.15,0],[-.15,0],[0,.15],[0,-.15]]){const d=c.getImageData(Math.round(x+dx*s),Math.round(y+dy*s),1,1).data; t+=d[0]+d[1]+d[2];} return t/4;};
    e.hex={unmask:true,t:99}; T.setLite(false); o.seen=probe(); T.setLite(true); o.lite=probe(); T.setLite(false); e.hex=null; o.veiled=probe(); return o;});
  ok(lure.dark&&lure.lure,'the Stalker stands in the dark, and its sheet says where its lantern hangs in every frame',lure);
  ok(lure.seen>lure.lite+10&&lure.veiled<lure.seen-10,'its lantern glows when it is seen, not under Lite, and not at all while it is veiled in the dark',lure);
  /* the Keeper Below's reveal (step 6b): with Pixel on, the boss rises from its own sheet over the pixel Throat (step 9), drawn
     pixel for pixel at the reveal's size; painted, it is the paint */
  const rev={};
  for(const art of ['painted','pixel']){
    await p.evaluate((art)=>{const T=__t; T.boardArtSet(art); T.newRun('lamplighter',0,{seed:9}); T.run.floor=3; T.beginFloor(null); T.run.oil=T.run.oilMax=999; T.F.wave=T.F.def.waves.findIndex(w=>w.some(g=>g[0]==='boss')); T.setP(false); T.callWave();},art);
    await p.waitForTimeout(1300);
    rev[art]=await p.evaluate(()=>{const T=__t, cv=document.getElementById('board'), c=cv.getContext('2d'); T.setP(true); if(T.F.intro)T.F.intro.t=1.9; T.render();
      const w=cv.width, h=cv.height, d=c.getImageData(Math.round(w*.25),Math.round(h*.15),Math.round(w*.5),Math.round(h*.4)).data; let hs=0, lit=0;
      for(let i=0;i<d.length;i+=4){hs=(hs*31+d[i]+d[i+1]*3+d[i+2]*7)>>>0; if(d[i]+d[i+1]+d[i+2]>120)lit++;} return {intro:!!T.F.intro,pix:!!T.artOf('boss').pix,tiles:T.pixOn(),hs,lit};});
  }
  ok(rev.pixel.intro&&rev.pixel.pix&&rev.pixel.tiles&&rev.pixel.lit>500,'with Pixel on, the Keeper Below rises from its sheet over the pixel Throat',rev);
  /* the Primordial's reveal (step 10): with Pixel on it rises from its own sheet over the pixel Heart */
  await p.evaluate(()=>{const T=__t; T.boardArtSet('pixel'); T.newRun('lamplighter',0,{seed:9}); T.run.floor=4; T.beginFloor(null); T.run.oil=T.run.oilMax=999; T.F.wave=T.F.def.waves.findIndex(w=>w.some(g=>g[0]==='boss2')); T.setP(false); T.callWave();});
  await p.waitForTimeout(1300);
  const rv2=await p.evaluate(()=>{const T=__t, cv=document.getElementById('board'), c=cv.getContext('2d'); T.setP(true); if(T.F.intro)T.F.intro.t=1.9; T.render();
    const w=cv.width, h=cv.height, d=c.getImageData(Math.round(w*.25),Math.round(h*.15),Math.round(w*.5),Math.round(h*.4)).data; let lit=0;
    for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>120)lit++; return {intro:!!T.F.intro,pix:!!T.artOf('boss2').pix,tiles:T.pixOn(),lit};});
  ok(rv2.intro&&rv2.pix&&rv2.tiles&&rv2.lit>500,'with Pixel on, the Primordial rises from its sheet over the pixel Heart',rv2);
  ok(rev.painted.intro&&!rev.painted.pix&&rev.pixel.hs!==rev.painted.hs,'painted, the reveal is the paint',rev);
  /* the creature icons (Criss, 18 Nov 2026: "replace icons with new"): with Pixel chosen, the icons of the wave preview, the Grimoire and
     the lesson cards come from the sheets, run or no run, sized among themselves as the paint's were; a creature not yet met is its
     shape and its eyes; one with no sheet stays painted; turning Pixel off puts the painted icons back */
  const ic=await p.evaluate(()=>{const T=__t, o={};
    const icon=(type,sil)=>{const cv=document.createElement('canvas'); cv.width=cv.height=44; const c=cv.getContext('2d');
      if(sil){c.setTransform(44,0,0,44,0,0); T.foeShape(c,type,.5,.5,.33,.4,true);} else T.drawIcon(cv,{kind:'foe',type});
      const d=c.getImageData(0,0,44,44).data; let h=0, lit=0, n=0;
      for(let i=0;i<d.length;i+=4){h=(h*31+d[i]+d[i+1]*3+d[i+2]*7+d[i+3]*11)>>>0; if(d[i+3]>200){n++; if(d[i]+d[i+1]+d[i+2]>240)lit++;}} return {h,lit,n};};
    const kinds=['crawler','gnasher','watcher','shade','gorger','husk','behemoth','skitter','keeper'];
    T.boardArtSet('painted'); o.pt=kinds.map(k=>icon(k).h); o.p2=icon('lastkeeper').h; const a0=T.artIcon('foe','gorger');
    T.boardArtSet('pixel'); o.px=kinds.map(k=>icon(k).h); o.n=kinds.map(k=>icon(k).n); o.sil=icon('gorger',true); o.full=icon('gorger',false);
    T.ART_PX.lastkeeper.ready=false; T.boardArtSet('pixel'); o.x2=icon('lastkeeper').h; T.ART_PX.lastkeeper.ready=true; T.boardArtSet('pixel'); const a1=T.artIcon('foe','gorger'); o.fresh=a0!==a1;
    T.boardArtSet('painted'); o.back=kinds.map(k=>icon(k).h); return o;});
  ok(ic.px.every((h,i)=>h!==ic.pt[i])&&ic.n.every(n=>n>150),'with Pixel chosen each creature\'s icon is drawn from its sheet',ic);
  ok(ic.sil.lit>0&&ic.sil.lit*4<ic.full.lit,'an icon for a creature not yet met is its shape and its eyes',[ic.sil,ic.full]);
  ok(ic.x2===ic.p2,'a creature with no sheet (since step 11 every one has one: so the test takes away the sheet of the Last Keeper) keeps its painted icon',ic);
  ok(ic.fresh&&ic.back.every((h,i)=>h===ic.pt[i]),'switching the board art redraws the icons, and painted puts the paint back',ic);
  /* walking (Criss, 18 Nov 2026: legs that step, not a glide): a creature with legs walks by the ground it covers, a cycle every stride
     tiles whatever the clock says, so one held still stops mid-stride; the robed, the flying and the Shrieker on its stalk glide on their
     loops as before (and a horror, standing on the board, plays its loop: it is never given a walk) */
  const WALK=['crawler','skitter','gnasher','shade','wretch','behemoth','gibberer','gorger','stalker','boss'], GLIDE=['watcher','shrieker','elite','husk','keeper'];
  const wk=await p.evaluate(([WALK,GLIDE,probe])=>{eval('('+probe+')')(); const T=__t, o={steps:{},still:{},glide:{},wseq:{}};
    T.boardArtSet('pixel'); T.newRun('occultist',0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true);
    const one=(k,tm,walk)=>__img(c=>T.drawCreature(c,k,0,0,.3,tm,{walk})).h;
    for(const k of WALK){const A=T.ART_PX[k]; o.wseq[k]=!!(A.wseq&&A.stride>0&&A.wseq.every(f=>f<A.n));
      o.steps[k]=new Set([0,.25,.5,.75].map(f=>one(k,.3,A.stride*f))).size;
      o.still[k]=new Set([.1,.7,1.3,2.9].map(tm=>one(k,tm,1.234))).size;}
    for(const k of GLIDE)o.glide[k]=!T.ART_PX[k].wseq;
    return o;},[WALK,GLIDE,foeProbe.toString()]);
  ok(WALK.every(k=>wk.wseq[k]&&wk.steps[k]>=3),'every creature with legs has a walk, and it steps as it covers ground',wk);
  ok(WALK.every(k=>wk.still[k]===1),'a walker that covers no ground does not step, whatever the clock',wk.still);
  ok(GLIDE.every(k=>wk.glide[k]),'the robed, the flying and the Shrieker glide on their loops, as before',wk.glide);
  {const p2=await b.newPage({viewport:{width:412,height:860},reducedMotion:'reduce'}); await p2.goto('file://'+process.argv[2]); await p2.waitForTimeout(600);
    const rm=await p2.evaluate((probe)=>{eval('('+probe+')')(); const T=__t; T.boardArtSet('pixel'); T.newRun('occultist',0,{seed:9}); T.run.floor=0; T.beginFloor(null); T.setP(true);
      /* the creature itself is drawn the same at every moment in this probe's frame (tm fixed for it); the binding must not turn */
      return new Set([.1,.9,1.7,2.5].map(tm=>__img(c=>{T.ART_PX.keeper.period=1e9; T.drawHorror(c,{type:'keeper',x:0,y:0},tm,true);}).h)).size;},foeProbe.toString());
    ok(rm===1,'under Reduce Motion the binding\'s runes hold still',rm);
    await p2.close();}
  for(const f of fails)console.log('FAIL '+f);
  if(fails.length)process.exitCode=1; else console.log('pixelboard: all ok');
  await b.close();
})();
