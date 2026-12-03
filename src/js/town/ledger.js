/* ---- Expansion 5, step 1: the Keeper's Ledger (expansion/EXPANSION5_PROGRESSION.md §1). Feats done below, each paid once in
   town materials when the haul comes up, never anything on the stair. A run feat is worked out at the run's end from what the run
   kept (r: the run being credited); the rest are lifetime feats, read from ll-meta, ll-codex and ll-town whenever the Ledger is
   opened or a haul comes up. A replayed stair counts no run feat. Pay: shape, for playtest (20 to 60 of one or two materials by
   how hard it is; curios only for the hardest four) ---- */
const LEDGER_GROUPS={stair:'The stair',keepers:'Keepers',deep:'The Deeper Dark',book:'The Grimoire',trials:'Trials and descents',town:'Saltmouth'};
/* floors a run has cleared (an old save without the count: the floors below the one it stands on) */
function runClr(r){return r.floorsClr!=null?r.floorsClr|0:r.floor|0;}
function runHas(a,k){return Array.isArray(a)&&a.includes(k);}
const LEDGER_FEATS=[
  /* the stair's feats in the order the Ledger opens them (Criss's playtest of steps 1 to 3: LEDGER_OPEN) */
  {id:'cistern',g:'stair',n:'Clear the Cistern',pay:{timber:20},run:true,test:r=>runClr(r)>=1},
  {id:'throat',g:'stair',n:'Reach the Throat',pay:{iron:30},run:true,test:r=>(r.floor|0)>=3},
  {id:'untouched',g:'stair',n:'Clear a floor with the lamp untouched',pay:{tallow:25},run:true,test:r=>(r.untouched|0)>0},
  {id:'heart',g:'stair',n:'Reach the Abyssal Heart',pay:{timber:30,iron:20},run:true,test:r=>(r.floor|0)>=4},
  ...['lastkeeper','tithetaker','bellfather'].map(k=>({id:'h_'+k,g:'stair',n:'Slay '+FOES[k].n.replace(/^The /,'the '),pay:{iron:25},run:true,test:r=>runHas(r.heraldKinds,k)})),
  {id:'keeper',g:'stair',n:'Slay the Keeper Below',pay:{iron:40},run:true,test:r=>(r.bosses|0)>=1},
  {id:'leaning',g:'stair',n:'Break a wave at Leaning madness',pay:{tallow:30},run:true,test:r=>!!r.leaned},
  {id:'morning',g:'stair',n:'See morning',pay:{tallow:40,timber:20},run:true,test:r=>!!r.morning},
  ...Object.keys(KITS).map(k=>({id:'k_'+k,g:'keepers',n:'See morning with '+(KITS[k].who||KITS[k].n),pay:{timber:30,tallow:20},run:true,test:r=>!!r.morning&&r.kit===k})),
  ...[1,3,5].map(d=>({id:'d'+d,g:'deep',n:'See morning at depth '+d+(d<5?' or deeper':''),pay:d<5?{iron:40,tallow:d>1?20:0}:{tallow:40,iron:20,curios:2},run:true,test:r=>!!r.morning&&(r.depth|0)>=d})),
  {id:'foes',g:'book',n:'Meet every creature',pay:{timber:30,curios:1},test:(r,T,M,C)=>Object.keys(FOES).every(k=>FOES[k].bound||C.foes.has(k))},
  {id:'relics',g:'book',n:'Find every relic',pay:{tallow:30,curios:2},test:(r,T,M,C)=>Object.keys(RELICS).every(k=>resting(k)||C.relics.has(k))},
  {id:'horrors',g:'book',n:'Bind every kind of horror',pay:{iron:30,curios:1},test:(r,T,M,C)=>HOOD_EYES.every(k=>C.bound.has(k))},
  {id:'trials',g:'trials',n:'Pass every kind of Trial',pay:{iron:30,tallow:20},test:(r,T,M)=>Object.keys(TRIALS).every(k=>M.trialsPassed.includes(k))},
  {id:'descents',g:'trials',n:'Walk every descent',pay:{timber:30,tallow:20},test:(r,T,M)=>Object.keys(DESCENTS).every(k=>M.descentsWalked.includes(k))},
  {id:'lodge',g:'town',n:'Restore the Keeper’s Lodge',pay:{timber:20},test:(r,T)=>lodgeBuilt(T)},
  {id:'workshops',g:'town',n:'Restore every workshop',pay:{iron:40},test:(r,T)=>{const b=buildingsFix(T.buildings); return TOWN_BUILDING_KEYS.every(k=>b[k]>0);}},
  {id:'shrines',g:'town',n:'Raise all three shrines',pay:{tallow:30},test:(r,T)=>Object.keys(TOWN_SHRINES).every(k=>townShrineBuilt(k,T))},
  /* a soul freed on this descent comes up with this very haul, so it counts already */
  {id:'souls',g:'town',n:'Free every soul from the cages',pay:{timber:30},test:(r,T)=>Object.keys(TOWN_SOULS).every(k=>townRescued(k,T)||(r&&runHas(r.rescued,k)))},
  {id:'hearth',g:'town',n:'Raise the Hearth Beacon to its height',pay:{iron:30},test:(r,T)=>hearthLv(T)>=HEARTH_MAX},
  {id:'graves',g:'town',n:'Carve five headstones',pay:{iron:20},test:(r,T)=>(Array.isArray(T.decos)?T.decos:[]).filter(d=>d&&d.id==='stone').length>=5}];
