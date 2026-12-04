// The Pallbearer (the Nave's own): Harpoons and Whaling Guns never strike the ordinary creatures within the ring of one they can see: they
// strike it when they can reach it, else something outside every ring, else they wait; it guards no boss, Herald, Choirmaster, Behemoth or other Pallbearer; Coils and Censers aim as they always do; the
// ring is 1.3 tiles; and it is in the Nave's first and fourth waves whichever card is drawn, never scaled up.
const {chromium}=require('playwright');
const fails=[]; const ok=(c,m,d)=>{if(!c)fails.push(m+(d!==undefined?' '+JSON.stringify(d):''));};
(async()=>{
  const b=await chromium.launch(), p=await b.newPage({viewport:{width:412,height:860}});
  p.on('pageerror',e=>fails.push('page error '+e.message));
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{
    const T=__t, out={};
    const setup=(kit)=>{T.newRun(kit||'lamplighter'); T.run.floor=2; T.beginFloor(null); T.run.ess=9000; T.run.oil=T.run.oilMax=999; T.setP(false); T.F.phase='wave'; T.F.queue=[{t:1e9,type:'crawler',gate:0}]; T.F.foes.length=0; window.devNoDark=true; T.F.L=[];};
    const L=()=>T.F.paths[0];
    const mk=(type,d)=>{const e=T.spawnFoe(type,0,d); e.hp=e.max=1e6; e.stunT=1e6; return e;};
    // a harpoon by the road: put one down where it reaches a road point, and return it with that point
    const ward=(type)=>{let best=null;
      for(let d=L().len*.3;d<L().len-2;d+=.5){const q=T.posAt(L(),d); for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){const c=Math.floor(q[0])+dx,rr=Math.floor(q[1])+dy; if(c<0||rr<0||c>=T.COLS||rr>=T.ROWS)continue; if(T.placeProblem({kind:'ward',type},c,rr)==='')return {c,r:rr,d};}} return best;};
    const build=(type)=>{const s=ward(type); T.setSel({kind:'ward',type}); T.tryPlace(s.c,s.r); T.setSel(null); return {t:T.F.towers.find(t=>t.c===s.c&&t.r===s.r),d:s.d};};
    const firstShot=(n)=>{for(let k=0;k<n;k++){T.update(1/30); const s=T.F.shots.find(s=>s.tg); if(s)return s.tg.type;} return 'none';};
    // a crawler farther along than the Pallbearer (first in line), both in reach: the Harpoon must still take the Pallbearer
    const aim=(type,prep)=>{setup(); if(type!=='harpoon')T.run.wards.push(type); const {d}=build(type); const pb=mk('pallbearer',d-.4), cr=mk('crawler',d+.4); if(prep)prep(pb,cr); return firstShot(90);};
    out.harpoon=aim('harpoon'); out.lance=aim('lance');
    out.gone=(()=>{setup(); const {d}=build('harpoon'); const cr=mk('crawler',d+.4); return firstShot(90);})();
    // a pulled shot knocks: it is counted, and it rings the Pallbearer's flash
    out.knock=(()=>{setup(); const {d}=build('harpoon'); mk('pallbearer',d-.4); mk('crawler',d+.4); const n0=T.F.knocks||0, f0=T.F.fx.length; let fx=false; for(let k=0;k<90;k++){T.update(1/30); if(T.F.fx.some(x=>x.k==='ring'&&x.col==='232,222,190'))fx=true;} return [(T.F.knocks||0)-n0,fx];})();
    out.far=aim('harpoon',(pb,cr)=>{pb.d=Math.max(0,cr.d-3); const q=T.posAt(L(),pb.d); pb.x=q[0]; pb.y=q[1];});
    out.herald=(()=>{setup(); const {d}=build('harpoon'); mk('pallbearer',d-.4); mk('bellfather',d+.4); return firstShot(90);})();
    out.choir=(()=>{setup(); const {d}=build('harpoon'); mk('pallbearer',d-.4); mk('elite',d+.4); return firstShot(90);})();
    out.dead=aim('harpoon',pb=>{pb.dead=true;});
    out.twoBearers=(()=>{setup(); const {d}=build('harpoon'); mk('pallbearer',d-.4); mk('pallbearer',d+.4); return firstShot(90);})();
    // unseen in the dark: the ward aims as usual
    // a veiled Pallbearer in plain lamplight cannot be seen: the ward aims as usual at the crawler it can see
    out.unseen=(()=>{setup(); window.devNoDark=false; T.F.L=[]; T.update(1/30);
      let d0=0, at=null; for(let d=L().len*.3;d<L().len-1.2;d+=.25){const q=T.posAt(L(),d); if(Math.hypot(q[0]-T.F.lx,q[1]-T.F.ly)<2.2){at=d; break;}}
      let best=null; for(let c=0;c<T.COLS;c++)for(let rr=0;rr<T.ROWS;rr++){const q=T.posAt(L(),at); if(Math.hypot(c+.5-q[0],rr+.5-q[1])<2.2&&T.placeProblem({kind:'ward',type:'harpoon'},c,rr)===''&&!best)best=[c,rr];}
      if(!best)return 'no tile'; T.setSel({kind:'ward',type:'harpoon'}); T.tryPlace(best[0],best[1]); T.setSel(null);
      const pb=mk('pallbearer',at-.4), cr=mk('crawler',at+.4); pb.def=Object.assign({},pb.def,{veiled:true}); return firstShot(90);})();
    // what it does not guard, and the ring's edge: a creature ahead of a Pallbearer, at each distance and of each kind
    const vs=(type,ward,gap)=>{setup(); if(ward!=='harpoon')T.run.wards.push(ward); const {d}=build(ward); const g=gap||.8; mk('pallbearer',d-g/2); mk(type,d+g/2); return firstShot(120);};
    out.boss=vs('boss','harpoon'); out.beh=vs('behemoth','harpoon');
    out.near=vs('crawler','harpoon',1.2); out.wide=vs('crawler','harpoon',1.4); out.wider=vs('crawler','harpoon',1.6);
    out.gnash=vs('gnasher','harpoon'); out.watch=vs('watcher','harpoon');
    // a ward that reaches the crawler but not the Pallbearer aims as usual (harpoon range from the tile to a road point)
    const reachTest=(other)=>{setup(); const R=T.wstat({type:'harpoon',br:{},kind:'ward'}).range;
      for(let d=3;d<L().len-1.5;d+=.25)for(let c=0;c<T.COLS;c++)for(let rr=0;rr<T.ROWS;rr++){const q=T.posAt(L(),d), pq=T.posAt(L(),d-1.2), x=c+.5, y=rr+.5;
        if(Math.hypot(x-q[0],y-q[1])>R-.1||Math.hypot(x-pq[0],y-pq[1])<R+.15||Math.hypot(q[0]-pq[0],q[1]-pq[1])>1.2||T.placeProblem({kind:'ward',type:'harpoon'},c,rr)!=='')continue;
        T.setSel({kind:'ward',type:'harpoon'}); T.tryPlace(c,rr); T.setSel(null); mk('pallbearer',d-1.2); mk('crawler',d); mk('crawler',d+.05);
        const held=firstShot(120); if(!other)return held;
        // and with an unguarded creature in reach too: it takes that one
        const okAt=d2=>{const q2=T.posAt(L(),d2); return Math.hypot(x-q2[0],y-q2[1])<=R-.1&&Math.hypot(q2[0]-pq[0],q2[1]-pq[1])>1.6&&Math.hypot(q2[0]-q[0],q2[1]-q[1])>1.6;};
        for(let d2=0;d2<L().len;d2+=.25){if(!okAt(d2)||(other==='mode'&&!okAt(d2-.4)))continue; mk('gnasher',d2);
          // a second creature outside the ring, behind it: the fallback keeps the ward's target mode (first takes the gnasher ahead, last the skitter)
          if(other==='mode'){mk('skitter',d2-.4); const t=T.F.towers.find(t=>t.type==='harpoon'); const a1=firstShot(120); T.F.shots.length=0; t.tgt='last'; t.cd=0; return a1+'/'+firstShot(120);}
          return held+'/'+firstShot(120);}
        return held+'/no spot';}
      return 'no spot';};
    out.outOfReach=reachTest(false); out.outOfReachOther=reachTest(true); out.mode=reachTest('mode');
    // Coils and Censers: a Coil's bolt shows as an arc, so count the shots pulled; a Censer's pitch goes to where it aims
    out.coilFirst=(()=>{setup(); T.run.wards.push('coil'); const {d,t}=build('coil'); const pb=mk('pallbearer',d-.4), cr=mk('crawler',d+.4); const n0=T.F.knocks||0; for(let k=0;k<240;k++)T.update(1/30); return (T.F.knocks||0)-n0;})();
    out.censFirst=(()=>{setup(); T.run.wards.push('censer'); const {d}=build('censer'); mk('pallbearer',d-.4); mk('crawler',d+.4); const n0=T.F.knocks||0; for(let k=0;k<240;k++)T.update(1/30); return (T.F.knocks||0)-n0;})();
    // a twin harpoon's second bolt goes to it too
    out.twin=(()=>{setup(); const {d,t}=build('harpoon'); const pb=mk('pallbearer',d-.4), cr=mk('crawler',d+.4); mk('crawler',d+.2); for(let bi=0;bi<3;bi++)for(let k=0;k<3;k++){const st0=T.wstat(t); if(st0.twin)break; T.buyBranch(t,bi);} if(!T.wstat(t).twin)return 'no twin';
      for(let k=0;k<200;k++){T.update(1/30); const g=T.F.shots.filter(s=>s.tg); if(g.length>=2)return g.map(s=>s.tg.type).join();} return 'none';})();
    // a piercing bolt passes through what it guards, and still strikes the Pallbearer
    out.pierce=(()=>{for(let b=0;b<3;b++){setup(); const {d,t}=build('harpoon'); for(let k=0;k<3;k++)T.buyBranch(t,b); if(!T.wstat(t).pierce)continue;
      const pb=mk('pallbearer',d), a=mk('crawler',d+.6), c=mk('crawler',d-.6); for(let k=0;k<300;k++)T.update(1/30); return [pb.hp<1e6,a.hp===1e6,c.hp===1e6].join();} return 'no pierce';})();
    // a hold turns the ward toward the Pallbearer and flashes its ring
    out.turn=(()=>{setup(); const R=T.wstat({type:'harpoon',br:{},kind:'ward'}).range;
      for(let d=3;d<L().len-1.5;d+=.25)for(let c=0;c<T.COLS;c++)for(let rr=0;rr<T.ROWS;rr++){const q=T.posAt(L(),d), pq=T.posAt(L(),d-1.2), x=c+.5, y=rr+.5;
        if(Math.hypot(x-q[0],y-q[1])>R-.1||Math.hypot(x-pq[0],y-pq[1])<R+.15||Math.hypot(q[0]-pq[0],q[1]-pq[1])>1.2||T.placeProblem({kind:'ward',type:'harpoon'},c,rr)!=='')continue;
        T.setSel({kind:'ward',type:'harpoon'}); T.tryPlace(c,rr); T.setSel(null); const t=T.F.towers.find(t=>t.c===c&&t.r===rr); const pb=mk('pallbearer',d-1.2); mk('crawler',d); let fl=false;
        for(let k=0;k<30;k++){T.update(1/30); if(T.F.fx.some(f=>f.k==='ring'&&f.col==='232,222,190'))fl=true;}
        const want=Math.atan2(pb.y-t.y,pb.x-t.x); return [Math.abs(t.ang-want)<.05,fl,T.F.shots.length===0].join();}
      return 'no spot';})();
    // a Pallbearer in the dark guards nothing, even from a ward that sees in the dark
    out.darkSight=(()=>{setup(); T.run.wards.push('lance'); const {d,t}=build('lance'); t.br={}; const st0=T.wstat(t); window.devNoDark=false; T.F.L=[]; T.update(1/30);
      const pb=mk('pallbearer',d-.5), cr=mk('crawler',d+.4); cr.revealT=1e6; const deep=Object.assign({},st0,{deep:true});
      const r1=T.guardAim(t,cr,st0.range,true,'first'); return r1===cr?'crawler':r1?r1.type:'none';})();
    // a dead Pallbearer guards nothing, even before the list is rebuilt
    out.deadGuard=(()=>{setup(); const {d,t}=build('harpoon'); const pb=mk('pallbearer',d-.4), cr=mk('crawler',d+.4); T.update(1/30); pb.dead=true; const r1=T.guardAim(t,cr,9,false,'first'); return r1===cr;})();
    window.devNoDark=false;
    // the waves: every draw of the Nave
    const D=T.DECKS[2]; out.w1=[]; out.w4=[];
    for(let k=0;k<60;k++){const ws=T.drawnWaves(2,T.drawWaves(2)); out.w1.push(ws[0].w.filter(g=>g[0]==='pallbearer').reduce((a,g)=>a+g[1],0)); out.w4.push(ws[3].w.filter(g=>g[0]==='pallbearer').reduce((a,g)=>a+g[1],0));}
    out.roads=[]; for(let k=0;k<40;k++){const ws=T.drawnWaves(2,T.drawWaves(2)); out.roads.push(ws[3].w.filter(g=>g[0]==='pallbearer').map(g=>g[4]||0).sort().join());}
    // the first meeting has Crawlers on its road, whichever card comes, and sets off first
    out.teach=true; for(let k=0;k<60;k++){const w=T.drawnWaves(2,T.drawWaves(2))[0].w, g=w.find(g=>g[0]==='pallbearer'); if(g[3]!==0||!w.some(c=>c[0]==='crawler'&&(c[4]||0)===g[4]))out.teach=false;}
    out.other=[0,1,3,4].every(f=>T.drawnWaves(f,T.drawWaves(f)).every(x=>!x.w.some(g=>g[0]==='pallbearer')));
    out.old=T.drawnWaves(2,null)[0].w.some(g=>g[0]==='pallbearer');
    // an old save's floor: the creatures are in the resumed waves too
    out.book=!!document.body&&typeof T.FOES.pallbearer==='object';
    T.newRun('lamplighter'); T.run.floor=2; T.run.draw=undefined; T.beginFloor({wave:0,towers:[],lamp:null,draft:null}); out.legacy=T.F.def.waves[0].some(g=>g[0]==='pallbearer');
    // the wave plays through and breaks: one arrives, on road 0, and it is not scaled up
    T.newRun('lamplighter'); T.run.floor=2; T.beginFloor(null); T.run.oil=T.run.oilMax=999; T.setP(false); T.startWave();
    out.queued=T.F.queue.filter(q=>q.type==='pallbearer').length;
    return out;
  });
  ok(r.harpoon==='pallbearer','a Harpoon must take the Pallbearer, not the crawler ahead of it',r.harpoon);
  ok(r.lance==='pallbearer','a Whaling Gun must take it too',r.lance);
  ok(r.knock[0]>0&&r.knock[1],'a pulled shot knocks and flashes',r.knock);
  ok(r.gone==='crawler','with no Pallbearer the Harpoon aims as usual',r.gone);
  ok(r.far==='crawler','a crawler outside its ring is not guarded',r.far);
  ok(r.herald==='bellfather','a Herald is not guarded',r.herald);
  ok(r.choir==='elite','a Choirmaster is not guarded',r.choir);
  ok(r.dead==='crawler','a dead Pallbearer guards nothing',r.dead);
  ok(r.twoBearers==='pallbearer','two Pallbearers: one is shot',r.twoBearers);
  ok(r.boss==='boss','a boss is not guarded',r.boss); ok(r.beh==='behemoth','a Behemoth is not guarded',r.beh);
  ok(r.near==='pallbearer','a Crawler 1.2 tiles off is guarded',r.near); ok(r.wide==='crawler','1.4 tiles off is not',r.wide); ok(r.wider==='crawler','1.6 tiles off is not',r.wider);
  ok(r.gnash==='pallbearer'&&r.watch==='pallbearer','a Gnasher and a Watcher are guarded',[r.gnash,r.watch]);
  ok(r.outOfReach==='none','a ward that cannot reach the Pallbearer still never strikes inside its ring: it waits',r.outOfReach);
  ok(r.mode==='gnasher/skitter','the fallback keeps the ward’s target mode',r.mode);
  ok(r.pierce==='true,true,true','a piercing bolt strikes the Pallbearer and passes through what it guards',r.pierce);
  ok(r.turn==='true,true,true','a held ward turns toward the Pallbearer, its ring flashes, nothing is fired',r.turn);
  ok(r.darkSight==='crawler','a Pallbearer in the dark guards nothing, whatever the ward sees',r.darkSight);
  ok(r.deadGuard===true,'a dead Pallbearer guards nothing',r.deadGuard);
  ok(r.outOfReachOther==='none/gnasher','and it takes a creature outside the ring when there is one',r.outOfReachOther);
  ok(r.coilFirst===0&&r.censFirst===0,'Coils and Censers pull no shots',[r.coilFirst,r.censFirst]);
  ok(r.twin==='pallbearer,pallbearer','a twin harpoon’s bolts both go to it',r.twin);
  ok(r.roads.every(x=>x==='0,1'),'the fourth wave sends one up each road',r.roads.slice(0,3)); ok(r.teach,'the first meeting sets off first, with Crawlers on its road');
  ok(r.unseen==='crawler','a Pallbearer the ward cannot see draws no aim',r.unseen);
  ok(r.w1.every(n=>n===1),'one Pallbearer in the first wave of every draw',r.w1.slice(0,5));
  ok(r.w4.every(n=>n===2),'two in the fourth wave of every draw',r.w4.slice(0,5));
  ok(r.other,'no other floor sends them'); ok(r.old&&r.legacy,'old saves and the classic waves have them',[r.old,r.legacy]);
  ok(r.queued===1,'the wave sends exactly one',r.queued);
  await b.close();
  fails.length?(fails.forEach(f=>console.log('FAIL '+f)),process.exit(1)):console.log('pallbearer ok');
})();
