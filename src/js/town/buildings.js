/* what a building's windows do. win: for each of its house's windows (b.win, b.lit), the rects [x, y, w, h] of its panes in the
   rows. A pane lights by a letter swap (lit, else BLD_LIT), so the glow is exactly the glass the art drew, and what lit letters
   (em, else BLD_EM) it shows burn through the dark; one the art drew lit goes dark by BLD_UNLIT. The Lodge's third pane is its
   round window, the Attic's, lit once the Attic is built (b.attic). The belfry's are the two tall windows by its door (its
   pale glass is e, u, f; Criss on #149: lit under the bell, it read as an orange floor); the smithy's Leyden jars glow blue */
const TOWN_BLD={
  lodge:{win:[[[8,53,10,7]],[[59,53,9,7]],[[35,29,6,6]]]},
  chandler:{win:[[[11,47,8,8]],[]]},
  oar:{win:[[[36,46,6,7]],[[52,46,6,7]]]},
  crypt:{win:[]},
  brazier:{win:[[[7,17,9,9]],[[30,15,8,11]]]},
  quay:{win:[[[19,16,5,4]],[[8,27,6,1]]]},
  smithy:{win:[[[16,32,7,5]],[[16,40,6,6]]],em:'abci'},
  belfry:{win:[[[7,51,4,7]],[[23,50,4,8]]],lit:{e:'a',u:'9',f:'b'},em:'9ab'},
  menagerie:{win:[[[22,27,6,5]],[]]}};
const BLD_LIT={s:'a',t:'a','0':'a',q:'b','2':'b','3':'b',r:'b',n:'9',m:'9',l:'9'}, BLD_UNLIT={a:'s',b:'2',c:'3','9':'1','8':'1',p:'2',o:'2',d:'2',i:'4',h:'r'}, BLD_EM='abc';
/* one building as it stands now: its canvas, what of it glows (em) and where its lit panes throw light (wl, in its rows), made
   once for each way it can stand */
const TOWN_HOUSE_ART={};
/* Expansion 4, step 7: paint and trim. Each building that stands (the Lodge, the Oar, a restored workshop) takes one of three muted
   colourways, letter swaps of its PixelLab rows like the Lodge's dyes (LODGE_DYES): no new art. A swap never touches a pane (those
   light by their own swap, so the glow stays the glass) nor the glow letters a b c. The colourway is kept per building in
   ll-town.paint, {art: key}; the cost is paid while it is worn and paid back when the building goes back to its own colours */
const TOWN_PAINTS={
  tar:{n:'Tarred',sw:{1:'5',2:'5',q:'6',3:'6',r:'7',4:'7',u:'7',e:'o',y:'m',s:'l',t:'l'}},
  kelp:{n:'Kelp-green',sw:{5:'y',6:'y',7:'u',o:'e',8:'f',9:'f',q:'y',2:'y',3:'u',r:'u',4:'e',1:'y',m:'y',n:'u',l:'y'}},
  bone:{n:'Bone-washed',sw:{1:'3',2:'3',q:'4',3:'r',r:'u',4:'u',5:'6',6:'7',7:'o',u:'e',y:'u',t:'2',s:'1',8:'9',e:'d'}}};
const PAINT_KEYS=Object.keys(TOWN_PAINTS), PAINT_COST={tallow:4};
/* what can be painted, once it stands: its art key, its name on a chip and in the card, and when it stands */
const TOWN_PAINTABLE=[
  {art:'lodge',n:'The Keeper’s Lodge',s:'Lodge',up:T=>lodgeBuilt(T)},
  {art:'oar',n:'The Drowned Oar',s:'Oar',up:T=>townRescued('croupier',T)},
  {art:'brazier',n:'The Ember Brazier',s:'Brazier',up:T=>buildingsFix(T.buildings).brazier>=1},
  {art:'quay',n:'The Try-Works',s:'Try-Works',up:T=>buildingsFix(T.buildings).quay>=1},
  {art:'smithy',n:'The Galvanic Smithy',s:'Smithy',up:T=>buildingsFix(T.buildings).smithy>=1},
  {art:'belfry',n:'The Cracked Belfry',s:'Belfry',up:T=>buildingsFix(T.buildings).belfry>=1},
  {art:'menagerie',n:'The Ossuary Menagerie',s:'Menagerie',up:T=>buildingsFix(T.buildings).menagerie>=1}];
