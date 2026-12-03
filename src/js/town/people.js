/* ---- headstones ---- */
function townWho(kit){const K=KITS[kit], w=(K&&K.who)||'a Keeper'; return w.replace(/^The /,'the ');}
function townFoe(type){const D=FOES[type]; if(!D)return null; return /^The /.test(D.n)?'the '+D.n.slice(4):(/^[AEIOU]/.test(D.n)?'an ':'a ')+D.n;}
/* Floor 4, wave 3. Taken by the Keeper Below on the Brine-Hollow stair. */
function graveWords(g){
  const stair=typeof g.seed==='number'?stairName(g.seed):'an unnamed stair', foe=g.foe&&townFoe(g.foe);
  return 'Floor '+g.floor+', '+(g.wave>0?'wave '+g.wave:'before the first wave')+'. '
    +(foe?'Taken by '+foe+' on '+stair+'.':'The lamp went out on '+stair+'.')+(g.depth>0?' The Deeper Dark, depth '+g.depth+'.':'');
}
/* the stone's own stair: its code, and Copy (the same button and handler as seedLine()'s) */
function townSeedRow(seed){const c=stairCode(seed); return '<span class="seed-line"><span class="seed-row"><code class="seed-code">'+c+'</code><button class="btn seed-copy" data-seedcopy="'+c+'">Copy</button></span></span>';}
function townEpitaph(d){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const g=d&&townData().graves.find(x=>x.n===d.g);
  showModal({title:g?'Here lies '+townWho(g.kit):'A mossy headstone',
    body:g?graveWords(g)+(typeof g.seed==='number'?townSeedRow(g.seed):''):'The name has worn away.',
    actions:[{label:'Leave the stone',primary:true,fn:closeModal}]});
}
/* ---- the Keepers (step 5) ---- */
/* a Keeper's card: what they say, and the two things they offer. Take the lamp carries them down in your place; a chore sends
   them to their work, and the work pays town materials for each floor you clear */
function townTalk(k){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const K=KITS[k], C=TOWN_CHORES[k], T=townData(), who=K.who||K.n, on=T.chore===k||T.chore2===k, B=TOWN_BARKS[k], n=TWN.said[k]=(TWN.said[k]|0)+1;
  showModal({title:who,
    body:'“'+(keeperSays(k)||B[(n-1+(T.visits|0))%B.length])+'”<br><span class="statline">'
      +(on?'At the work: '+who+' '+C.job+'. '+choreText(k)+'.':'A chore: '+who+' '+C.job+' and puts by '+choreText(k)+'.')+'</span>',
    actions:[{label:'Take the lamp',primary:true,fn:()=>{closeModal(); townTakeLamp(k);}},
      {label:on?'End the chore':'A chore',fn:()=>{closeModal(); if(on)townEndChore(k); else townSetChore(k);}},
      {label:'Leave',fn:closeModal}]});
}
/* the dark footing of a Keeper you have not freed: who it was, and the deed or the price that frees them */
function townShadeCard(k){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const K=KITS[k];
  showModal({title:K.n,body:'The footing is cold. No one stands on it yet.<br><span class="statline">'+kitHow(k)+'</span>',
    note:K.deed?'Do the deed on any descent and they are yours.':'Buy them in the Ember Hall with embers from your descents.',
    actions:[{label:'Leave',primary:true,fn:closeModal}]});
}
/* carry the lamp as them: the same write the kit picker's Descend makes, so the next Roster has them chosen. Developer mode
   swaps the sprite in its own copy and writes nothing (rule 24). A Keeper you carry is not at a chore */
