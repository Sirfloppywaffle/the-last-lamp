/* ---- the Keeper's Lodge, drawn (step 9) ---- */
/* one pixel of the room's ground, walls included: the back wall's face (rows 0 and 1) in its style over a skirting board, the
   tops of the side and front walls, the door, and the floor in its style. Dark and close in value, as the square is */
function lodgeGroundPx(x,y,floor,wall,room){
  const B=tBayer(x,y), FX=16, FY=32, EX=LODGE_W*16-16, EY=LODGE_H*16-16;
  /* Expansion 4, step 3: the Attic's back wall is a gable under the roof, the Cellar's carries the brine's tide-mark */
  if(room==='attic'&&y<FY&&x>=FX&&x<EX){const p=lodgeAtticPx(x,y,B); if(p)return p;}
  if(room==='cellar'&&y>=20&&y<29&&x>=FX&&x<EX){const ly=y-20;
    if(ly===2&&thash(x>>1,0,156)<.75)return 'u';
    if(ly>2&&(ly>5||B>.45)&&thash(x,y,157)<.7)return ly>6?'t':'y';}
  /* the side walls' tops run the room's whole depth, up to the ceiling line, so the back wall's face ends against them rather
     than showing past them at the corners (Criss, #130) */
  if((x<FX||x>=EX)&&y<FY){const ix=x<FX?FX-1-x:x-EX;
    if(y===0)return '0'; if(ix===0)return '3';
    return ix<3?'2':(thash(x>>2,y>>2,149)<.3?'1':'2');}
  if(y<FY){
    if(y<4)return y===0?'0':y===3?'3':'1';
    if(y>=29)return y===30?'6':'5';
    const ly=y-4;
    if(wall==='library'){
      /* mahogany shelves of coloured spines, wall to wall; an upright every two tiles */
      if(x%32<2)return x%32?'5':'6';
      if(ly===0||ly===12)return '7'; if(ly===1||ly===13)return '6';
      const row=ly<12?0:1, by=ly-(row?14:2), bk=(x>>1)+row*97, top=(thash(bk,row,141)*3)|0;
      if(by<top||(x&1)&&thash(bk,row,142)<.2)return '5';
      const col=['j','f','h','8','e','4','k','g'][(thash(bk,row,143)*8)|0];
      return by===top+2&&thash(bk,row,144)<.4?'b':(x&1)?col:(col==='k'?'j':col==='g'?'f':col==='h'?'q':col==='e'?'u':col==='4'?'3':'6');
    }
    if(wall==='brass'){
      /* riveted plates between brass ribs */
      const rx=x%16;
      if(rx<2)return rx?'9':'a';
      if((rx===4||rx===13)&&(ly===2||ly===22))return 'b';
      if(ly===12)return '1'; if(ly===13||ly===0)return '4';
      return thash(x>>2,ly>>3,145)<.15?'r':'3';
    }
    /* damp stone: blocks in courses, the wet running down them, moss at their foot */
    const course=(ly/5)|0, cy=ly%5, mx=(x+(course&1)*4)%8;
    if(cy===4||mx===7)return '1';
    if(tNoise(x/3,y/14,146)>.68)return '2';
    if(ly>19&&thash(x,y,147)<.3)return 'y';
    return thash((x+(course&1)*4)>>3,course,148)<.25?'2':'q';
  }
  /* the tops of the walls round the floor, and the door in the front wall */
  if(x<FX||x>=EX||y>=EY){
    if(y>=EY&&x>=64&&x<96&&(!room||room==='main')){const lx=x-64, ly=y-EY;
      if(ly<2)return '1'; if(lx===0||lx===31||lx===15||lx===16)return '1';
      if((lx===12||lx===19)&&ly===8)return '4';
      return (lx%4===3)?'5':'6';}
    const ix=x<FX?FX-1-x:x>=EX?x-EX:99, iy=y>=EY?y-EY:99, d=Math.min(ix,iy);
    if(d===0)return '3';
    return d<3?'2':(thash(x>>2,y>>2,149)<.3?'1':'2');
  }
  /* the floor; darker against the back wall, where the light does not reach */
  let p;
  if(floor==='parquet'){
    /* the library's diamond floor: red-brown and brown lozenges, a dark line between them */
    const u=x+y, v=x-y+256;
    if((u&7)===0||(v&7)===0)p='5';
    else p=(((u>>3)+(v>>3))&1)?'8':'7';
    if(p!=='5'&&thash(x>>1,y>>1,150)<.06)p='6';
  }else if(floor==='flags'){
    const band=(y/12)|0, off=(band&1)*8, sx=(x+off)%16, sy=y%12, h=thash((x+off)>>4,band,151);
    if(sx===15||sy===11)p='1';
    else{p=h<.33?'q':h<.66?'2':'r'; if(sy===0)p='3'; if(tNoise(x/5,y/5,152)<.18)p='t';}
  }else{
    /* rotted ship-planks, running across the room, a joint here and there, and holes rotted through */
    const band=y>>2, sy=y&3, off=(thash(band,0,153)*24)|0;
    p=sy===3||(x+off)%24===0?'5':sy===0?'7':'6';
    if(tNoise(x/4,y/4,154)<.14)p=B>.5?'l':'0';
  }
  if(y<FY+4&&p!=='0')p=y<FY+2?'5':(B>.5?'5':p);
  /* the Cellar's brine over all of it: the floor shows through, darker and green, with a ripple here and there and a pale
     line where the water meets the walls */
  if(room==='cellar'){
    if(y===FY||x===FX||x===EX-1||y===EY-1)return B>.4?'e':'y';
    return lodgeBrinePx(p,x,y,B);
  }
  return p;
}
/* a floor's pixel under the brine, from how light it was */
const PX_LUM={}; for(const k in PX_RGB){const c=PX_RGB[k]; PX_LUM[k]=c[0]*.3+c[1]*.59+c[2]*.11;}
function lodgeBrinePx(p,x,y,B){
  if((y+((x>>4)&3))%9===4&&(x+y*3)%17<4&&thash(x>>3,y>>3,155)<.5)return 'f';
  const L=PX_LUM[p]; return L<20?'t':L<45?'y':B>.5?'u':'y';
}
/* the Attic's gable: the roof's underside slopes down to either side wall over the boards of the back wall, a ridge beam along the
   top, and the round window's glass: dark sky, two far lamps of the square below, open in the middle (the rain falls in it, lodgeWinRain()). '' where the wall shows */
