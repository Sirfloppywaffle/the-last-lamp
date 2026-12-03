/* ---- Expansion 4, step 4: small things on surfaces, and colourways ---- */
/* each piece's art in each facing and colourway, made once: lodgeFurnArt() (the Cellar's wet variants are made from it) */
const LODGE_FA=new Map();
function lodgeFA(id,f,dye,out){
  const k=id+'|'+(f|0)+'|'+(dye||'')+(out?'|out':''); let a=LODGE_FA.get(k);
  if(!a)LODGE_FA.set(k,a=lodgeFurnArt(id,f,dye,out));
  return a;
}
/* the point a small thing stands on at slot i of a surface (the middle of its foot), in the scene's art pixels */
function lodgeSlotPoint(h,i){
  const R=pieceRect(h,LODGE_ITEMS[h.id]), a=lodgeFA(h.id,h.f,h.dye), t=a.top[i];
  return [R.x+a.dx+t[0],R.y+a.dy+t[1]];
}
/* the surface under an art pixel: a piece with a top whose footprint or drawn art holds it; the nearest to you if two do */
function lodgeHostAt(x,y){
  let best=null, by=-1;
  for(const d of lodgeRoom().furn){
    const I=LODGE_ITEMS[d.id]; if(d===BLD_SKIP||!I.top)continue;
    const R=pieceRect(d,I), a=lodgeFA(d.id,d.f,d.dye), cx=R.x+a.dx, cy=R.y+a.dy;
    if(((x>=R.x&&x<R.x+R.w&&y>=R.y&&y<R.y+R.h)||(x>=cx&&x<cx+a.cv.width&&y>=cy&&y<cy+a.cv.height))&&R.y+R.h>by){best=d; by=R.y+R.h;}
  }
  return best;
}
/* the free slot of a surface nearest an art pixel, or -1 (the small thing in skip is not in the way) */
function lodgeSlotNear(h,x,y,skip){
  const n=LODGE_ITEMS[h.id].top, taken=new Set((h.on||[]).filter(q=>q!==skip).map(q=>q.s));
  let best=-1, bd=1e9;
  for(let i=0;i<n;i++){if(taken.has(i))continue; const p=lodgeSlotPoint(h,i), d=Math.hypot(p[0]-x,p[1]-3-y); if(d<bd){bd=d; best=i;}}
  return best;
}
/* the small thing under an art pixel, standing on its surface: {host, o} (what is lifted is not there) */
function lodgeItemAt(x,y){
  for(const h of lodgeRoom().furn){
    if(h===BLD_SKIP||!h.on)continue;
    for(const o of h.on){if(o===BLD_SKIP)continue;
      const a=lodgeFA(o.id,0,o.dye), p=lodgeSlotPoint(h,o.s), w=a.cv.width, hh=a.cv.height;
      if(x>=p[0]-w/2-2&&x<=p[0]+w/2+2&&y>=p[1]-hh-2&&y<=p[1]+3)return {host:h,o};}
  }
  return null;
}
/* set a small thing on the surface under an art pixel, in the free slot nearest it. A new one is bought; one from Storage (st)
   costs nothing. '' when done, or why not */
function lodgePlaceSmall(id,wx,wy,st){
  const I=LODGE_ITEMS[id]; if(!I||!I.small)return 'Choose a small thing first.';
  if(!st){const lock=lodgeLockWhy(id); if(lock)return lock;}
  const h=lodgeHostAt(wx,wy); if(!h)return 'Set it on a desk, a chest, a shelf or a table.';
  const s=lodgeSlotNear(h,wx,wy); if(s<0)return 'There is no room left on it.';
  const T=townData();
  if(!st){const short=lodgeShort(id,T); if(short)return 'You need '+short+'.';}
  const o={id,s}; if(st&&st.dye)o.dye=st.dye;
  if(st)T.store.splice(T.store.indexOf(st),1); else{T.res=haulFix(T.res); for(const k in I.cost)T.res[k]-=I.cost[k];}
  (h.on||(h.on=[])).push(o); bldDid({a:'small',host:h,o,cost:st?null:I.cost,st:st||null});
  townSave(); lodgeSync(); townHud(); townTrayUI(); AUDIO.place&&AUDIO.place();
  return '';
}
/* a piece or a small thing takes colourway dye (a key of LODGE_DYES, or null for its own): the difference in tallow is paid or
   paid back at once. '' when done, or why not */