function townTakeLamp(k){
  if(!TOWN_STAND[k]||kitLocked(k))return false;
  const T=townData(); if(T.chore===k)T.chore=null; if(T.chore2===k)T.chore2=null; if(!T.chore&&T.chore2){T.chore=T.chore2; T.chore2=null;}
  if(devOn)T.carry=k; else saveCarried(k);
  TWN.kit=k; townSave(); townKeepers(); townShowTip();
  return true;
}
/* ---- the rescued souls (step 7) ---- */
/* someone in the square: a Keeper talks, a freed soul deals */
function townMeet(e){if(e.soul)townSoulCard(e.k); else townTalk(e.k);}
/* the soul whose place covers this tile, freed or not: the Drowned Oar and its door, the stall and the ground before it */
function townSoulAt(tx,ty){
  for(const k in TOWN_SOULS){const S=TOWN_SOULS[k], [x,y,w,h]=S.box; if((tx>=x&&tx<x+w&&ty>=y&&ty<y+h)||(tx===S.dx&&ty===S.dy))return k;}
  return null;
}
/* what they say, two lines in turn; a card shown again after a trade or a pick keeps its line */
function townBark(k,keep){const S=TOWN_SOULS[k]; let n=TWN.said[k]|0; if(!keep||!n)n=TWN.said[k]=n+1; return '“'+S.barks[(n-1+(townData().visits|0))%S.barks.length]+'”';}
/* a place not yet opened says whose it was and how they come home; an open one is that soul's card */
function townSoulCard(k){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const S=TOWN_SOULS[k]; if(!S)return;
  /* developer mode can bring a soul home at once, into its own copy of the town only (rule 24), to try their place */
  if(!townRescued(k)){showModal({title:S.act,body:S.ruin+'<br><span class="statline">Free '+S.who+' from a cage on a landing, after floor 2, 3 or 4, and '+S.place+' opens.</span>',
    actions:[{label:'Leave',primary:true,fn:closeModal}].concat(devOn?[{label:'Bring '+S.him+' home (developer mode)',fn:()=>{const T=townData(); T.rescued=(T.rescued||[]).concat(k);
      closeModal(); townArt(); townKeepers(); townSoulCard(k);}}]:[])}); return;}
  if(k==='croupier')townOar(); else if(k==='peddler')townPeddlerCard(); else townStallCard();
}
function townCardTop(){$('#mActions').classList.add('town-workshop-actions'); $('#modal .box').scrollTop=0; moreCue();}
/* the Drowned Oar: the Croupier's table, for town materials only (no essence, no embers), and the Loaded Bone */
function townOar(note){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const T=townData(), G=TOWN_GIFTS.bone, on=T.gift==='bone', st=BONES_WAGER;
  const acts=['timber','tallow'].map((m,i)=>({label:'Stake '+st+' '+m,primary:i===0,fn:()=>{const have=haulFix(townData().res)[m];
    if(have<st){townOar('You have '+have+' '+m+'. He wants '+st+'.'); return;} bonesTown(m);}}));
  acts.push({label:on?'Leave the Loaded Bone':'Carry the Loaded Bone',fn:()=>{if(!townSetGift(on?null:'bone')){townOar(TOWN_PAWNED); return;} AUDIO.buy&&AUDIO.buy();
    townOar(on?'You leave the bone on the bar.':'He slides the bone across the bar. It is warm.');}});
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:'The Drowned Oar',body:townBark('croupier',!!note)+'<br><span class="statline">Knucklebones with the Croupier, for '+st+' timber or '+st+' tallow. Win and he pays it back twice over; a draw hands it back; lose and he keeps it.</span>'
    +'<br><span class="statline"><b>'+G.n+'</b> · '+G.gain+' <i>Price: '+G.price+'</i>'+(on?' <b>(Carried next descent)</b>':'')+'</span>',note:note||'',actions:acts});
  townCardTop();
}
/* sit at the Croupier's table: the bones table from the practice room, with the stake taken from the town as the first bone is
   thrown and paid back at the end. Leave mid-game and he keeps it. Developer mode plays it in its own copy of the town */
