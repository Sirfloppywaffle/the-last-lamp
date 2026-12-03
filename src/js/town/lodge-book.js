/* ---- the Grimoire (Expansion 4): a book that floats above a podium and opens when you come near. The podium is a piece's art like
   any other (one tile, drawn facing the front, the side and the back; east is west mirrored); the book is drawn apart, in five
   steps from shut to open and four heights of its bob, so townDraw() can pick the frame from how near you stand and the clock. A
   violet aura glows round it through the dark, thicker for each creature met and relic found ---- */
const BOOK_W=16, BOOK_H=18;
/* the podium: a plinth, a banded shaft and a slanted desk; seen from the side the desk is a wedge. g: 0 front, 2 side, 4 back */
const LODGE_PODIUM=[];
function lodgePodium(g){
  if(LODGE_PODIUM[g])return LODGE_PODIUM[g];
  const [cv,c]=tCanvas(16,22);
  tp(c,1,18,'3',14,4); tp(c,1,18,'4',14,1); tp(c,1,21,'2',14,1);
  tp(c,5,7,'3',6,11); tp(c,5,7,'4',1,11); tp(c,10,7,'2',1,11);
  tp(c,5,10,'p',6,1); tp(c,5,15,'p',6,1);
  if(g===2){for(let i=0;i<8;i++){const t=1+(i>>1); tp(c,4+i,t,'4',1,1); tp(c,4+i,t+1,'3',1,6-t); tp(c,4+i,6,'2',1,1);} tp(c,4,1,'p',1,6);}
  else{tp(c,4,3,g===0?'p':'4',8,1); tp(c,3,4,'4',10,1); tp(c,2,5,'3',12,1); tp(c,2,6,'2',12,1); tp(c,2,5,'2',1,2); tp(c,13,5,'2',1,2);}
  return (LODGE_PODIUM[g]=cv);
}
/* the book, g the way it faces, st 0 shut to 4 open, bob 0 to 2 pixels up. Front: two halves that part like a clam and fall open
   onto text; side: a block that fans into a V; back: the covers, opening away from you */
const LODGE_BOOKS=new Map();
function lodgeBookFrame(g,st,bob){
  const key=g+'|'+st+'|'+bob; let cv=LODGE_BOOKS.get(key); if(cv)return cv;
  let c; [cv,c]=tCanvas(BOOK_W,BOOK_H);
  const y0=6-bob, H=10, hw=[4,5,6,7,7][st], dr=[0,0,1,1,2][st];
  if(g===2||g===6){   /* the east view is the west one, flipped below */
    if(st===0){tp(c,5,y0,'j',6,H); tp(c,5,y0,'8',6,1); tp(c,5,y0+H-1,'8',6,1); tp(c,5,y0+2,'b',6,1); tp(c,5,y0+7,'b',6,1); tp(c,5,y0,'l',1,H);}
    else{const W=[0,4,5,6,6][st];
      for(let x=8-W;x<8+W;x++){const dx=Math.abs(x-8+(x<8?0:-0)), top=Math.max(y0,y0+8-Math.round(dx*st/2)); tp(c,x,top,'d',1,3); tp(c,x,top,'c',1,1); tp(c,x,top+3,'j',1,2);}
      tp(c,7,y0+7,'l',2,3);}
  }else{
    const back=g===4;
    for(const side of [-1,1])for(let i=0;i<hw;i++){
      const x=side<0?7-i:8+i, top=y0+(hw>1?Math.round(dr*i/(hw-1)):0), edge=i===hw-1;
      if(st<2||back){tp(c,x,top,'j',1,H); tp(c,x,top,'8',1,1); tp(c,x,top+H-1,'8',1,1); if(edge)tp(c,x,top,'8',1,H);}
      else{tp(c,x,top,'d',1,H-2); tp(c,x,top,'c',1,1); tp(c,x,top+H-2,'j',1,2); if(edge)tp(c,x,top,'j',1,H);
        if(st>=3&&i>0&&i<hw-1)for(let r=2;r<=6;r+=2)if((i+r)%3)tp(c,x,top+r,'7',1,1);}}
    if(st===0&&!back)tp(c,7,y0+4,'b',2,2);
    if(st>=2)tp(c,7,y0+(back?0:1),'l',2,back?H:H-2); else tp(c,8-hw,y0,'l',1,H);   /* shut: its spine on the left, no gutter */
  }
  if(g===6)cv=tFlip(cv);
  LODGE_BOOKS.set(key,cv); return cv;
}
/* its aura: a faint violet halo round the book, drawn over the dark, brighter and fuller as it opens, and a mote for each thing
   found in the Grimoire (ten at most) that twinkles. Same size and place for every frame: the book's canvas plus a margin */
const BOOK_PAD=[6,5], BOOK_AURA=[28,28];
const LODGE_BOOK_EM=new Map();
function lodgeBookEm(g,st,bob,n){
  const key=g+'|'+st+'|'+bob+'|'+Math.min(10,n); let cv=LODGE_BOOK_EM.get(key); if(cv)return cv;
  let c; [cv,c]=tCanvas(BOOK_AURA[0],BOOK_AURA[1]);
  const cx=BOOK_PAD[0]+8, cy=BOOK_PAD[1]+6+5-bob, k=.55+st*.12;
  for(let y=0;y<BOOK_AURA[1];y++)for(let x=0;x<BOOK_AURA[0];x++){
    const dx=(x-cx)/12, dy=(y-cy)/10, d=Math.hypot(dx,dy); if(d>=1)continue;
    const a=d<.45?.17:d<.72?.1:(x+y)&1?.05:0; if(a)tp(c,x,y,'rgba(199,155,255,'+(a*k).toFixed(3)+')');}
  if(st>=3)tp(c,cx-4,cy-3,'rgba(255,240,194,.22)',8,5);
  for(let i=0;i<Math.min(10,n);i++){const an=thash(i,5,164)*6.283, r=6+thash(i,6,165)*6, tw=(i+bob)&1;
    tp(c,Math.round(cx+Math.cos(an)*r*1.1),Math.round(cy+Math.sin(an)*r*.8),tw?'rgba(255,240,194,.8)':'rgba(199,155,255,.7)');}
  LODGE_BOOK_EM.set(key,cv); return cv;
}
/* the podium as a piece's art (lodgeFA() asks for it): one tile, standing on its bottom edge and rising above it. The book floats
   above it and is its own prop (lodgeArt()); the lifted piece and the tray's chip show it shut */
function lodgeBookFA(f){
  const [g,m]=faceSrc(LODGE_ITEMS.grimoire,f|0), cv=lodgePodium(g);
  return {cv:m?tFlip(cv):cv,dx:0,dy:16-22,book:true,g:m?6:g};
}
