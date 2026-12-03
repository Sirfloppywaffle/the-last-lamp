// The balance simulator: a bot plays whole runs of The Last Lamp at full speed, headless, and reports where the lamp loses oil.
//   npm run sim                               100 runs of each kit the bot can play
//   npm run sim -- --runs 300 --kits whaler   more runs, one kit
//   npm run sim -- --depth 2 --workers 6      a deeper descent; more browser pages at once
//   npm run sim -- --save before              keep this batch as .build/sim/before.json
//   npm run sim -- --compare before           (after a change) a table of what moved, the same seeds before and after
//   npm run sim -- --bot plain                the first bot: no rites, no landing, no stair toll (for comparing with old reports)
//   npm run sim -- --no-rites                 the smart bot (the default) without its rites (what they are worth)
// Writes tests/.build/sim/report.md (read it) and runs.json (every run, for your own sums).
//
// What it plays: each floor's waves, as the game runs them (update() in steps of 0.05 s, nothing drawn). Between waves the bot
// builds: it scores every lit tile for every ward it holds and buys the best value until the essence runs out (see bot() below).
// After a floor it takes the gift (a relic first, else a ward) and goes straight down the stair.
// What it does not play: rites (it never casts), horrors (it never binds), the doors of the fork (merchant, shrine, rest...),
// descents, Saltmouth, patrons' offers, and the kit wards that need aiming or a plan (the Signal Mirror, Try-pot, Pylon, the
// Bellringer's wires and forks). So it plays worse than Criss: read its numbers as "where a plain build struggles", compare kits,
// floors and waves with each other, and compare a change against the run before it, not against a person.
const {chromium}=require('playwright'), fs=require('fs'), path=require('path');
const {build}=require('./hook');
const args=process.argv.slice(2), arg=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d;
const RUNS=+arg('--runs',100), DEPTH=+arg('--depth',0), WORKERS=+arg('--workers',4), SEED0=+arg('--seed',1);
const KITS=arg('--kits','lamplighter,whaler,galvanist,occultist').split(',');
const SMART=arg('--bot','smart')!=='plain', RITES=!args.includes('--no-rites');
const OUT=path.join(__dirname,'.build','sim'); fs.mkdirSync(OUT,{recursive:true});

