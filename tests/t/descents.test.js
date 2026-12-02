// Descents (Expansion 2, step 4): the descent frame and The Carry.
// - The door roll: only on the landings after floors 2, 3 and 4, on one door with no Trial, never a descent already walked;
//   pure (the same seed and landing give the same door), and the plain stair stays the default (some landings have none).
// - Taking it: the toll once, then The Carry on the shaft (real time), then the floor. Rewards land after the toll.
// - The headless hook: run The Carry, set the outcome, assert the reward (oil) and the cost (dread on the next floor).
// - The game itself: a thumb that never lifts, one that never holds, and one that plays it; 15 to 40 seconds, never over 45.
// - Touch: one thumb, pointercancel never fails it, the edges are left to the back swipe, the card shows 600 ms or more after
//   the last lift and goes on click, not pointerdown.
// - Saving: the checkpoint at its start; a reload plays it again from the top, with nothing lost or paid twice. Old saves load.
// - Taught: a tip on the door and on The Carry, a rules line, a Grimoire page. Developer practice saves nothing.
const {chromium}=require('playwright');
const fails=[]; const ok=(cond,msg,detail)=>{if(!cond)fails.push(msg+(detail!==undefined?' '+JSON.stringify(detail).slice(0,700):''));};
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:412,height:860},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(300);
  /* sections 1 to 9 look at the painted Carry and its words (pixel is the default since v21.0.0, and its Carry is a lantern: 10b on) */
  await p.evaluate(()=>__t.boardArtSet('painted'));

  await p.evaluate(()=>{
    const T=__t;
    /* a run on floor f (0-based), cleared, at its fork, with the doors drawn as the game draws them */
    window.__fork=(seed,f)=>{
      T.newRun('lamplighter',0,{seed}); T.run.floor=f; T.beginFloor(null);
      T.F.foes=[]; T.F.queue=[]; T.F.wave=T.F.def.waves.length; T.F.phase='cleared'; T.openDraft(40,0);
      const d=T.F.draft; d.patron=null; d.relics=0; d.step='gift'; T.F.blocking.choices[0].fn();
      return T.F.draft;
    };
    /* give this landing a descent door, whatever the roll said, and take it */
    window.__takeCarry=(seed,f)=>{
      const d=__fork(seed,f); d.doors.forEach(x=>delete x.descent);
      const i=d.doors.findIndex(x=>!x.trial&&x.room!=='deep'); d.doors[i].descent='carry'; T.showLanding();
      const essBefore=T.run.ess, oilBefore=T.run.oil;
      T.chooseDoor(d,i);
      if(T.F.draft&&!T.F.draft.done)T.descend();
      return {essBefore,oilBefore};
    };
  });

  /* 1. the door roll */
  const roll=await p.evaluate(()=>{
    const T=__t, out={byFloor:{},trialClash:0,two:0,impure:0,seeds:0};
    for(let sd=1;sd<=160;sd++){
      for(const f of [0,1,2,3]){
        const d=__fork(sd,f), n=d.doors.filter(x=>x.descent).length;
        (out.byFloor[f]=out.byFloor[f]||[0,0])[n?1:0]++;
        if(n>1)out.two++;
        if(d.doors.some(x=>x.descent&&x.trial))out.trialClash++;
        /* pure: the same roll again gives the same doors */
        /* the roll, then the gate by what you hold (The Binding asks a pledge, and names its creature) */
        const again=T.seeded(T.SALT.descent,0,()=>{const dd=JSON.parse(JSON.stringify(d.doors)); dd.forEach(x=>{delete x.descent; delete x.horror;}); T.descentDoor(dd); return dd;});
        T.descentGate({doors:again,salvage:d.salvage});
        if(JSON.stringify(again)!==JSON.stringify(d.doors))out.impure++;
      }
    }
    /* never a descent already walked: with The Carry walked only the others are offered, and with all walked, none */
    T.newRun('lamplighter',0,{seed:5}); T.run.floor=1; T.run.descents=['carry']; let walked=0, other=0;
    for(let i=0;i<60;i++){const dd=[{room:'merchant'},{room:'shrine'},{room:'rest'}]; T.seeded(T.SALT.descent,i,()=>T.descentDoor(dd)); if(dd.some(x=>x.descent==='carry'))walked++; if(dd.some(x=>x.descent&&x.descent!=='carry'))other++;}
    T.run.descents=Object.keys(T.DESCENTS); let any=0;
    for(let i=0;i<60;i++){const dd=[{room:'merchant'},{room:'shrine'},{room:'rest'}]; T.seeded(T.SALT.descent,i,()=>T.descentDoor(dd)); if(dd.some(x=>x.descent))any++;}
    out.walked=walked; out.other=other; out.allWalked=any;
    /* new salts go on the end (rule 11b): every salt is unique and each is larger than the one before it in SALT's order */
    const sv=Object.values(T.SALT);
    out.salt=T.SALT.descent===24&&T.SALT.townGift===25&&sv.every((v,i)=>!i||v>sv[i-1])&&new Set(sv).size===sv.length;
    return out;
  });
  ok(roll.byFloor[0][1]===0,'no descent on the landing after floor 1',roll.byFloor);
  for(const f of [1,2,3])ok(roll.byFloor[f][1]>0&&roll.byFloor[f][0]>0,`the landing after floor ${f+1} sometimes carries a descent, and sometimes doesn't`,roll.byFloor[f]);
  ok(!roll.two&&!roll.trialClash,'at most one descent door, and never on the Trial door',roll);
  ok(!roll.impure,'the descent roll is pure',roll.impure);
  ok(roll.walked===0&&roll.other>0&&roll.allWalked===0,'a descent already walked is never offered again; the others still are',roll);
  ok(roll.salt,'descent salt stays 24, townGift stays 25, and every later salt is appended after them');

  /* 2. the door says so, with its glyph */
  const door=await p.evaluate(()=>{
    const T=__t; T.tutSet({walk:'done',seen:[],off:false});
    const d=__fork(77,1); d.doors.forEach(x=>delete x.descent); const i=d.doors.findIndex(x=>!x.trial); d.doors[i].descent='carry'; T.showLanding();
    const btn=document.querySelectorAll('#mChoices .choice')[i];
    const o={tag:btn.querySelector('.tg').textContent,glyph:!!btn.querySelector('.tg svg.dsc-glyph'),cls:btn.className,sub:btn.textContent,
      tip:(document.querySelector('#mBody .dsc-tip')||{}).textContent||''};
    T.tutSet({walk:'done',seen:[],off:true});
    return o;
  });
  ok(/Descent: The Carry/.test(door.tag)&&door.glyph&&/dsc-door/.test(door.cls),'a descent door carries the glyph and says which descent',door);
  ok(/oil/.test(door.sub)&&/dread/.test(door.sub),'the door says what it pays and what it costs',door.sub);
  ok(/A descent/.test(door.tip)&&/never ends the run/.test(door.tip),'the first descent door comes with a tip on the landing',door.tip);

  /* 3. taking it: the toll once, The Carry, then the floor; the outcome sets the reward */
  await p.evaluate(()=>__t.setDescentAuto(null));
  const take=await p.evaluate(()=>{
    const T=__t, out={};
    const b0=__takeCarry(31,1);
    out.active=T.DESC.active; out.k=T.DESC.k; out.floor=T.run.floor; out.phase=T.DESC.phase;
    out.overlay=!document.getElementById('dscOverlay').hidden; out.map=T.MAP_SYS.active;
    out.tollPaid=T.run.ess<b0.essBefore; out.essMid=T.run.ess; out.oilMid=T.run.oil;
    out.saved=JSON.parse(localStorage.getItem('ll-save-v2')); out.saved={descent:out.saved.run.descent,floor:out.saved.run.floor,ess:out.saved.run.ess,towers:out.saved.towers.length,draft:out.saved.draft};
    out.descents=T.run.descents.slice();
    /* the outcome: two stumbles, one sleeper woken */
    T.run.oil=10; T.descentFinish({woke:1,spilt:2});
    out.after={active:T.DESC.active,overlay:!document.getElementById('dscOverlay').hidden,floor:T.run.floor,phase:T.F.phase,oil:T.run.oil,
      stipend:T.F.def.stipend,ess:T.run.ess,woke:T.run.woke,dread:T.wokeDread(),descent:T.run.descent,
      save:JSON.parse(localStorage.getItem('ll-save-v2')).run.descent};
    /* the woken are dread on this floor only */
    T.run.floor++; out.nextFloorDread=T.wokeDread(); T.run.floor--;
    return out;
  });
  ok(take.active&&take.k==='carry'&&take.overlay&&!take.map&&take.floor===2,'taking the door starts The Carry on the way to the next floor',take);
  ok(take.tollPaid,'the toll is paid before The Carry',take);
  ok(take.saved.descent&&take.saved.descent.k==='carry'&&take.saved.floor===2&&take.saved.ess===take.essMid&&take.saved.towers===0&&take.saved.draft===null,'the checkpoint is at The Carry’s start, after the toll',take.saved);
  ok(take.descents.join()==='carry','The Carry is marked walked',take.descents);
  ok(!take.after.active&&!take.after.overlay&&take.after.floor===2&&take.after.phase==='build','after The Carry the next floor begins',take.after);
  ok(take.after.oil===10+3,'two stumbles spill two of the five: three oil lands',take.after.oil);
  ok(take.after.ess===take.essMid+take.after.stipend,'the floor’s stipend lands once, after the toll; The Carry pays no essence',[take.essMid,take.after.ess,take.after.stipend]);
  ok(take.after.dread===1&&take.after.woke&&take.after.woke.n===1&&take.nextFloorDread===0,'one woken sleeper is 1 dread on the next floor, and only there',take);
  ok(take.after.descent===null&&!take.after.save,'the floor’s save no longer marks a descent',take.after);

  const fail=await p.evaluate(()=>{const T=__t; __takeCarry(32,2); T.run.oil=10; T.descentFinish({woke:3,spilt:0});
    const o={oil:T.run.oil,dread:T.wokeDread(),floor:T.run.floor,phase:T.F.phase,mad:T.madness()}; return o;});
  ok(fail.oil===10&&fail.dread===3&&fail.floor===3&&fail.phase==='build','failing (three woken) loses the flask, costs 3 dread, and never ends the run',fail);
  const res=await p.evaluate(()=>{const R=__t.carryResult; return [R({woke:0,spilt:0}),R({woke:2,spilt:9}),R({woke:3,spilt:0}),R({})];});
  ok(res[0].oil===5&&res[0].mad===0&&!res[0].fail&&res[1].oil===0&&res[1].mad===2&&!res[1].fail&&res[2].fail&&res[2].oil===0&&res[3].oil===5,'carryResult: 5 oil less 1 a stumble, 1 dread a sleeper, three woken fails',res);

  /* 4. the game: hold patterns, driven step by step */
  const sim=await p.evaluate(()=>{
    const T=__t, out={};
    const play=(seed,policy)=>{
      T.newRun('lamplighter',0,{seed}); T.run.floor=2; T.run.descent={k:'carry',f0:1,msg:''}; T.startDescent();
      const C=T.DESC; C.phase='walk';
      let n=0; while(C.phase==='walk'&&n<20000){C.held=policy(C); T.carryStep(1/30); n++;}
      const r={woke:C.woke,spilt:C.spilt,t:+C.t.toFixed(1),len:+C.len.toFixed(1)}; T.descentFinish({woke:0,spilt:0}); return r;
    };
    /* a careful thumb: hold while an unwoken sleeper is near the light's edge, lift otherwise */
    /* a careful thumb: hold while an unwoken sleeper is inside the light's ring, and lift for a breath when the ring round the
       flame runs low (a pair is too long to pass under one held breath) */
    const near=C=>C.sl.some(s=>!s.woke&&Math.hypot(s.x,s.y-C.pos)<1.8)&&C.blind<.9;
    out.never=[]; out.always=[]; out.careful=[]; out.lens=[];
    for(let sd=1;sd<=40;sd++){out.never.push(play(sd,()=>false)); out.always.push(play(sd,()=>true)); out.careful.push(play(sd,near));}
    for(let sd=1;sd<=300;sd++){T.newRun('lamplighter',0,{seed:sd}); T.run.floor=2+sd%3; out.lens.push(T.seeded(T.SALT.descent,1,T.carryLayout).len);}
    /* the same stair lays out the same gallery */
    T.newRun('lamplighter',0,{seed:99}); T.run.floor=2; const a=JSON.stringify(T.seeded(T.SALT.descent,1,T.carryLayout)), a2=JSON.stringify(T.seeded(T.SALT.descent,1,T.carryLayout));
    out.sameLayout=a===a2;
    return out;
  });
  const avg=(a,k)=>a.reduce((s,x)=>s+x[k],0)/a.length;
  ok(sim.never.every(r=>r.woke>=3),'a flame never cupped wakes the gallery',sim.never.slice(0,5));
  ok(sim.always.every(r=>r.spilt>=4),'a thumb that never lifts stumbles again and again',sim.always.slice(0,5));
  ok(avg(sim.careful,'woke')<1.2&&avg(sim.careful,'spilt')<1&&sim.careful.filter(r=>r.woke>=3).length<=4,'a careful thumb gets through mostly clean',{woke:avg(sim.careful,'woke'),spilt:avg(sim.careful,'spilt'),fails:sim.careful.filter(r=>r.woke>=3).length});
  const all=sim.never.concat(sim.always,sim.careful);
  ok(all.every(r=>r.t>=15&&r.t<=45),'every Carry lasts 15 to 45 seconds',all.map(r=>r.t).filter(t=>t<15||t>45));
  ok(sim.careful.every(r=>r.t<=40),'played well, it lasts 40 seconds or less',sim.careful.map(r=>r.t).filter(t=>t>40));
  ok(Math.min(...sim.lens)>=18&&Math.max(...sim.lens)<=36,'every gallery is 18 to 36 tiles long',[Math.min(...sim.lens),Math.max(...sim.lens)]);
  ok(sim.sameLayout,'a stair lays out the same gallery every time');
  console.log('carry: careful woke',avg(sim.careful,'woke').toFixed(2),'spilt',avg(sim.careful,'spilt').toFixed(2),'secs',avg(sim.careful,'t').toFixed(1),
    '| never woke',avg(sim.never,'woke').toFixed(1),'| always spilt',avg(sim.always,'spilt').toFixed(1),'| gallery',Math.min(...sim.lens).toFixed(1),'-',Math.max(...sim.lens).toFixed(1));

  /* 5. touch, for real: a thumb held and lifted, a cancelled touch, the edges, the card */
  await p.evaluate(()=>{const T=__t; T.tutSet({walk:'done',seen:[],off:true}); __takeCarry(41,1);});
  await p.waitForTimeout(150);
  const cdp=await ctx.newCDPSession(p);
  const touch=async(type,x,y,id=1)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y,id}]});
  await touch('touchStart',206,650); await p.waitForTimeout(400);
  const held=await p.evaluate(()=>({held:__t.DESC.held,cup:__t.DESC.cup,prompt:document.getElementById('dscPrompt').className}));
  await p.screenshot({path:(process.argv[3]||'.')+'/carry-held.png'});
  await touch('touchCancel'); await p.waitForTimeout(100);
  const cancelled=await p.evaluate(()=>({held:__t.DESC.held,active:__t.DESC.active,phase:__t.DESC.phase,spilt:__t.DESC.spilt,woke:__t.DESC.woke}));
  ok(held.held&&held.cup>.5&&/is-gone/.test(held.prompt),'a thumb held anywhere cups the flame, and the prompt goes',held);
  ok(!cancelled.held&&cancelled.active&&cancelled.phase==='walk'&&!cancelled.spilt&&!cancelled.woke,'a cancelled touch only lifts: nothing fails',cancelled);
  await touch('touchStart',8,500); await p.waitForTimeout(120);
  const edge=await p.evaluate(()=>__t.DESC.held); await touch('touchEnd'); await p.waitForTimeout(50);
  ok(!edge,'a touch starting at the very edge (the back swipe) does not cup the flame');
  /* walk it to the end with the thumb down, then lift: the card waits 600 ms after the lift */
  await touch('touchStart',206,650); await p.waitForTimeout(100);
  await p.evaluate(()=>{const C=__t.DESC; C.pos=C.len+.01; C.blind=0;}); await p.waitForTimeout(900);
  const heldEnd=await p.evaluate(()=>({phase:__t.DESC.phase,card:!document.getElementById('dscCardWrap').hidden}));
  ok(heldEnd.phase==='out'&&!heldEnd.card,'while the thumb is still down at the end, no card',heldEnd);
  await touch('touchEnd'); const lifted=Date.now();
  await p.waitForFunction(()=>!document.getElementById('dscCardWrap').hidden,null,{timeout:4000});
  const waited=Date.now()-lifted;
  ok(waited>=580,'the result card shows 600 ms or more after the last lift',waited);
  await p.screenshot({path:(process.argv[3]||'.')+'/carry-card.png'});
  const box=await p.evaluate(()=>{const r=document.getElementById('dscCard').getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom].map(Math.round);});
  await touch('touchStart',(box[0]+box[2])/2,(box[1]+box[3])/2); await p.waitForTimeout(80);
  const onDown=await p.evaluate(()=>__t.DESC.active);
  await touch('touchEnd'); await p.waitForTimeout(200);
  const onClick=await p.evaluate(()=>({active:__t.DESC.active,floor:__t.run.floor,phase:__t.F.phase,overlay:!document.getElementById('dscOverlay').hidden}));
  ok(onDown,'the card stays through pointerdown');
  ok(!onClick.active&&!onClick.overlay&&onClick.floor===2&&onClick.phase==='build','the card goes on click, and the floor begins',onClick);

  /* 6. resume in the middle: it plays again from the top, nothing lost or paid twice */
  const resume=await p.evaluate(()=>{
    const T=__t, out={}, J=o=>JSON.parse(JSON.stringify(o));
    __takeCarry(55,2);
    const save=J(JSON.parse(localStorage.getItem('ll-save-v2'))), lay=JSON.stringify(T.DESC.sl.map(s=>[s.x,s.y,s.v])), ess=T.run.ess, oil=T.run.oil;
    /* half-way, a sleeper woken, a stumble; then the page is gone */
    T.DESC.pos=10; T.DESC.woke=1; T.DESC.spilt=1; T.DESC.sl[0].woke=true;
    T.resumeFrom(save);
    out.restart={active:T.DESC.active,pos:T.DESC.pos,woke:T.DESC.woke,spilt:T.DESC.spilt,sameLayout:JSON.stringify(T.DESC.sl.map(s=>[s.x,s.y,s.v]))===lay,
      awake:T.DESC.sl.filter(s=>s.woke).length,ess:T.run.ess===ess,oil:T.run.oil===oil,floor:T.run.floor,descents:T.run.descents.join()};
    /* resume twice more for luck, then finish */
    T.resumeFrom(save); T.resumeFrom(save);
    T.descentFinish({woke:0,spilt:0});
    out.done={floor:T.run.floor,ess:T.run.ess,want:ess+T.F.def.stipend,oil:T.run.oil,wantOil:Math.min(T.run.oilMax,oil+5),descents:T.run.descents.join(),phase:T.F.phase};
    /* an old save (no descents at all) still loads and plays */
    const old=J(save); delete old.run.descent; delete old.run.descents; old.towers=[]; T.resumeFrom(old);
    out.old={active:T.DESC.active,phase:T.F.phase,floor:T.run.floor};
    /* a save whose descent this build doesn't know begins its floor */
    const odd=J(save); odd.run.descent={k:'nonesuch',f0:2,msg:''}; T.resumeFrom(odd);
    out.odd={active:T.DESC.active,phase:T.F.phase,floor:T.run.floor,descent:T.run.descent};
    return out;
  });
  ok(resume.restart.active&&resume.restart.pos===0&&!resume.restart.woke&&!resume.restart.spilt&&!resume.restart.awake&&resume.restart.sameLayout,'a reload mid-Carry starts it again from the top, the same gallery, nobody awake',resume.restart);
  ok(resume.restart.ess&&resume.restart.oil&&resume.restart.floor===3&&resume.restart.descents==='carry','nothing is lost on the reload: the same essence, oil and floor',resume.restart);
  ok(resume.done.floor===3&&resume.done.ess===resume.done.want&&resume.done.oil===resume.done.wantOil&&resume.done.descents==='carry'&&resume.done.phase==='build','after three reloads, the toll, stipend and flask each landed once',resume.done);
  ok(!resume.old.active&&resume.old.phase==='build','an old save without descents loads and plays',resume.old);
  ok(!resume.odd.active&&resume.odd.phase==='build'&&resume.odd.floor===3&&resume.odd.descent===null,'a save with a descent this build doesn’t know begins its floor',resume.odd);

  /* 7. the first time, a tip card holds The Carry until it is read */
  const tip=await p.evaluate(async()=>{
    const T=__t; T.tutSet({walk:'done',seen:[],off:false});
    __takeCarry(61,1);
    const o={phase:T.DESC.phase,card:!document.getElementById('dscCardWrap').hidden,text:document.getElementById('dscCard').textContent};
    T.carryStep(.5); o.still=T.DESC.pos===0;
    document.getElementById('dscCard').click();
    o.after=T.DESC.phase; o.seen=!T.tipFresh('carry');
    T.descentFinish({woke:0,spilt:0});
    __takeCarry(62,2); o.second=T.DESC.phase; T.descentFinish({woke:0,spilt:0});
    T.tutSet({walk:'done',seen:[],off:true});
    return o;
  });
  ok(tip.phase==='tip'&&tip.card&&/cup the flame/.test(tip.text)&&tip.still,'the first Carry waits behind its tip',tip);
  ok(tip.after==='walk'&&tip.seen&&tip.second==='walk','tapping the tip starts the walk, and it is not shown again',tip);

  /* 8. taught: rules line, the dread line, the Grimoire's Descents page */
  const teach=await p.evaluate(()=>{
    const T=__t; T.newRun('lamplighter',0,{seed:3}); T.run.descents=['carry'];
    const rules=document.getElementById('rulesList').textContent;
    T.openBook('hud','descents');
    const o={rules:/Descents\./.test(rules)&&/The Carry:/.test(rules),dread:/sleeper you wake on The Carry/.test(rules),
      tabs:[...document.querySelectorAll('[data-book]')].map(x=>x.textContent),names:[...document.querySelectorAll('.book-e b')].map(x=>x.textContent),
      text:(document.querySelector('.book-list')||{}).textContent||'',icon:(()=>{const cv=document.querySelector('canvas[data-dicon]'); if(!cv)return 0; const d=cv.getContext('2d').getImageData(0,0,72,72).data; let n=0; for(let i=3;i<d.length;i+=4)if(d[i])n++; return n;})()};
    T.resumeFrom(JSON.parse(localStorage.getItem('ll-save-v2')));
    return o;
  });
  ok(teach.rules&&teach.dread,'"How the dark works" has a Descents line, and the Dread line names the woken',teach);
  ok(teach.tabs.includes('Descents')&&teach.names.includes('The Carry')&&/Pays:/.test(teach.text)&&/Walked this descent/.test(teach.text)&&teach.icon>500,'the Grimoire has a Descents page with The Carry on it, painted',teach);

  /* 9. developer practice: it pays and saves nothing (rule 24) */
  const dev=await p.evaluate(()=>{
    const T=__t; T.newRun('whaler',0,{seed:8}); T.run.floor=1; T.beginFloor(null); T.setP(false);
    const before={save:localStorage.getItem('ll-save-v2'),oil:T.run.oil,floor:T.run.floor,descents:JSON.stringify(T.run.descents||null),tut:localStorage.getItem('ll-tut')};
    const r=T.DEV_ACTS.descent('carry');
    const mid=T.DESC.active&&T.DESC.practice;
    T.DESC.woke=1; T.descentFinish();
    return {r,mid,same:localStorage.getItem('ll-save-v2')===before.save&&T.run.oil===before.oil&&T.run.floor===before.floor&&JSON.stringify(T.run.descents||null)===before.descents&&!T.run.woke,
      modal:document.getElementById('mTitle').textContent,body:document.getElementById('mBody').textContent};
  });
  ok(dev.r===null&&dev.mid&&dev.same&&dev.modal==='Developer'&&/practised/.test(dev.body),'developer mode practises The Carry and keeps nothing',dev);

  /* 10. painted: the light, a sleeper and the flame show; the Lite path and a stumble draw without error */
  await p.evaluate(()=>{const T=__t; T.newRun('lamplighter',0,{seed:12}); T.run.floor=2; T.run.descent={k:'carry',f0:1,msg:''}; T.startDescent(); const C=T.DESC; C.phase='walk'; C.pos=C.sl[0].y-1; C.sl[0].stir=.6; C.sl[1].woke=true; C.sl[1].wt=2;});
  await p.waitForTimeout(250);
  await p.screenshot({path:(process.argv[3]||'.')+'/carry-walk.png'});
  const lit=await p.evaluate(()=>{const cv=document.getElementById('dscCv'), c=cv.getContext('2d'), d=c.getImageData(0,0,cv.width,cv.height).data; let bright=0, warm=0;
    for(let i=0;i<d.length;i+=16){const l=d[i]+d[i+1]+d[i+2]; if(l>120)bright++; if(d[i]>180&&d[i+1]>120&&d[i+2]<140)warm++;} return {bright,warm,w:cv.width,h:cv.height};});
  ok(lit.bright>200&&lit.warm>20,'The Carry paints a lit stair and a warm flame',lit);
  await p.evaluate(()=>{const T=__t; T.setLite(true); T.DESC.stumble=.5; T.DESC.flash=1; T.DESC.blind=.8; T.DESC.held=true;});
  await p.waitForTimeout(200); await p.screenshot({path:(process.argv[3]||'.')+'/carry-lite-stumble.png'});
  await p.evaluate(()=>{const T=__t; T.setLite(false); T.descentFinish({woke:0,spilt:0}); T.setDescentAuto({woke:0,spilt:0});});

  /* 10b. pixel art (pixel stair step 12; Criss: B, the drowned stair, then a dark lantern for the candle and sleepers that lift their heads):
     with Pixel chosen the Carry draws from its sheet, the stone in its drowned teal; its light is a dark lantern whose shutter closes as you
     hold (the lens's glow gone); a woken sleeper is drawn from its waking frames; the words say lantern; painted again when Pixel is off */
  await p.waitForFunction(()=>__t.DSC_PX.carry.ready,null,{timeout:20000});
  const px=await p.evaluate(()=>{const T=__t, o={}; T.setDescentAuto(null); T.boardArtSet('pixel'); T.newRun('lamplighter',0,{seed:12}); T.run.floor=2; T.run.descent={k:'carry',f0:1,msg:''}; T.startDescent();
    const C=T.DESC; C.phase='walk'; C.pos=C.sl[0].y-1; document.getElementById('dscCardWrap').hidden=true;
    const cv=document.getElementById('dscCv'), c=cv.getContext('2d');
    const teal=()=>{T.descentFrame(0); const d=c.getImageData(0,0,cv.width,cv.height).data; let n=0; for(let i=0;i<d.length;i+=16)if(d[i+1]>d[i]+6&&d[i+2]>d[i]&&d[i+1]>30)n++; return n;};
    const lens=()=>{T.descentFrame(0); const u=Math.min(cv.width/6.2,cv.height/7.4), cx=cv.width/2, fy=cv.height*.36, r=Math.round(u*.15);
      const d=c.getImageData(Math.round(cx-r),Math.round(fy-r),r*2,r*2).data; let n=0; for(let i=0;i<d.length;i+=4)if(d[i]>200&&d[i+1]>110&&d[i+2]<150)n++; return n;};
    const sl=()=>{T.descentFrame(0); const d=c.getImageData(0,0,cv.width,cv.height).data; let h=0; for(let i=0;i<d.length;i+=12)h=(h*31+d[i]+d[i+1]*3)>>>0; return h;};
    o.on=T.dscPix('carry'); o.teal=teal(); o.big=!!T.DSC_PX.carry.big; o.prompt=document.getElementById('dscPrompt').textContent;
    o.open=lens(); C.held=true; C.cup=1; o.shut=lens(); C.held=false; C.cup=0;
    const s=C.sl[0]; s.stir=0; s.woke=false; o.asleep=sl(); s.woke=true; s.wt=3; o.awake=sl(); o.frame=T.DSC_PX.carry.wake[s.v][6];
    T.boardArtSet('painted'); o.off=T.dscPix('carry'); o.tealP=teal(); T.descentFinish({woke:0,spilt:0}); T.setDescentAuto({woke:0,spilt:0}); return o;});
  ok(px.on&&px.big&&px.teal>px.tealP*3&&px.teal>400,'with Pixel chosen the Carry is the drowned stair, from its sheet',px);
  ok(px.open>20&&px.shut<px.open/4,'held, the lantern is shuttered: its lens goes dark',px);
  ok(px.asleep!==px.awake,'a woken sleeper lifts its head: it is drawn from its waking frames',px);
  ok(/shutter the lantern/.test(px.prompt),'the prompt says lantern on the pixel stair',px);
  ok(!px.off,'with Pixel off the Carry is painted again',px);

  /* 10c. the Mirror Stair in pixel art (pixel stair step 12; Criss: the mine shaft, drained after a flood): with Pixel chosen it draws
     from its sheet, the shaft's planks in their damp teal; a mirror turned is drawn from another of its 32 turns; painted when off */
  await p.waitForFunction(()=>__t.DSC_PX.mirror.ready,null,{timeout:20000});
  const pm=await p.evaluate(()=>{const T=__t, o={}; T.setDescentAuto(null); T.boardArtSet('pixel'); T.newRun('lamplighter',0,{seed:12}); T.run.floor=2; T.run.descent={k:'mirror',f0:1,msg:''}; T.startDescent();
    const C=T.DESC; C.phase='walk'; document.getElementById('dscCardWrap').hidden=true; C.sc[0].lit=true; C.sc[0].lt=1;
    const cv=document.getElementById('dscCv'), c=cv.getContext('2d');
    const teal=()=>{T.descentFrame(0); const d=c.getImageData(0,0,cv.width,cv.height).data; let n=0; for(let i=0;i<d.length;i+=16)if(d[i+1]>d[i]+6&&d[i+2]>d[i]&&d[i+1]>30)n++; return n;};
    const m=C.ms[0], pane=()=>{T.descentFrame(0); const r=Math.round(cv.width*.08), d=c.getImageData(Math.round(m.px-r),Math.round(m.py-r),r*2,r*2).data; let h=0; for(let i=0;i<d.length;i+=4)h=(h*31+d[i]+d[i+1]*3)>>>0; return h;};
    o.on=T.dscPix('mirror'); o.teal=teal(); o.big=!!T.DSC_PX.mirror.big; o.turns=T.DSC_PX.mirror.big.mir.length;
    m.spot=-.8; o.a=pane(); m.spot=3.2; o.b=pane();
    T.boardArtSet('painted'); o.off=T.dscPix('mirror'); o.tealP=teal(); T.descentFinish({lit:0,dark:0}); T.setDescentAuto({woke:0,spilt:0}); return o;});
  ok(pm.on&&pm.big&&pm.turns===32&&pm.teal>pm.tealP*2&&pm.teal>300,'with Pixel chosen the Mirror Stair is the drained mine shaft, from its sheet',pm);
  ok(pm.a!==pm.b,'a mirror swung is drawn turned',pm);
  ok(!pm.off,'with Pixel off the Mirror Stair is painted again',pm);

  /* 10d. the Binding in pixel art (pixel stair step 12; Criss: A, the rune well): with Pixel chosen it draws the well from its sheet, in
     its grey-green stone; as the lantern sinks the courses slide (the well drawn again); every creature it can hold has frames of its
     own, seen from above; the runes light violet once a sigil is drawn, and not before; painted when off */
  await p.waitForFunction(()=>__t.DSC_PX.binding.ready,null,{timeout:20000});
  const pb=await p.evaluate(()=>{const T=__t, o={}; T.setDescentAuto(null); T.boardArtSet('pixel'); T.newRun('lamplighter',0,{seed:12}); T.run.floor=2; T.run.descent={k:'binding',f0:1,msg:''}; T.startDescent();
    const C=T.DESC; C.phase='walk'; document.getElementById('dscCardWrap').hidden=true;
    const cv=document.getElementById('dscCv'), c=cv.getContext('2d');
    const stone=()=>{T.descentFrame(0); const d=c.getImageData(0,0,cv.width,cv.height).data; let n=0; for(let i=0;i<d.length;i+=16)if(d[i+1]>d[i]+4&&d[i+1]>=d[i+2]&&d[i+1]>40)n++; return n;};
    const well=()=>{T.descentFrame(0); const G=T.bindGeo(), x=Math.round((G.mx-G.mu*1.6)*devicePixelRatio), y=Math.round(G.my*devicePixelRatio), d=c.getImageData(x,y,Math.round(G.mu*.5*devicePixelRatio),Math.round(G.mu*.5*devicePixelRatio)).data;
      let h=0; for(let i=0;i<d.length;i+=4)h=(h*31+d[i]+d[i+1]*3)>>>0; return h;};
    /* how many of the well's art pixels are a rune lit violet, the lantern sunk anywhere through one repeat of the wall */
    const lit=()=>{const A=T.DSC_PX.binding, V=new Set(Array.from(A.vio).filter(v=>v)); let n=0; for(let q=0;q<36;q++){C.pos=q*.1; T.descentFrame(0); for(const v of A.big.buf)if(V.has(v))n++;} return n;};
    o.on=T.dscPix('binding'); o.stone=stone(); o.big=!!T.DSC_PX.binding.big; o.kinds=T.BINDK.KINDS.filter(k=>!(T.DSC_PX.binding.at[k]&&T.DSC_PX.binding.at[k].length>=4));
    C.pos=0; o.a=well(); C.pos=.5; o.b=well();
    C.done=0; o.dark=lit(); C.done=2; o.lit=lit(); C.done=0;
    T.boardArtSet('painted'); o.off=T.dscPix('binding'); o.stoneP=stone(); T.descentFinish({done:0}); T.setDescentAuto({woke:0,spilt:0}); return o;});
  ok(pb.on&&pb.big&&pb.stone>pb.stoneP*3&&pb.stone>300,'with Pixel chosen the Binding is the rune well, from its sheet',pb);
  ok(pb.a!==pb.b,'the well slides as the lantern sinks',pb);
  ok(!pb.kinds.length,'every creature a Binding holds comes up the well in frames of its own',pb.kinds);
  ok(pb.dark===0&&pb.lit>50,'the runes light violet once a sigil is drawn, and not before',pb);
  ok(!pb.off,'with Pixel off the Binding is painted again',pb);

  /* 10e. the Cast in pixel art (pixel stair step 12; Criss: B, the belfry): with Pixel chosen it draws from its sheet, a green bell over each
     ring; a caught ring's bell swings in and back (its green drawn further in, then further out; measured on the caught bell, lit by its ring, at the top, middle and back of its
     swing: a bell not yet caught is dim and sways by the clock, so only its bright edge would be counted); a ring still to catch is drawn where it
     is caught; painted when off */
  await p.waitForFunction(()=>__t.DSC_PX.cast.ready,null,{timeout:20000});
  const pc=await p.evaluate(()=>{const T=__t, o={}; T.setDescentAuto(null); T.boardArtSet('pixel'); T.newRun('lamplighter',0,{seed:12}); T.run.floor=2; T.run.descent={k:'cast',f0:1,msg:''}; T.startDescent();
    const C=T.DESC; C.phase='walk'; document.getElementById('dscCardWrap').hidden=true; const r=C.rg[0]; C.pos=r.y; C.t=0; C.ph=0; T.descentFrame(0);   // the lantern hangs in the middle, the canvas sized
    const cv=document.getElementById('dscCv'), c=cv.getContext('2d'), u=Math.min(cv.width/4.8,cv.height/8.6), k=u/64, rx=cv.width/2+r.side*1.68*u, ry=cv.height*.46;
    /* the bell's verdigris, above the ring: how much, and how far toward the middle of the shaft it lies on average, in art pixels */
    const bell=()=>{T.descentFrame(0); const x0=Math.max(0,Math.round(rx-60*k)), y0=Math.round(ry-80*k), W=Math.min(cv.width-x0,Math.round(120*k)), d=c.getImageData(x0,y0,W,Math.round(60*k)).data; let n=0, sx=0;
      for(let i=0;i<d.length;i+=4)if(d[i+1]>d[i]+14&&d[i+1]>d[i+2]+6&&d[i+1]>60){n++; sx+=(i/4)%W;} return {n,x:n?-r.side*(x0+sx/n-rx)/k:0};};
    /* the ring's middle is dark and its band is iron, where the catch is; -1 if it is not a ring */
    const ring=()=>{T.descentFrame(0); const at=(dx,dy)=>{const d=c.getImageData(Math.round(rx+dx*k),Math.round(ry+dy*k),2,2).data; return d[0]+d[1]+d[2];}; return Math.min(at(12,0),at(-12,0),at(0,12))-at(0,0);};
    o.on=T.dscPix('cast'); o.still=bell(); o.ring=ring(); o.big=!!T.DSC_PX.cast.big; o.turns=T.DSC_PX.cast.big.bell.map(b=>b.length);
    r.caught=true; r.lt=.25; o.in=bell(); r.lt=.25+Math.PI/9.2; o.mid=bell(); r.lt=.25+Math.PI/4.6; o.out=bell(); r.caught=false; r.lt=0;
    T.boardArtSet('painted'); o.off=T.dscPix('cast'); o.paint=bell(); T.descentFinish({caught:0,cast:0}); T.setDescentAuto({woke:0,spilt:0}); return o;});
  ok(pc.on&&pc.big&&pc.turns.length===5&&pc.turns.every(n=>n===9)&&pc.still.n>200&&pc.paint.n===0,'with Pixel chosen the Cast is the belfry, from its sheet, a bell over each ring',pc);
  ok(pc.in.x>pc.mid.x+4&&pc.out.x<pc.mid.x-4,'a caught ring’s bell swings in, and back out',pc);
  ok(pc.ring>20,'a ring still to catch is drawn where it is caught',pc);
  ok(!pc.off,'with Pixel off the Cast is painted again',pc);

  /* 10f. the Smothering in pixel art (pixel stair step 12; Criss: C, the columbarium): with Pixel chosen it draws from its sheet; the wicks'
     light still ranks them, dimmest to brightest, as clearly as the painted ones'; the smoke's violet front climbs; the wrong wick's skull
     lights its eyes; painted when off */
  await p.waitForFunction(()=>__t.DSC_PX.smother.ready,null,{timeout:20000});
  const ps=await p.evaluate(()=>{const T=__t, o={}; T.setDescentAuto(null); T.boardArtSet('pixel'); T.newRun('lamplighter',0,{seed:12}); T.run.floor=2; T.run.descent={k:'smother',f0:1,msg:''}; T.startDescent();
    const C=T.DESC; C.phase='walk'; document.getElementById('dscCardWrap').hidden=true; C.i=0; C.pos=0; C.sub='plume'; C.lit=[true,true,true,true]; C.pt=1; C.t=3;
    C.pl[0].ws.forEach((w,k)=>{w.base=T.SMOK.LEVELS[k]; w.amp=0;});
    const cv=document.getElementById('dscCv'), c=cv.getContext('2d'); T.descentFrame(0);
    const R=Math.min(2,window.devicePixelRatio), g=T.smoGeo(), at=(x,y,w,h)=>c.getImageData(Math.round(x*R),Math.round(y*R),Math.round(w*R),Math.round(h*R)).data;
    /* the mean light round each wick */
    const light=()=>{T.descentFrame(0); return [0,1,2,3].map(k=>{const d=at(T.smoX(g,k)-26*g.s,g.rowY-60*g.s,52*g.s,100*g.s); let n=0; for(let i=0;i<d.length;i+=4)n+=.3*d[i]+.59*d[i+1]+.11*d[i+2]; return n/(d.length/4);});};
    /* the highest row, in CSS px, where the smoke's violet runs across the tube */
    const front=()=>{T.descentFrame(0); const d=at(g.tx+10,0,g.tw-20,g.h), w=Math.round((g.tw-20)*R); for(let y=0;y<d.length/4/w;y++){let n=0; for(let x=0;x<w;x++){const i=(y*w+x)*4; if(d[i+2]>d[i]+14&&d[i]>d[i+1]&&d[i+2]>60)n++;} if(n>w*.04)return y/R;} return 1e4;};
    /* red pixels in the first wick's skull */
    const red=()=>{T.descentFrame(0); const d=at(T.smoX(g,0)-20*g.s,g.rowY+12*g.s,40*g.s,50*g.s); let n=0; for(let i=0;i<d.length;i+=4)if(d[i]>170&&d[i+1]<120&&d[i+2]<110)n++; return n;};
    o.on=T.dscPix('smother'); o.px=light(); o.big=!!T.DSC_PX.smother.big; o.low=front(); C.pt=C.pl[0].rise*.8; o.high=front(); C.pt=1;
    o.calm=red(); C.lit[0]=false; C.puffs.push({k:0,t0:C.t-.1,ok:false,i:0}); o.wrong=red(); C.puffs.length=0; C.lit[0]=true;
    T.boardArtSet('painted'); o.off=T.dscPix('smother'); o.pt=light(); C.pt=C.pl[0].rise*.8; o.paintFront=front(); T.descentFinish({clean:0,wrong:0,late:0}); T.setDescentAuto({woke:0,spilt:0}); return o;});
  ok(ps.on&&ps.big&&ps.px.every((v,k)=>!k||v>ps.px[k-1]*1.12),'with Pixel chosen the Smothering is the columbarium, its wicks ranked by their light',ps);
  ok(ps.px.every((v,k)=>!k||v-ps.px[k-1]>(ps.pt[k]-ps.pt[k-1])*.85),'each wick stands out from the next as much as it does painted',ps);
  ok(ps.low<1e4&&ps.high<ps.low-80,'the smoke’s front climbs',ps);
  ok(ps.calm===0&&ps.wrong>8,'the wrong wick’s skull lights its eyes',ps);
  ok(!ps.off,'with Pixel off the Smothering is painted again',ps);

  /* 10g. the Winch in pixel art (pixel stair step 12; Criss: C, the prison, with A's shackled arm and ribs): with Pixel chosen it draws from
     its sheet; a rib ends where it snags, an arm's palm reaches where it snags, its fingers past it; fingers show at the window before the
     arm; painted when off */
  await p.waitForFunction(()=>__t.DSC_PX.winch.ready,null,{timeout:20000});
  const pw=await p.evaluate(()=>{const T=__t, o={}; T.setDescentAuto(null); T.boardArtSet('pixel'); T.newRun('lamplighter',0,{seed:12}); T.run.floor=2; T.run.descent={k:'winch',f0:1,msg:''}; T.startDescent();
    const C=T.DESC; C.phase='walk'; document.getElementById('dscCardWrap').hidden=true; C.pos=6; C.t=.2; C.hurt=0; C.flash=0; C.shake=0; C.jolt=0; C.kk=[]; C.ps.forEach(q=>{q.st='gone';}); C.rb=[]; C.am=[]; C.glow=6;
    const cv=document.getElementById('dscCv'), c=cv.getContext('2d'); T.descentFrame(0); const u=Math.min(cv.width/4.8,cv.height/6.6), cx=cv.width/2, y=cv.height*.46, k=u/64;
    /* the lantern kept far from what is measured */
    const shot=lx=>{C.x=C.rx=lx; C.shake=0; C.hurt=0; T.descentFrame(0); const h=Math.round(15*k); return c.getImageData(0,Math.round(y-h),cv.width,h*2);};
    /* the columns that differ between two frames, in tiles from the middle: the first and the last */
    const span=(a,b,lo,hi)=>{const w=a.width, n=a.height; let f=null, l=null; for(let x=Math.max(0,Math.round(cx+lo*u));x<Math.min(w,Math.round(cx+hi*u));x++){let m=0; for(let q=0;q<n;q++){const i=(q*w+x)*4; if(Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2])>40)m++;} if(m>2*k){if(f===null)f=(x-cx)/u; l=(x-cx)/u;}} return [f,l];};
    /* the depth is the time's (.9 a second), so each pair of frames is drawn at one time, with the rib or the arm at the lantern's depth */
    const at=(t,f)=>{C.t=t; f(t*.9);}, arm=ph=>d=>{C.am=[{side:1,d,ph,rch:1.9}];}, gone=()=>{C.am=[]; C.rb=[];};
    const pair=(t,f,g,lx,lo,hi)=>{at(t,f); const a=shot(lx); gone(); at(t,g); const b=shot(lx); gone(); return span(a,b,lo,hi);};
    const rib=d=>{C.rb=[{side:-1,d,jut:1.1}];};
    o.rib=pair(5,rib,gone,1.5,-2,.9); o.arm=pair(2.4*3+.9,arm(0),gone,-1.5,-1,2); o.fin=pair(2.4*3+.2,arm(0),arm(.7),-1.5,-1,2);
    o.on=T.dscPix('winch'); o.big=!!T.DSC_PX.winch.big; o.poses=T.DSC_PX.winch.at.arm.length;
    C.am=[]; T.boardArtSet('painted'); o.off=T.dscPix('winch'); T.descentFrame(0); o.ribP=pair(5,rib,gone,1.5,-2,.9); T.descentFinish({caught:0,snags:0}); T.setDescentAuto({woke:0,spilt:0}); return o;});
  ok(pw.on&&pw.big&&pw.poses===5,'with Pixel chosen the Winch is the prison, from its sheet',pw);
  ok(pw.rib[0]!==null&&Math.abs(pw.rib[1]+.9)<.08,'a rib ends where it snags',pw);
  ok(pw.arm[0]!==null&&pw.arm[0]<.1&&pw.arm[0]>.1-.4,'an arm reaches to where it snags, its fingers just past it',pw);
  ok(pw.fin[0]!==null&&pw.fin[0]>1.2,'the fingers show at the window first, and no arm',pw);
  ok(!pw.off,'with Pixel off the Winch is painted again',pw);

  /* 10h. the Knucklebones table in pixel art (Criss, 2 Dec 2026: A's hooded thing in C's catacomb, the dice easily readable): with Pixel
     chosen it draws from its sheet; a tap where a column is drawn picks that column; every face a bone can rest on is the number it
     stands for; painted when off */
  await p.waitForFunction(()=>__t.DSC_PX.bones.ready,null,{timeout:20000});
  const pk=await p.evaluate(async()=>{const T=__t, o={}; const open=art=>{T.boardArtSet(art); T.newRun('lamplighter',0,{seed:9}); T.run.floor=1; T.beginFloor(null); T.F.phase='cleared'; T.run.ess=300; const r=T.makeRoom('bones'); r.started=true; r.you=[[4,4],[2],[6,1]]; r.them=[[3],[5,4],[1,6]]; r.die=4; T.F.draft={step:'room',room:r}; T.showLanding(); return r;};
    const wait=ms=>new Promise(q=>setTimeout(q,ms)), pic=()=>{const cv=document.getElementById('bonesCv'), d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; let n=0, v=0; for(let i=0;i<d.length;i+=4){if(d[i+2]>d[i+1]+12&&d[i]>d[i+1]+6&&d[i]>40)v++; if(d[i]>225&&d[i+1]>210&&d[i+2]>160)n++;} return {ivory:n,violet:v,h:cv.height};};
    open('pixel'); await wait(250); o.on=T.dscPix('bones'); o.px=pic();
    /* a tap in the middle of each drawn column, by the geometry the painter uses */
    o.tap=[]; for(let col=0;col<3;col++){const r=open('pixel'); await wait(120); T.setBonesAnim(null); const cv=document.getElementById('bonesCv'), q=cv.getBoundingClientRect(), g=T.bonesPxAt(q.width,q.height), D=T.DSC_PX.bones, before=r.you.map(x=>x.length).join();
      const ev=new MouseEvent('click',{clientX:q.left+g.ox+(D.cx+(col-1)*D.col)*g.k,clientY:q.top+q.height*.8,bubbles:true}); cv.dispatchEvent(ev); await wait(30); const A=T.BONES_ANIM; o.tap.push(A&&A.mv&&A.mv.you?A.mv.you.col:'none '+before);}
    o.faces=[1,2,3,4,5,6].map(v=>T.bonesFace(T.btRest(v,.2)));
    /* real cubes (Criss, 2 Dec 2026): the picture of a bone changes as it turns, and at rest shows a top, a front and a side, each its own shade */
    {const im=R=>{const cv=T.bonesCube(R,0), d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; return Array.from(d);}, n=cv=>cv.length;
      const a6=im(T.btRest(6,0)), W=Math.sqrt(a6.length/4), at=(x,y)=>{const i=(y*W+x)*4; return a6[i+3]?a6[i]+a6[i+1]+a6[i+2]:0;}, mid=W/2|0; o.shades=[at(mid-2,mid-5),at(mid,mid+8),at(mid+10,mid+1)];
      o.turns=new Set([0,.4,.8,1.2].map(t=>im(T.rotX(t)).join())).size;}
    open('painted'); await wait(250); o.off=T.dscPix('bones'); o.pt=pic(); T.setBonesAnim(null); return o;});
  ok(pk.on&&pk.px.violet>pk.pt.violet*2&&pk.px.ivory>1500,'with Pixel chosen the Knucklebones table comes from its sheet, its bones pale and plain to see',pk);
  ok(JSON.stringify(pk.tap)==='[0,1,2]','a tap where a column is drawn sets the bone in that column',pk);
  ok(JSON.stringify(pk.faces)==='[1,2,3,4,5,6]','a bone at rest shows the number it stands for',pk);
  ok(pk.turns===4&&pk.shades.every(v=>v>60)&&new Set(pk.shades).size===3,'a bone is a cube: it turns, and at rest shows a top, a front and a side',pk);
  ok(!pk.off,'with Pixel off the table is painted again',pk);

  /* 10i. the map in pixel art (Criss, 2 Dec 2026: a full rework; C, the chart): with Pixel chosen it draws the chart; a floor not reached
     lies under ink and one reached does not; the stair runs down the page from floor to floor; going down, the ink over the new floor
     dries away; every floor draws on every screen shape with no hitch; painted when off */
  await p.waitForFunction(()=>__t.DSC_PX.map.ready&&__t.PIX.ready,null,{timeout:20000});
  const pm2=await p.evaluate(()=>{const T=__t, o={}, A=T.DSC_PX.map, cv=document.createElement('canvas'), c=cv.getContext('2d',{willReadFrequently:true}); T.boardArtSet('pixel'); T.newRun('lamplighter',0,{seed:9}); T.run.floor=2; T.beginFloor(null);
    const size=(w,h)=>{cv.width=w; cv.height=h;}, draw=(an,f0,f1,t)=>{T.showMap(an,f0,f1,''); T.MAP_SYS.t=t; T.drawMap(c,cv.width,cv.height,1);};
    /* how much of each drawing's box is black, the chart whole and in the middle of an 824 by 1720 canvas */
    size(824,1720); const k=Math.min(824/(A.page[2]-A.page[0]+6),1720/(A.page[3]-A.page[1]+24)), ox=Math.round((824-A.W*k)/2), oy=Math.round(860-((A.page[1]+A.page[3])/2)*k);
    const black=n=>{const F=A.floors[n], d=c.getImageData(Math.round(ox+(F[0]+20)*k),Math.round(oy+(F[1]+20)*k),Math.round((F[2]-F[0]-40)*k),Math.round((F[3]-F[1]-40)*k)).data; let q=0; for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]<60)q++; return q/(d.length/4);};
    draw(false,2,2,0); o.on=T.dscPix('map'); o.black=[0,1,2,3,4].map(black);
    o.stair=[0,1,2,3,4].map(f=>T.mapStair(f)[1]); o.half=T.mapStair(1.5)[1];
    /* going down to floor 4: its ink before and after it dries, where the chart has been brought to */
    const dark=()=>{const d=c.getImageData(0,0,824,1400).data; let q=0; for(let i=0;i<d.length;i+=16)if(d[i]+d[i+1]+d[i+2]<60)q++; return q;};
    draw(true,2,3,3.1); const a0=dark(); draw(true,2,3,4.2); o.dry=[a0,dark()]; let bad=''; for(const [w,h] of [[824,1720],[822,1920],[1664,1388],[1830,712],[750,1334]]){size(w,h); for(let f=0;f<5;f++){try{draw(false,f,f,0); if(f<4)for(const t of [0,2,3.4,4.4])draw(true,f,f+1,t);}catch(e){bad=w+' '+f+' '+e;}}}
    /* every word of every name inside the screen (the opened Fold in Chrome, 749 by 702, once cut "The Drowned Nave" off) */
    o.cut=[]; const ft=c.fillText.bind(c); let W9=0; c.fillText=(t,x,y)=>{const m=c.measureText(t).width, l=c.textAlign==='center'?x-m/2:x; if(l<0||l+m>W9)o.cut.push(t+' '+Math.round(l)+' '+Math.round(l+m)+' of '+W9); ft(t,x,y);};
    const D9=Math.min(devicePixelRatio||1,2); for(const [w0,h0] of [[412,860],[411,960],[749,702],[832,694],[915,356],[375,667]]){const w=Math.round(w0*D9), h=Math.round(h0*D9); size(w,h); W9=w; for(let f=0;f<5;f++){T.run.floor=f; T.beginFloor(null); T.showMap(false,f,f,''); T.drawMap(c,w,h,1);}} delete c.fillText;
    o.bad=bad; T.boardArtSet('painted'); o.off=T.dscPix('map'); T.MAP_SYS.active=false; document.getElementById('mapOverlay').hidden=true; return o;});
  ok(pm2.on&&pm2.black[0]<.35&&pm2.black[1]<.45&&pm2.black[3]>.9&&pm2.black[4]>.9,'with Pixel chosen the map is the chart: floors reached in ink drawings, the rest under blots',pm2);
  ok(pm2.stair.every((y,i)=>!i||y>pm2.stair[i-1]+40)&&pm2.half>pm2.stair[1]&&pm2.half<pm2.stair[2],'the lantern stands lower on the stair floor by floor',pm2);
  ok(pm2.dry[1]<pm2.dry[0]*.95,'going down, the ink over the new floor dries away',pm2);
  ok(!pm2.bad,'every floor draws on every screen shape',pm2);
  ok(!pm2.cut.length,'no name on the chart runs off the screen',pm2.cut);
  ok(!pm2.off,'with Pixel off the map is painted again',pm2);

  ok(!errs.length,'no page errors',errs);
  await b.close();
  if(fails.length){fails.forEach(f=>console.log('FAIL '+f)); process.exit(1);}
  console.log('descents: ok');
})();