for(const f of LEDGER_FEATS)for(const k in f.pay)if(!f.pay[k])delete f.pay[k];
const LEDGER_ID=new Set(LEDGER_FEATS.map(f=>f.id));
/* Criss's playtest of steps 1 to 3 (27 Nov 2026): one run fulfilled nine feats, half the Ledger. So the Ledger opens a few at a
   time. Until you have opened it once (ll-town.ledger.read) only Saltmouth's feats count, so restoring the Lodge still lights the
   lectern. After that each group has this many open at once, in the table's order; a feat fulfilled holds its place until it is
   claimed, and claiming it opens the next. The Keepers' are all open (each needs a morning with that Keeper, one a run at most).
   Shape, for playtest. LEDGER_GATE is off only in tests (tests/hook.js), so each feat can still be shown firing from its source */
const LEDGER_OPEN={stair:2,keepers:5,deep:1,book:1,trials:1,town:2};
let LEDGER_GATE=true;
function ledgerRead(T){T=T||townData(); return !!(T.ledger&&T.ledger.read);}
function ledgerOpen(T){
  T=T||townData(); const C=ledgerClaimed(T), read=ledgerRead(T), open=new Set();
  for(const g in LEDGER_GROUPS){
    if(LEDGER_GATE&&!read&&g!=='town')continue;
    let n=LEDGER_GATE?LEDGER_OPEN[g]:LEDGER_FEATS.length;
    for(const f of LEDGER_FEATS){if(n<=0)break; if(f.g!==g||C[f.id]!=null)continue; open.add(f.id); n--;}
  }
  return open;
}
function featOf(id){return LEDGER_FEATS.find(f=>f.id===id);}
/* ll-town.ledger: {done: {id: date}, claimed: {id: date}}. done: the feat is fulfilled (marked when the haul comes up, or, for a
   feat of the town or the Grimoire, as soon as the town sees it); claimed: its pay taken at the lectern, by hand, as Hades' Fated
   List is (Criss, 26 Nov 2026). A feat no longer in the table is dropped; a claim without its feat done is dropped. Step 2 adds the
   bounties: bty ([{id, k, arg, n, kit, done}], see btyDraw(); one of a kind or arg no longer known is dropped, and so is a live one
   past three), btyN (the last id given), btyPaid (how many claimed) and torn (the visit a bounty was last torn up on, -1: never) */
