function makeStock(){
  const st=[], m=meta();
  const nr=3+(m.unlocked.includes('merchant_plus')?1:0);
  unpawn(shuffle(relicPool(false))).slice(0,nr).forEach((k,i)=>st.push({kind:'relic',key:k,cost:price(120+i*25+run.floor*12)}));
  shuffle(Object.keys(WARDS).filter(learnable)).slice(0,2).forEach(w=>st.push({kind:'ward',key:w,cost:price(90+run.floor*12)}));
  st.push({kind:'bind',key:pick(bindable()),cost:price(80)});
  st.push({kind:'oil',key:'oil',cost:price(60)});
  if(run.relics.some(k=>RELICS[k].curse))st.push({kind:'cleanse',key:'cleanse',cost:price(110)});
  return st;
}
function chooseDoor(d,i){
  const door=d.doors[i];
  run.next={omen:door.omen,elite:door.room==='deep',trial:door.trial||null,descent:DESCENTS[door.descent]?door.descent:null,horror:door.horror||null};
  if(d.doors.some(x=>x.descent))tipSeen('descentdoor');
  if(d.doors.some(x=>x.room==='cage'))tipSeen('cagedoor');
  if(door.room==='deep'){descend(); return;}
  d.step='room'; d.room=door.room==='cage'?{type:'cage',who:door.who,res:null}:makeRoom(door.room); showLanding();
}
/* ---- the cage (Expansion 3, step 7): someone from Saltmouth, caged on a landing ----
   One door on a landing after floors 2, 3 or 4 may hold a cage instead of its room, at most once a run. Three draws on
   SALT.cage, always made in the same order, so the seed alone says whether and where; who is in it comes from those not yet
   freed (ll-town.rescued, and anyone freed earlier this run). Never a Trial door, a descent door or the Deep Stair. Paying the
   lock frees them into run.rescued; the haul's one credit (haulCredit) takes them up to the town, even from a death */
function cagePool(){const T=townData(), have=(Array.isArray(T.rescued)?T.rescued:[]).concat(run&&run.rescued||[]); return Object.keys(TOWN_SOULS).filter(k=>!have.includes(k));}
function cageDoor(doors){
  const r=RNG(), rd=RNG(), rk=RNG();
  if(!CAGE_LANDINGS.includes(run.floor)||run.cage!=null||r>=CAGE_CHANCE)return;
  const pool=cagePool(), open=doors.filter(x=>!x.trial&&!x.descent&&x.room!=='deep');
  if(!pool.length||!open.length)return;
  const door=open[Math.floor(rd*open.length)];
  door.room='cage'; door.who=pool[Math.floor(rk*pool.length)]; run.cage=run.floor;
}
function cageModal(d,take,pause){
  const r=d.room, S=TOWN_SOULS[r.who]||TOWN_SOULS.croupier;
  if(r.res!=null)return {kind:'draft',wide:true,title:S.n,body:r.res,note:tollNote(d),actions:[take,pause]};
  const can=run.ess>=CAGE_PRICE;
  return {kind:'draft',wide:true,title:ROOMS.cage.n,body:S.cage+(can?'':' The lock wants '+CAGE_PRICE+' essence. You have '+run.ess+'.'),note:tollNote(d),
    choices:can?[{cls:'relic',ic:'cage',tag:'Open the lock · '+CAGE_PRICE+' essence',title:'Free '+S.who,sub:S.gives,fn:step('room',cageFree)}]:[],
    actions:[{label:'Walk past',primary:true,fn:step('room',()=>descend())},pause]};
}
function cageFree(d){
  const r=d.room, S=TOWN_SOULS[r.who];
  if(!S||r.res!=null||run.ess<CAGE_PRICE)return;
  run.ess-=CAGE_PRICE; run.rescued=(Array.isArray(run.rescued)?run.rescued:[]).concat(r.who);
  r.res=S.freed; AUDIO.coin(); showLanding();
}
/* "The Croupier climbs the chain to Saltmouth.": for the death and morning screens, before the haul is credited */
function soulLine(t){
  const k=t&&Array.isArray(t.rescued)?t.rescued.filter(x=>TOWN_SOULS[x]):[]; if(!k.length)return '';
  const n=k.map(x=>TOWN_SOULS[x].who); const w=n.join(' and ');
  return '<br><span class="statline haul-line">'+w.charAt(0).toUpperCase()+w.slice(1)+' '+(n.length>1?'climb':'climbs')+' the chain to Saltmouth.</span>';
}
