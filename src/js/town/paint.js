/* ---- paint and trim (Expansion 4, step 7) ---- */
function townPaintList(T){T=T||townData(); return TOWN_PAINTABLE.filter(B=>B.up(T));}
function townPaintLine(){const n=townPaintList().length; return n?'Paint: tap a building, or its chip, for its next colourway · '+townCostText(PAINT_COST)+' while it is worn.':'Nothing stands yet to paint. Restore a workshop, the Oar or the Lodge.';}
/* the building under an art pixel, as it is drawn (its picture stands on its footprint's foot), or null */
function townPaintAt(wx,wy){
  for(const B of townPaintList()){const h=TOWN_HOUSES.find(q=>q.art===B.art); if(!h)continue;
    const H=townHouse(h), x=h.x*16+((h.w*16-H.cv.width)>>1), base=(h.y+h.h)*16;
    if(wx>=x&&wx<x+H.cv.width&&wy>=base-H.cv.height&&wy<base)return B;}
  return null;
}
/* a building's colourway: its price is paid while it is worn and paid back when it goes back to its own colours; going from one
   colourway to another costs nothing. '' when done, or why not */
function townPaintSet(art,key){
  const T=townData(), cur=(T.paint||{})[art]||null, was=cur?PAINT_COST:{}, will=key?PAINT_COST:{}; T.res=haulFix(T.res);
  const need={}; for(const k of HAUL_KEYS){const n=(will[k]|0)-(was[k]|0); if(n>0)need[k]=n;}
  const short=townShort(need,T.res); if(short)return 'You need '+short+'.';
  for(const k of HAUL_KEYS)T.res[k]+=(was[k]|0)-(will[k]|0);
  T.paint=paintFix(T.paint); if(key)T.paint[art]=key; else delete T.paint[art];
  townSave(); townHud(); townArt();
  return '';
}
function townPaintCycle(art){
  const B=TOWN_PAINTABLE.find(q=>q.art===art), T=townData(); if(!B||!B.up(T))return false;
  const ways=[null].concat(PAINT_KEYS), cur=townPaintOf(art,T), nx=ways[(ways.indexOf(cur)+1)%ways.length], why=townPaintSet(art,nx);
  if(why){townSay(why); return false;}
  bldDid({a:'paint',art,from:cur}); townTrayUI(); AUDIO.place&&AUDIO.place();
  townSay(B.n+(nx?' is '+TOWN_PAINTS[nx].n.toLowerCase()+' · '+townCostText(PAINT_COST):' is in its own colours again.'));
  return true;
}
/* a chip's picture: a small house in the two colours the building wears (its roof, its walls), painted once for each */
const PAINT_ICON={};
function townPaintIcon(art,key){
  const k=art+'|'+(key||''); if(PAINT_ICON[k])return PAINT_ICON[k];
  const h=TOWN_HOUSES.find(q=>q.art===art), H=townHouse(Object.assign({},h,{ruin:false,paint:key||undefined})), cv=H.cv;
  const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data, top={}, low={};
  for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){const i=(y*cv.width+x)*4; if(d[i+3]<128||d[i]+d[i+1]+d[i+2]<70)continue;
    const c=d[i]+','+d[i+1]+','+d[i+2], T=y<cv.height*.45?top:low; T[c]=(T[c]|0)+1;}
  const big=T=>Object.keys(T).sort((a,b)=>T[b]-T[a])[0]||'60,60,70', [ic,c]=tCanvas(16,20);
  c.fillStyle='rgb('+big(low)+')'; c.fillRect(2,10,12,9);
  c.fillStyle='rgb('+big(top)+')'; for(let r=0;r<9;r++)c.fillRect(8-(r+2),2+r,(r+2)*2,1);
  c.fillStyle=PX['0']; c.fillRect(7,14,3,5);
  return (PAINT_ICON[k]=ic.toDataURL());
}
/* which tip build mode shows: the tray, then (once something stands to lift) lifting and storing, then Grid or Free. One card a
   time you open Build, so the three never queue up in front of the thumb; the one showing stays until it is read */
const BLD_TIPS=['townbuild','townlift','townfree'];
const BLD_PIECE_TIPS=['lodgemount','lodgesmall','lodgedye','townvillage','townpaint'];
function bldTip(){
  const c=TWN.card; if(c&&(BLD_TIPS.includes(c)||BLD_PIECE_TIPS.includes(c))&&tipFresh(c))return c;
  if(TWN.tipFor&&BLD_PIECE_TIPS.includes(TWN.tipFor)&&tipFresh(TWN.tipFor))return TWN.tipFor;
  if(TWN.bldTip)return null;
  const k=tipFresh('townbuild')?'townbuild':bldList().length&&tipFresh('townlift')?'townlift':tipFresh('townfree')?'townfree':null;
  if(k)TWN.bldTip=true;
  return k;
}