function ledgerFix(l){
  l=l&&typeof l==='object'?l:{}; const done={}, claimed={}, d=l.done&&typeof l.done==='object'?l.done:{}, c=l.claimed&&typeof l.claimed==='object'?l.claimed:{};
  for(const k in d)if(LEDGER_ID.has(k))done[k]=typeof d[k]==='string'?d[k].slice(0,10):'';
  for(const k in c)if(done[k]!=null)claimed[k]=typeof c[k]==='string'?c[k].slice(0,10):'';
  let last=Math.max(0,l.btyN|0), live=0; const bty=[], ids=new Set();
  for(const b of Array.isArray(l.bty)?l.bty:[]){
    if(!b||typeof b!=='object'||!BOUNTIES[b.k]||!BOUNTIES[b.k].ok(b.arg))continue;
    const dn=typeof b.done==='string'?b.done.slice(0,10):null; if(!dn&&live>=BTY_GATES.length)continue;
    let id=b.id|0; if(id<=0||ids.has(id))id=++last; ids.add(id); last=Math.max(last,id); if(!dn)live++;
    const e={id,k:b.k,arg:b.arg,n:btyN(b.k,b.arg),kit:KITS[b.kit]?b.kit:null}; if(dn)e.done=dn; bty.push(e);
  }
  return {done,claimed,bty,btyN:last,btyPaid:Math.max(0,l.btyPaid|0),torn:Number.isInteger(l.torn)?l.torn:-1,read:!!l.read||Object.keys(claimed).length>0};
}
function ledgerDone(T){T=T||townData(); return T.ledger&&T.ledger.done?T.ledger.done:{};}
function ledgerClaimed(T){T=T||townData(); return T.ledger&&T.ledger.claimed?T.ledger.claimed:{};}
/* claimed feats (the motes), and the feats fulfilled and waiting to be claimed */
function ledgerCount(T){const C=ledgerClaimed(T); let n=0; for(const f of LEDGER_FEATS)if(C[f.id]!=null)n++; return n;}
function ledgerWaiting(T){const D=ledgerDone(T), C=ledgerClaimed(T); return LEDGER_FEATS.filter(f=>D[f.id]!=null&&C[f.id]==null);}
/* everything waiting at the lectern: feats and bounties fulfilled, not yet claimed */
function ledgerWaitN(T){return ledgerWaiting(T).length+btyWaiting(T).length;}
/* "A feat", "Two bounties", "A feat and two bounties" */
function ledgerWaitWords(nf,nb){
  const w=(n,one,many)=>n===1?'a '+one:(NUM_WORD[n]||String(n))+' '+many, s=[nf?w(nf,'feat','feats'):'',nb?w(nb,'bounty','bounties'):''].filter(Boolean).join(' and ');
  return s.charAt(0).toUpperCase()+s.slice(1);
}
/* the feats fulfilled now and not yet marked: the run's own (r, unless it is a replayed stair), and every lifetime feat done */
function ledgerDue(r){
  const T=townData(), M=meta(), C=codex(), D=ledgerDone(T), O=ledgerOpen(T), mine=r&&!r.replay;
  return LEDGER_FEATS.filter(f=>D[f.id]==null&&O.has(f.id)&&(f.run?mine&&f.test(r,T,M,C):f.test(r||null,T,M,C)));
}
/* today, for the Ledger's lines */
function ledgerDate(){const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
/* mark what is fulfilled, with the date, in the town object the caller then saves. Nothing is paid until it is claimed */
function ledgerMark(T,due){
  if(!due.length)return due;
  T.ledger=ledgerFix(T.ledger); const day=ledgerDate();
  for(const f of due)T.ledger.done[f.id]=day;
  LODGE_STALE=true;
  return due;
}
/* a feat of the town or the Grimoire fulfilled while you are in Saltmouth (from townHud(), after anything is spent or built): marked
   at once, with its banner. Never per frame */
function ledgerTownCheck(){
  if(!TWN.on)return;
  /* and a bounty posts as soon as the Grimoire has opened its place (Expansion 5, step 2), with its tip the first time */
  const T=townData(), due=ledgerMark(T,ledgerDue(null)), nb=btyFill(T); if(!due.length&&!nb.length)return;
  townSave(); if(nb.length&&tipFresh('bounty'))TWN.tipFor='bounty';
  if(due.length){ledgerBanner(due); TWN.ledgerSaid=false;}
  townShowTip();
}
/* take what waits into the haul: a feat (its id), a bounty ('b' and its id), every feat ('feats'), every bounty ('bounties'), or
   everything (null). A bounty claimed leaves the Ledger (its place was drawn again when the haul came up). Returns what was
   claimed, each {id, n, pay} */
function ledgerClaim(id){
  const T=townData(); T.ledger=ledgerFix(T.ledger);
  const w=id==='bounties'?[]:ledgerWaiting(T).filter(f=>!id||id==='feats'||f.id===id),
    bw=id==='feats'?[]:T.ledger.bty.filter(b=>b.done&&(!id||id==='bounties'||id==='b'+b.id));
  if(!w.length&&!bw.length)return [];
  T.res=haulFix(T.res); const day=ledgerDate();
  /* a feat with a trophy (Expansion 5, step 3) gives it now, beside its pay */
  const won=[];
  for(const f of w){for(const k in f.pay)T.res[k]+=f.pay[k]; T.ledger.claimed[f.id]=day; const tk=featTrophy(f); if(tk&&trophyGrant(T,tk))won.push(tk);}
  const got=w.map(f=>({id:f.id,n:f.n,pay:f.pay,trophy:featTrophy(f)})).concat(bw.map(b=>({id:'b'+b.id,n:btyName(b),pay:btyPay(b),bty:true})));
  for(const b of bw){const pay=btyPay(b); for(const k in pay)T.res[k]+=pay[k];}
  T.ledger.bty=T.ledger.bty.filter(b=>!bw.includes(b)); T.ledger.btyPaid+=bw.length;
  townSave(); townHud(); LODGE_STALE=true; AUDIO.coin();
  if(won.length)trophyBanner(won[0]);
  return got;
}
/* a feat's pay in words, and its trophy: "40 tallow, 20 iron and 2 curios, and a trophy for the Lodge" */
function featPay(f){return haulWords(f.pay)+(featTrophy(f)?', and a trophy for the Lodge':'');}
const NUM_WORD=['no','one','two','three','four','five','six','seven','eight','nine','ten'];
/* the death and morning screens: a gold block, one line a feat or bounty (three at most, feats first, then how many more), and
   where to claim them */
function ledgerLine(r){
  const fs=ledgerDue(r), bs=btyDue(r), mix=fs.length&&bs.length;
  const due=fs.map(f=>({n:f.n,w:featPay(f)})).concat(bs.map(b=>({n:(mix?'Bounty: ':'')+btyName(b),w:haulWords(btyPay(b))}))); if(!due.length)return '';
  const head=!bs.length?'Feats fulfilled':!fs.length?(bs.length>1?'Bounties fulfilled':'Bounty fulfilled'):'Fulfilled in the Ledger';
  let h='<br><span class="statline haul-line ledger-end ledger-endh">✦ '+head+'</span>';
  for(let i=0;i<Math.min(3,due.length);i++)h+='<br><span class="statline haul-line ledger-end">'+due[i].n+'. '+due[i].w+'.</span>';
  if(due.length>3)h+='<br><span class="statline haul-line ledger-end">And '+(NUM_WORD[due.length-3]||due.length-3)+' more in the Ledger.</span>';
  return h+'<br><span class="statline haul-line ledger-end">Claim '+(due.length>1?'them':'it')+' at the Ledger, in the Lodge.</span>';
}
/* the moment a feat is fulfilled on the stair: a gold banner (the trophy's), shown only between waves, never mid-wave. Called at
   each wave's break, a floor cleared and a floor begun. run.ledgerSeen: feats already told this run (those fulfilled before it
   began are in it from newRun()); a replayed stair tells none */
function ledgerWatch(){
  if(!run||run.replay||(F&&F.phase==='wave'))return;
  /* a Herald's trophy, earned during the wave (trophyEarn()), is told now, with whatever the Ledger tells */
  const tk=F&&F.trophyLater; if(F)F.trophyLater=null;
  const seen=Array.isArray(run.ledgerSeen)?run.ledgerSeen:(run.ledgerSeen=[]), fresh=ledgerDue(run).filter(f=>!seen.includes(f.id));
  /* a bounty done (Expansion 5, step 2): told once, as a feat is; its run.bty entry keeps that it was, across a reload */
  const ids=btyDue(run).map(b=>b.id), bs=(Array.isArray(run.bty)?run.bty:[]).filter(b=>b&&!b.told&&ids.includes(b.id));
  if(!fresh.length&&!bs.length){if(tk)trophyBanner(tk); return;}
  for(const f of fresh)seen.push(f.id);
  for(const b of bs)b.told=true;
  ledgerBanner(fresh.map(f=>({n:f.n})).concat(bs.map(b=>({n:btyName(b),bty:true}))));
  /* a Herald's trophy with it: the trophy's art and name, in the Ledger's gold, saying both */
  if(tk){const said=$('#trophyBannerB').textContent; trophyBanner(tk); $('#trophyBanner').classList.add('is-ledger'); $('#trophyBannerB').textContent='A trophy for the Lodge, and '+said.charAt(0).toLowerCase()+said.slice(1);}
}
/* the banner: fs is what was fulfilled, each {n, bty} (a feat from LEDGER_FEATS has no bty) */
function ledgerBanner(fs){
  const rows=LODGE_ROWS.ledger[0], cv=$('#trophyBannerArt'), c=cv.getContext('2d');
  cv.width=rows[0].length; cv.height=rows.length; cv.style.width=cv.width*2+'px'; cv.style.height=cv.height*2+'px'; c.clearRect(0,0,cv.width,cv.height); tRows(c,rows,0,0);
  const nb=fs.filter(f=>f.bty).length, nf=fs.length-nb, W=(NUM_WORD[fs.length]||String(fs.length)).replace(/^./,c=>c.toUpperCase());
  $('#trophyBannerB').textContent=nb&&nf?W+' fulfilled in the Ledger':fs.length>1?W+(nb?' bounties':' feats')+' fulfilled':nb?'A bounty fulfilled':'A feat fulfilled';
  $('#trophyBannerS').textContent=fs[0].n+(fs.length>1?', and more':'');
  const b=$('#trophyBanner'), st=$('#stage').getBoundingClientRect();
  b.classList.add('is-ledger');
  if(st.width){b.style.left=Math.round(st.left+st.width/2)+'px'; b.style.top=Math.round(st.top+112)+'px';} else{b.style.left=''; b.style.top='';}
  b.classList.add('is-show'); AUDIO.coin();
  clearTimeout(trophyBannerT); trophyBannerT=setTimeout(()=>b.classList.remove('is-show'),5000);
}
/* Mastery, counted from now for step 5's Marks: ll-meta.mastery is {kit: floors cleared}. One a floor cleared, never on a replayed
   stair or in developer mode; mastLast keeps a floor from counting twice if the page is reloaded before the landing saves */
function masteryCount(){
  if(!run||run.replay||devOn||!KITS[run.kit])return;
  const m=meta(), key=run.seed+':'+run.floor; if(m.mastLast===key)return;
  m.mastery[run.kit]=(m.mastery[run.kit]|0)+1; m.mastLast=key; saveMeta(m);
}
/* a lifetime list in ll-meta (trialsPassed, descentsWalked) gains k: never on a replayed stair or in developer mode */
function metaListAdd(list,k){
  if(!run||run.replay||devOn||!k)return;
  const m=meta(); if(m[list].includes(k))return; m[list].push(k); saveMeta(m);
}
/* ---- Expansion 5, step 2: the Ledger's bounties (design §1.3). Up to three small tasks that change from run to run, each done
   within one descent. None until the Grimoire holds 10 (lodgeSpines(): creatures met plus relics found), then one; two at 20; three
   at 30. Drawn with Math.random (the town is not the stair), naming only creatures met, for the Keeper you carry (kit: the
   Galvanist captures what the others bind, and the Occultist, whom madness feeds, breaks his wave at Leaning). ll-town.ledger.bty
   is [{id, k, arg, n, kit, done}]; a descent copies the live ones into run.bty ({id, k, arg, n, kit, c: counted, told}), the hooks
   count them (btyTick()), and, like a feat, one done is fulfilled when the haul comes up and claimed by hand at the lectern, never
   paid by itself (Criss, after playing step 1, #187). One fulfilled is replaced as the haul comes up, so there are always as many
   to go down for as the Grimoire has opened. Pay: shape, 10 to 25 of one material, never curios ---- */
const BTY_GATES=[10,20,30], BTY_TEAR={tallow:5};
/* slay N of a creature met in one descent (the waves send, floor by floor: 47, 49, 57 Crawlers; 4, 4, 9 Gnashers; one Choirmaster
   on the Nave and one on the Heart), and what it pays */
const BTY_KILL={
  crawler:{n:60,pl:'Crawlers',pay:{timber:10}},skitter:{n:40,pl:'Skitterlings',pay:{timber:10}},
  gnasher:{n:8,pl:'Gnashers',pay:{iron:15}},watcher:{n:6,pl:'Watchers',pay:{tallow:15}},
  shade:{n:15,pl:'Shades',pay:{tallow:15}},wretch:{n:10,pl:'Ichor Wretches',pay:{iron:15}},
  shrieker:{n:5,pl:'Shriekers',pay:{tallow:20}},stalker:{n:20,pl:'Abyssal Stalkers',pay:{iron:20}},
  pallbearer:{n:2,pl:'Pallbearers',pay:{iron:15}},veinwalker:{n:3,pl:'Veinwalkers',pay:{iron:20}},
  behemoth:{n:3,pl:'Trench Behemoths',pay:{iron:25}},elite:{n:1,pl:'Drowned Choirmasters',pay:{tallow:25}}};
/* bind a horror of a kind (its soul's type), once its creature is met; the Keeper's soul is the Keeper Below's */
const BTY_BIND={gnasher:{pay:{tallow:15}},watcher:{pay:{tallow:15}},wretch:{pay:{tallow:15}},shrieker:{pay:{tallow:20}},elite:{pay:{tallow:25}},keeper:{foe:'boss',pay:{iron:25}}};
/* "a Gnasher", "an Ichor Wretch", "the Keeper Below" */
function btyA(n){return /^The /.test(n)?n.replace(/^The /,'the '):(/^[AEIOU]/.test(n)?'an ':'a ')+n;}
/* the kinds: args(kit, codex) are the ones that can be drawn for that Keeper now; ok(arg) keeps a saved one; n(arg) how many */
const BOUNTIES={
  kill:{args:(kit,C)=>Object.keys(BTY_KILL).filter(k=>C.foes.has(k)),ok:a=>!!BTY_KILL[a],n:a=>BTY_KILL[a].n,pay:a=>BTY_KILL[a].pay,
    name:(a,n)=>n>1?'Slay '+n+' '+BTY_KILL[a].pl:'Slay '+btyA(FOES[a].n)},
  wards:{args:()=>[4,5,6],ok:a=>[4,5,6].includes(a),pay:a=>({timber:[25,20,15][a-4]}),name:a=>'Clear a floor with '+a+' wards or fewer',
    d:'Wards standing beside the path as it is cleared. Your light is not counted.'},
  slip:{args:kit=>[kit==='occultist'?3:2],ok:a=>a===2||a===3,pay:a=>({tallow:a>2?20:15}),name:a=>'Break a wave at '+TIERNAMES[a]+' madness'+(a<3?' or deeper':''),
    d:'Madness is what your horrors cost. It is counted as the wave breaks.'},
  bind:{args:(kit,C)=>Object.keys(BTY_BIND).filter(k=>C.foes.has(BTY_BIND[k].foe||k)),ok:a=>!!BTY_BIND[a],pay:a=>BTY_BIND[a].pay,
    name:(a,n,kit)=>(kit==='galvanist'?'Capture ':'Bind ')+btyA(FOES[BTY_BIND[a].foe||a].n),
    d:(a,kit)=>kit==='galvanist'?'In a cage of your Anchor, and tap it.':'Take its soul from the floor.'},
  calm:{args:()=>[0],ok:a=>a===0,pay:()=>({iron:10}),name:()=>'Clear a floor without calling a wave early'},
  descent:{args:()=>[0],ok:a=>a===0,pay:()=>({iron:15}),name:()=>'Walk a descent',d:'One of the narrow stairs behind a landing’s door.'}};
function btyN(k,a){return BOUNTIES[k].n?BOUNTIES[k].n(a):1;}
function btyName(b){return BOUNTIES[b.k].name(b.arg,b.n,b.kit);}
function btyPay(b){return BOUNTIES[b.k].pay(b.arg);}
function btyWhat(b){const d=BOUNTIES[b.k].d; return typeof d==='function'?d(b.arg,b.kit):d||'';}
/* ll-town.ledger's bounties: what is posted (done: fulfilled, waiting to be claimed), and how many the Grimoire opens now */
function btyList(T){T=T||townData(); return T.ledger&&Array.isArray(T.ledger.bty)?T.ledger.bty:[];}
function btyLive(T){return btyList(T).filter(b=>!b.done);}
function btyWaiting(T){return btyList(T).filter(b=>b.done);}
function btyGate(){const n=lodgeSpines().n; return BTY_GATES.filter(g=>n>=g).length;}
/* one new bounty for that Keeper into L (ll-town.ledger), unlike any live one, and of another kind where it can be (not: a kind
   and arg to leave out, as one just torn up). Returns it, or null if nothing can be drawn */
function btyDraw(L,kit,not){
  const C=codex(), live=L.bty.filter(b=>!b.done), have=new Set(live.map(b=>b.k+':'+b.arg)), kinds=new Set(live.map(b=>b.k));
  if(not){have.add(not); kinds.add(not.split(':')[0]);}
  const opts=[]; for(const k in BOUNTIES)for(const a of BOUNTIES[k].args(kit,C))if(!have.has(k+':'+a))opts.push([k,a]);
  const fresh=opts.filter(o=>!kinds.has(o[0])), pool=fresh.length?fresh:opts; if(!pool.length)return null;
  /* a kind first, evenly, then its creature or count, so slaying (ten creatures) does not drown the rest */
  const ks=[...new Set(pool.map(o=>o[0]))], k=ks[Math.floor(Math.random()*ks.length)], as=pool.filter(o=>o[0]===k), a=as[Math.floor(Math.random()*as.length)][1];
  L.btyN=(L.btyN|0)+1;
  const b={id:L.btyN,k,arg:a,n:btyN(k,a),kit:KITS[kit]?kit:null}; L.bty.push(b);
  return b;
}
/* post as many as the Grimoire opens, for the Keeper you carry; in the town object the caller saves. Returns those posted */
function btyFill(T){
  const want=btyGate(); if(btyLive(T).length>=want)return [];
  T.ledger=ledgerFix(T.ledger); const L=T.ledger, got=[];
  while(L.bty.filter(b=>!b.done).length<want){const b=btyDraw(L,carriedKit()); if(!b)break; got.push(b);}
  if(got.length)LODGE_STALE=true;
  return got;
}
/* a hook on the stair counts every bounty of its kind this descent carries (test: whether this one counts); never on a replay */
function btyTick(k,test){
  if(!run||run.replay||!Array.isArray(run.bty))return;
  for(const b of run.bty)if(b&&b.k===k&&(b.c|0)<b.n&&(!test||test(b)))b.c=(b.c|0)+1;
}
/* wards standing beside the path, the Keeper's light not counted (as Rationed counts them, and as no Trial caps the light) */
function btyWards(){let n=0; for(const t of F.towers)if(t.kind==='ward'&&!t.dead&&rationCounts(t.type)&&!TRIAL_SPARE.includes(t.type))n++; return n;}
/* the bounties run r has done that the town still holds unfulfilled (one torn up since it began is gone); none on a replay */
function btyDue(r){
  if(!r||r.replay||!Array.isArray(r.bty))return [];
  const live=btyLive();
  return r.bty.filter(b=>b&&(b.c|0)>=b.n).map(b=>live.find(x=>x.id===b.id)).filter(Boolean);
}
/* fulfilled, with the date, in the town object the caller saves (ids: the bounties' ids). Nothing is paid until it is claimed */
function btyMark(T,ids){
  if(!ids.length)return;
  T.ledger=ledgerFix(T.ledger); const day=ledgerDate();
  for(const b of T.ledger.bty)if(ids.includes(b.id)&&!b.done)b.done=day;
  LODGE_STALE=true;
}
/* why a bounty can't be torn up now: once a visit, for 5 tallow. '' if it can */
function btyTearWhy(T){
  T=T||townData();
  if(T.ledger&&T.ledger.torn===(T.visits|0))return 'You have torn one up this visit. Come back up from the stair to tear up another.';
  if(!townCanAfford(BTY_TEAR,haulFix(T.res)))return 'Tearing one up costs '+haulWords(BTY_TEAR)+'.';
  return '';
}
/* tear up a live bounty (id) and draw another in its place; returns the new one (true if nothing else could be drawn), or false
   if it could not be torn up */
function btyTear(id){
  const T=townData(); if(btyTearWhy(T))return false;
  T.ledger=ledgerFix(T.ledger); const L=T.ledger, b=L.bty.find(x=>x.id===id&&!x.done); if(!b)return false;
  T.res=haulFix(T.res); for(const k in BTY_TEAR)T.res[k]-=BTY_TEAR[k];
  L.bty=L.bty.filter(x=>x!==b); L.torn=T.visits|0;
  const nb=btyDraw(L,carriedKit(),b.k+':'+b.arg);
  townSave(); townHud(); LODGE_STALE=true; AUDIO.buy();
  return nb||true;
}
