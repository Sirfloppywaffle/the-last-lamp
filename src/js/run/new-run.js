/* ---------------- run & floors ---------------- */
function newRun(k,depth,o){
  k=KITS[k]?k:'lamplighter'; const K=KITS[k];
  o=o||{};
  run={floor:0,oil:20,oilMax:20,baseOilMax:20,spillV:1,ess:0,kit:k,depth:depth||0,wards:K.wards.slice(),rites:K.rites.slice(),relics:[],roster:Object.assign({},K.roster),
    bound:0,kills:0,peakMad:0,omen:null,elite:false,trial:null,next:null,bosses:0,elites:0,seenEvents:[],madPen:0,lampBonus:0,bonusStipend:0,
    seed:typeof o.seed==='number'?o.seed>>>0:freshSeed(),haul:{timber:0,iron:0,tallow:0,curios:0},rescued:[],
    /* Expansion 5, step 1 (the Ledger): floors cleared, the floor the lamp last lost oil on (-1: none yet; an old save has no
       field), floors cleared untouched, Herald kinds slain, a wave broken at Leaning, and morning seen */
    floorsClr:0,hurtOn:-1,untouched:0,heraldKinds:[],leaned:false};
  if(typeof o==='object'&&o&&o.trial&&TRIALS[o.trial])run.trial=o.trial;
  run.gift=!o.replay&&townData().gift&&TOWN_GIFTS[townData().gift]?townData().gift:null;
  if(run.gift==='tether'){run.roster.watcher=(run.roster.watcher||0)+1; run.tetherWatcher=true;}
  /* a patron's black candle (step 8): its patron has noticed you before you reach the stair (Attention 1, so its first tier is on from
     floor 1 and costs what that tier costs), and reaches out at the first break. Nothing else about the run changes */
  if(run.gift&&TOWN_GIFTS[run.gift]&&TOWN_GIFTS[run.gift].shrine){const cp=TOWN_SHRINES[TOWN_GIFTS[run.gift].shrine].p; run.att={[cp]:1}; run.candle=cp;}
  /* the Pawned Relic (step 7): paid for when it was pawned, it goes down with this descent and is spent. A replayed stair carries no
     gift and leaves it pawned for the next real one */
  if(run.gift==='pawn'){const T=townData();
    if(pawnOK(T.pawn)){run.pawn=T.pawn; T.pawn=null; T.gift=null; townSave();} else run.gift=null;}
  /* the Keeper left at a chore in Saltmouth works while you are down (Expansion 3, step 5); one you carry does not */
  run.chore=townChore(k); run.chore2=townChore2(k);
  /* the Ledger's feats already fulfilled before this descent are not told again on it (ledgerWatch()) */
  run.ledgerSeen=ledgerDue(null).map(f=>f.id);
  /* the Ledger's bounties (Expansion 5, step 2) go down with it, each counted from nothing; a replayed stair carries none */
  run.bty=o.replay?[]:btyLive(townData()).filter(b=>BOUNTIES[b.k]).map(b=>({id:b.id,k:b.k,arg:b.arg,n:btyN(b.k,b.arg),kit:b.kit||null,c:0}));
  /* a stair walked again (Descend the same stair, or a code pasted in developer mode) leaves no embers (pillar 2) */
  if(o.replay)run.replay=true;
  /* Saltmouth closes as a descent begins, whichever door it began from (Expansion 3) */
  townClose();
  if(run.depth>=5){run.baseOilMax-=5; updateOilMax(); run.oil=run.oilMax;}
  descentStop();
  beginFloor(null);
}
