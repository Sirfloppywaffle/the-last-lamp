// The Veinwalker (the Heart's own): the first time it falls below half its life it tears through to another road after a second's warning,
// as far from the lamp as it was; the road with the least of your own light that reaches that far (the lamp's never counts, ties go to the
// next road round); it waits while no road reaches, never tears with 4 tiles or less to go, a stun stops the second, what is in the air for
// it misses and a line on it lets go; and it is in the Heart's first and fourth waves whichever card is drawn.
const {chromium}=require('playwright');
const fails=[]; const ok=(c,m,d)=>{if(!c)fails.push(m+(d!==undefined?' '+JSON.stringify(d):''));};
(async()=>{
  const b=await chromium.launch(), p=await b.newPage({viewport:{width:412,height:860}});
  p.on('pageerror',e=>fails.push('page error '+e.message));
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{
    const T=__t, out={};
    const setup=(fl)=>{T.newRun('lamplighter'); T.run.floor=fl===undefined?4:fl; T.beginFloor(null); T.run.ess=9000; T.run.oil=T.run.oilMax=999; T.setP(false); T.F.phase='wave'; T.F.queue=[{t:1e9,type:'crawler',gate:0}]; T.F.foes.length=0; T.F.tears=0;};
    const len=g=>T.F.paths[g].len, rem=e=>len(e.gate)-e.d;
    // one on a road with `left` tiles to go, at full life, and then hurt to below half
    const mk=(g,left,frac)=>{const e=T.spawnFoe('veinwalker',g,len(g)-left); e.max=e.hp=1000; e.def=Object.assign({},e.def,{spd:.0001}); if(frac!==undefined)e.hp=1000*frac; return e;};
    const run=(n)=>{for(let k=0;k<n;k++)T.update(1/30);};
    // the light of a placed ward counts; paint it as light of one's own by adding to the lights each step
    const light=(x,y,rr,o)=>{const F=T.F, L=Object.assign({x,y,r:rr},o||{}), orig=F.L; Object.defineProperty(F,'L',{configurable:true,get(){return this._L||[];},set(v){this._L=v.concat([L]);}}); F.L=orig||[];};
    setup(); let e=mk(1,10,.6); run(90); out.above=[e.gate,T.F.tears];
    setup(); e=mk(1,10,.45); run(15); out.warn=[e.gate,e.tearT>0&&e.tearT<=1,T.F.tears]; run(30); out.went=[e.gate!==1,Math.abs(rem(e)-10)<.1,T.F.tears]; e.hp=100; run(120); out.once=T.F.tears;
    // ties go to the next road round: from road 1 that is road 2
    setup(); e=mk(1,10,.45); run(60); out.tie=e.gate;
    // light of your own on road 2 sends it to road 0; the lamp's own light must not
    setup(); {const P=T.F.paths[2], q=T.posAt(P,P.len-6); light(q[0],q[1],2.2);} e=mk(1,10,.45); run(60); out.lit=e.gate;
    setup(); {const P=T.F.paths[2], q=T.posAt(P,P.len-6); light(q[0],q[1],9,{lamp:true});} e=mk(1,10,.45); run(60); out.lampLight=e.gate;
    setup(); {const P=T.F.paths[2], q=T.posAt(P,P.len-6); light(q[0],q[1],9,{temp:true});} e=mk(1,10,.45); run(60); out.tempLight=e.gate;
    // near the lamp it never tears, at 4 it does not, at 5 it does
    setup(); e=mk(1,4,.45); run(90); out.near4=T.F.tears; setup(); e=mk(1,5,.45); run(90); out.near5=T.F.tears;
    // far up the long road no other road reaches: it waits, and goes when one does
    setup(); e=mk(0,25,.45); run(90); out.wait=[e.gate,T.F.tears]; e.d=len(0)-12; run(90); out.waitThen=[e.gate,T.F.tears];
    // a stun stops the second from passing
    setup(); e=mk(1,10,.45); run(5); e.stunT=3; run(60); out.stunned=[T.F.tears,e.gate]; e.stunT=0; run(45); out.after=T.F.tears;
    // what is in the air misses; the tether lets go
    setup(); e=mk(1,10,.45); run(10); T.F.shots.push({k:'bolt',x:e.x,y:e.y-9,tg:e,tx:e.x,ty:e.y,spd:1,dmg:50,ang:0}); const h={tethered:e,st:{},x:0,y:0}; e.tetherBy=h; const hp0=e.hp; run(40); out.air=[T.F.tears,T.F.shots.every(s=>s.tg!==e),e.tetherBy===null,h.tethered===null,e.hp===hp0];
    // the second is a second, half is half, near is 4
    setup(); e=mk(1,10,.45); run(1+27); out.at09=T.F.tears; run(8); out.at12=T.F.tears;
    setup(); e=mk(1,10,.52); run(60); out.at52=T.F.tears; setup(); e=mk(1,10,.5); run(60); out.at50=T.F.tears;
    setup(); e=mk(1,4.3,.45); run(60); out.near43=T.F.tears;
    // at its own pace: with 4.9 to go no tear opens (it would come to nothing), with 5.3 it opens and it steps
    const pace=(left)=>{setup(); const v=T.spawnFoe('veinwalker',1,len(1)-left); v.max=1000; v.hp=450; let opened=false; for(let k=0;k<60;k++){T.update(1/30); if(v.tearT>0)opened=true;} return [opened,T.F.tears];};
    out.pace49=pace(4.9); out.pace53=pace(5.3);
    // a road too short by a little is not one it can take
    setup(); e=mk(0,18.5,.45); run(60); out.shortRoad=[T.F.tears,!(e.tearT>0),e.gate];
    // on a fork's side way its own road is the one it splits from: it never tears onto that
    out.fork=[]; for(const fl of [1,2])for(const v of [0,1,2]){T.setMapV(v); setup(fl); const F=T.F; for(const fk of F.forks)for(const o of fk.opts.slice(1)){const f0=fk.opts[0]; const v2=T.spawnFoe('veinwalker',o,fk.d+1.5); v2.max=1000; v2.hp=450; v2.def=Object.assign({},v2.def,{spd:.0001}); run(60); if(v2.gate===f0&&T.F.nRoots>1)out.fork.push([fl,v,o,f0]);}} T.setMapV(0);
    // a pin or a haul stops the second too
    setup(); e=mk(1,10,.45); run(5); e.pinT=3; run(60); out.pinned=T.F.tears;
    setup(); e=mk(1,10,.45); run(5); e.haulT=3; e.haulLeft=.01; run(60); out.hauled=T.F.tears;
    // light counts only on the stretch it would still walk: near its landing, and not behind it. A mirror's beam counts
    const at=(g,left)=>T.posAt(T.F.paths[g],len(g)-left);
    setup(); {const q=at(2,8.5); light(q[0],q[1],.6);} e=mk(1,9,.45); run(60); out.litFar=e.gate;
    setup(); {const q=at(2,2); light(q[0],q[1],.6);} e=mk(1,9,.45); run(60); out.litNear=e.gate;
    setup(); {const q=at(2,14); light(q[0],q[1],.6);} e=mk(1,9,.45); run(60); out.litBehind=e.gate;
    setup(); {const q=at(2,6); light(q[0],q[1],.8,{beam:true});} e=mk(1,9,.45); run(60); out.litBeam=e.gate;
    // walking too near while it is open closes it; dragged back, it never lands nearer the lamp
    setup(); e=mk(1,4.3,.45); run(5); e.d=len(1)-3.8; run(60); out.closed=[T.F.tears,e.gate,!(e.tearT>0)];
    setup(); e=mk(0,16.5,.45); run(10); const tg=e.tearGate; e.d=len(0)-18.5; run(60); out.dragged=[T.F.tears,e.gate]; e.d=len(0)-15; run(10); out.draggedThen=[T.F.tears,Math.abs(rem(e)-15)<.1];
    // the rings are drawn, round it and where it will come out, and on no other road, over the dark
    const rings=(art)=>{setup(); T.boardArtSet(art); window.devNoDark=false; e=mk(1,9,.45); run(8); T.setP(true); const ex=e.tearGate, other=3-1-ex; T.render();
      const cv=document.getElementById('board'), c=cv.getContext('2d'), sc=cv.width/T.COLS, pale=(g)=>{const q=T.posAt(T.F.paths[g],len(g)-rem(e)), R=Math.ceil(.95*sc), x=Math.round(q[0]*sc)-R, y=Math.round(q[1]*sc)-R, d=c.getImageData(Math.max(0,x),Math.max(0,y),2*R,2*R).data; let n=0; for(let i=0;i<d.length;i+=4)if(d[i]>215&&d[i+1]>200&&d[i+2]>235)n++; return n;};
      const on=[pale(1),pale(ex),pale(other)]; e.tearT=0; T.render(); const off=[pale(1),pale(ex)]; T.boardArtSet('pixel'); return {on,off};};
    out.ringsPx=rings('pixel'); out.ringsPt=rings('painted');
    // a Behemoth, a boss or any other creature never does
    setup(); const g=T.spawnFoe('stalker',1,len(1)-10); g.max=1000; g.hp=100; run(60); out.others=T.F.tears;
    // a floor with one road: nothing happens, nothing breaks
    setup(0); e=mk(0,12,.45); run(90); out.one=T.F.tears;
    // the waves
    out.w1=[]; out.w4=[]; for(let k=0;k<60;k++){const ws=T.drawnWaves(4,T.drawWaves(4)); out.w1.push(ws[0].w.filter(g=>g[0]==='veinwalker').reduce((a,g)=>a+g[1],0)); out.w4.push(ws[3].w.filter(g=>g[0]==='veinwalker').map(g=>g[4]||0).sort().join());}
    out.other=[0,1,2,3].every(f=>T.drawnWaves(f,T.drawWaves(f)).every(x=>!x.w.some(g=>g[0]==='veinwalker')));
    T.newRun('lamplighter'); T.run.floor=4; T.run.draw=undefined; T.beginFloor({wave:0,towers:[],lamp:null,draft:null}); out.legacy=T.F.def.waves[0].some(g=>g[0]==='veinwalker');
    return out;
  });
  ok(r.above[0]===1&&r.above[1]===0,'above half it stays on its road',r.above);
  ok(r.warn[0]===1&&r.warn[1]&&r.warn[2]===0,'below half it warns for a second first',r.warn);
  ok(r.went[0]&&r.went[1]&&r.went[2]===1,'then it is on another road, as far from the lamp',r.went);
  ok(r.once===1,'it tears once only',r.once); ok(r.tie===2,'ties go to the next road',r.tie);
  ok(r.lit===0,'it avoids the road with your own light',r.lit); ok(r.lampLight===2,'the lamp’s light does not count',r.lampLight); ok(r.tempLight===2,'passing light does not count',r.tempLight);
  ok(r.near4===0,'with 4 tiles to go it never tears',r.near4); ok(r.near5===1,'with 5 to go it does',r.near5);
  ok(r.wait[0]===0&&r.wait[1]===0,'where no road reaches it waits',r.wait); ok(r.waitThen[1]===1&&r.waitThen[0]!==0,'and tears when one does',r.waitThen);
  ok(r.stunned[0]===0&&r.stunned[1]===1,'a stun stops the second',r.stunned); ok(r.after===1,'and lets it pass after',r.after);
  ok(r.air.every(x=>x===true||x===1),'bolts in the air miss and a line lets go',r.air);
  ok(r.at09===0&&r.at12===1,'the warning lasts a second',[r.at09,r.at12]); ok(r.at52===0&&r.at50===0,'half or more: no tear',[r.at52,r.at50]);
  ok(!r.pace49[0]&&r.pace49[1]===0,'with 4.9 to go no tear opens',r.pace49); ok(r.pace53[0]&&r.pace53[1]===1,'with 5.3 it opens and it steps',r.pace53);
  ok(r.shortRoad[0]===0&&r.shortRoad[1]&&r.shortRoad[2]===0,'a road too short by a little is not taken',r.shortRoad); ok(!r.fork.length,'on a fork’s side way it never tears onto its own road',r.fork);
  ok(r.near43===1,'with 4.3 to go it still tears',r.near43); ok(r.pinned===0,'a pin stops the second',r.pinned); ok(r.hauled===0,'a haul stops the second',r.hauled);
  ok(r.litFar===0,'light by its landing counts',r.litFar); ok(r.litNear===0,'light by the lamp end counts',r.litNear); ok(r.litBehind===2,'light behind its landing does not',r.litBehind); ok(r.litBeam===0,'a mirror’s beam counts',r.litBeam);
  ok(r.closed[0]===0&&r.closed[1]===1&&r.closed[2],'too near by the step: the tear closes',r.closed);
  ok(r.dragged[0]===0&&r.dragged[1]===0,'dragged back past a road’s start, it waits',r.dragged); ok(r.draggedThen[0]===1&&r.draggedThen[1],'and steps as far from the lamp as it is',r.draggedThen);
  for(const [k,v] of [['pixel',r.ringsPx],['painted',r.ringsPt]])ok(v.on[0]>v.off[0]+6&&v.on[1]>v.off[1]+6&&v.on[2]<=3,'rings at both ends only ('+k+')',v);
  ok(r.others===0,'nothing else tears',r.others); ok(r.one===0,'one road: it stays',r.one);
  ok(r.w1.every(n=>n===1),'one in the first wave of every draw',r.w1.slice(0,4)); ok(r.w4.every(x=>x==='0,1,2'),'one up each road in the fourth',r.w4.slice(0,3));
  ok(r.other,'no other floor sends them'); ok(r.legacy,'an old save has them');
  await b.close();
  fails.length?(fails.forEach(f=>console.log('FAIL '+f)),process.exit(1)):console.log('veinwalker ok');
})();
