function startPick(d,n,title,body){d.pick={left:n,opts:seeded(SALT.pick,n,()=>relicOpts(3)),title:title||'Choose a relic',body:body||''}; if(!d.pick.opts.length)d.pick=null;}
function takePick(d,k){
  addRelic(k); d.pick.left--;
  if(d.pick.left>0){d.pick.opts=seeded(SALT.pick,d.pick.left,()=>relicOpts(3)); if(!d.pick.opts.length)d.pick=null;} else d.pick=null;
  showLanding();
}
function doPact(d,k){
  const r=d.room; r.done=k;
  if(k==='flame'){const b=run.baseOilMax!=null?run.baseOilMax:run.oilMax; run.baseOilMax=Math.max(6,b-4); updateOilMax(); startPick(d,1,'Feed the flame','The flame takes its share. Choose what it gives back.');}
  else if(k==='blood'){loseOil(5); run.ess+=150;}
  else if(k==='curse'){const c=pick(relicPool(true)); addRelic(c); startPick(d,1,'Embrace the curse',c?'You carry '+RELICS[c].n+' now. Choose what comes with it.':'Choose a relic.');}
  else if(k==='name'){run.roster.elite=(run.roster.elite||0)+1; run.bound++; run.madPen=(run.madPen||0)+2; checkOccultistDeed();}
  else if(k==='forget'){const ws=run.wards.filter(w=>w!=='candle'&&w!=='harpoon'); const w=pick(ws); if(w)run.wards=run.wards.filter(x=>x!==w); startPick(d,2,'Forget a ward',w?'You no longer remember how to build a '+WARDS[w].n+'. Choose two relics.':'Choose two relics.');}
  else if(k==='burn'){run.ess=0; run.baseOilMax=(run.baseOilMax!=null?run.baseOilMax:run.oilMax)+6; updateOilMax(); addOil(6);}
  const said={flame:'The lamp gutters, then steadies smaller.',blood:'You bleed the lamp. 150 essence pools on the altar.',curse:'The curse settles on you like wet cloth.',name:'You whisper it. Something answers, and follows you down. A Drowned Choir is bound to you.',forget:'You forget. It is surprisingly easy.',burn:'Your essence burns on the altar, and the flame drinks it. The lamp holds 6 more oil.'};
  r.res=said[k]; showLanding();
}
/* Ossuary Key: the merchant sells on bone credit; the next floor's purse pays it */
function keyCredit(){return has('key')?KEY_CREDIT:0;}
function buyStock(d,i){
  const it=d.room.stock[i];
  if(!it||it.sold)return;
  if(run.ess+keyCredit()<it.cost){d.room.msg='Not enough essence for that.'; showLanding(); return;}
  run.ess-=it.cost; it.sold=true; d.room.msg='';
  if(has('key'))run.keyLeft=KEY_WAVES;
  if(it.kind==='relic')addRelic(it.key);
  else if(it.kind==='ward'){if(!run.wards.includes(it.key))run.wards.push(it.key);}
  else if(it.kind==='bind'){run.roster[it.key]=(run.roster[it.key]||0)+1; run.bound++; checkOccultistDeed();}
  else if(it.kind==='oil')addOil(5);
  else if(it.kind==='cleanse'){const c=seeded(SALT.cleanse,0,()=>pick(run.relics.filter(k=>RELICS[k].curse))); if(c){removeRelic(c); d.room.msg=RELICS[c].n+' is gone.';}}
  AUDIO.coin(); showLanding();
}
function stockChoice(d,it,i){
  const t=it.sold?'Sold':it.cost+' essence', off=it.sold||run.ess+keyCredit()<it.cost, fn=step('room',dd=>buyStock(dd,i));
  if(it.kind==='relic'){const c=relicChoice(it.key,fn,' · '+t); if(off)c.cls+=' off'; return c;}
  if(it.kind==='ward')return {cls:off?'off':'',ic:'ward',tag:'Ward · '+t,title:wdef(it.key).n,sub:wdef(it.key).d,fn};
  if(it.kind==='bind')return {cls:'bind'+(off?' off':''),ic:'binding',tag:'Binding · '+t,title:HORRORS[it.key].n,sub:HORRORS[it.key].d,fn};
  if(it.kind==='oil')return {cls:off?'off':'',ic:'vial',tag:'Oil · '+t,title:'A flask of lamp oil',sub:'Restore 5 oil.',fn};
  return {cls:off?'off':'',ic:'chalice',tag:'Cleansing · '+t,title:'Scour a curse',sub:'Remove one of your cursed relics.',fn};
}
/* the toll as a gauge (the descent's pixel UI): what your salvage keeps safe, what the stair leaves of the rest, and what it burns,
   the burning part smouldering. Pictures only: the words after it say the same */