function paintFix(p){
  const o={}; p=p&&typeof p==='object'?p:{};
  for(const B of TOWN_PAINTABLE)if(PAINT_KEYS.includes(p[B.art]))o[B.art]=p[B.art];
  return o;
}
/* the colourway a building wears now: none while it is a ruin or has not been restored */
function townPaintOf(art,T){T=T||townData(); const B=TOWN_PAINTABLE.find(q=>q.art===art), k=B&&B.up(T)?(T.paint||{})[art]:null; return PAINT_KEYS.includes(k)?k:null;}
function townHouse(b){
  const A=TOWN_BLD_ROWS[b.art], W=TOWN_BLD[b.art], pk=!b.ruin&&b.paint&&TOWN_PAINTS[b.paint]?b.paint:'', key=b.art+(b.ruin?'r':'')+(b.lit||[]).map(Number).join('')+(b.attic?'a':'')+pk;
  if(TOWN_HOUSE_ART[key])return TOWN_HOUSE_ART[key];
  const src=b.ruin&&A.ruin?A.ruin:A.rows, rows=src.map(r=>[...r]), glow=src.map(r=>Array(r.length).fill('.')), wl=[], E=W.em||BLD_EM, L=W.lit||BLD_LIT;
  /* paint (step 7): every letter the colourway swaps, except in a pane, before the panes are lit */
  if(pk){const sw=TOWN_PAINTS[pk].sw, pane=new Set(); for(const rects of W.win)for(const [x0,y0,w,h] of rects)for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)pane.add(y*1000+x);
    for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){const n=sw[rows[y][x]]; if(n&&!pane.has(y*1000+x))rows[y][x]=n;}}
  W.win.forEach((rects,i)=>{const on=b.lit&&i<b.lit.length?b.lit[i]:!!b.attic;
    for(const [x0,y0,w,h] of rects){
      for(let y=y0;y<y0+h&&y<rows.length;y++)for(let x=x0;x<x0+w&&x<rows[y].length;x++){const ch=rows[y][x]; if(ch==='.')continue;
        const n=on?(L[ch]||ch):(BLD_UNLIT[ch]||ch); rows[y][x]=n; if(on&&E.includes(n))glow[y][x]=n;}
      if(on)wl.push([x0+(w>>1),y0+h+2]);}});
  const R=rows.map(r=>r.join('')), [cv,c]=tCanvas(R[0].length,R.length); tRows(c,R,0,0);
  let em=null; if(wl.length){const [e,ec]=tCanvas(cv.width,cv.height); tRows(ec,glow.map(r=>r.join('')),0,0); em=e;}
  return (TOWN_HOUSE_ART[key]={cv,em,wl});
}
/* the Head-frame: a timber tower over the shaft, its winding drum at the head and a lantern hung off its side, whose glass
   (FRAME_GLASS, in its rows) burns through the dark: it is the light the square gathers round */
const FRAME_GLASS=[0,35,5,7];
let TOWN_FRAME=null;
function townFrame0(){
  if(TOWN_FRAME)return TOWN_FRAME;
  const R=TOWN_BLD_ROWS.frame.rows, [x0,y0,w,h]=FRAME_GLASS, [cv,c]=tCanvas(R[0].length,R.length), [e,ec]=tCanvas(cv.width,cv.height);
  tRows(c,R,0,0); tRows(ec,R.map((r,y)=>y<y0||y>=y0+h?'.'.repeat(r.length):'.'.repeat(x0)+r.slice(x0,x0+w)+'.'.repeat(Math.max(0,r.length-x0-w))),0,0,null,'abc');
  return (TOWN_FRAME={cv,em:e,lx:x0+(w>>1),ly:y0+h-2});
}
