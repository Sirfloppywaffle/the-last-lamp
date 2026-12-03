function haulFix(h){h=h&&typeof h==='object'?h:{}; return {timber:Math.max(0,h.timber|0),iron:Math.max(0,h.iron|0),tallow:Math.max(0,h.tallow|0),curios:Math.max(0,h.curios|0)};}
function haulTotal(h){h=haulFix(h); return h.timber+h.iron+h.tallow+h.curios;}
function haulAdd(g){if(!run||!g)return; run.haul=haulFix(run.haul); for(const k of HAUL_KEYS)if(g[k])run.haul[k]+=g[k]|0;}
/* "16 timber, 10 iron, 4 tallow": what is in a haul, or '' */
function haulWords(h){
  h=haulFix(h);
  const p=[];
  for(const k of HAUL_KEYS)if(h[k]>0)p.push(h[k]+' '+(k==='curios'&&h[k]===1?'curio':k));
  return p.join(', ');
}
function haulLine(h){const w=haulWords(h); return w?'<br><span class="statline haul-line">You haul up '+w+'.</span>':'';}
/* a chore (step 5): for each floor you clear, the Keeper you left at their work puts their pay by. It goes into the haul, so the
   haul's one credit pays it once, and run.wage keeps what they alone put by, for the line on the death and morning screens.
   run.chore is the Keeper at their work, fixed when the descent begins; an old save has none. With the Lodge standing (step 9) a
   second Keeper works too: run.chore2, paid into run.wage2 */
function choreWork(){
  const A=run&&run.chore&&TOWN_CHORES[run.chore], B=run&&run.chore2&&TOWN_CHORES[run.chore2]; if(!A&&!B)return;
  run.cleared=(run.cleared|0)+1;
  if(A&&!(run.cleared%(A.every||1))){haulAdd(A.pay); run.wage=haulFix(run.wage); for(const k in A.pay)run.wage[k]+=A.pay[k];}
  if(B&&!(run.cleared%(B.every||1))){haulAdd(B.pay); run.wage2=haulFix(run.wage2); for(const k in B.pay)run.wage2[k]+=B.pay[k];}
}
function choreLine(r){
  if(!r)return '';
  const one=(k,wg)=>{const w=k&&TOWN_CHORES[k]&&haulWords(wg); if(!w)return ''; const K=KITS[k]; return '<br><span class="statline haul-line">'+(K.who||K.n)+' put by '+w+' while you were down.</span>';};
  return one(r.chore,r.wage)+one(r.chore2,r.wage2);
}
/* the Keeper set to a chore goes with their work unless it is them you carry down; the second slot only while the Lodge stands */
function townChore(kit){const c=townData().chore; return c&&c!==kit&&TOWN_CHORES[c]&&!kitLocked(c)?c:null;}
function townChore2(kit){const T=townData(), c=lodgeBuilt(T)&&T.chore2; return c&&c!==kit&&TOWN_CHORES[c]&&!kitLocked(c)?c:null;}
/* "12 timber for each floor you clear", "1 curio every third floor you clear" */
function choreText(k){
  const C=TOWN_CHORES[k], p=HAUL_KEYS.filter(x=>C.pay[x]).map(x=>C.pay[x]+' '+(x==='curios'&&C.pay[x]===1?'curio':x)).join(' and ');
  return p+(C.every>1?' every '+(['','','second','third'][C.every]||C.every+'th')+' floor you clear':' for each floor you clear');
}
function haulCredit(r){
  const t=r||run; if(!t||t.haulPaid)return false;
  /* the Ledger's feats (Expansion 5, step 1), worked out before anything of this run is moved, as the death screen's line was */
  const due=ledgerDue(t), bdue=btyDue(t).map(b=>b.id);
  const h=haulFix(t.haul), sv=Array.isArray(t.rescued)?t.rescued.filter(k=>TOWN_SOULS[k]):[];
  const tr=trophiesFix(t.trophies);
  t.haulPaid=true; t.haul={timber:0,iron:0,tallow:0,curios:0}; t.rescued=[]; t.trophies=[];
  const T=townData(); T.res=haulFix(T.res);
  for(const k of HAUL_KEYS)T.res[k]+=h[k];
  /* anyone freed from a cage on this descent comes up with the haul (step 7), in the same write */
  T.rescued=Array.isArray(T.rescued)?T.rescued:[]; for(const k of sv)if(!T.rescued.includes(k))T.rescued.push(k);
  /* the tide-pools fill again (step 8), once a descent, with the haul */
  poolsRefill(T);
  /* and the trophies earned on it come up too (Expansion 4, step 5) */
  T.trophies=trophiesFix((Array.isArray(T.trophies)?T.trophies:[]).concat(tr));
  /* and every feat fulfilled is marked, once, in the same write: its pay waits at the Ledger to be claimed */
  ledgerMark(T,due);
  /* and every bounty done (Expansion 5, step 2): fulfilled, to be claimed, and its place drawn again for the next descent */
  btyMark(T,bdue); btyFill(T);
  townSave();
  if(t===run&&F)checkpoint();
  else if(lastSave&&lastSave.run===t)store.set(SAVEKEY,lastSave);
  townHud();
  return true;
}