/* ---- in the page: one whole run ---- */
function playRun({kit,seed,depth,smart,rites:castRites}){
  /* how much a tile of path in reach is worth, per essence, for each ward that harms (the same for every kit: the Whaler's
     Tether Harpoon fires as often and as hard as any harpoon, and its line is extra) */
  const T=__t, VALUE={harpoon:1,censer:1.25,coil:1.35,lance:1.5,chime:1.1,effigy:.55};
  const PATH={salt:.35,trap:.5};
  T.newRun(kit,depth,{seed}); T.setP(true);
  const out={kit,seed,depth,floors:[],result:'lost',endFloor:0,endWave:0,taker:null};
  /* every half tile of every road: x, y, how far along (0 to 1), and which road: its gate, the rift it comes from. A fork's other
     way is a path of its own after the roots (F.paths[nRoots+k]), and belongs to the gate it splits from (F.forks[k].gate) */
  const pts=()=>{const F=T.F, n=F.nRoots||1, P=[];
    F.paths.forEach((p,pi)=>{const gi=pi<n?pi:(F.forks&&F.forks[pi-n]&&F.forks[pi-n].gate!=null?Math.min(F.forks[pi-n].gate,n-1):n-1);
      for(let d=0;d<p.len;d+=.5){const q=T.posAt(p,d); P.push([q[0],q[1],d/p.len,gi]);}}); return P;};
  /* the smart bot defends each road by what is about to come down it (Criss, 29 Nov 2026: the sim's two-road problem). The next
     wave is known before it is called, as it is to a player (the wave strip, the rifts): its health on each road, against the
     firepower already covering that road, gives each road a weight. A road with more coming and less covering weighs more; one
     with nothing coming still keeps a quarter, as a wave's late groups and Heralds may turn up there. One road: always 1 */
  function roadWeights(F,run,P,VALUE,rangeOf){
    const n=F.nRoots||1; if(n<2)return [1];
    let W=null; try{W=T.drawnWaves(run.floor,run.draw&&run.draw.cards)[F.wave];}catch(e){}
    const groups=W&&W.w?W.w:(F.def.waves[F.wave]||[]), need=Array(n).fill(0);
    for(const g of groups){const d=T.FOES[g[0]]; if(d)need[Math.min(g[4]||0,n-1)]+=(d.hp||10)*(g[1]||1);}
    const fp=Array(n).fill(0);
    for(const t of F.towers){if(t.kind!=='ward'||!VALUE[t.type])continue; const R=rangeOf(t.type);
      for(const q of P)if(Math.hypot(q[0]-t.x,q[1]-t.y)<=R)fp[q[3]]+=VALUE[t.type];}
    const nT=need.reduce((a,b)=>a+b,0)||1, fT=fp.reduce((a,b)=>a+b,0), c=8;
    const w=need.map((x,g)=>Math.min(4,Math.max(.25,(x/nT)/((fp[g]+c)/(fT+c*n)))));
    return w.every(Number.isFinite)?w:Array(n).fill(1);
  }
  const rangeOf=ty=>{try{const st=T.wstat({type:ty,br:{},kind:'ward'}); return st.range||st.light||0;}catch(e){return 0;}};
  /* the bot: buy the best value until nothing is worth it or the essence is gone */
  function bot(fl){
    const F=T.F, run=T.run, P=pts(), cols=T.COLS, rows=T.ROWS;
    /* Shades and Stalkers can't be hit until candlelight (or a Flare) unveils them: on a floor that sends them, road in a
       candle's light is worth more to a harpoon, and a candle over the road is worth much more (smart bot only) */
    const veiledFloor=smart&&F.def.waves.some(w=>w.some(g=>g[0]==='shade'||g[0]==='stalker'));
    const candleR=rangeOf('candle'), litByCandle=q=>F.towers.some(t=>t.type==='candle'&&Math.hypot(t.x-q[0],t.y-q[1])<=candleR);
    for(let k=0;k<40;k++){
      const lit=veiledFloor?P.map(litByCandle):null;
      const RW=smart?roadWeights(F,run,P,VALUE,rangeOf):null, rw=q=>RW?RW[q[3]]||1:1;
      let best=null;
      for(const ty of run.wards){
        /* the Whaler's Try-pot is built once, like a Tithe Bowl, where things die: its Blubber Lamps drink from it, not the lamp */
        const isDmg=VALUE[ty]!==undefined, isPath=PATH[ty]!==undefined, isCandle=ty==='candle', isTithe=ty==='tithe'||ty==='trypot';
        if(!isDmg&&!isPath&&!isCandle&&!isTithe)continue;
        const price=T.wardCost(ty); if(price>run.ess)continue;
        /* a free ward (the Occultist's Corpse Candle) is valued as if it cost 10, or the bot builds nothing else */
        const cost=Math.max(10,price);
        if(ty==='tithe'&&(F.towers.some(t=>t.type==='tithe')||run.floor>2||F.wave>1))continue;
        /* the Whaler: a Try-pot first, then Blubber Lamps, three to a pot (a pot holds four measures, and each lamp drinks one as a
           wave begins, from the lamp itself when the pots are dry); a second pot when the lamps want more */
        const pots=F.towers.filter(t=>t.type==='trypot').length, lamps=F.towers.filter(t=>t.type==='candle').length;
        if(ty==='trypot'&&(pots>=2||(pots===1&&lamps<3)))continue;
        if(isCandle&&kit==='whaler'&&lamps>=pots*3)continue;
        /* and never more lamps than the pots are feeding, but one: each unfed lamp costs the lamp an oil every wave (blubberDue) */
        if(isCandle&&kit==='whaler'){const due=T.blubberDue(); if(due.lamps-due.fed>=1)continue;}
        const R=rangeOf(ty), it={kind:'ward',type:ty};
        for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
          if(T.placeProblem(it,c,r)!=='')continue;
          const x=c+.5, y=r+.5; let v=0;
          if(isDmg||isTithe){let cov=0, late=0, seen=0; P.forEach((q,qi)=>{const dd=Math.hypot(q[0]-x,q[1]-y); if(dd<=R){const k=rw(q); cov+=k; late+=q[2]*k; if(lit&&lit[qi])seen+=k;}});
            v=(cov+late*.5+seen*.8)*(ty==='trypot'?2:isTithe?.4:VALUE[ty])/cost;}
          else if(isPath){const q=P.find(q=>Math.floor(q[0])===c&&Math.floor(q[1])===r); v=q?(.6+q[2])*PATH[ty]*6/cost:0;
            if(F.towers.filter(t=>t.type===ty).length>=4)v*=.3;}
          else if(isCandle){/* light opens tiles beside the path to build on, and on the path it unveils Shades and slows */
            let gain=0; for(let rr=Math.max(0,r-4);rr<Math.min(rows,r+5);rr++)for(let cc=Math.max(0,c-4);cc<Math.min(cols,c+5);cc++){
              if(Math.hypot(cc-c,rr-r)>R||T.buildLit(cc,rr))continue; if(P.some(q=>Math.hypot(q[0]-cc-.5,q[1]-rr-.5)<2.2))gain++;}
            const nC=F.towers.filter(t=>t.type==='candle').length;
            let cov=0; P.forEach((q,qi)=>{if(Math.hypot(q[0]-x,q[1]-y)<=R&&!(lit&&lit[qi]))cov+=rw(q);});
            v=(gain*.9+cov*(veiledFloor?2:.3)/(1+nC*(veiledFloor?.15:.5)))/cost;}
          if(v>0&&(!best||v>best.v))best={v,ty,c,r};
        }
      }
      /* an upgrade weighed against a new ward (smart bot): a level on a striking ward is worth the road it covers times what the
         level adds (about 45%, then 35%, then 25%; a level that adds no damage, such as the Flare Harpoon's wider flare, 15%) */
      if(smart)for(const w of F.towers){if(w.kind!=='ward'||!VALUE[w.type])continue;
        const tree=T.treeOf(w.type)||[], R=rangeOf(w.type); let cov=0, late=0; for(const q of P)if(Math.hypot(q[0]-w.x,q[1]-w.y)<=R){cov++; late+=q[2];}
        for(let bi=0;bi<tree.length;bi++){const st=T.branchState(w,bi); if(st.max||st.lock||!(st.cost<=run.ess))continue;
          const lvl=(w.br&&w.br[tree[bi].k])||0, dmg=/damage|faster|reload|strike|harder|bolt/i.test(st.desc||'');
          const g=dmg?[.45,.35,.25][Math.min(2,lvl)]:.15, v=(cov+late*.5)*VALUE[w.type]*g/st.cost;
          if(!best||v>best.v)best={v,branch:true,w,bi};}}
      if(!best||best.v<.05)break;
      if(best.branch){const e0=run.ess; T.buyBranch(best.w,best.bi); if(run.ess>=e0)break; fl.branches++; fl.spent+=e0-run.ess; continue;}
      const e0=run.ess; T.setSel({kind:'ward',type:best.ty}); T.tryPlace(best.c,best.r); T.setSel(null); fl.spent+=Math.max(0,e0-run.ess);
      fl.built[best.ty]=(fl.built[best.ty]||0)+1;
    }
    /* what is left goes into the strongest damage ward's first branch it can still take */
    for(let k=0;k<6;k++){const w=T.F.towers.filter(t=>t.kind==='ward'&&VALUE[t.type]).sort((a,b)=>(b.invested||0)-(a.invested||0))[0]; if(!w)break;
      let bought=false; const tree=T.treeOf(w.type)||[];
      for(let bi=0;bi<tree.length&&!bought;bi++){const s=T.branchState(w,bi); if(!s.max&&!s.lock&&s.cost<=T.run.ess){const e0=T.run.ess; T.buyBranch(w,bi); bought=T.run.ess<e0; if(bought){fl.branches++; fl.spent+=e0-T.run.ess;}}}
      if(!bought)break;}
  }
  /* ---- the smart bot (the default since 29 Nov 2026; --bot plain for the first one) ---- It casts its rites in a wave, takes
     the landing as a player does (gift, door, room), pays the stair's toll (which the plain bot skips), lights the road against
     Shades, and defends each road by what the next wave sends down it (roadWeights). With the roads weighed it wins about a
     quarter to two fifths of its runs with every kit; before (#203), piling its wards onto one road, it lost the Drowned Nave
     nine runs in ten with the Lamplighter. ----
     Rites, every half second of a wave, each only when it pays: Flare and the Great Bell when three or more veiled creatures are
     on the board; the Drowning Bell at eight creatures, or a boss near the lamp; Pillar of Salt on the thickest knot past the
     path's middle (three caught, or a boss); Kindle on the toughest creature it can see in the first half of the path; Haul Away
     on the foremost creature once it is past two thirds; Raise the Dead on the biggest pile of bones; Name the Thing on the kind
     there are six or more of. It never casts the Anchor, Unbind, Overload, the Wisp or the Toll. */
  function rites(fl){
    const F=T.F, run=T.run, ready=k=>run.rites.includes(k)&&(F.cd[k]||0)<=0;
    const live=F.foes.filter(e=>!e.dead&&e.d>0), prog=e=>e.d/((F.paths[e.gate]||F.paths[0]).len);
    const cast=(k,fn)=>{fn(); fl.casts[k]=(fl.casts[k]||0)+1;};
    if(!live.length)return;
    const veiled=live.filter(e=>e.def.veiled).length;
    for(const k of ['flare','greatbell'])if(ready(k)&&veiled>=3)cast(k,()=>T.castRite(k));
    if(ready('bell')&&(live.length>=8||live.some(e=>e.def.boss&&prog(e)>.6)))cast('bell',()=>T.castRite('bell'));
    if(ready('pillar')){let best=null; for(const e of live){if(prog(e)<.45)continue; const n=live.filter(o=>Math.hypot(o.x-e.x,o.y-e.y)<=1.6);
        const v=n.length+(n.some(o=>o.def.boss&&prog(o)>.7)?3:0); if(!best||v>best.v)best={v,x:e.x,y:e.y};}
      if(best&&best.v>=3)cast('pillar',()=>T.castPillar(best.x,best.y));}
    if(ready('kindle')){const c=live.filter(e=>!e.def.boss&&prog(e)<.5&&T.canSee(e)).sort((a,b)=>b.hp-a.hp)[0]; if(c&&c.hp>=40)cast('kindle',()=>T.castKindle(c));}
    if(ready('haul')){const e=live.slice().sort((a,b)=>prog(b)-prog(a))[0]; if(e&&prog(e)>.66)cast('haul',()=>T.castHaul(e.x,e.y));}
    if(ready('raise')&&F.bodies&&F.bodies.size){let b=null; for(const v of F.bodies.values())if(!b||v.n>b.n)b=v; if(b&&b.n>=3)cast('raise',()=>T.castRaise(b.x,b.y));}
    if(run.rites.includes('name')&&!F.nameUsed){const n={}; for(const e of live)if(T.canSee(e)&&!e.def.boss)n[e.type]=(n[e.type]||0)+1;
      const top=Object.entries(n).sort((a,b)=>b[1]-a[1])[0]; if(top&&top[1]>=6)cast('name',()=>T.castName(live.find(e=>e.type===top[0]&&T.canSee(e))));}
  }
  /* the landing, through its own cards: the gift (a relic, then a ward, then a rite it can cast, then the first); a patron's
     offering refused; a relic step's first; then a door, never a descent (a touch game), a Trial, the Deep Stair, a cage, a
     shrine or the bones table: Rest when the lamp is under 60%, else a Reliquary, a Merchant with 100 essence, an Event, then
     anything left. In the room: Rest tends the lamp, a Merchant sells its first ware it can pay for when 250 or more is in hand
     (what the next floor's wards need comes first), a Reliquary its first
     gift, an Event its first choice; then the stair, and its toll, as descend() takes it */
  function landing(fl,salvage){
    T.openDraft(salvage,0);
    const CAST=['flare','greatbell','bell','pillar','kindle','haul','raise','name'];
    let bought=false;
    for(let s=0;s<20;s++){
      const F=T.F, d=F&&F.draft; if(!d||d.done||F.phase!=='draft')return true;
      const ch=[...document.querySelectorAll('#mChoices .choice')].filter(c=>!c.classList.contains('off'));
      const act=t=>[...document.querySelectorAll('#mActions button')].find(b=>t.test(b.textContent));
      if(d.step==='gift'&&d.patron){const a=act(/^Refuse/); if(a){a.click(); continue;}}
      if(d.step==='gift'){const o=d.opts, rank=x=>x.kind==='relic'?0:x.kind==='ward'?1:x.kind==='rite'&&CAST.includes(x.key)?2:3;
        let i=0; for(let j=1;j<o.length;j++)if(rank(o[j])<rank(o[i]))i=j;
        fl.gift=o[i]?o[i].kind+':'+o[i].key:'none'; const all=[...document.querySelectorAll('#mChoices .choice')]; if(all[i]){all[i].click(); continue;}}
      if(d.step==='relic'&&ch[0]){ch[0].click(); continue;}
      if(d.step==='fork'){
        const ok=d.doors.map((x,i)=>({x,i})).filter(({x})=>!x.descent&&!x.trial&&!['deep','cage','shrine','bones'].includes(x.room));
        const R=T.run, want=R.oil<R.oilMax*.6?['rest','reliquary','merchant','event']:R.ess>=100?['reliquary','merchant','event','rest']:['reliquary','event','rest','merchant'];
        let pick=null; for(const r of want){pick=ok.find(o=>o.x.room===r); if(pick)break;}
        if(!pick)pick=ok[0]||d.doors.map((x,i)=>({x,i})).find(o=>!o.x.descent); if(!pick)return false;
        fl.door=pick.x.room; T.chooseDoor(d,pick.i); continue;}
      if(d.step==='room'){const r=d.room;
        /* the bones table and the cage are the only doors left now and then: walk past them. The table's throws take real time, which
           the bot never waits for, and the cage has no other way out with too little essence. No such button: stop at once, so the
           report shows it, and never sit down */
        if(r.type==='bones'||r.type==='cage'){const w=act(/^Walk past/); if(!w)return false; w.click(); continue;}
        if(r.type==='merchant'&&!bought&&ch.length&&T.run.ess>=250){bought=true; ch[0].click(); continue;}
        if((r.type==='rest'||r.type==='reliquary'||r.type==='event')&&ch.length){ch[0].click(); continue;}
        const a=act(/Take the stair|Walk away|Descend/); if(a){a.click(); continue;}}
      if(ch.length){ch[0].click(); continue;}
      const a=act(/Take the stair|Walk away|Descend|Continue/); if(a){a.click(); continue;}
      return false;
    }
    return false;
  }
  for(let guard=0;guard<40;guard++){
    const F=T.F, run=T.run;
    const fl={floor:run.floor,name:F.def.name,entries:F.nRoots,elite:!!F.elite,omen:F.omen||null,ess0:run.ess,oil0:run.oil,oilMax:run.oilMax,
      waves:[],built:{},branches:0,spent:0,earned:0,leak:{},kill:{},casts:{}};
    out.floors.push(fl);
    let dead=false, lastInv=0;
    while(true){
      if(F.phase==='build'){bot(fl); if(!fl.layout0)fl.layout0={ess:run.ess,towers:F.towers.map(t=>t.type+'@'+t.c+','+t.r),lit:(()=>{let n=0; for(let r=0;r<T.ROWS;r++)for(let c=0;c<T.COLS;c++)if(T.buildLit(c,r))n++; return n;})(),light:F.L.map(L=>+L.r.toFixed(1)).join(' ')}; T.startWave();
        /* what came (every creature, the health it came with) and what the wave paid: essence in, less the half of what was built
           that a cleared floor hands back (that is salvage, not earnings) */
        const w={n:F.wave,oil0:run.oil,ess0:run.ess,leaked:0,killed:0,t:0,spawned:0,hp:0,types:{}}; fl.waves.push(w);
        const inv=F.towers.reduce((s,t)=>s+(t.kind==='ward'?t.invested||0:0),0); lastInv=inv;
        if(smart)T.setP(false);
        const seen=new Map(), met=new Set();
        for(let i=0;i<20*600;i++){
          T.update(.05); w.t+=.05; if(smart&&castRites&&i%10===5&&F.phase==='wave')rites(fl);
          for(const e of F.foes)if(!seen.has(e)&&!met.has(e)){seen.set(e,e); met.add(e); w.spawned++; w.hp+=e.max||e.hp||0; w.types[e.type]=(w.types[e.type]||0)+1;}
          for(const e of seen.keys()){if(!e.dead)continue; seen.delete(e); const P=F.paths[e.gate]||F.paths[0], leak=e.d>=P.len-.45&&e.hp>0;
            if(leak){w.leaked++; fl.leak[e.type]=(fl.leak[e.type]||0)+1;} else {w.killed++; fl.kill[e.type]=(fl.kill[e.type]||0)+1;}}
          if(F.phase!=='wave'||T.F!==F)break;
        }
        T.setP(true); w.oil1=run.oil; w.t=+w.t.toFixed(1); w.hp=Math.round(w.hp);
        w.earned=run.ess-w.ess0-(F.phase==='cleared'&&run.floor<T.FLOORS.length-1?Math.floor(inv*.5):0); fl.earned+=w.earned;
        if(F.phase==='wave'){out.result='stuck'; dead=true; break;}
        continue;}
      if(F.phase==='over'){dead=true; out.taker=F.taker||null; break;}
      if(F.phase==='cleared'||F.phase==='won'||F.phase==='draft')break;
      out.result='odd phase '+F.phase; dead=true; break;
    }
    fl.oil1=run.oil; fl.ess1=run.ess; fl.drunk=F.blubberHit||0; fl.potsMeas=F.towers.filter(t=>t.type==='trypot').reduce((n,t)=>n+(t.meas||0),0); fl.potsRender=F.towers.filter(t=>t.type==='trypot').map(t=>+(t.render||0).toFixed(1));
    out.endFloor=run.floor; out.endWave=F.wave;
    if(dead){if(out.result==='lost'&&F.phase!=='over')out.result='stuck'; break;}
    if(run.floor>=T.FLOORS.length-1){out.result='won'; break;}
    if(smart){const f0=run.floor; const ok=landing(fl,Math.floor(lastInv*.5));
      if(T.run.floor===f0+1&&T.F!==F){T.setP(true); continue;}
      out.result='stuck at the landing'+(ok?'':' (no way on)'); break;}
    /* the plain bot: a relic first, else a ward; then straight down, with no toll */
    try{const opts=T.draftOptions(3,F.elite)||[]; const o=opts.find(o=>o.kind==='relic')||opts.find(o=>o.kind==='ward');
      if(o&&o.kind==='relic'){T.addRelic(o.key); fl.gift='relic:'+o.key;} else if(o){run.wards.push(o.key); fl.gift='ward:'+o.key;}}catch(e){fl.gift='error';}
    document.getElementById('modal').hidden=true; F.blocking=null;
    run.floor++; T.beginFloor(null); T.setP(true);
  }
  out.relics=T.run.relics.slice(); out.wards=T.run.wards.slice();
  return out;
}

