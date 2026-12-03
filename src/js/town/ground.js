/* a tile's terrain: 0 earth (and everything standing on it), 1 cobbles, 2 deck. Build mode's laid paths (Expansion 4, step 7) are
   terrains too, in TOWN_LAID (tile index to terrain, kept by townDecoSync()): 1 cobbles, 3 shells, 4 planks, 5 planks turned a
   quarter, so a path meets what is round it with the rim its Wang set drew */
/* map expansion, M3: the ground's own terrains past the paths' (NAT_SET): 11 the shore's shingle, 12 the sea (the dock stands over
   it), 13 rock (the cliff, its stairs' walls and the border), 14 the cemetery's moss. Up to M2 the shingle was the shell path's
   ground (3) and the cliff and the sea met everything in a straight line */
const WANG_TER={',':1,o:1,H:1,B:1,'=':2,':':11,'~':12,D:12,d:12,'^':13,'/':15};
/* map expansion, M2: a plot's tiles (shut, overgrown, the gate) lie on the ground they open onto: the strand is shingle. M3: what
   stands on the shore (the Try-Works) stands on shingle, and moss grows in broad patches inside the cemetery's railing (TOWN_MOSS:
   the tiles it may grow on; a tile of them is moss where the town's broad noise is above cut), so its edge wanders */
const TOWN_MOSS={r:[2,2,11,6],cut:.5};
for(const [i,k] of PLOT_TILE)PLOT_TER[i]=WANG_TER[TOWN_PLOTS[k].ground]||0;
for(let ty=0;ty<TOWN_H;ty++)for(let tx=0;tx<TOWN_W;tx++){const i=ty*TOWN_W+tx; if(WANG_TER[TOWN_MAP[ty][tx]]!==undefined||PLOT_TILE.has(i))continue;
  if(ty>=30&&ty<TOWN_SEA_Y)PLOT_TER[i]=11;
  const [mx,my,mw,mh]=TOWN_MOSS.r; if(tx>=mx&&ty>=my&&tx<mx+mw&&ty<my+mh&&tNoise(tx/2.6,ty/2.6,7)>TOWN_MOSS.cut)PLOT_TER[i]=14;}
const TOWN_LAID=new Map();
function townTer(tx,ty,lay){tx=tx<0?0:tx>=TOWN_W?TOWN_W-1:tx; ty=ty<0?0:ty>=TOWN_H?TOWN_H-1:ty;
  if(lay!==false&&TOWN_LAID.size){const l=TOWN_LAID.get(ty*TOWN_W+tx); if(l)return l;}
  const t=WANG_TER[TOWN_MAP[ty][tx]]; return t!==undefined?t:PLOT_TER[ty*TOWN_W+tx];}
/* which tile of which set shows a pixel, from the four corners a b c d (NW NE SW SE) of the Wang cell it falls in: [set, key,
   turned]. Where planks are among them: the planks against earth (ep), against cobbles or deck alone the deck set (cd) with the
   planks as deck. Else where shells are: shells against earth (es), shells against cobbles or deck alone as cobbles. Else where
   a deck tile is: the cd set, earth counting as cobbles (on the map the deck only ever meets cobbles). Else ec, deck counting as
   cobbles. A cell with three terrains takes its first rule's two, the rest counting as earth or cobbles as said */
const TERR_SET={3:'es',4:'ep',5:'ep',6:'es2',7:'ep2',8:'ep2',9:'ep3',10:'ep3'}, TERR_PLANK={4:1,5:1,7:1,8:1,9:1,10:1}, TERR_TURN={5:1,8:1,10:1};
/* map expansion, M3: a cell of the ground's own terrains (11 to 14) and no path takes the set of the first of sea, rock, shingle and
   moss among its corners, when every other corner is what that set meets (NAT_UNDER: the sea meets shingle, the rest earth); a
   fourth element names the terrain whose pixels TOWN_WANG_UP marks. Else that terrain counts as what it meets, and the next is
   tried; what is left goes on to the paths' and the square's rules below, a natural terrain counting as earth. A stair (15) is
   rock to a pixel of rock and earth to one of earth, so the cliff's lip bends round its head and its walls meet the rock whole */