function tollGauge(d){
  const ess=Math.max(0,run.ess), prot=Math.min(ess,d.salvage||0), loose=ess-prot, keep=Math.floor(loose*(has('gilded')?0:.3)), burn=loose-keep;
  if(!ess)return '';
  const w=v=>(v/ess*100).toFixed(2)+'%';
  return '<span class="toll-g" aria-hidden="true"><i class="ui-ic ui-ic-satchel"></i><span class="toll-in"><i class="toll-safe" style="width:'+w(prot)+'"></i><i class="toll-keep" style="width:'+w(keep)+'"></i><i class="toll-burn" style="width:'+w(burn)+'"></i></span></span>';
}
function tollNote(d){
  const prot=Math.min(run.ess,d.salvage||0), loose=Math.max(0,run.ess-prot), burn=loose-Math.floor(loose*(has('gilded')?0:.3));
  return tollGauge(d)+'Essence <b>'+run.ess+'</b>. Your salvage of <b>'+(d.salvage||0)+'</b> is safe. When you take the stair, '+(has('gilded')?'everything else':'70% of everything else')+' burns away'+(burn>0?' (<b>'+burn+'</b> right now)':'')+'.';
}
/* every landing can be set aside to look at the floor you just cleared (for a screenshot, or a second look) */
function landingModal(){const o=landingStep(); if(o&&o.actions)o.actions=o.actions.concat([{label:'See the floor',fn:peekFloor}]); return o;}
function peekFloor(){$('#modal').hidden=true; $('#peekBtn').hidden=false; F.peek=true; forceUI();}
function peekBack(){$('#peekBtn').hidden=true; F.peek=false; showLanding();}
function landingStep(){
  const d=F.draft; if(!d.step)d.step='gift';
  const pause={label:'Pause menu',fn:openPause};
  if(d.pick)return {kind:'draft',wide:true,title:d.pick.title,body:d.pick.body+(d.pick.left>1?' ('+d.pick.left+' to choose)':''),choices:d.pick.opts.map(k=>relicChoice(k,step('pick',dd=>takePick(dd,k)))),actions:[pause]};
  if(d.step==='gift'&&d.patron){
    /* whose offer it is, from the offerings themselves (an old save's draft holds only hers) */
    const pk=(d.patron[0]&&OFFERINGS[d.patron[0]]&&OFFERINGS[d.patron[0]].p)||'mother';
    const P=PATRONS[pk];
    const body=pk==='mouths'?'You strip your wards for '+d.salvage+' essence'+(d.healed?' and the lamp drinks '+d.healed+' oil':'')+'. Where the gift should be, teeth chatter in the dark stone, and something behind them is offering instead. Take one, or refuse it and carry nothing down.':pk==='sun'?'You strip your wards for '+d.salvage+' essence'+(d.healed?' and the lamp drinks '+d.healed+' oil':'')+'. Where the gift should be, a light the wrong colour holds still on you, and something in it is offering instead. Take one, or refuse it and carry nothing down.':'You strip your wards for '+d.salvage+' essence'+(d.healed?' and the lamp drinks '+d.healed+' oil':'')+'. Where the gift should be, the water is waiting, and something under it is offering instead. Take one, or refuse her and carry nothing down.';
    return {kind:'draft',wide:true,title:P.n,
      body:body,
      note:offerNote(pk)+'<br>'+tollNote(d),
      choices:d.patron.map(k=>offerChoice(k,step('gift',dd=>{takeOffer(k); afterGift(dd);}))),
      actions:[{label:'Refuse '+patShe(pk),fn:step('gift',dd=>afterGift(dd))},pause]};
  }
  if(d.step==='gift'){
    return {kind:'draft',wide:true,title:'The stair goes down',
      body:'You strip your wards for '+d.salvage+' essence'+(d.healed?' and the lamp drinks '+d.healed+' oil':'')+'. Choose one gift to carry down.',
      note:tollNote(d),
      choices:d.opts.map(o=>giftChoice(o,step('gift',dd=>{applyGift(o); afterGift(dd);}))),actions:[pause]};
  }
  if(d.step==='relic'){
    return {kind:'draft',wide:true,title:F.elite?'The elite’s hoard':F.trial?'The trial is passed':'What the hunger left',body:'Choose a relic.',
      choices:d.ropts.map(k=>relicChoice(k,step('relic',dd=>{addRelic(k); dd.relics--; afterGift(dd);}))),actions:[pause]};
  }
  if(d.step==='fork'){
    const nf=FLOORS[run.floor+1];
    /* the first time a descent is offered, the landing says what one is (rule 23) */
    const dTip=d.doors.some(x=>DESCENTS[x.descent])&&tipFresh('descentdoor')?'<span class="dsc-tip"><b>'+TIPS.descentdoor.title+'.</b> '+TIPS.descentdoor.text+'</span>':'';
    const cTip=d.doors.some(x=>x.room==='cage')&&tipFresh('cagedoor')?'<span class="dsc-tip"><b>'+TIPS.cagedoor.title+'.</b> '+TIPS.cagedoor.text+'</span>':'';
    return {kind:'draft',wide:true,title:'The stair forks',body:'Below lies '+(nf?nf.name:'the end')+'. Each door leads there by a different way, and each carries its own omen.'+dTip+cTip,note:tollNote(d),
      choices:d.doors.map((door,i)=>{const R=ROOMS[door.room], O=door.omen?OMENS[door.omen]:null, Tr=TRIALS[door.trial], Ds=DESCENTS[door.descent];
        /* a Trial door says its rule, and what passing it pays, so it is a choice and never a surprise; a descent door says what
           it pays and what it costs, and carries the descent's glyph */
        const Cg=door.room==='cage'?TOWN_SOULS[door.who]:null;
        return {cls:(door.room==='deep'||Tr?'curse':(door.room==='shrine'?'bind':Cg?'relic':''))+(Ds?' dsc-door':''),ic:door.room,ics:[Tr&&'trial',Ds&&'descent',O&&'omen'].filter(Boolean),tag:(Ds?DSC_GLYPH:'')+R.tag+(Tr?' · Trial: '+Tr.short:'')+(Ds?' · Descent: '+Ds.short:'')+(O?' · Omen: '+O.n:''),title:R.n,
          sub:R.d+(Cg?' <em>Inside: '+Cg.who+', who kept '+Cg.place+'. '+CAGE_PRICE+' essence frees '+Cg.him+'.</em>':'')+(Tr?' <em>Trial: '+Tr.n+'. '+Tr.d+' Pass it and take a relic.</em>':'')+(Ds?' <em class="dsc-em">Descent: '+Ds.n+'. On the way down. '+(Ds.doorPays&&door.horror?Ds.doorPays(door.horror):Ds.pays)+' '+Ds.costs+'</em>':'')+(O?' <em>Beyond it: '+O.d+'</em>':Tr||Ds?'':' <em>Beyond it, the floor is quiet.</em>'),fn:step('fork',dd=>chooseDoor(dd,i))};}),
      actions:[pause],doors:true};
  }
  const r=d.room, take={label:'Take the stair',primary:true,fn:step('room',()=>descend())};
  if(r.type==='merchant'){
    return {kind:'draft',wide:true,title:'A Merchant’s Alcove',body:'Something with too many hands spreads its wares on the step. It only takes essence.'+(r.msg?' <b>'+r.msg+'</b>':''),note:tollNote(d),
      choices:r.stock.map((it,i)=>stockChoice(d,it,i)),actions:[take,pause]};
  }
  if(r.type==='shrine'){
    if(r.res!=null)return {kind:'draft',wide:true,title:PACTS[r.done].n,body:r.res,actions:[take,pause]};
    return {kind:'draft',wide:true,title:'A Bleeding Shrine',body:'Three pacts are carved into it. You may take one, or none.',
      choices:r.pacts.map(k=>({cls:'bind',ic:'shrine',tag:'Pact',title:PACTS[k].n,sub:PACTS[k].d,fn:step('room',dd=>seeded(SALT.pact,0,()=>doPact(dd,k)))})),
      actions:[{label:'Walk away',primary:true,fn:step('room',()=>descend())},pause]};
  }
  if(r.type==='event'){
    const E=EVENTS[r.ev];
    if(r.res!=null)return {kind:'draft',wide:true,title:E.n,body:r.res,actions:[take,pause]};
    return {kind:'draft',wide:true,title:E.n,body:E.body,
      choices:E.opts.map((op,i)=>({cls:'',tag:'Choice',title:op.l,sub:op.d,fn:step('room',dd=>{
        const res=seeded(SALT.eventRoll,i,op.fn); dd.room.res=res.text;
        if(res.room==='merchant'){dd.room=makeRoom('merchant'); dd.room.msg=res.text;}
        if(res.pick)startPick(dd,res.pick);
        showLanding();})})),actions:[pause]};
  }
  if(r.type==='rest'){
    const curse=run.relics.filter(k=>RELICS[k].curse), rb=!run.replay&&run.gift==='ration'&&!(F&&F.trial)?2:0;
    const ch=[
      {cls:'',ic:'oil',tag:'Rest',title:'Tend the lamp',sub:'Restore '+(8+rb)+' oil.',fn:step('room',()=>{addOil(8+rb); descend();})},
      {cls:'',ic:'vial',tag:'Rest',title:'Deepen the reservoir',sub:'The lamp holds 3 more oil, and you restore '+(1+rb)+'.',fn:step('room',()=>{run.baseOilMax=(run.baseOilMax!=null?run.baseOilMax:run.oilMax)+3; updateOilMax(); addOil(1+rb); descend();})}];
    if(curse.length)ch.push({cls:'curse',ic:'chalice',tag:'Rest',title:'Cleanse',sub:'Lay down '+RELICS[curse[0]].n+' and leave it here.',fn:step('room',()=>{removeRelic(curse[0]); descend();})});
    return {kind:'draft',wide:true,title:'A Quiet Landing',body:'Nothing is moving here. Lamp oil <b>'+Math.ceil(run.oil)+'/'+run.oilMax+'</b>.',choices:ch,actions:[pause]};
  }
  if(r.type==='bones')return bonesModal(d,take,pause);
  if(r.type==='cage')return cageModal(d,take,pause);
  if(r.type==='reliquary'){
    return {kind:'draft',wide:true,title:'A Forgotten Reliquary',body:'Another gift, left by someone who did not come back for it.',
      choices:r.opts.map(o=>giftChoice(o,step('room',()=>{applyGift(o); descend();}))),actions:[pause]};
  }
  return {kind:'draft',title:'The stair',body:'',actions:[take]};
}
const draftModal=landingModal;
const MAP_SYS = { active: false, anim: false, t: 0, dur: 4.5, f0: 0, f1: 0, pendingMsg: '' };
/* what the stair leaves of your essence: your salvage, and 30% of the rest (none of it under the Gilded Hand). A debt it leaves alone */
function tollKeep(ess,salvage){const prot=Math.min(ess,salvage||0), loose=Math.max(0,ess-prot); return prot+Math.floor(loose*(has('gilded')?0:.3));}
/* the stair itself: the toll, the omen, the next floor */
function descend(){
  if(!F||!F.draft||F.draft.done)return;
  const d=F.draft; d.done=true;
  const keep=tollKeep(run.ess,d.salvage), burned=run.ess-keep;
  run.ess=keep;
  if(burned>0)haulAdd({tallow:Math.floor(burned/HAUL.tollPer)});
  const ds=run.next&&DESCENTS[run.next.descent]?run.next.descent:null, hz=run.next&&HORRORS[run.next.horror]?run.next.horror:BIND_KINDS[0];
  run.omen=(run.next&&run.next.omen)||null; run.elite=!!(run.next&&run.next.elite); run.trial=(run.next&&run.next.trial)||null; run.next=null;
  /* Choir in the Walls: every sung horror still on the board goes into the walls at the stair */
  let lost=0;
  if(F.towers)for(const t of F.towers)if(wallsTake(t))lost++;
  closeModal();
  const f0 = run.floor;
  run.floor++;
  const msg=(burned>0?'The stair takes its toll: '+burned+' essence burns away.':'')+(lost?' '+(lost>1?lost+' of your horrors go':'One of your horrors goes')+' into the walls.':'');
  /* a descent door: the toll is paid, and the way down is played before the floor begins. Its start is saved, so a reload
     plays it again from the top with nothing lost or paid twice */
  if(ds){
    run.descent={k:ds,f0,msg:msg.trim()};
    run.descents=run.descents||[]; if(!run.descents.includes(ds))run.descents.push(ds);
    /* The Binding asks its pledge first, from what the toll left (§5.2): saved here, so a reload shows the card again */
    if(ds==='binding'){run.mini={k:'binding',horror:hz,kind:null}; descentSave(); pledgeCard(); return;}
    descentSave(); startDescent(); return;
  }
  showMap(true, f0, run.floor, msg.trim());
  beginFloor(null);
}
function nextFloor(){descend();}

