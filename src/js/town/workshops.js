function buildingsFix(b){
  b=b&&typeof b==='object'?b:{};
  const o={};
  for(const k of TOWN_BUILDING_KEYS)o[k]=Math.max(0,Math.min(2,b[k]|0));
  return o;
}
function loadedBoneFace(seed){
  const s=(typeof seed==='number'?seed:(run&&run.seed)||1)>>>0;
  return 1+Math.min(5,Math.floor(roll(s,0,SALT.townGift)*6));
}
function wrapRiteCd(cd){
  const base=cd&&typeof cd==='object'?cd:{};
  return new Proxy(base,{
    set(o,k,v){
      if(typeof v==='number'&&v>0&&!(o[k]>0)&&run&&!run.replay&&run.gift==='tune'&&!(F&&F.trial)&&run.floor===0){
        run.tuneWait=run.tuneWait||{};
        if(!run.tuneWait[k]&&!(F.chg&&F.chg.k===k)){
          run.tuneWait[k]=true; v=+(v*1.25).toFixed(4);
        }
      }
      o[k]=v; return true;
    }
  });
}
function townSyncBuildings(){
  const B=(townData().buildings)||buildingsFix();
  let changed=false;
  for(const k of TOWN_BUILDING_KEYS){
    const W=TOWN_WORKSHOPS[k], h=W.house, t=Math.max(0,Math.min(2,B[k]|0)), ruin=t<1, lit=t>=2;
    if(h.ruin!==ruin||h.lit.some(x=>x!==lit)){
      h.ruin=ruin; h.lit=h.win.map(()=>lit); changed=true;
    }
  }
  /* step 7: the Drowned Oar is restored, with both windows lit, and the stall opens, once the one who kept it is home */
  const T=townData(), oar=TOWN_HOUSES[TOWN_SOULS.croupier.house], oo=townRescued('croupier',T), so=(townRescued('toothmonger',T)?1:0)+(townRescued('peddler',T)?2:0);
  if(oar.ruin===oo){oar.ruin=!oo; oar.lit=oar.win.map((w,i)=>oo||i===oar.win.length-1); changed=true;}
  /* and the Peddler's barrow (Expansion 4, step 6): one number for both, since this runs every frame */
  if(TOWN_STALL!==so){TOWN_STALL=so; changed=true;}
  /* step 8: which shrines are raised and whose candle burns, and what each pool holds */
  const sig=townDressSig(T); if(sig!==TOWN_SIG){TOWN_SIG=sig; changed=true;}
  /* step 9: the Lodge loses its roof hole once restored, and both its windows burn */
  const lh=TOWN_HOUSES[0], lo=lodgeBuilt(T), at=lo&&!!(T.lodge.rooms&&T.lodge.rooms.attic&&T.lodge.rooms.attic.built);
  if(lh.ruin===lo){lh.ruin=!lo; lh.lit=lh.win.map(()=>lo); changed=true;}
  /* art pass A3: and its round window, the Attic's, burns once the Attic is built (read, never made: this runs every frame) */
  if(!!lh.attic!==at){lh.attic=at; changed=true;}
  /* Expansion 4, step 7: the colourway each building that stands wears */
  for(const P of TOWN_PAINTABLE){const h=TOWN_HOUSES.find(q=>q.art===P.art), pk=townPaintOf(P.art,T)||undefined; if(h&&h.paint!==pk){h.paint=pk; changed=true;}}
  return changed;
}
let TOWN_STALL=null, TOWN_SIG='';
function townDressSig(T){
  const S=shrinesFix(T.shrines);
  return Object.keys(TOWN_SHRINES).map(k=>S[k]?(T.gift===TOWN_SHRINES[k].gift?2:1):0).join('')+'|'+poolsFix(T.pools).map(q=>q?(q.bottle?'b':q.k[0]+q.n):'-').join(',')+'|'+hearthLv(T)+'|'+MAP_N;
}
function townWorkshopAt(tx,ty){
  for(const k of TOWN_BUILDING_KEYS){
    const W=TOWN_WORKSHOPS[k];
    if((tx>=W.x&&tx<W.x+W.w&&ty>=W.y&&ty<W.y+W.h)||(tx===W.dx&&ty===W.dy))return W;
  }
  return null;
}
function townCostText(c){
  return HAUL_KEYS.filter(k=>c[k]>0).map(k=>c[k]+' '+(k==='curios'&&c[k]===1?'curio':k)).join(', ');
}
function townCanAfford(c,res){
  const R=haulFix(res||townData().res);
  return HAUL_KEYS.every(k=>!c[k]||R[k]>=c[k]);
}
function townUpgrade(id){
  const W=TOWN_WORKSHOPS[id]; if(!W)return false;
  const T=townData(); T.buildings=buildingsFix(T.buildings); T.res=haulFix(T.res);
  const tier=T.buildings[id]|0; if(tier>=2)return false;
  const cost=W.costs[tier]; if(!townCanAfford(cost,T.res))return false;
  for(const k of HAUL_KEYS)if(cost[k])T.res[k]-=cost[k];
  T.buildings[id]=tier+1;
  townSave();
  TOWN_ART=null; townArt();
  townHud(); townShowTip();
  return true;
}
function townSetGift(g){
  const T=townData(); T.buildings=buildingsFix(T.buildings);
  /* a pawned relic is paid for and holds the one gift until the next descent spends it (Criss, #127) */
  if(pawnOK(T.pawn)&&T.gift==='pawn'&&g!=='pawn')return false;
  if(!g){T.gift=null; townSave(); townShowTip(); townArt(); return true;}
  if(!townGiftOpen(g,T))return false;
  T.gift=g; townSave(); townShowTip(); townArt();
  return true;
}
function townWorkshop(id,note){
  const W=TOWN_WORKSHOPS[id]; if(!W)return;
  TWN.path=null; TWN.goal=null; TWN.ptr=null;
  const T=townData(); T.buildings=buildingsFix(T.buildings);
  const tier=T.buildings[id]|0, G=TOWN_GIFTS[W.gift], acts=[];
  let body='';
  if(tier===0){
    const c1=W.costs[0];
    body=W.ruinTxt+'<br><span class="statline">Restore for <b>'+townCostText(c1)+'</b> to unlock <b>'+G.n+'</b>: '+G.gain+' <i>Price on the stair: '+G.price+'</i></span>';
    acts.push({label:'Restore · '+townCostText(c1),primary:true,fn:()=>{
      if(!townUpgrade(id)){townWorkshop(id,'Not enough in the haul.'); return;}
      AUDIO.place&&AUDIO.place(); townWorkshop(id,'Restored.');
    }});
  }else{
    const on=T.gift===W.gift;
    body=W.builtTxt+'<br><span class="statline"><b>'+G.n+'</b> · '+G.gain+' <i>Price: '+G.price+'</i>'+(on?' <b>(Carried next descent)</b>':'')+'</span>';
    acts.push({label:on?'Leave '+G.n:'Carry '+G.n,primary:!on,fn:()=>{
      if(!townSetGift(on?null:W.gift)){townWorkshop(id,TOWN_PAWNED); return;} AUDIO.buy&&AUDIO.buy(); closeModal();
    }});
    if(W.extraGift){
      const EG=TOWN_GIFTS[W.extraGift], eon=T.gift===W.extraGift;
      body+='<br><span class="statline"><b>'+EG.n+'</b> · '+EG.gain+' <i>Price: '+EG.price+'</i>'+(eon?' <b>(Carried next descent)</b>':'')+'</span>';
      acts.push({label:eon?'Leave '+EG.n:'Carry '+EG.n,fn:()=>{
        if(!townSetGift(eon?null:W.extraGift)){townWorkshop(id,TOWN_PAWNED); return;} AUDIO.buy&&AUDIO.buy(); closeModal();
      }});
    }
    if(tier===1){
      const c2=W.costs[1];
      body+='<br><span class="statline">Light the windows for <b>'+townCostText(c2)+'</b>.</span>';
      acts.push({label:'Light windows · '+townCostText(c2),fn:()=>{
        if(!townUpgrade(id)){townWorkshop(id,'Not enough in the haul.'); return;}
        AUDIO.place&&AUDIO.place(); townWorkshop(id,'The windows are lit.');
      }});
    }
  }
  acts.push({label:'Leave',fn:closeModal});
  showModal({title:W.n+(tier===0?' (Ruin)':tier===1?' (Restored)':' (Lit)'),body,note:note||'',actions:acts});
  $('#mActions').classList.add('town-workshop-actions'); $('#modal .box').scrollTop=0; moreCue();
}