/* ---- the report ---- */
const pct=x=>(100*x).toFixed(0)+'%', avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0, f1=x=>(+x).toFixed(1);
function report(runs,secs){
  const L=[];
  L.push('# Balance simulator','',`${runs.length} runs · depth ${DEPTH} · seeds ${SEED0} to ${SEED0+RUNS-1} · ${secs.toFixed(0)} s · ${new Date().toISOString().slice(0,16).replace('T',' ')} UTC`,'',
    'The bot builds by a fixed rule, never casts a rite, binds nothing and skips the fork’s doors: compare these numbers with each other and with the run before a change, not with a person. See `tests/sim.js`.','');
  const kits=[...new Set(runs.map(r=>r.kit))], nF=Math.max(...runs.map(r=>r.floors.length));
  L.push('## Runs','','| Kit | Runs | Won | Died on floor 1 · 2 · 3 · 4 · 5 | Stuck |','|---|---|---|---|---|');
  for(const k of kits){const R=runs.filter(r=>r.kit===k), d=[0,0,0,0,0]; for(const r of R)if(r.result==='lost')d[Math.min(4,r.endFloor)]++;
    L.push(`| ${k} | ${R.length} | ${pct(R.filter(r=>r.result==='won').length/R.length)} | ${d.map(x=>pct(x/R.length)).join(' · ')} | ${R.filter(r=>/stuck|odd|error/.test(r.result)).length} |`);}
  /* the difficulty curve: what each floor sends, whoever plays it (every kit's floors together; a wave the run died in counts
     only what came before the lamp went out) */
  L.push('','## The difficulty curve','','What each floor sends, averaged over every run that played it: its waves and entrances, the creatures and the health they bring (the floor’s whole, and its heaviest wave), and the kinds met there for the first time on the stair.','',
    '| Floor | Waves | Entrances | Creatures | Health | Heaviest wave | Health per wave | First seen here |','|---|---|---|---|---|---|---|---|');
  const before=new Set();
  for(let f=0;f<nF;f++){
    const F=runs.map(r=>r.floors[f]).filter(x=>x&&x.waves.length&&x.waves.every(w=>w.spawned!==undefined)); if(!F.length)continue;
    const full=F.filter((x,i)=>{const r=runs.find(r=>r.floors[f]===x); return r.floors.length>f+1||r.result==='won';}), G=full.length?full:F;
    const types=new Set(); for(const x of G)for(const w of x.waves)for(const t in w.types)types.add(t);
    const fresh=[...types].filter(t=>!before.has(t)); for(const t of types)before.add(t);
    const hp=avg(G.map(x=>x.waves.reduce((s,w)=>s+w.hp,0))), heavy=avg(G.map(x=>Math.max(...x.waves.map(w=>w.hp))));
    L.push(`| ${f+1} ${G[0].name} | ${f1(avg(G.map(x=>x.waves.length)))} | ${f1(avg(G.map(x=>x.entries||1)))} | ${Math.round(avg(G.map(x=>x.waves.reduce((s,w)=>s+w.spawned,0))))} | ${Math.round(hp)} | ${Math.round(heavy)} | ${Math.round(hp/avg(G.map(x=>x.waves.length)))} | ${fresh.join(', ')||'none'} |`);}
  L.push('','## Floors','','Of the runs that reached each floor: how many cleared it, the oil it cost (of the lamp’s 20), and the wave that cost the most.','',
    '| Floor | Kit | Reached | Cleared | Oil lost (avg) | Worst wave (avg oil) | Leaked most |','|---|---|---|---|---|---|---|');
  for(let f=0;f<nF;f++)for(const k of kits){
    const F=runs.filter(r=>r.kit===k).map(r=>r.floors[f]).filter(Boolean); if(!F.length)continue;
    const R=runs.filter(r=>r.kit===k), cleared=R.filter(r=>r.floors[f]&&(r.floors.length>f+1||r.result==='won'));
    const lost=x=>x.waves.reduce((s,w)=>s+Math.max(0,w.oil0-w.oil1),0);
    const nw=Math.max(...F.map(x=>x.waves.length)), byW=[]; for(let w=0;w<nw;w++)byW.push(avg(F.map(x=>x.waves[w]?Math.max(0,x.waves[w].oil0-x.waves[w].oil1):0)));
    const worst=byW.indexOf(Math.max(...byW)), lk={}; for(const x of F)for(const t in x.leak)lk[t]=(lk[t]||0)+x.leak[t];
    const top=Object.entries(lk).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t,n])=>t+' '+f1(n/F.length)).join(', ')||'nothing';
    L.push(`| ${f+1} ${F[0].name} | ${k} | ${pct(F.length/R.length)} | ${pct(cleared.length/F.length)} | ${f1(avg(F.map(lost)))} | ${worst+1} (${f1(byW[worst])}) | ${top} |`);}
  /* earnings: what each floor pays (bounties, the breaks between waves, tithes), not counting the salvage of what was built */
  L.push('','## Earnings','','Essence each floor pays the bot, per kit (bounties, the break between waves, tithes; not the salvage a cleared floor hands back), and what it arrives with.','',
    '| Floor | '+kits.join(' | ')+' |','|---|'+kits.map(()=>'---|').join(''));
  for(let f=0;f<nF;f++){const cells=kits.map(k=>{const F=runs.filter(r=>r.kit===k).map(r=>r.floors[f]).filter(x=>x&&x.earned!==undefined); return F.length?`${Math.round(avg(F.map(x=>x.earned)))} (arrives with ${Math.round(avg(F.map(x=>x.ess0)))})`:'–';});
    const nm=(runs.find(r=>r.floors[f])||{floors:[]}).floors[f]; L.push(`| ${f+1} ${nm?nm.name:''} | ${cells.join(' | ')} |`);}
  L.push('','## What put the lamp out','','| Creature | Runs |','|---|---|');
  const tk={}; for(const r of runs)if(r.result==='lost')tk[r.taker||'?']=(tk[r.taker||'?']||0)+1;
  for(const [t,n] of Object.entries(tk).sort((a,b)=>b[1]-a[1]))L.push(`| ${t} | ${n} (${pct(n/runs.length)}) |`);
  L.push('','## What the bot built (per floor played)','','| Kit | '+'Wards built'+' | Branches |','|---|---|---|');
  for(const k of kits){const F=runs.filter(r=>r.kit===k).flatMap(r=>r.floors), b={}; for(const x of F)for(const t in x.built)b[t]=(b[t]||0)+x.built[t];
    L.push(`| ${k} | ${Object.entries(b).sort((a,c)=>c[1]-a[1]).map(([t,n])=>t+' '+f1(n/F.length)).join(', ')} | ${f1(avg(F.map(x=>x.branches)))} |`);}
  return L.join('\n')+'\n';
}
/* before and after: the same seeds, kit by kit and floor by floor; only what moved by more than chance would (a few points) is
   worth a second look, so run enough seeds (100 or more) */
