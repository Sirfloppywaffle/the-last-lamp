/* a picture from rows, once: its canvas, what glows in it (the lights' letters a b c) and where the glow's middle is */
const TOWN_ROWS_ART=new Map();
function townRowsArt(R,mir){
  const m=TOWN_ROWS_ART.get(R)||(TOWN_ROWS_ART.set(R,[null,null]),TOWN_ROWS_ART.get(R)), k=mir?1:0; if(m[k])return m[k];
  if(mir)R=R.map(r=>[...r].reverse().join(''));
  const [cv,c]=tCanvas(R[0].length,R.length); tRows(c,R,0,0);
  let em=null, gx=0, gy=0, n=0;
  for(let y=0;y<R.length;y++)for(let x=0;x<R[y].length;x++)if('abc'.includes(R[y][x])){gx+=x; gy+=y; n++;}
  if(n){const [e,ec]=tCanvas(cv.width,cv.height); tRows(ec,R,0,0,null,'abc'); em=e;}
  return (m[k]={cv,em,lx:n?Math.round(gx/n):cv.width>>1,ly:n?Math.round(gy/n):cv.height>>1});
}
function townDebrisArt(d){const R=TOWN_DEBRIS_ROWS[d.k], v=R.length>1&&thash(d.c,d.r,77)<.5?1:0; return townRowsArt(R[v],thash(d.c,d.r,78)<.5).cv;}
const TOWN_SEA_TOP=new Int16Array(TOWN_W*TOWN_T);
function townGround(){
  const W=TOWN_W*TOWN_T, H=TOWN_H*TOWN_T, [cv,c]=tCanvas(W,H), img=c.createImageData(W,H), d=img.data, wang=!!TOWN_WANG.ec;
  /* map expansion, M3: the cliff and the sea go through the Wang sets too (townWangPx() hands their own pixels back to
     townGroundPx()); TOWN_SEA_TOP keeps where the water starts in each column, for the swells and the surf */
  TOWN_SEA_TOP.fill(H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let ch=TOWN_MAP[(y/TOWN_T)|0][(x/TOWN_T)|0]; if(ch==='D'||ch==='d')ch='~';
    const w=wang&&ch!=='/'&&(ch!=='='||TOWN_WANG.cd)&&(TOWN_WANG.rk||ch!=='^'&&ch!=='~'), i=(y*W+x)*4, p=PX_RGB[w?townWangPx(x,y):townGroundPx(x,y,ch)]; d[i]=p[0]; d[i+1]=p[1]; d[i+2]=p[2]; d[i+3]=255;
    if((w?WANG_SRC===12:ch==='~')&&y<TOWN_SEA_TOP[x])TOWN_SEA_TOP[x]=y;
  }
  c.putImageData(img,0,0);
  /* pale grass tufts on bare earth, and stray embers by the braziers (Blood Forest's red squares) */
  for(let ty=0;ty<TOWN_H;ty++)for(let tx=0;tx<TOWN_W;tx++){
    const ch=TOWN_MAP[ty][tx];
    if(ch==='.')for(let i=0;i<2;i++){if(thash(tx,ty,20+i)>.45)continue; const x=tx*16+2+((thash(tx,ty,30+i)*12)|0), y=ty*16+2+((thash(tx,ty,40+i)*12)|0);
      tp(c,x,y,'u'); tp(c,x-1,y+1,'u'); tp(c,x+1,y+1,'u'); tp(c,x,y+1,'y');}
    /* a shut plot (map expansion, M1): bramble and dead bracken over the earth, so it reads as ground nobody has cleared */
    if(ch==='x')for(let i=0;i<5;i++){if(thash(tx,ty,80+i)>.7)continue; const x=tx*16+1+((thash(tx,ty,90+i)*13)|0), y=ty*16+2+((thash(tx,ty,100+i)*12)|0);
      tp(c,x,y,'5'); tp(c,x+1,y-1,'6'); tp(c,x+2,y,'5'); tp(c,x+1,y+1,'5'); tp(c,x-1,y+1,'y'); if(i&1){tp(c,x+3,y-1,'u'); tp(c,x+2,y+1,'6');}}
    if(ch==='/'&&townCh(tx-1,ty)!=='/'&&townCh(tx,ty-1)!=='/')tRows(c,TOWN_STAIR_ROWS,tx*16,ty*16);
    if(ch===','){let nb=false; for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(townCh(tx+a,ty+b)==='o')nb=true;
      if(nb&&thash(tx,ty,50)<.5)tp(c,tx*16+((thash(tx,ty,51)*15)|0),ty*16+((thash(tx,ty,52)*15)|0),'v');}
  }
  return cv;
}
