/* a patron's shrine (step 8): ruined, it says what raising it buys; raised, it offers its black candle as the one town gift */
function townRaiseShrine(k){
  const S=TOWN_SHRINES[k]; if(!S)return false;
  const T=townData(); T.res=haulFix(T.res); T.shrines=shrinesFix(T.shrines);
  if(T.shrines[k]||!townCanAfford(S.cost,T.res))return false;
  for(const m of HAUL_KEYS)if(S.cost[m])T.res[m]-=S.cost[m];
  T.shrines[k]=true; townSave(); townArt(); townHud(); townShowTip();
  return true;
}
function townShrine(k,note){
  const S=TOWN_SHRINES[k]; if(!S)return;
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const T=townData(), G=TOWN_GIFTS[S.gift], built=townShrineBuilt(k,T), acts=[];
  TWN.tipFor='townshrines'; townShowTip();
  let body;
  if(!built){
    const short=townShort(S.cost,haulFix(T.res));
    body=S.ruin+'<br><span class="statline">Raise it for <b>'+townCostText(S.cost)+'</b>, and its black candle is a town gift: <b>'+G.n+'</b> · '+G.gain+' <i>Price on the stair: '+G.price+'</i>'+(short?' <b>You need '+short+'.</b>':'')+'</span>';
    acts.push({label:'Raise the shrine · '+townCostText(S.cost),primary:true,fn:()=>{
      if(!townRaiseShrine(k)){townShrine(k,'Not enough in the haul.'); return;}
      AUDIO.place&&AUDIO.place(); townShrine(k,'The shrine stands again.');}});
  }else{
    const on=T.gift===S.gift;
    body=S.built+'<br><span class="statline"><b>'+G.n+'</b> · '+G.gain+' <i>Price: '+G.price+'</i>'+(on?' <b>(Carried next descent)</b>':'')+'</span>';
    acts.push({label:on?'Snuff the candle':'Light the candle',primary:!on,fn:()=>{
      if(!townSetGift(on?null:S.gift)){townShrine(k,TOWN_PAWNED); return;} AUDIO.buy&&AUDIO.buy(); closeModal();}});
  }
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:S.n+(built?'':' (Ruin)'),body,note:note||'',actions:acts});
  townCardTop();
}
/* the Hearth Beacon (Expansion 4, step 8): what the fire has shown so far, and what the next level costs */
function hearthFeed(){
  const T=townData(); T.res=haulFix(T.res); const h=hearthFix(T.hearth);
  if(h.lv>=HEARTH_MAX)return false;
  const c=HEARTH_COST[h.lv]; if(!townCanAfford(c,T.res))return false;
  for(const m of HAUL_KEYS)if(c[m])T.res[m]-=c[m];
  h.lv++; T.hearth=h; townSave(); townArt(); townHud();
  return true;
}
function townHearth(note){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const T=townData(), lv=hearthLv(T), acts=[];
  TWN.tipFor='townhearth'; townShowTip();
  let body=(lv?HEARTH_TEXT.lv[lv-1]:HEARTH_TEXT.cold)+'<br><span class="statline">';
  if(lv<HEARTH_MAX){
    const c=HEARTH_COST[lv], short=townShort(c,haulFix(T.res));
    body+=(lv?'It burns at '+lv+' of '+HEARTH_MAX+'. ':'')+'Feed it <b>'+townCostText(c)+'</b> and the rain thins further round it, the dark lifts a little, and more of the stone shows. Nothing on the stair changes.'+(short?' <b>You need '+short+'.</b>':'');
    acts.push({label:(lv?'Feed the Hearth':'Light the Hearth')+' · '+townCostText(c),primary:true,fn:()=>{
      if(!hearthFeed()){townHearth('Not enough in the haul.'); return;}
      AUDIO.place(); townHearth(lv+1<HEARTH_MAX?'The fire takes it, and stands higher.':'The fire takes it. It will burn no higher.');}});
  }else body+='It burns at '+HEARTH_MAX+' of '+HEARTH_MAX+', as high as it will. Nothing on the stair changes.';
  body+='</span>';
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:'The Hearth Beacon'+(lv?'':' (Cold)'),body,note:note||'',actions:acts});
  townCardTop();
}
/* map expansion, M2: a plot's gate. Shut, it opens once with the haul; open, it says what is left to clear */
function townGate(k,note){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const L=TOWN_PLOTS[k], T=townData(), S=plotsFix(T.plots)[k], acts=[];
  TWN.tipFor='townplots'; townShowTip();
  let body;
  if(!S.open){const short=townShort(L.cost,haulFix(T.res));
    body=L.shut+'<br><span class="statline">Open the gate for <b>'+townCostText(L.cost)+'</b>, once. Nothing inside clears itself: in Build, tap what grows there to see what clearing it costs or gives back, and clear only what you like. You build only on cleared ground.'+(short?' <b>You need '+short+'.</b>':'')+'</span>';
    acts.push({label:'Open the gate · '+townCostText(L.cost),primary:true,fn:()=>{
      if(!townOpenPlot(k)){townGate(k,'Not enough in the haul.'); return;}
      AUDIO.place(); townGate(k,'The gate gives.');}});}
  else{const n=L.debris.filter(d=>!TOWN_DEBRIS[d.k].fixed).length, c=S.cleared.length;
    body=L.open+'<br><span class="statline">'+(c>=n?'You have cleared all of it.':'Cleared: '+c+' of '+n+'. In Build, tap what still grows here to clear it.')+' Nothing grows back.</span>';}
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:L.n+(S.open?'':' (Shut)'),body,note:note||'',actions:acts});
  townCardTop();
}
/* a piece of debris, tapped in Build: what it is, and what clearing it costs or gives back */
function townDebrisCard(db,note){
  TWN.ghost=null;
  const L=TOWN_PLOTS[db.p], d=L.debris[db.i], D=TOWN_DEBRIS[d.k], T=townData(), open=plotOpen(db.p,T), c=D.clear||{}, g=D.gives||{}, acts=[];
  let body=D.txt+'<br><span class="statline">';
  if(D.fixed)body+='It was here before the town. It stays.';
  else if(!open)body+=L.n+' is shut. Open its gate first.';
  else{const short=townShort(c,haulFix(T.res)), cc=townCostText(c), gg=townCostText(g);
    body+=(cc?'Clearing it costs <b>'+cc+'</b>.':gg?'Clearing it gives back <b>'+gg+'</b>.':'Clearing it costs nothing.')+' The ground it leaves is yours to build on, and nothing grows back.'+(short?' <b>You need '+short+'.</b>':'');
    acts.push({label:'Clear it'+(cc?' · '+cc:gg?' · +'+gg:''),primary:true,fn:()=>{
      if(!townClearDebris(db.p,db.i)){townDebrisCard(db,'Not enough in the haul.'); return;}
      closeModal(); AUDIO.place(); townPuff((d.c+d.w/2)*16,(d.r+1)*16-2);
      townSay('You clear the '+D.n.replace(/^(A|The) /,'').toLowerCase()+(gg?': '+gg+' back.':cc?': '+cc+'.':'.'));}});}
  body+='</span>';
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:D.n,body,note:note||'',actions:acts});
  townCardTop();
}
/* the dock: ruined, restored with the haul; restored, its boat waits */
function townDock(note){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const K=TOWN_DOCK, T=townData(), up=dockBuilt(T), acts=[];
  TWN.tipFor='towndock'; townShowTip();
  let body;
  if(!up){const short=townShort(K.cost,haulFix(T.res));
    body=K.ruin+'<br><span class="statline">Restore it for <b>'+townCostText(K.cost)+'</b>: new planks, its pilings shored, the boat bailed. Nothing on the stair changes.'+(short?' <b>You need '+short+'.</b>':'')+'</span>';
    acts.push({label:'Restore · '+townCostText(K.cost),primary:true,fn:()=>{
      if(!townRestoreDock()){townDock('Not enough in the haul.'); return;}
      AUDIO.place(); townDock('Restored.');}});}
  else body=K.built+'<br><span class="statline">'+K.boatTxt+'</span>';
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:'The dock'+(up?'':' (Ruin)'),body,note:note||'',actions:acts});
  townCardTop();
}
/* a tide-pool (step 8): what it holds is yours for the taking; empty, it fills again after your next descent */
function townPoolCard(i,note){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const T=townData(), q=poolsFix(T.pools)[i], acts=[];
  TWN.tipFor='townpools'; townShowTip();
  let body;
  if(!q)body='The pool lies still and dark, and there is nothing in it. The sea will leave something after you have been down the stair.';
  else if(q.bottle)body='A bottle has washed into the pool, stoppered with wax and half-full of brine.';
  else body='The tide has left '+townCostText({[q.k]:q.n})+' on the stones round the pool.';
  if(q)acts.push({label:q.bottle?'Open the bottle':'Gather '+townCostText({[q.k]:q.n}),primary:true,fn:()=>townPoolTake(i)});
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:'The tide-pool',body,note:note||'',actions:acts});
  townCardTop();
}
function townPoolTake(i){
  const T=townData(); T.pools=poolsFix(T.pools); const q=T.pools[i]; if(!q)return false;
  T.pools[i]=null; let line;
  if(q.bottle)line=poolBottle(T);
  else{T.res=haulFix(T.res); T.res[q.k]+=q.n; line='You gather '+townCostText({[q.k]:q.n})+'.';}
  townSave(); townArt(); townHud(); AUDIO.coin&&AUDIO.coin();
  townPoolCard(i,line);
  return true;
}