function compare(old,runs,name){
  const L=['## Compared with `'+name+'`','','The same seeds before and after. Won and cleared are shares of runs; oil is the average a floor cost.',''];
  const kits=[...new Set(runs.map(r=>r.kit))].filter(k=>old.some(r=>r.kit===k)), nF=Math.max(...runs.map(r=>r.floors.length));
  const sgn=(a,b,p)=>{const d=b-a; return (p?pct(a):f1(a))+' → '+(p?pct(b):f1(b))+(Math.abs(d)>=(p?.05:.5)?' **'+(d>0?'+':'')+(p?(100*d).toFixed(0)+' pts':f1(d))+'**':'');};
  L.push('| Kit | Won | Reached floor 5 |','|---|---|---|');
  for(const k of kits){const A=old.filter(r=>r.kit===k), B=runs.filter(r=>r.kit===k), w=R=>R.filter(r=>r.result==='won').length/R.length, r5=R=>R.filter(r=>r.floors.length>=5).length/R.length;
    L.push(`| ${k} | ${sgn(w(A),w(B),1)} | ${sgn(r5(A),r5(B),1)} |`);}
  L.push('','| Floor | Kit | Cleared | Oil lost |','|---|---|---|---|');
  const lost=x=>x.waves.reduce((s,w)=>s+Math.max(0,w.oil0-w.oil1),0);
  for(let f=0;f<nF;f++)for(const k of kits){
    const side=R=>{const F=R.map(r=>r.floors[f]).filter(Boolean); return {cl:F.length?R.filter(r=>r.floors[f]&&(r.floors.length>f+1||r.result==='won')).length/F.length:0,oil:avg(F.map(lost)),name:F[0]&&F[0].name};};
    const a=side(old.filter(r=>r.kit===k)), b=side(runs.filter(r=>r.kit===k)); if(!a.name&&!b.name)continue;
    L.push(`| ${f+1} ${b.name||a.name} | ${k} | ${sgn(a.cl,b.cl,1)} | ${sgn(a.oil,b.oil,0)} |`);}
  return L.join('\n')+'\n\n';
}

