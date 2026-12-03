/* the relics she will hold: any you have carried (the Grimoire's list), never a cursed one, and only from packs you have */
function pawnList(){const m=meta(), seen=codex().relics; return Object.keys(RELICS).filter(k=>pawnOK(k)&&(!RELICS[k].pack||m.unlocked.includes(RELICS[k].pack))&&(devOn||seen.has(k)));}
/* pawn a relic: '' when it is done, or why not. The tallow is paid now, and the pawn holds the one gift until the next descent */
function townPawn(k){
  const T=townData(); T.res=haulFix(T.res);
  if(!townRescued('toothmonger',T))return 'Her stall is empty.';
  if(!pawnOK(k))return 'She will not take that.';
  if(pawnOK(T.pawn)&&T.gift==='pawn')return 'She already holds '+RELICS[T.pawn].n+' for you.';
  if(T.res.tallow<PAWN_PRICE)return 'She wants '+PAWN_PRICE+' tallow. You have '+T.res.tallow+'.';
  T.res.tallow-=PAWN_PRICE; T.pawn=k; T.gift='pawn';
  townSave(); townHud(); townShowTip();
  return '';
}
function townPawnPick(){
  const T=townData(), ks=pawnList();
  const R0=haulFix(T.res), poor=R0.tallow<PAWN_PRICE, held=T.gift&&TOWN_GIFTS[T.gift]?TOWN_GIFTS[T.gift].n:null;
  showModal({title:'Pawn a relic',body:!ks.length?'She turns out her empty hands. You have carried no relic she would take.'
      :'Name a relic you have carried, and she keeps it off the stair on your next descent: no gift, merchant, reliquary or Herald will offer it. She takes '+PAWN_PRICE+' tallow now, and you cannot have it back until you have gone down. It is your one town gift'+(held?', in place of '+held:'')+'.'
      +(poor?' <b>You have '+R0.tallow+' tallow.</b>':''),
    choices:poor?[]:ks.map(k=>{const R=RELICS[k]; return {cls:'relic',tag:'Pawn · '+PAWN_PRICE+' tallow',title:R.n,sub:R.d,fn:()=>{
      const why=townPawn(k); if(why){townStallCard(why); return;} AUDIO.coin();
      townStallCard('She takes '+R.n+' into her sleeve, and 25 tallow with it. It will not be offered on your next descent.');}};}),
    actions:[{label:'Back',primary:true,fn:()=>townStallCard()}]});
  $('#modal .box').scrollTop=0; moreCue();
}
/* one slot, two once the Lodge stands (step 9). With every slot taken, setting another sends the one longest at work back to
   their station. null ends every chore */
function townSetChore(k){
  const T=townData(); k=k&&TOWN_CHORES[k]&&!kitLocked(k)?k:null;
  if(!k){T.chore=null; T.chore2=null;}
  else if(T.chore!==k&&T.chore2!==k){
    if(!lodgeBuilt(T)){T.chore=k; T.chore2=null;}
    else if(!T.chore)T.chore=k;
    else if(!T.chore2)T.chore2=k;
    else{T.chore=T.chore2; T.chore2=k;}
  }
  townSave(); townKeepers(); townShowTip();
}
/* one Keeper back from their work; whoever is left keeps the first slot */
function townEndChore(k){
  const T=townData();
  if(T.chore===k)T.chore=null; if(T.chore2===k)T.chore2=null;
  if(!T.chore&&T.chore2){T.chore=T.chore2; T.chore2=null;}
  townSave(); townKeepers(); townShowTip();
}
