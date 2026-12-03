/* ---- the Ledger's card: tap the lectern outside Build. Tabs: the feats (done with the date and what each paid; to come, as ???
   until something in its group is done, as the Grimoire keeps what you have not met), and the Keepers (floors cleared with each,
   which step 5's Marks will read), with the Bounties between them (step 2: those fulfilled, to claim; those posted, each to tear up
   once a visit; the places still shut, and how full the Grimoire must be to open each). Opened without a tab, it opens where
   something waits. Developer mode shows every feat and writes nothing ---- */
const LEDGER={tab:'feats'};
function ledgerCard(tab,said){
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  /* anything fulfilled in the town since is marked first, and any bounty the Grimoire has opened is posted */
  {const T0=townData(); let w=false; if(!T0.ledger.read){T0.ledger.read=true; w=true;}
    const due=ledgerMark(T0,ledgerDue(null)), nb=btyFill(T0); if(w||due.length||nb.length)townSave();}
  const T=townData(), D=ledgerDone(T), CL=ledgerClaimed(T), wait=ledgerWaiting(T), bw=btyWaiting(T);
  if(tab)LEDGER.tab=tab; else if(said==null&&!wait.length&&bw.length)LEDGER.tab='bounties'; else if(said==null&&wait.length)LEDGER.tab='feats';
  const t=LEDGER.tab;
  const nd=LEDGER_FEATS.filter(f=>D[f.id]!=null).length, O=ledgerOpen(T);
  const tabs=[['feats','Feats'+(wait.length?' ✦'+wait.length:'')],['bounties','Bounties'+(bw.length?' ✦'+bw.length:'')],['keepers','Keepers']];
  let intro='', list='';
  if(t==='bounties'){
    const live=btyLive(T), sp=lodgeSpines().n, open=btyGate(), next=BTY_GATES[open], why=btyTearWhy(T);
    intro=(open?'Small tasks, each done within one descent. One done is fulfilled when the haul comes up; claim it here, and another is drawn in its place.':'No bounty is posted yet. The first comes when the Grimoire holds '+BTY_GATES[0]+' things, creatures met and relics found. It holds '+sp+'.')
      +(open&&next?' The '+['','second','third'][open]+' posts when the Grimoire holds '+next+'; it holds '+sp+'.':'')
      +(said?' <b class="ledger-said">'+said+'</b>':'');
    if(bw.length)list+='<div class="book-h ledger-h ledger-wait">✦ Fulfilled, waiting to be claimed</div>'
      +(bw.length>1?'<div class="ledger-all"><button class="btn call ledger-claim" data-claim="bounties">Claim all ('+bw.length+')</button></div>':'')
      +'<div class="book-list">'+bw.map(b=>bookEntry(bookSeal('✦'),btyName(b),'Fulfilled '+(b.done||''),'<button class="btn call ledger-claim" data-claim="b'+b.id+'">Claim '+haulWords(btyPay(b))+'</button>','is-held ledger-ready')).join('')+'</div>';
    list+='<div class="book-h ledger-h">Posted</div><div class="book-list">'
      +live.map(b=>{const d=btyWhat(b); return bookEntry(bookSeal('◇'),btyName(b),'Within one descent',(d?d+' ':'')+'Pays '+haulWords(btyPay(b))+'.'
        +'<button class="btn ledger-tear" data-tear="'+b.id+'"'+(why?' disabled':'')+'>Tear it up · '+haulWords(BTY_TEAR)+'</button>','');}).join('')
      +BTY_GATES.slice(live.length).map((g,i)=>bookEntry(bookSeal('?'),'???','',live.length+i<open?'Nothing more can be drawn for now.':'Posts when the Grimoire holds '+g+'.','is-locked')).join('')+'</div>';
    if(live.length)list+='<p class="book-intro ledger-tearwhy">'+(why||'Once a visit you may tear one up and draw another.')+'</p>';
  }else if(t==='keepers'){
    const M=meta().mastery;
    intro='Floors cleared with each Keeper, on any descent but a replayed one.';
    list='<div class="book-list">'+Object.keys(KITS).map(k=>{const K=KITS[k], f=M[k]|0, shut=kitLocked(k);
      return bookEntry(bookSeal(shut?'?':String(f)),shut?'???':(K.who||K.n),shut?'':K.n,shut?'Not yet freed.':f+(f===1?' floor':' floors')+' cleared with them.',shut?'is-locked':'');}).join('')+'</div>';
  }else{
    intro='Feats fulfilled: <b>'+nd+' of '+LEDGER_FEATS.length+'</b>. Each pays once, when you claim it here. A few are open at a time; claim one and the next opens.'+(said?' <b class="ledger-said">'+said+'</b>':'');
    /* what waits to be claimed comes first, each with its own button, and one for all of them */
    if(wait.length)list+='<div class="book-h ledger-h ledger-wait">✦ Fulfilled, waiting to be claimed</div>'
      +(wait.length>1?'<div class="ledger-all"><button class="btn call ledger-claim" data-claim="all">Claim all ('+wait.length+')</button></div>':'')
      +'<div class="book-list">'+wait.map(f=>bookEntry(bookSeal('✦'),f.n,'Fulfilled '+(D[f.id]||''),'<button class="btn call ledger-claim" data-claim="'+f.id+'">Claim '+featPay(f)+'</button>','is-held ledger-ready')).join('')+'</div>';
    for(const g in LEDGER_GROUPS){
      const fs=LEDGER_FEATS.filter(f=>f.g===g), seen=devOn||fs.some(f=>D[f.id]!=null);
      list+='<div class="book-h ledger-h">'+LEDGER_GROUPS[g]+'</div><div class="book-list">'+fs.map(f=>{
        if(CL[f.id]!=null)return bookEntry(bookSeal('✦'),f.n,'Claimed'+(CL[f.id]?' '+CL[f.id]:''),'Paid '+featPay(f)+'.','is-held');
        if(D[f.id]!=null)return bookEntry(bookSeal('✦'),f.n,'Fulfilled','Claim '+featPay(f)+' above.','is-held ledger-ready');
        /* open: named, the goal; shut: ??? until something beside it is done, then named, with how it opens */
        if(O.has(f.id))return bookEntry(bookSeal('◇'),f.n,'Open','Pays '+featPay(f)+'.','');
        if(!seen)return bookEntry(bookSeal('?'),'???','','Opens when you claim one above.','is-locked');
        return bookEntry(bookSeal('·'),f.n,'Not yet open','Opens when you claim one above. Pays '+featPay(f)+'.','is-locked');}).join('')+'</div>';
    }
  }
  const html='<div class="book-tabs">'+tabs.map(([k,nm])=>'<button class="btn'+(k===t?' call':'')+'" data-ledger="'+k+'" aria-pressed="'+(k===t)+'">'+nm+'</button>').join('')+'</div>'
    +'<p class="book-intro">'+intro+'</p>'+list;
  const top=$('#modal .box').scrollTop, again=!$('#modal').hidden&&$('#mTitle').textContent==='The Keeper’s Ledger';
  showModal({kind:'ledger',wide:true,title:'The Keeper’s Ledger',body:'',html,actions:[{label:'Close',primary:true,fn:closeModal}]});
  townCardTop(); if(again&&!tab)$('#modal .box').scrollTop=top;
  TWN.ledgerSaid=true; TWN.tipFor=!tipFresh('ledger')&&btyList(T).length?'bounty':'ledger'; townShowTip();
}
$('#mChoices').addEventListener('click',ev=>{
  const c=ev.target.closest('[data-claim]');
  if(c){const got=ledgerClaim(c.dataset.claim==='all'?'feats':c.dataset.claim), sum={};
    for(const f of got)for(const k in f.pay)sum[k]=(sum[k]|0)+f.pay[k];
    const tk=got.filter(f=>f.trophy).map(f=>LODGE_ITEMS[f.trophy].n);
    ledgerCard(null,got.length?'You take '+haulWords(sum)+' from the Ledger.'+(tk.length?' '+tk.join(' and ')+' '+(tk.length>1?'are':'is')+' yours: find '+(tk.length>1?'them':'it')+' among the trophies in Build.':''):''); return;}
  const tr=ev.target.closest('[data-tear]');
  if(tr){const nb=btyTear(+tr.dataset.tear); ledgerCard(null,nb===false?btyTearWhy():nb===true?'Torn up. Nothing else can be drawn for now.':'Torn up. The Ledger posts another: '+btyName(nb)+'.'); return;}
  const b=ev.target.closest('[data-ledger]'); if(!b)return; ledgerCard(b.dataset.ledger);});