(async()=>{
  const {hooked}=build();
  const jobs=[]; for(const kit of KITS)for(let i=0;i<RUNS;i++)jobs.push({kit,seed:SEED0+i,depth:DEPTH,smart:SMART,rites:RITES});
  const b=await chromium.launch(), runs=[], t0=Date.now(); let done=0;
  const worker=async()=>{const ctx=await b.newContext({viewport:{width:412,height:860}}), p=await ctx.newPage();
    p.on('pageerror',e=>console.log('PAGEERR',e.message));
    await p.goto('file://'+hooked); await p.waitForTimeout(300);
    while(jobs.length){const j=jobs.shift();
      try{runs.push(await p.evaluate(playRun,j));}catch(e){runs.push({...j,result:'error: '+String(e.message||e).slice(0,120),floors:[],endFloor:0});}
      if(++done%10===0||!jobs.length)process.stdout.write(`\r${done} runs, ${((Date.now()-t0)/1000).toFixed(0)} s   `);}
    await ctx.close();};
  await Promise.all(Array.from({length:Math.max(1,WORKERS)},worker));
  await b.close(); console.log('');
  const secs=(Date.now()-t0)/1000;
  runs.sort((a,b)=>a.kit<b.kit?-1:a.kit>b.kit?1:a.seed-b.seed);
  fs.writeFileSync(path.join(OUT,'runs.json'),JSON.stringify(runs));
  const SAVE=arg('--save',null), CMP=arg('--compare',null);
  if(SAVE)fs.writeFileSync(path.join(OUT,SAVE+'.json'),JSON.stringify(runs));
  let md=report(runs,secs);
  if(CMP){const f=path.join(OUT,CMP+'.json');
    if(fs.existsSync(f)){const parts=md.split('\n## Runs'); md=parts[0]+'\n'+compare(JSON.parse(fs.readFileSync(f,'utf8')),runs,CMP)+'## Runs'+parts.slice(1).join('\n## Runs');}
    else console.log('no '+f+' to compare with: run with --save '+CMP+' first');}
  fs.writeFileSync(path.join(OUT,'report.md'),md);
  console.log(md);
  const bad=runs.filter(r=>/error|stuck|odd/.test(r.result));
  if(bad.length)console.log(bad.length+' runs did not finish cleanly, e.g. '+JSON.stringify(bad.slice(0,3).map(r=>[r.kit,r.seed,r.result,r.endFloor,r.endWave])));
})();