function bldDyeSet(d,dye){
  const T=townData(), was=d.dye?DYE_COST:{}, will=dye?DYE_COST:{}; T.res=haulFix(T.res);
  const need={}; for(const k of HAUL_KEYS){const n=(will[k]|0)-(was[k]|0); if(n>0)need[k]=n;}
  const short=townShort(need,T.res); if(short)return 'You need '+short+'.';
  for(const k of HAUL_KEYS)T.res[k]+=(was[k]|0)-(will[k]|0);
  if(dye)d.dye=dye; else delete d.dye;
  townSave(); townHud(); bldSync();
  const L=TWN.lift; if(L&&L.d===d)L.art=bldArt(d,L.f);
  return '';
}
/* Dye, while a piece is lifted: its next colourway, its own colours after the last. Each costs tallow; going back gives it back */
function bldDye(){
  const L=TWN.lift; if(!L||!TWN.inside)return false;
  const d=L.d, I=LODGE_ITEMS[d.id];
  if(!I.dyes||!I.dyes.length){townSay('The '+I.n+' has only its own colours.'); return false;}
  /* its own colourways, then any rare dye from the Peddler that changes it (one worn but not held still cycles on to the next) */
  const ways=[null].concat(dyeWays(d.id,true)), cur=d.dye||null;
  if(cur&&!ways.includes(cur))ways.splice(1,0,cur);
  const nx=ways[(ways.indexOf(cur)+1)%ways.length], why=bldDyeSet(d,nx);
  if(why){townSay(why); return false;}
  bldDid({a:'dye',d,from:cur}); townTrayUI(); AUDIO.place&&AUDIO.place();
  townSay('The '+I.n+(nx?' is '+LODGE_DYES[nx].n.toLowerCase()+' · '+townCostText(DYE_COST):' is its own colour again.'));
  return true;
}
/* a chip's picture: a patch of the floor or the wall, or the piece itself, at a whole number of device pixels an art pixel */
function lodgeIcon(id){
  const I=LODGE_ITEMS[id], [cv,c]=tCanvas(16,20);
  if(!lodgePiece(I)){const img=c.createImageData(16,16), d=img.data;
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){const p=PX_RGB[I.k==='floor'?lodgeGroundPx(48+x,64+y,id,'damp'):lodgeGroundPx(32+x,(I.k==='wall'?8:0)+y,'planks',id)], i=(y*16+x)*4; d[i]=p[0]; d[i+1]=p[1]; d[i+2]=p[2]; d[i+3]=255;}
    c.putImageData(img,0,4);}
  else if(I.book){const a=lodgeBookFA(0); c.drawImage(lodgeBookFrame(0,0,0),2,-2,12,14); c.drawImage(a.cv,0,0,16,22,2,3,12,17);}
  else{const a=lodgeFurnArt(id), w=a.cv.width, h=a.cv.height, k=Math.min(1,16/w,20/h); c.drawImage(a.cv,0,0,w,h,Math.round((16-w*k)/2),Math.round(20-h*k),Math.round(w*k),Math.round(h*k));
    if(a.em)c.drawImage(a.em,Math.round((16-w*k)/2+a.ex*k),Math.round(20-h*k+a.ey*k),Math.max(1,Math.round(a.em.width*k)),Math.max(1,Math.round(a.em.height*k)));}
  return cv.toDataURL();
}