function bonesTown(m){
  BONES_ANIM=null;
  bonesPrac={practice:true,town:m,level:2,room:{type:'bones',stake:BONES_WAGER,you:[[],[],[]],them:[[],[],[]],die:0,started:false,done:null,res:''}};
  if(!bonesTownPay(m,-BONES_WAGER)){bonesPrac=null; townOar('Not enough '+m+' in the haul.'); return false;}
  bonesStart(bonesPrac); return true;
}
/* add n of a material to the town (n<0 takes it), or false if there is not that much */
function bonesTownPay(m,n){const T=townData(); T.res=haulFix(T.res); if(T.res[m]+n<0)return false; T.res[m]+=n; townSave(); townHud(); return true;}
/* the Toothmonger's stall: fixed trades, and the Pawned Relic */
function townStallCard(note){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const T=townData(), R=haulFix(T.res), G=TOWN_GIFTS.pawn, on=T.gift==='pawn', pk=pawnOK(T.pawn)?T.pawn:null;
  const choices=TOWN_TRADES.map((tr,i)=>{const short=townShort(tr.give,R);
    return {cls:short?'off':'',tag:'Trade',title:townCostText(tr.give)+' for '+townCostText(tr.get),sub:short?'You need '+short+'.':'You have '+HAUL_KEYS.filter(k=>tr.give[k]).map(k=>R[k]+' '+(k==='curios'&&R[k]===1?'curio':k)).join(', ')+'.',fn:()=>townTrade(i)};});
  /* pawned, it is hers until you go down: nothing to take back or swap */
  const acts=pk&&on?[]:[{label:'Pawn a relic · '+PAWN_PRICE+' tallow',primary:true,fn:townPawnPick}];
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:G.from+'’s Stall',body:townBark('toothmonger',!!note)+'<br><span class="statline"><b>'+G.n+'</b> · '+G.gain+' <i>Price: '+G.price+'</i>'
    +(pk&&on?' <b>She holds '+RELICS[pk].n+' for your next descent.</b>':'')+'</span>',note:note||'',choices,actions:acts});
  townCardTop();
}
/* the Peddler's barrow (Expansion 4, step 6): this trip's three wares, each bought once and for good */
function townPeddlerCard(note){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const T=townData(), R=haulFix(T.res), stock=peddlerStock(T);
  const choices=stock.map(k=>{const W=PEDDLER_WARES[k], held=wareHeld(k,T), short=!held&&townShort(W.cost,R);
    return {cls:held||short?'off':W.bp||W.pk?'relic':'',tag:held?'Sold':(W.bp?'Blueprint':W.pk?'Pack':'Rare dye')+' · '+townCostText(W.cost),title:W.bp?LODGE_SETS[W.bp].n:W.pk?TOWN_PACKS[W.pk].n:LODGE_DYES[W.dye].n,
      sub:W.d+(held?' <i>Yours now.</i>':short?' <i>You need '+short+'.</i>':''),fn:()=>{if(held)return; const why=peddlerBuy(k); if(why){townPeddlerCard(why); return;} AUDIO.coin();
        townPeddlerCard(W.pk?'He unrolls a sheet of the square’s plans, '+TOWN_PACKS[W.pk].n.toLowerCase()+', and hands it over. It smells of tar.':W.bp?'He rolls the '+LODGE_SETS[W.bp].n+'’s plans in oilcloth and hands them over. They smell of the sea.':'He uncorks a stoppered bottle of '+LODGE_DYES[W.dye].n.toLowerCase()+'. It goes on anything in the Lodge it suits.');}};});
  showModal({title:TOWN_SOULS.peddler.act,body:townBark('peddler',!!note)+'<br><span class="statline">'+(stock.length?'Blueprints open a set of furniture in the Lodge, and a pack more kinds of lantern post, bench, planter, statue, fence or path for the square. A rare dye joins every piece it changes, and costs tallow to put on like any other. He has a new three after each descent.':'He turns out his pockets. Nothing you lack has washed up.')+'</span>',
    note:note||'',choices,actions:[{label:'Leave',primary:true,fn:closeModal}]});
  townCardTop();
  TWN.tipFor='townpeddler'; townShowTip();
}
function townTrade(i){
  const tr=TOWN_TRADES[i], T=townData(); if(!tr)return false;
  T.res=haulFix(T.res);
  const short=townShort(tr.give,T.res); if(short){townStallCard('You need '+short+'.'); return false;}
  for(const k in tr.give)T.res[k]-=tr.give[k];
  for(const k in tr.get)T.res[k]+=tr.get[k];
  townSave(); townHud(); AUDIO.coin();
  townStallCard('You hand over '+townCostText(tr.give)+', and take '+townCostText(tr.get)+'.');
  return true;
}