const NAT_SET={12:'sw',13:'rk',11:'sh',14:'mo'}, NAT_UNDER={12:11,13:0,11:0,14:0}, NAT_ORDER=[12,13,11,14];
function townWangSel(a,b,c,d){
  if(a>10||b>10||c>10||d>10){const P=t=>t>2&&t<11;
    if(!(P(a)||P(b)||P(c)||P(d)))for(let i=0;i<4;i++){const t=NAT_ORDER[i]; if(a!==t&&b!==t&&c!==t&&d!==t)continue;
      const u=NAT_UNDER[t], S=TOWN_WANG[NAT_SET[t]];
      if(S&&(a===t||a===u)&&(b===t||b===u)&&(c===t||c===u)&&(d===t||d===u))return [S,''+(a===t?1:0)+(b===t?1:0)+(c===t?1:0)+(d===t?1:0),false,t];
      if(a===t)a=u; if(b===t)b=u; if(c===t)c=u; if(d===t)d=u;}
    if(a>10)a=0; if(b>10)b=0; if(c>10)c=0; if(d>10)d=0;}
  const W=TOWN_WANG, m=Math.max(a,b,c,d), earth=!a||!b||!c||!d;
  if(m>2){
    /* the highest path terrain in the cell names the set; the cell's other paths count as earth (or as cobbles, with none) */
    const sk=TERR_SET[m], S=W[sk], own=t=>t>2&&TERR_SET[t]===sk?1:0;
    /* all four corners the one path's: its own full tile, never the cobbles (a 2 by 2 of shells has shells in its middle) */
    if(S&&!earth&&[a,b,c,d].every(t=>t>2&&TERR_SET[t]===sk)){
      if(TERR_TURN[a]||TERR_TURN[b]||TERR_TURN[c]||TERR_TURN[d])return [S,'1111',true];
      return [S,'1111',false];}
    if(earth&&S){
      /* turned a quarter, the tile is read the other way: the cell's corners, turned, name another tile */
      if(TERR_TURN[a]||TERR_TURN[b]||TERR_TURN[c]||TERR_TURN[d])return [S,''+own(b)+own(d)+own(a)+own(c),true];
      return [S,''+own(a)+own(b)+own(c)+own(d),false];}
    if(TERR_PLANK[m]){const k=t=>t===2||TERR_PLANK[t]?1:0; return [W.cd||W.ec,''+k(a)+k(b)+k(c)+k(d),false];}
    if(W.cd&&(a===2||b===2||c===2||d===2))return [W.cd,''+(a===2?1:0)+(b===2?1:0)+(c===2?1:0)+(d===2?1:0),false];
    return [W.ec,''+(a?1:0)+(b?1:0)+(c?1:0)+(d?1:0),false];}
  if(W.cd&&(a===2||b===2||c===2||d===2))return [W.cd,''+(a>>1)+(b>>1)+(c>>1)+(d>>1),false];
  return [W.ec,''+(a?1:0)+(b?1:0)+(c?1:0)+(d?1:0),false];
}
/* one ground pixel from the tiles. lay false leaves the laid paths out: the square as it was built */
/* what the last townWangPx() pixel was: 12 the sea, 13 rock, 0 anything else (townGround() reads it for the shore's line) */
let WANG_SRC=0;
function townWangPx(x,y,lay){
  const X=x-8, Y=y-8, cx=Math.floor(X/16), cy=Math.floor(Y/16), lx=X-cx*16, ly=Y-cy*16;
  /* map expansion, M3: the pixel's own tile, and a stair's corners as it (rock to rock, earth to anything else) */
  const own=townTer((x/16)|0,(y/16)|0,lay), st=own===13||own===15?13:0;
  let a=townTer(cx,cy,lay), b=townTer(cx+1,cy,lay), c=townTer(cx,cy+1,lay), d=townTer(cx+1,cy+1,lay);
  if(a===15)a=st; if(b===15)b=st; if(c===15)c=st; if(d===15)d=st;
  WANG_SRC=0;
  /* the sea and the rock: away from any edge, and wherever no set of theirs meets what is there, as they always were; where a
     set meets them, its edge, and its water or rock itself (TOWN_WANG_UP) as they always were, so they join seamlessly */
  if(own===12||own===13||own===15){const t=own===12?12:13;
    if(a===t&&b===t&&c===t&&d===t){WANG_SRC=t; return townGroundPx(x,y,t===12?'~':'^');}}
  const sel=townWangSel(a,b,c,d);
  /* the Rise's edge (Criss on #159): the ground above the cliff's face stays ground right to the drop; the face never rises into it,
     and its top is the cliff's own lip (townGroundPx()). Only the foot and the map's border wander */
  if(sel[3]===13&&own!==13&&own!==15){const tc=townCh((x/16)|0,((y/16)|0)+1); if(tc==='^'||tc==='/')return townWangPx0(x,y,TOWN_WANG.ec,'0000');}
  if(sel[3]===12||sel[3]===13){const U=TOWN_WANG_UP[NAT_SET[sel[3]]][sel[1]], bit=(parseInt(U.substr(ly*4,4),16)>>(15-lx))&1;
    if(bit){WANG_SRC=sel[3]; return sel[3]===12?townGroundPx(x,y,'~',null,true):townGroundPx(x,y,'^',townRockOf(x,y,cx,cy),true);}}
  else if(own===12||own===13||own===15){WANG_SRC=own===12?12:13; return townGroundPx(x,y,own===12?'~':'^');}
  /* turned a quarter clockwise: this pixel is the tile's (ly, 15 - lx) */
  let ch=sel[2]?sel[0][sel[1]][15-lx][ly]:sel[0][sel[1]][ly][lx]; const e=WANG_EARTH.indexOf(ch);
  /* the moss's tufts and lichen show on about half its whole tiles, chosen by the cell, so a patch never reads as a grid */
  if(sel[3]===14&&sel[1]==='1111'&&MOSS_FLECK.includes(ch)&&thash(cx,cy,93)<.55)ch=MOSS_BASE;
  if(e<0)return ch;
  /* the earth keeps today's big damp patches (townGroundPx's broad noise) over the tiles' texture, a letter darker or lighter,
     so sixteen-pixel tiles never read as a grid across the open ground */
  const n=tNoise(x/22,y/22,1)+(tBayer(x,y)-.5)*.16;
  return WANG_EARTH[Math.max(0,Math.min(2,e+(n<.36?-1:n>.64?1:0)))];
}
const WANG_EARTH='lmn', MOSS_FLECK='uel', MOSS_BASE='y';
/* one pixel of a given tile, the earth stepped by the broad noise as townWangPx() does */
function townWangPx0(x,y,S,k){const ch=S[k][(y-8)&15][(x-8)&15], e=WANG_EARTH.indexOf(ch); if(e<0)return ch;
  const n=tNoise(x/22,y/22,1)+(tBayer(x,y)-.5)*.16; return WANG_EARTH[Math.max(0,Math.min(2,e+(n<.36?-1:n>.64?1:0)))];}
/* the rock tile a pixel of rock in an edge belongs to: the nearest corner of its cell that is rock, so the cliff's ribs and the
   border's stone carry on into the edge from the tile they come from */
const ROCK_OF=[0,0];
function townRockOf(x,y,cx,cy){let bd=1e9;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){const tx=cx+i, ty=cy+j, ch=townCh(tx,ty); if(ch!=='^'&&ch!=='/')continue;
    const q=Math.abs(tx*16+8-x)+Math.abs(ty*16+8-y); if(q<bd){bd=q; ROCK_OF[0]=tx; ROCK_OF[1]=ty;}}
  return ROCK_OF;}