const LODGE_WIN={x:80,y:16,r:8};
function lodgeAtticPx(x,y,B){
  const W=LODGE_WIN, q=Math.hypot(x+.5-W.x,y+.5-W.y);
  if(q<W.r+1)return y===W.y+4&&(x===W.x-3||x===W.x+2)?'a':'s';
  const e=Math.min(x-16,143-x), s=26-y;
  if(e<s){const u=e+y; return e===s-1?'7':u%5===0?'5':(thash(u/5|0,x>>3,158)<.3?'5':'6');}
  if(y>=4&&y<7)return y===6?'5':(x%24===0?'5':'7');
  return '';
}
function lodgeGround(floor,wall,room){
  const W=LODGE_W*16, H=LODGE_H*16, [cv,c]=tCanvas(W,H), img=c.createImageData(W,H), d=img.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4, p=PX_RGB[lodgeGroundPx(x,y,floor,wall,room)]; d[i]=p[0]; d[i+1]=p[1]; d[i+2]=p[2]; d[i+3]=255;}
  c.putImageData(img,0,0);
  return cv;
}
/* how many things the Grimoire holds (every creature the book lists and every relic), and how many are found: one for each
   creature met and relic found. Developer mode, which opens the whole book, fills it */
function lodgeSpines(){
  const C=codex(), foes=Object.keys(FOES).filter(k=>!FOES[k].bound), relics=Object.keys(RELICS);
  const f=devOn?foes.length:foes.filter(k=>C.foes.has(k)).length, r=devOn?relics.length:relics.filter(k=>C.relics.has(k)).length;
  return {foes:f,relics:r,n:f+r,cap:foes.length+relics.length};
}
