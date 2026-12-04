/* ---------------- relics in the HUD, and the Grimoire ----------------
   The relic bar holds a seal for every relic you carry; tap one and a card says what it does (it takes no taps
   itself, and the next tap anywhere puts it away). The bar keeps one size whatever it holds, so nothing shifts
   (rule 2). The Grimoire is the book of everything met so far: creatures stay "???" until one has climbed the
   stair at you, relics until you have carried one. What has been met lives in ll-codex, across runs. */
let CODEX=null;
function codex(){
  if(CODEX)return CODEX;
  const s=store.get('ll-codex',null);
  /* whatever was stored, only arrays of known keys are kept, so a damaged ll-codex can't break the book */
  const list=(v,T)=>Array.isArray(v)?v.filter(k=>typeof k==='string'&&T[k]):[];
  CODEX={foes:new Set(list(s&&s.foes,FOES)),relics:new Set(list(s&&s.relics,RELICS)),offs:new Set(list(s&&s.offs,OFFERINGS)),bound:new Set(list(s&&s.bound,HORRORS))};
  /* someone who played before the Grimoire existed has met everything on the floors they reached */
  if(!s||typeof s!=='object'){const b=store.get('ll-best',null), reached=b&&b.floor?Math.min(FLOORS.length,b.floor):0;
    for(let i=0;i<reached;i++)FLOORS[i].waves.forEach(w=>w.forEach(g=>{if(FOES[g[0]])CODEX.foes.add(g[0]);}));
    if(reached)codexSave();}
  return CODEX;
}
function codexSave(){store.set('ll-codex',{foes:[...CODEX.foes],relics:[...CODEX.relics],offs:[...CODEX.offs],bound:[...CODEX.bound]});}
function codexSee(kind,k){if(devOn)return; const C=codex(); if(C[kind].has(k))return; C[kind].add(k); codexSave();}
function relicGlyph(k){return RELICS[k].n.replace(/^(The|A) /,'').charAt(0);}
let relKey='', relTipT=0, relTipK='';
function renderRelics(){
  const key=run.relics.join(',')+'|'+Object.keys(PATRONS).map(attOf).join(',')+'|'+(run.leech||0)+'|'+Math.ceil(run.spill||0)+'|'+(run.gift||'')+'|'+(run.boneRoll||'');
  if(key===relKey)return; relKey=key;
  /* patrons who have noticed you sit first, ringed by Attention */
  let pat='';
  for(const pk of Object.keys(PATRONS)){const P=PATRONS[pk], a=attOf(pk); if(!a)continue;
    pat+='<button class="relchip is-patron" data-rel="patron:'+pk+'" aria-label="'+P.n+', Attention '+a+'" style="--att:'+Math.min(1,a/P.tiers[2].at)+'">'+patIc(pk)+'</button>';}
    if(!run.replay&&run.gift&&TOWN_GIFTS[run.gift]){const G=TOWN_GIFTS[run.gift]; pat+='<button class="relchip is-gift" data-rel="gift:'+run.gift+'" aria-label="Town gift: '+G.n.replace(/"/g,'')+'">'+G.glyph+'</button>';}
  $('#relChips').innerHTML=pat+run.relics.map(k=>'<button class="relchip'+(RELICS[k].curse?' is-curse':'')+'" data-rel="'+k+'" aria-label="'+RELICS[k].n.replace(/"/g,'')+'">'+relicGlyph(k)+relicCount(k)+'</button>').join('');
}
/* a count on a relic's seal: the Leech Jar's kills, the Oil Reserve's spill */
function relicCount(k){
  const n=k==='leech'?(run.leech||0):k==='reserve'?Math.ceil(run.spill||0):0;
  return n?'<i class="relct">'+n+'</i>':'';
}
function relicNote(k){
  if(k==='leech')return ' The jar holds '+(run.leech||0)+' of '+LEECH_N+'.';
  if(k==='reserve')return ' Spilled: '+(run.spill||0).toFixed(1)+' of '+SPILL_MAX+'.';
  if(k==='key'&&run.keyLeft>0)return ' The debt is collected for '+run.keyLeft+' more wave'+(run.keyLeft>1?'s':'')+'.';
  return '';
}
function relicTip(k,btn){
  const tip=$('#relTip');
  tip.classList.remove('is-gift');
  if(relTipK===k&&!tip.hidden){relicTipHide(); return;}
  relTipK=k;
  if(k.startsWith('gift:')){
    const gk=k.slice(5), G=TOWN_GIFTS[gk];
    tip.classList.remove('is-curse','is-patron'); tip.classList.add('is-gift');
    const rollTxt=gk==='bone'&&run&&run.boneRoll?' Rolled '+run.boneRoll+' ('+(run.boneDelta>0?'+'+run.boneDelta:run.boneDelta)+' essence).':gk==='pawn'&&run&&RELICS[run.pawn]?' She holds '+RELICS[run.pawn].n+'.':'';
    tip.innerHTML='<span class="reltag">Town gift · '+G.from+(F&&F.trial?' · Quiet under a Trial':'')+'</span><b>'+G.n+'</b><span>'+G.gain+' <i>Price: '+G.price+'</i>'+rollTxt+'</span>';
  }else if(k.startsWith('patron:')){
    const p=k.slice(7), P=PATRONS[p], n=patTier(p), offs=(run.offs||[]).filter(o=>OFFERINGS[o].pair?OFFERINGS[o].pair.includes(p):OFFERINGS[o].p===p).map(o=>OFFERINGS[o].n);
    tip.classList.remove('is-curse'); tip.classList.add('is-patron');
    tip.innerHTML='<span class="reltag">Patron · Attention '+attOf(p)+(n?' · '+P.tiers[n-1].n:'')+'</span><b>'+P.n+'</b><span>'
      +(n?P.tiers.slice(0,n).map(t=>t.d).join(' '):P.d)+(P.tiers[n]?' <i>At '+P.tiers[n].at+': '+P.tiers[n].n+'.</i>':'')+(offs.length?' '+(p==='mother'?'Her':'Its')+' gifts: '+offs.join(', ')+'.':'')+'</span>';
  }else{
    const R=RELICS[k];
    tip.classList.remove('is-patron'); tip.classList.toggle('is-curse',!!R.curse);
    tip.innerHTML=(R.curse?'<span class="reltag">Cursed relic</span>':'<span class="reltag">Relic</span>')+'<b>'+R.n+'</b><span>'+R.d+relicNote(k)+'</span>';
  }
  tip.hidden=false;
  const r=btn.getBoundingClientRect(), w=tip.offsetWidth, h=tip.offsetHeight;
  tip.style.left=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8)+'px';
  tip.style.top=(r.bottom+h+12<innerHeight?r.bottom+8:Math.max(8,r.top-h-8))+'px';
  clearTimeout(relTipT); relTipT=setTimeout(relicTipHide,6000);
}
function relicTipHide(){$('#relTip').hidden=true; relTipK=''; clearTimeout(relTipT);}
$('#relChips').addEventListener('click',ev=>{const b=ev.target.closest('[data-rel]'); if(b&&(RELICS[b.dataset.rel]||b.dataset.rel.startsWith('patron:')||b.dataset.rel.startsWith('gift:')))relicTip(b.dataset.rel,b);});
/* the card takes no taps; the next tap anywhere else puts it away (on click, rule 5) */
document.addEventListener('click',ev=>{if(!$('#relTip').hidden&&!ev.target.closest('[data-rel]'))relicTipHide();},true);

/* what the Grimoire says about each creature, beyond its numbers */
const LORE={
  tithetaker:'A Herald. A bloated leech of a thing in rotten church black, clutching a ledger, its swollen belly the sack it fills: it glows with what it has taken. While it walks in your light it takes 2 essence a second from you, into its sack. Kill it and the sack bursts: everything it took comes back, and half again. If it reaches the lamp, the sack goes with it. It drains 8 oil there, but it is no boss. No stun or hold keeps it for long.',
  bellfather:'A Herald. A hulking, hooded thing with the drowned church’s great bell on its back. Every 5 seconds it strikes it, and every ward within 2.2 tiles reels and does nothing for 2 seconds. It drains 8 oil at the lamp, but it is no boss. For the Bellringer its toll is a ring like her own: everything it touches is heard. No stun or hold keeps it for long.',
  lastkeeper:'A Herald. A dead lamp-tender who still walks its round, carrying the only lamp it will allow: every candle it passes goes out for a while, every Tuning Fork falls silent, and what they held up goes dark. It drains 8 oil if it reaches your lamp, but it is no boss. Kill it and it pays a relic. No stun or hold keeps it for long.',
  crawler:'The most common thing on the stair. Slow and soft, and never alone.',
  skitter:'Small and quick. They come in swarms and slip past slow wards.',
  gnasher:'Slow and hard to kill, and it drains 2 oil if it arrives. At a fork it never leaves the main way.',
  watcher:'It flies, so a Weir cannot stop it. Bound, it unveils what the dark hides.',
  shade:'Veiled: it cannot be seen or hit, even in lamplight, until a Candle, a Flare or a bound Watcher unveils it. At a fork it hunts your light.',
  wretch:'When it dies it bursts into two Skitterlings.',
  shrieker:'Its cry hastens everything near it by 30%. Kill it first.',
  elite:'An elite of the deep floors. Its hymn hastens everything near it, and it drains 6 oil if it arrives.',
  boss:'The boss of the fourth floor. It calls things up out of the dark. If it reaches the lamp, the run is over. Slain, its soul lingers: bind it and it fights for you on the last floor.',
  stalker:'Veiled and fast, and it drains 2 oil. At a fork it hunts your light.',
  pallbearer:'Your Harpoons (your kit’s own harpoon too) and Whaling Guns never strike the ordinary creatures inside its pale ring. They strike it if they can reach it; if not, something outside the ring, or they wait. A piercing bolt passes through the creatures it guards. Bosses, Heralds, Choirmasters and Behemoths are not guarded. Your other wards and your horrors strike as they always do. It is slow, and drains 2 oil.',
  veinwalker:'The first time it falls below half its life, it tears through to another road, as far from the lamp as it was. It takes the road with the least of your own light; if they tie, the next road round. If no road reaches that far yet, it waits. A violet ring shows both ends for a second first. Kill it from above half in one go, stun or pin it, or guard every road. It never tears with 4 tiles or less to go. It drains 2 oil.',
  behemoth:'Heavy: it cannot be stunned or pushed back, and nothing slows it by more than 15%. It drains 6 oil and breaks a Weir. Whaling Guns do double damage to it.',
  boss2:'The heart of the dark, on the last floor. It hastens what walks with it and calls more. If it reaches the lamp, the run is over.',
  gibberer:'Small, pale and round, covered in mouths. Sent by the Many-Mouthed for your wards. While it lives you carry 2 dread (6 at most), and any ward inside the pink ring at its feet waits a quarter longer between shots. Weak: kill it first. It leaves nothing when it dies.',
  gorger:'Big and purple, with a gaping mouth and a long tongue; not the red, round Gnasher. Sent by the Many-Mouthed for your horrors. Horrors hurt it 35% less, so use wards. Every few seconds it lashes its tongue at a horror within 2 tiles, dazing it for 2 seconds, and heals. Watched, it snuffs candles and silences forks the same way. It leaves nothing when it dies.',
  husk:'Tall, grey and hollow, with a column of black mouths. Sent once the Many-Mouthed has claimed you. Everything inside the grey ring at its feet (1.8 tiles) is veiled like a Shade, until a Candle, a Flare or a bound Watcher shows it. Not a boss, not a Herald. The Husk itself can be seen; kill it and the veil lifts.'
};
const BOOK={tab:'foes',from:''};
function openBook(from,tab){
  BOOK.from=from||''; if(tab)BOOK.tab=tab;
  relicTipHide();
  if(from!=='title'&&from!=='town')paused=true;
  $('#modal .box').scrollTop=0;
  showBook();
}
/* from the Lodge's Grimoire shelf (Saltmouth, step 9) the book closes back into the room, as from the title */
function closeBook(){if(BOOK.from==='pause')openPause(); else if(BOOK.from==='title'||BOOK.from==='town')closeModal(); else resumeGame();}
function bookEntry(icon,title,sub,text,cls){
  return '<div class="book-e'+(cls?' '+cls:'')+'">'+icon+'<div class="book-t"><b>'+title+'</b>'+(sub?'<span class="book-st">'+sub+'</span>':'')+'<span>'+text+'</span></div></div>';
}
function bookSeal(ch,curse){return '<span class="book-seal'+(curse?' is-curse':'')+'">'+ch+'</span>';}
function showBook(){
  const C=codex(), t=BOOK.tab, held=run?run.relics:[];
  if(run&&!devOn)held.forEach(k=>C.relics.add(k));
  const hasSeen=(kind,k)=>devOn||C[kind].has(k);
  const foes=Object.keys(FOES).filter(k=>!FOES[k].bound), relics=Object.keys(RELICS);
  const tabs=[['foes','Creatures'],['wards','Wards'],['rites','Rites'],['relics','Relics'],['kits','Kits'],['patrons','Patrons'],['trials','Trials'],['descents','Descents']];
  let list='', intro='';
  if(t==='foes'){
    const seen=foes.filter(k=>hasSeen('foes',k)).length;
    intro='Creatures met: <b>'+seen+' of '+foes.length+'</b>. The rest are still in the dark.';
    list=foes.map(k=>{const f=FOES[k];
      if(!hasSeen('foes',k))return bookEntry('<canvas width="72" height="72" data-icon="foe:'+k+':1"></canvas>','???','','Not yet met.','is-locked');
      const tags=[f.boss?'Boss':'',f.elite?'Elite':'',f.veiled?'Veiled':'',f.fly?'Flies':'',f.heavy?'Heavy':'',f.bind?'Can be bound':'',f.patron?'Sent by '+PATRONS[f.patron].n:''].filter(Boolean).join(' · ');
      const H=HORRORS[k];
      return bookEntry('<canvas width="72" height="72" data-icon="foe:'+k+':0"></canvas>',f.n,'Life '+f.hp+' · Speed '+f.spd+' · Oil '+(f.oil>=99?'all':f.oil)+(f.ess?' · Essence '+f.ess:'')+(tags?' · '+tags:''),
        (LORE[k]||'')+(H&&f.bind?' <i>Bound:</i> '+H.d:''));}).join('');
  }else if(t==='wards'){
    intro='Everything you can build. Each has three branches; it can take two, and only one reaches its capstone.';
    const br=(k,kk)=>(treeOf(k,kk||'')||[]).map(b=>b.n+' (capstone: '+b.t[b.t.length-1][1].split(':')[0]+')').join(' · ');
    list=bookEntry('<canvas width="72" height="72" data-icon="lamp:lamp:0"></canvas>','The Lamp','Tap it on the board to upgrade it','Everything climbs toward it. Each creature that arrives drains its oil. '+(TREES.lamp?'Branches: '+br('lamp')+'.':''))
      +Object.keys(WARDS).map(k=>{const W=WARDS[k], where=W.kit?KITS[W.kit].n+'’s own':GIFT_WARDS.includes(k)?(k==='chime'?'Found on the stair; the Bellringer starts with it':'Won as a gift'):W.fork?'On forked floors':'';
        /* a kit's own version follows the ward it replaces; it shares that ward's branches */
        const own=Object.keys(KIT_WARDS).filter(kk=>KIT_WARDS[kk][k]).map(kk=>{const V=wdef(k,kk);
          return bookEntry('<canvas width="72" height="72" data-icon="ward:'+k+':0:'+kk+'"></canvas>',V.n,KITS[kk].n+'’s own '+W.short.toLowerCase()+' · Costs '+V.cost,V.d+' <i>Branches:</i> '+br(k,kk)+'.');}).join('');
        return bookEntry('<canvas width="72" height="72" data-icon="ward:'+k+':0:'+(W.kit||'plain')+'"></canvas>',W.n,'Costs '+W.cost+(where?' · '+where:''),W.d+(TREES[k]?' <i>Branches:</i> '+br(k)+'.':''))+own;}).join('');
  }else if(t==='rites'){
    intro='Spells on a cooldown. Your kit decides which you start with.';
    list=Object.keys(RITES).map(k=>{const R=RITES[k];
      return bookEntry(bookSeal(R.n.replace(/^(The|A) /,'').charAt(0)),R.n,(R.oil?'Costs '+R.oil+' oil, no cooldown':k==='toll'?'No cooldown, a '+TOLL_SWING+'s swing · 1 Noise':R.cd?'Cooldown '+R.cd+'s'+(R.fork?' · Forked floors only':'')+(R.patron?' · A gift of '+PATRONS[R.patron].n:''):'Once per floor')+(R.kit?' · '+KITS[R.kit].n+' only':''),R.d);}).join('');
  }else if(t==='patrons'){
    /* the patrons, the thresholds of their Attention, and every offering you have been shown */
    const offs=Object.keys(OFFERINGS), seen=offs.filter(k=>hasSeen('offs',k)).length, mine=run&&run.offs||[];
    intro='Old things below the stair offer gifts in place of the landing’s gift, and sometimes between waves. Every gift raises that patron’s Attention, and Attention changes your floors. Two who have both noticed you may offer one gift together, a conjunction: the one whose Attention lags pays for it, and the other makes itself felt the next wave. Offerings seen: <b>'+seen+' of '+offs.length+'</b>.';
    list=Object.keys(PATRONS).map(p=>{const P=PATRONS[p];
      return bookEntry('<span class="book-seal is-patron">'+patIc(p)+'</span>',P.n,'Patron'+(run&&attOf(p)?' · Attention '+attOf(p)+' now':''),P.d+' '+P.tiers.map(T=>'<i>'+T.n+' (Attention '+T.at+'):</i> '+T.d).join(' '));}).join('')
      +offs.map(k=>{const O=OFFERINGS[k];
        if(!hasSeen('offs',k))return bookEntry(bookSeal('?'),'???','','Not yet offered.','is-locked');
        const now=mine.includes(k);
        return bookEntry('<span class="book-seal is-patron">'+(O.pair?patIc(O.pair[0])+patIc(O.pair[1]):patIc(O.p))+'</span>',O.n,(O.pair?'Conjunction of '+PATRONS[O.pair[0]].n+' and '+PATRONS[O.pair[1]].n.replace(/^The /,'the '):'Offering of '+PATRONS[O.p].n)+(O.kit?' · '+KITS[O.kit].n+' only':'')+(now?' · Taken this descent':''),O.d,now?'is-held':'');}).join('');
  }else if(t==='trials'){
    intro='On the way to floors two and three, one door carries a Trial: the floor behind it plays by a rule. Pass it and take a relic.';
    list=Object.keys(TRIALS).map(k=>{const T=TRIALS[k], now=!!(run&&F&&F.trial===k);
      return bookEntry(bookSeal(T.short.charAt(0)),T.n,'Trial'+(now?' · This floor':''),T.d,now?'is-held':'');}).join('');
  }else if(t==='descents'){
    intro='On the landings after floors two, three and four, one door may carry a descent, marked with a cupped flame: the way down, played. It pays and it costs, and failing it never ends the run. Once walked, it is not offered again until your next descent.';
    list=Object.keys(DESCENTS).map(k=>{const D=DESCENTS[k], done=!!(run&&(run.descents||[]).includes(k));
      return bookEntry('<canvas width="72" height="72" data-dicon="'+k+'"></canvas>',D.n,'Descent · '+D.verb+(done?' · Walked this descent':''),D.d+' <i>Pays:</i> '+D.pays+' <i>Costs:</i> '+D.costs+' <i>Fails:</i> '+D.fail,done?'is-held':'');}).join('');
  }else if(t==='kits'){
    /* every kit, what it builds and what it casts; a kit not yet earned stays dark, unless developer mode is on */
    const m=meta();
    intro='Five went down the stair the night Saltmouth drowned. Each descent, one of them carries the lamp, with wards and rites of their own.';
    const port=(k,lk)=>'<canvas class="book-port" width="'+PORT_W+'" height="'+PORT_H+'" data-port="'+k+':'+(lk?1:0)+'"></canvas>';
    list=Object.keys(KITS).map(k=>{const K=KITS[k], locked=kitLocked(k,m);
      if(locked)return bookEntry(port(k,1),K.n,'Not yet earned',kitHow(k)+'.','is-locked');
      const ws=K.wards.map(w=>wdef(w,k).n).join(', '), rs=K.rites.map(r=>RITES[r].n).join(', ');
      return bookEntry(port(k,0),(K.who||K.n)+' · '+K.n,'Builds: '+ws+' · Casts: '+rs+(k==='occultist'?' · '+hoodLine():''),'<i>'+((ROSTER[k]||{}).line||'')+'</i> '+K.d);}).join('');
    /* the souls freed from cages on the landings (Saltmouth), the Peddler among them (Expansion 4, step 6); one still caged is ??? */
    list+='<h4 class="book-h">Souls freed from cages</h4>'+Object.keys(TOWN_SOULS).map(k=>{const S=TOWN_SOULS[k];
      if(!devOn&&!townRescued(k))return bookEntry(bookSeal('?'),'???','','Still in a cage somewhere on the stair.','is-locked');
      return bookEntry(bookSeal(S.n.replace(/^The /,'').charAt(0)),S.n,'Saltmouth · '+S.place.charAt(0).toUpperCase()+S.place.slice(1),S.gives);}).join('');
  }else{
    const seen=relics.filter(k=>hasSeen('relics',k)).length;
    intro='Relics found: <b>'+seen+' of '+relics.length+'</b>.'+(held.length?' The ones you carry now are marked.':'');
    list=relics.map(k=>{const R=RELICS[k];
      if(!hasSeen('relics',k))return bookEntry(bookSeal('?'),'???','','Not yet found.','is-locked');
      const now=held.includes(k);
      return bookEntry(bookSeal(relicGlyph(k),R.curse),R.n,(R.curse?'Cursed':'Relic')+(now?' · Carried now':resting(k)?' · Not on the stair for now':'')+(R.needs?' · Needs '+R.needs.map(w=>wdef(w).n).join(' or '):'')+(R.notKit?' · Never offered to '+R.notKit.map(q=>KITS[q].n.replace(/^The /,'the ')).join(' or '):''),(R.lore?'<i>'+R.lore+'</i> ':'')+R.d,now?'is-held':'');}).join('');
    list+='<h4 class="book-h">Town gifts</h4>'+Object.keys(TOWN_GIFTS).map(gk=>{const G=TOWN_GIFTS[gk], now=!!(run&&!run.replay&&run.gift===gk); return bookEntry('<span class="book-seal is-gift">'+G.glyph+'</span>',G.n,'Town gift · '+G.from+(now?' · Carried now':''),G.gain+' <i>Price: '+G.price+'</i>',now?'is-held':'');}).join('');
  }
  const html='<div class="book-tabs">'+tabs.map(([k,n])=>'<button class="btn'+(k===t?' call':'')+'" data-book="'+k+'" aria-pressed="'+(k===t)+'">'+n+'</button>').join('')+'</div>'
    +'<p class="book-intro">'+intro+'</p><div class="book-list">'+list+'</div>';
  showModal({kind:'book',wide:true,title:'The Grimoire',body:'',html,actions:[{label:BOOK.from==='pause'?'Back':'Close',primary:true,fn:closeBook}]});
  $('#mChoices').querySelectorAll('canvas[data-icon]').forEach(cv=>{const p=cv.dataset.icon.split(':'); bookIcon(cv,p[0],p[1],p[2]==='1',p[3]);});
  $('#mChoices').querySelectorAll('canvas[data-port]').forEach(cv=>{const p=cv.dataset.port.split(':'); paintPortrait(cv,p[0],p[1]==='1');});
  $('#mChoices').querySelectorAll('canvas[data-dicon]').forEach(cv=>descIcon(cv,cv.dataset.dicon));
}
function bookIcon(cvs,kind,type,sil,kt){
  if(!sil){drawIcon(cvs,{kind,type,kit:kt}); return;}
  const c=cvs.getContext('2d'); c.setTransform(cvs.width,0,0,cvs.height,0,0);
  c.fillStyle='#0c0f11'; c.beginPath(); c.arc(.5,.5,.48,0,TAU); c.fill();
  foeShape(c,type,.5,.5,Math.min(.33,FOES[type].r*1.05),.4,true);
}
$('#mChoices').addEventListener('click',ev=>{const b=ev.target.closest('[data-book]'); if(!b)return; BOOK.tab=b.dataset.book; $('#modal .box').scrollTop=0; showBook();});
$('#bookBtn').onclick=()=>{if(F&&run&&!F.blocking&&canPause())openBook('hud');};