/* the motes in the Ledger's glow: one gold mote for each feat claimed, ten at most, hung over the open book. Each is a small cross
   of light with a bright heart, big enough to count on a folded phone (Criss: the first ones were barely noticeable). Made once a
   count (two frames that twinkle in turn), drawn in the glow layer; never per frame */
const LEDGER_MOTE_W=34, LEDGER_MOTE_H=20, LEDGER_MOTES=new Map();
function ledgerMotes(n){
  n=Math.min(10,n|0); if(!n)return null;
  let fr=LEDGER_MOTES.get(n); if(fr)return fr;
  fr=[0,1].map(k=>{const [cv,c]=tCanvas(LEDGER_MOTE_W,LEDGER_MOTE_H);
    for(let i=0;i<n;i++){const an=i/n*6.283+thash(i,7,166)*.5, rr=.62+thash(i,8,167)*.38, x=Math.round(LEDGER_MOTE_W/2+Math.cos(an)*rr*(LEDGER_MOTE_W/2-3)), y=Math.round(LEDGER_MOTE_H/2+Math.sin(an)*rr*(LEDGER_MOTE_H/2-3)), on=(i+k)&1;
      tp(c,x-1,y,'rgba(245,194,107,'+(on?.75:.45)+')',3,1); tp(c,x,y-1,'rgba(245,194,107,'+(on?.75:.45)+')',1,3);
      tp(c,x,y,on?'rgba(255,240,194,1)':'rgba(255,240,194,.8)');}
    return cv;});
  fr=[fr[0],fr[0],fr[0],fr[0],fr[1],fr[1],fr[1],fr[1]];
  LEDGER_MOTES.set(n,fr); return fr;
}
/* while a feat waits to be claimed, the lectern calls you over: a gold glow that swells and fades round it, sparks rising off the
   page, and a star over it that pulses. Sixteen frames, made once; frame 0 (Lite, Reduce Motion) is the glow and the star, still */
