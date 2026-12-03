/* ---- the Knucklebones, by Cult of the Lamb's rules ----
   You and the hooded thing each have three columns of three. On your turn you roll one bone and set it in one of
   your columns with room. A column scores the sum of its bones, but matching bones multiply: two 4s score 4×2×2,
   three score 4×3×3. Setting a bone knocks every bone of the same number out of the facing column across the table.
   When either side fills all nine places the game ends, and the higher total wins.
   You stake essence the stair would burn. A win pays double, safe from the toll (it joins your salvage); a win by
   BONES_RELIC or more also gives up a relic. A draw hands your stake back. It keeps the stake if it wins. */
const BONES_RELIC=20;
function bonesCol(col){let s=0; for(const v of col){let n=0; for(const w of col)if(w===v)n++; s+=v*n;} return s;}
function bonesTotal(b){return bonesCol(b[0])+bonesCol(b[1])+bonesCol(b[2]);}
function bonesFull(b){return b[0].length>=3&&b[1].length>=3&&b[2].length>=3;}
function bonesRoll(){return 1+Math.floor(Math.random()*6);}
function bonesCopy(r){return {you:r.you.map(c=>c.slice()),them:r.them.map(c=>c.slice())};}
/* it plays greedily: what the bone adds to its column, plus what it knocks off yours (scores move in steps of at least 0.1, so the
   tie-break below never overturns a better move). On the shallow floors it sometimes doesn't look */