const LEDGER_CALL_W=40, LEDGER_CALL_H=50;
let LEDGER_CALL=null;
function ledgerCall(){
  if(LEDGER_CALL)return LEDGER_CALL;
  const N=16, W=LEDGER_CALL_W, H=LEDGER_CALL_H, cx=W/2, cy=H-20;
  LEDGER_CALL=[];
  for(let k=0;k<N;k++){const [cv,c]=tCanvas(W,H), pulse=.5-.5*Math.cos(k/N*6.283);
    /* the glow: an oval round the desk, stepped and dithered like every pool of light */
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=Math.hypot((x-cx)/(W/2-1),(y-cy)/17); if(d>=1)continue;
      const a=(d<.5?.26:d<.8?.15:(x+y)&1?.08:0)*(.55+.45*pulse); if(a>0)tp(c,x,y,'rgba(245,194,107,'+a.toFixed(3)+')');}
    /* sparks rising from the page, each on its own phase */
    for(let i=0;i<5;i++){const ph=(k/N+i/5)%1, sx=Math.round(cx-9+i*4.5+Math.sin((ph+i)*6.283)*1.5), sy=Math.round(cy-6-ph*26);
      tp(c,sx,sy,'rgba(255,240,194,'+(1-ph).toFixed(2)+')'); if(ph<.5)tp(c,sx,sy+1,'rgba(245,194,107,'+(.6-ph).toFixed(2)+')');}
    /* the star over it */
    const sy=4+Math.round(pulse), r=pulse>.5?3:2;
    tp(c,cx-r,sy,'rgba(245,194,107,.9)',r*2+1,1); tp(c,cx,sy-r,'rgba(245,194,107,.9)',1,r*2+1); tp(c,cx,sy,'#fff0c2');
    LEDGER_CALL.push(cv);}
  return LEDGER_CALL;
}