function bonesAI(r,v,floor){
  if(floor==null)floor=run.floor;
  const open=[0,1,2].filter(c=>r.them[c].length<3);
  if(Math.random()<Math.max(0,.45-floor*.12))return open[Math.floor(Math.random()*open.length)];
  let best=open[0], bs=-1e9;
  for(const c of open){
    const gain=bonesCol(r.them[c].concat(v))-bonesCol(r.them[c]), hurt=bonesCol(r.you[c])-bonesCol(r.you[c].filter(w=>w!==v));
    const sc=gain+hurt*1.1+Math.random()*.01; if(sc>bs){bs=sc; best=c;}
  }
  return best;
}
/* each move is decided at once (and saved); the table then plays it out. BONES_ANIM is visual only, never saved */
let BONES_ANIM=null, bonesRaf=0;
function bonesAnim(o){
  if(reduceMotion){if(o.after)o.after(); return;}
  o.t0=performance.now(); o.shown=false; BONES_ANIM=o;
}
function bonesBusy(){return !!(BONES_ANIM&&!BONES_ANIM.shown);}
/* the table being played: the practice table from the title (developer mode), or the room on the landing */
let bonesPrac=null;
function bonesCur(){return bonesPrac||(F&&F.draft);}
function bonesShow(d){if(d.practice)showModal(bonesPracModal(d)); else showLanding();}
function bonesStart(d){
  const r=d.room; if(r.started)return;
  if(!d.practice)run.ess-=r.stake;
  r.started=true; r.die=bonesRoll(); AUDIO.coin();
  bonesAnim({kind:'start',seg:{yourThrow:[0,.6]},dur:.6,mv:{next:r.die}});
  bonesShow(d);
}
function bonesMove(d,col){
  const r=d.room;
  if(r.done||!r.die||r.you[col].length>=3||bonesBusy())return;
  const s0=bonesCopy(r), v=r.die, seg={}; let t=0;
  const add=(k,dur)=>{seg[k]=[t,t+dur]; t+=dur;};
  const mv={you:{col,v,row:r.you[col].length,knock:r.them[col].filter(w=>w===v).length}};
  r.you[col].push(v); r.them[col]=r.them[col].filter(w=>w!==v); r.die=0;
  add('yourPlace',.32); if(mv.you.knock)add('knockThem',.34);
  const s1=bonesCopy(r);
  if(!bonesFull(r.you)){
    const tv=bonesRoll(), tc=bonesAI(r,tv,d.practice?d.level:run.floor);
    mv.them={col:tc,v:tv,row:r.them[tc].length,knock:r.you[tc].filter(w=>w===tv).length};
    r.them[tc].push(tv); r.you[tc]=r.you[tc].filter(w=>w!==tv);
    add('theirThrow',.62); add('theirPlace',.28); if(mv.them.knock)add('knockYou',.34);
  }
  if(bonesFull(r.you)||bonesFull(r.them)){bonesEnd(d); add('end',.8);}
  else{r.die=bonesRoll(); mv.next=r.die; add('yourThrow',.55);}
  if(mv.you.knock)AUDIO.coin(); else AUDIO.place();
  const after=r.relic&&!d.practice?()=>{if(F&&F.draft===d){startPick(d,1,'What it was keeping','Choose a relic.'); showLanding();}}:null;
  bonesAnim({kind:'turn',seg,dur:t,s0,s1,mv,after});
  bonesShow(d);
}
function bonesEnd(d){
  const r=d.room, a=bonesTotal(r.you), b=bonesTotal(r.them);
  r.score=[a,b];
  /* the Croupier's table in Saltmouth (step 7): the stake went in from the town; a win pays it back twice over, a draw once */
  if(d.town){const m=d.town, pay=a>b?r.stake*2:a===b?r.stake:0; r.done=a>b?'win':a<b?'lose':'draw'; if(pay)bonesTownPay(m,pay);
    r.res='<b>'+a+'</b> to <b>'+b+'</b>. '+(a>b?'The Croupier counts '+pay+' '+m+' back across the table, and touches the brim of his shade.':a<b?'The Croupier sweeps your '+r.stake+' '+m+' under the bar.':'A draw. He slides your '+r.stake+' '+m+' back to you.');
    if(a<b)AUDIO.slip(); return;}
  if(d.practice){r.done=a>b?'win':a<b?'lose':'draw'; r.res='<b>'+a+'</b> to <b>'+b+'</b>. '+(a>b?'It sets the bones down and waits for another game.':a<b?'It gathers the bones without a word.':'A draw. It rolls the bones in its palm, and waits.'); if(a<b)AUDIO.slip(); return;}
  if(a>b){
    const pay=r.stake*2; run.ess+=pay; d.salvage=(d.salvage||0)+pay; r.done='win'; r.relic=a-b>=BONES_RELIC;
    r.res='<b>'+a+'</b> to <b>'+b+'</b>. It pushes '+pay+' essence across the stone'+(r.relic?', and then, slowly, something it was keeping for itself.':'.')+' The stair cannot burn what was won here.';
  }else if(a<b){
    r.done='lose'; r.res='<b>'+a+'</b> to <b>'+b+'</b>. It sweeps your '+r.stake+' essence into its sleeve.'; AUDIO.slip();
  }else{
    run.ess+=r.stake; r.done='draw'; r.res='<b>'+a+'</b> to <b>'+b+'</b>. A draw. It slides your '+r.stake+' essence back across the stone.';
  }
}
/* a tap on the table: during a move it hurries the move along; on your turn it sets the bone in the column you tapped */
function bonesTap(ev){
  const d=bonesCur(), r=d&&d.room; if(!r||r.type!=='bones')return;
  if(bonesBusy()){BONES_ANIM.t0=performance.now()-BONES_ANIM.dur*1000; return;}
  if(r.done||!r.die)return;
  /* on the pixel table the columns stand a little further apart: a tap is judged by where they are drawn */
  const cv=ev.target, b=cv.getBoundingClientRect(), L=btLayout(b.width,b.height), q=dscPix('bones')?bonesPxAt(b.width,b.height):null,
    X=q?((ev.clientX-b.left-q.ox)/q.k-DSC_PX.bones.cx)/DSC_PX.bones.col*.26:(ev.clientX-b.left-L.cx)/L.S;
  bonesPick(d,X<-.13?0:X>.13?2:1);
}
function bonesModal(d,take,pause){
  const r=d.room;
  /* a save from the push-your-luck version: pay out any pot still on the step, and set the table up fresh */
  if(!r.you){if(r.pot&&!r.done){run.ess+=r.pot; d.salvage=(d.salvage||0)+r.pot;} Object.assign(r,{you:[[],[],[]],them:[[],[],[]],die:0,started:!!r.done,done:r.done==='cash'?'win':r.done==='bust'?'lose':null,res:r.res||''}); delete r.pot; delete r.wins; delete r.last;}
  const busy=bonesBusy();
  if(!bonesRaf)bonesRaf=requestAnimationFrame(bonesFrame);
  const table=BONES_TABLE;
  if(r.done&&!busy)return {kind:'draft',wide:true,title:r.done==='win'?'You beat it':r.done==='lose'?'It beats you':'A draw',bad:r.done==='lose',body:table+r.res,note:tollNote(d),actions:[take,pause]};
  if(!r.started){
    const can=r.stake>=20;
    return {kind:'draft',wide:true,title:'The Knucklebones',
      body:table+'A hooded thing sits at a stone table with three columns carved on each side. '+BONES_HOW+(can?'':' It looks at your purse, and looks away. You have nothing it wants.'),
      note:tollNote(d),
      choices:can?[{cls:'curse',ic:'bonebag',tag:'Stake '+r.stake+' essence',title:'Sit down and play',sub:'Win and it pays '+(r.stake*2)+', safe from the toll, and a relic if you win by '+BONES_RELIC+' or more. A draw hands it back. Lose and it keeps it.',fn:step('room',bonesStart)}]:[],
      actions:[{label:'Walk past',primary:true,fn:step('room',()=>descend())},pause],bones:true};
  }
  const die=busy?0:r.die;
  return {kind:'draft',wide:true,title:'The Knucklebones',body:table+bonesTurnText(busy,die),
    note:'You <b>'+bonesTotal(r.you)+'</b> · It <b>'+bonesTotal(r.them)+'</b>. Win and it pays <b>'+(r.stake*2)+'</b>.',
    html:bonesCols(r,die),actions:[pause]};
}
const BONES_TABLE='<canvas class="bones-cv" id="bonesCv" aria-label="The bones table: your three columns are nearest you, its three are across the table"></canvas>';
const BONES_HOW='Take turns rolling one bone and setting it in one of your columns. Matching bones in a column multiply. Set a bone and every bone of that number in its column across the table is knocked off. When either side fills all nine, the higher total wins.';
function bonesTurnText(busy,die){return busy?'<span class="bones-wait">'+(BONES_ANIM.kind==='start'?'You throw the first bone…':'It takes its turn…')+'</span>':'<i class="ui-ic ui-ic-die'+die+' bones-die" aria-hidden="true"></i>You rolled a <b>'+die+'</b>. Tap a column to set it.';}
function bonesCols(r,die){
  return '<div class="bones-cols">'+[0,1,2].map(c=>{
    const full=r.you[c].length>=3, k=die?r.them[c].filter(w=>w===die).length:0, off=!die||full;
    return '<button class="choice'+(k&&!off?' curse':'')+'" data-bcol="'+c+'"'+(off?' disabled':'')+'><span class="tg">Column '+(c+1)+'</span><b>'+(full?'Full':bonesCol(r.you[c])+(die?' → '+bonesCol(r.you[c].concat(die)):''))+'</b><span>'+(k&&!off?'Knocks off '+k:full?'No room':'&nbsp;')+'</span></button>';
  }).join('')+'</div>';
}
/* the practice table: opened from the title in developer mode. Nothing is staked or saved, and no run is touched */
const BONES_LEVELS=[[0,'Gentle','It sometimes does not look.'],[2,'Cunning','It rarely misses a good move.'],[4,'Merciless','It plays its best every time.']];
function bonesPractice(level){
  BONES_ANIM=null;
  bonesPrac={practice:true,level:level==null?2:level,room:{type:'bones',stake:0,you:[[],[],[]],them:[[],[],[]],die:0,started:false,done:null,res:''}};
  showModal(bonesPracModal(bonesPrac));
}
function bonesPracEnd(){bonesPrac=null; BONES_ANIM=null; closeModal();}
function bonesPracModal(d){
  const r=d.room, busy=bonesBusy(), back={label:'Back to the title',fn:bonesPracEnd};
  if(!bonesRaf)bonesRaf=requestAnimationFrame(bonesFrame);
  /* the Croupier's table (step 7): the same table, played for town materials; leaving goes back to the Oar */
  if(d.town){const m=d.town, leave={label:'Leave the table',fn:()=>{bonesPracEnd(); townOar();}};
    if(r.done&&!busy)return {kind:'bones',wide:true,title:r.done==='win'?'You beat him':r.done==='lose'?'He beats you':'A draw',bad:r.done==='lose',body:BONES_TABLE+r.res,
      note:'The haul holds '+haulFix(townData().res)[m]+' '+m+'.',
      actions:[{label:'Again · '+r.stake+' '+m,primary:true,fn:()=>{if(haulFix(townData().res)[m]<BONES_WAGER){bonesPracEnd(); townOar('Not enough '+m+' for another game.'); return;} bonesTown(m);}},leave]};
    const die=busy?0:r.die;
    return {kind:'bones',wide:true,title:'The Drowned Oar',body:BONES_TABLE+bonesTurnText(busy,die),note:'You <b>'+bonesTotal(r.you)+'</b> · He <b>'+bonesTotal(r.them)+'</b>. '+r.stake+' '+m+' on the table: get up now and he keeps it.',
      html:bonesCols(r,die),actions:[leave]};}
  if(r.done&&!busy)return {kind:'bones',wide:true,title:r.done==='win'?'You beat it':r.done==='lose'?'It beats you':'A draw',bad:r.done==='lose',body:BONES_TABLE+r.res,
    actions:[{label:'Play again',primary:true,fn:()=>bonesPractice(d.level)},back]};
  if(!r.started)return {kind:'bones',wide:true,title:'The Knucklebones',body:BONES_TABLE+'A practice table. Nothing is staked, and nothing is won. '+BONES_HOW,
    choices:BONES_LEVELS.map(([lv,t,sub])=>({cls:lv===d.level?'relic':'',tag:'Its play',title:t,sub,fn:()=>{d.level=lv; bonesStart(d);}})),
    actions:[back]};
  const die=busy?0:r.die;
  return {kind:'bones',wide:true,title:'The Knucklebones',body:BONES_TABLE+bonesTurnText(busy,die),note:'You <b>'+bonesTotal(r.you)+'</b> · It <b>'+bonesTotal(r.them)+'</b>.',
    html:bonesCols(r,die),actions:[back]};
}
/* a column chosen, by its button or by a tap on the table. On the landing it goes through step(), so a double tap counts once */
function bonesPick(d,col){if(d.practice)bonesMove(d,col); else step('room',dd=>bonesMove(dd,col))();}
$('#mChoices').addEventListener('click',ev=>{const b=ev.target.closest('[data-bcol]'); if(!b||b.disabled)return; const d=bonesCur(); if(d&&d.room&&d.room.type==='bones')bonesPick(d,+b.dataset.bcol);});
$('#mBody').addEventListener('click',ev=>{if(ev.target&&ev.target.id==='bonesCv')bonesTap(ev);});
