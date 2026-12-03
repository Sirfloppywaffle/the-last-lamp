/* ---------------- The Smothering (Expansion 2, the sixth descent) ----------------
   expansion/SEEDS-AND-MINI-FLOORS.md §5.6, as Criss tuned it on the Fold test (#106, #108). The lantern sinks down a narrow
   tube, a storey a plume. Four wicks burn in niches across it at each storey, each a different brightness, and black fumes
   climb from below. Tap them out, dimmest first, before the fumes reach them: a wick still lit then is smothered, and the plume
   is late. A wick is snuffed on the lift, on the same wick; a slide off it or a cancel snuffs nothing, so a palm or a fold never
   costs dread. All the flames are one size, so only their light ranks them. A wick's brightness is a function of the layout
   and the plume's time only (smoB), so a seed lays out the same tube, and the same order, every time */
function smoB(w,t){let b=w.base; if(w.amp)b+=w.amp*Math.sin(TAU*t/SMO_PERIOD+w.ph); return b<SMO_B_MIN?SMO_B_MIN:b>SMO_B_MAX?SMO_B_MAX:b;}
/* how many times two wicks change places in a plume, and when the first does: sampled every 20 ms, every pair */
function smoCross(ws,rise){
  const n=ws.length, sg=new Array(n*n).fill(0); let x=0, first=Infinity;
  for(let t=0;t<=rise+1e-9;t+=.02)for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const d=smoB(ws[i],t)-smoB(ws[j],t), s=d>1e-4?1:d<-1e-4?-1:0, q=i*n+j;
    if(s){if(sg[q]&&s!==sg[q]){x++; if(t<first)first=t;} sg[q]=s;}}
  return {n:x,first};
}
/* one plume: which niche holds which level, and (from the second) each wick's gutter. The drift should matter, so it looks for
   exactly one crossing, after the calm; late in the search it settles for none. Never two (§5.6: fair by construction) */
function smoPlume(i){
  const base=shuffle(SMO_LEVELS.slice()), rise=SMO_RISE[i], A=SMO_DRIFT[i];
  const flat=()=>({ws:base.map(b=>({base:b,amp:0,ph:0})),rise,cross:0});
  if(!A)return flat();
  for(let n=0;n<600;n++){
    const ws=base.map(b=>({base:b,amp:A*(SMO_AMP_MIN+(1-SMO_AMP_MIN)*RNG()),ph:RNG()*TAU})), c=smoCross(ws,rise);
    if(c.n===1&&c.first>=SMO_CALM)return {ws,rise,cross:1};
    if(n>=450&&c.n===0)return {ws,rise,cross:0};
  }
  return flat();
}
function smotherLayout(){const pl=[]; for(let i=0;i<SMO_PLUMES;i++)pl.push(smoPlume(i)); return {pl,len:SMO_PLUMES};}
/* sub: 'lead' (the lantern sinks to the first niches), 'plume', 'gap' (it sinks to the next). pos counts storeys; i the plume */
function smotherFresh(lay){return {pl:lay.pl,pos:-1,i:-1,sub:'lead',pt:0,gt:0,lit:[false,false,false,false],out:[-9,-9,-9,-9],
  wrongP:false,lateP:false,clean:0,wrong:0,late:0,msg:'',fumeEnd:0,puffs:[],press:null,geo:null};}
/* where the tube lies on screen, in CSS px: s scales the niches, the lantern hangs at lampY and the wicks stand at rowY. The
   tube takes the width on a phone and stops at 480 px; the niches sit low enough to clear the counts, high enough to clear the
   prompt, on every one of the 14 sizes */
function smoLay(w,h){
  const tw=Math.min(w-32,480), tx=(w-tw)/2, s=clamp(Math.min(tw/380,h/300),.6,1.3), lampY=h*.12+10;
  const rowY=Math.max(h*.5,lampY+118*s);
  return {w,h,tw,tx,s,cx:w/2,lampY,rowY,R:Math.max(24,30*s),cy:rowY-22*s};
}
function smoGeo(){const C=DESC; if(C.geo)return C.geo; const o=$('#dscOverlay'); return (C.geo=smoLay(o.clientWidth||innerWidth,o.clientHeight||innerHeight));}
function smoX(g,k){return g.tx+g.tw*SMO_XS[k];}
/* the lit wick under a point, the nearest if two are close; -1 for none */
function smoHit(x,y){
  const C=DESC, g=smoGeo(); let best=-1, bd=g.R*g.R;
  for(let k=0;k<SMO_WICKS;k++){if(!C.lit[k])continue; const dx=x-smoX(g,k), dy=y-g.cy, d=dx*dx+dy*dy; if(d<=bd){bd=d; best=k;}}
  return best;
}
function smoBegin(){const C=DESC; C.sub='plume'; C.pt=0; C.wrongP=false; C.lateP=false; C.msg=''; C.press=null;
  for(let k=0;k<SMO_WICKS;k++){C.lit[k]=true; C.out[k]=-9;}}
/* a plume is done: every wick out, by your hand or the smoke's. The last one ends the walk */
function smoEnd(){
  const C=DESC, clean=!C.wrongP&&!C.lateP;
  if(clean){C.clean++; AUDIO.perfect();}
  C.msg=C.lateP?'Smothered.':C.wrongP?'Out of order.':'Clean.';
  C.fumeEnd=Math.min(1,C.pt/C.pl[C.i].rise); C.sub='gap'; C.gt=0; C.press=null;
  if(C.i>=SMO_PLUMES-1&&C.phase==='walk'){C.phase='out'; C.endAt=C.t;}
}
/* a snuff, judged at the lift: right if no lit wick is dimmer by more than SMO_TIE. A wrong one still puts the wick out */
function smotherSnuff(k){
  const C=DESC; if(C.phase!=='walk'||C.sub!=='plume'||!C.lit[k])return null;
  const ws=C.pl[C.i].ws; let min=Infinity;
  for(let j=0;j<SMO_WICKS;j++)if(C.lit[j]){const b=smoB(ws[j],C.pt); if(b<min)min=b;}
  const ok=smoB(ws[k],C.pt)<=min+SMO_TIE+1e-9;
  C.lit[k]=false; C.out[k]=C.t; C.puffs.push({k,t0:C.t,ok,i:C.i});
  if(ok)AUDIO.snuff();
  else{C.wrong++; C.wrongP=true; C.flash=1; C.shake=reduceMotion?0:.5; AUDIO.wake(); try{if(navigator.vibrate)navigator.vibrate(60);}catch(e){}}
  if(!C.lit.some(Boolean))smoEnd();
  return ok;
}
function smotherDown(ev){
  const C=DESC; if(C.press||C.phase!=='walk'||C.sub!=='plume')return false;
  const xy=dscXY(ev), k=smoHit(xy[0],xy[1]); if(k<0)return false;
  C.press={id:ev.pointerId,k,on:true}; return true;
}
function smotherMove(ev){const P=DESC.press; if(!P||ev.pointerId!==P.id)return; const xy=dscXY(ev); P.on=smoHit(xy[0],xy[1])===P.k;}
/* the lift snuffs the wick it began on, if it is still under the thumb and still lit; a cancel (a palm, a fold) snuffs nothing */
function smotherUp(ev,cancel){
  const C=DESC, P=C.press; if(!P||(ev&&ev.pointerId!==P.id))return; C.press=null;
  if(cancel||!ev)return; const xy=dscXY(ev); if(smoHit(xy[0],xy[1])===P.k)smotherSnuff(P.k);
}
/* one step of The Smothering, dt ≤ 0.05 of real time */
function smotherStep(dt){
  const C=DESC; if(!C.active||(C.phase!=='walk'&&C.phase!=='out'))return;
  C.t+=dt; C.flash=Math.max(0,C.flash-dt*2.5); C.shake=Math.max(0,C.shake-dt*3);
  while(C.puffs.length&&C.t-C.puffs[0].t0>1.4)C.puffs.shift();
  if(C.sub==='plume'){
    const P=C.pl[C.i]; C.pt+=dt;
    if(C.pt>=P.rise){C.pt=P.rise;
      if(C.lit.some(Boolean)){for(let k=0;k<SMO_WICKS;k++)if(C.lit[k]){C.lit[k]=false; C.out[k]=C.t; C.puffs.push({k,t0:C.t,ok:true,i:C.i});}
        C.late++; C.lateP=true; C.shake=reduceMotion?0:.6; AUDIO.snuff();}
      smoEnd();}
  }else{C.gt+=dt;
    if(C.gt>=SMO_GAP&&C.phase==='walk'){C.i++; smoBegin();}}
  /* the lantern sinks a storey in each lead and gap, and hangs still while a plume rises */
  const k=C.sub==='plume'?0:clamp(C.gt/SMO_GAP,0,1);
  C.pos=C.i+k*k*(3-2*k);
  if(C.phase==='walk'&&C.t>=SMO_CAP){for(let j=0;j<SMO_WICKS;j++)C.lit[j]=false; if(C.sub==='plume'){C.late++; C.lateP=true; smoEnd();} else{C.phase='out'; C.endAt=C.t;}}
}
/* what it comes to. o (tests) gives the plumes clean, the wrong snuffs and the late plumes; DESCENT_AUTO's walk, with none
   given, is all three clean */
function smotherResult(o){
  const clean=o.clean==null?SMO_PLUMES:clamp(o.clean|0,0,SMO_PLUMES), wrong=Math.max(0,o.wrong|0), late=clamp(o.late|0,0,SMO_PLUMES-clean);
  return {clean,wrong,late,depth:Math.min(SMO_DEPTH_MAX,clean*SMO_DEPTH),mad:Math.min(SMO_MAD_MAX,(wrong+late)*SMO_MAD),fail:clean<=0};
}
function smotherLine(r,long){
  const W=MIR_WORDS, cap=x=>x.charAt(0).toUpperCase()+x.slice(1), smoke=r.mad?' The smoke comes down with you: '+r.mad+' dread on '+(long?'the next':'this')+' floor.':'';
  if(!long)return (r.fail?'No plume went out clean.':'The lamp holds '+r.depth+' more oil for the rest of the run.')+smoke;
  const did=r.clean?'You snuffed '+(r.clean===SMO_PLUMES?'all '+W[SMO_PLUMES]+' plumes':W[r.clean]+' of the '+W[SMO_PLUMES]+' plumes')+' out clean.':'No plume went out clean.';
  const wr=r.wrong?' '+(r.wrong===1?'One wick':cap(W[r.wrong]||String(r.wrong))+' wicks')+' went out of order.':'';
  const lt=r.late?' '+(r.late===1?'One plume':cap(W[r.late])+' plumes')+' reached '+(r.late===1?'a wick':'wicks')+' still lit.':'';
  return did+wr+lt+(r.depth?' The lamp holds '+r.depth+' more oil for the rest of the run.':' The lamp holds no more than it did.')+(smoke||' None of the smoke follows you.');
}
/* the depth is paid now, through the lamp's base (relic oil mods stay right, as the Rest room's does); the dread goes down with
   you, and lasts the next floor only */
function smotherPay(r){
  if(r.depth>0){run.baseOilMax=(run.baseOilMax!=null?run.baseOilMax:run.oilMax)+r.depth; updateOilMax();}
  run.fume=r.mad>0?{floor:run.floor,n:r.mad}:null;
}
function fumeDread(){return run&&run.fume&&run.fume.floor===run.floor?run.fume.n|0:0;}
function smotherCounts(C){
  const mad=Math.min(SMO_MAD_MAX,(C.wrong+C.late)*SMO_MAD), key=C.clean+'|'+mad+'|'+C.phase; if(key===C.hudKey)return; C.hudKey=key;
  $('#dscClean').textContent=C.clean; $('#dscFume').textContent=mad; $('#dscStatF').classList.toggle('is-bad',mad>0);
}

/* ---- The Smothering, painted: a narrow tube of slab stone, a row of niches at each storey, a wick in each, the lantern on its
   chain above them, and the fumes, black with a bruise at their edge, climbing from below. Every flame is the same sprite at the
   same size; only its light differs: the pool it throws on the wall, the halo round it, and the flame's own strength. Lite draws
   the same sizes without the additive glow; reduceMotion keeps the drift (it is the game) and drops the flicker and the sway */
const SMO_SPR={};
function smoSprites(){
  if(!SMO_SPR.flame){
    /* one flame, 64 by 128, its foot at the bottom middle: an outer flame warm at the root and orange at the tip, a white core */
    const c=document.createElement('canvas'); c.width=64; c.height=128; const g=c.getContext('2d');
    const shape=(h,w,fill)=>{g.beginPath(); g.moveTo(32,128); g.bezierCurveTo(32-w*.95,128-h*.3,32-w*.55,128-h*.72,32,128-h);
      g.bezierCurveTo(32+w*.55,128-h*.72,32+w*.95,128-h*.3,32,128); g.closePath(); g.fillStyle=fill; g.fill();};
    const fg=g.createLinearGradient(0,128,0,0); fg.addColorStop(0,'#FFF3D6'); fg.addColorStop(.35,'#F6C772'); fg.addColorStop(1,'#D9822E');
    shape(126,30,fg); shape(70,15,'rgba(255,251,239,.92)');
    SMO_SPR.flame=c;
  }
  return SMO_SPR;
}
/* the pixel Smothering's pieces at this size, made only when the size changes (Criss: C, the columbarium): the wall of the dead as one
   band PER squares tall, a course of burial slabs over a course of blocks to each (the tube's back wall, the stone beyond its sides in
   shadow); the fumes' front laid with its mirror so it tiles, twice over, the far one fainter; the flame leant five ways from its foot;
   each skull lit, and dark as it stands unlit; and the sprites. SMK is an art pixel in CSS px at s 1, about the other descents' */
const SMK=1.34;
function smotherBig(g){
  const A=DSC_PX.smother, k=SMK*g.s*DPR; if(A.big&&A.big.k===k&&A.big.w===g.w&&A.big.tx===g.tx)return A.big;
  const at=A.at, PER=8, H=PER*64, AW=Math.ceil(g.w*DPR/k)+1, cv=(a,b)=>{const t=document.createElement('canvas'); t.width=a; t.height=b; const q=t.getContext('2d'); q.imageSmoothingEnabled=false; return q;};
  const q=cv(AW,H), put=(c,r,x,y)=>c.drawImage(A.img,r[0],r[1],r[2],r[3],x,y,r[2],r[3]), s0=Math.round(g.tx*DPR/k), s1=Math.round((g.tx+g.tw)*DPR/k);
  for(let r=0;r<PER;r++)for(let j=0,x=s0-64*Math.ceil(s0/64)-64+(r&1?32:0);x<AW;x+=64,j++){
    const L=hash(j,r,95)<.55?at.plate:at.slab; put(q,L[Math.floor(hash(j,r,96)*L.length)],x,r*64); put(q,at.two[Math.floor(hash(j,r,97)*at.two.length)],x+16,r*64+34);}
  q.fillStyle='rgba(2,4,5,.6)'; q.fillRect(0,0,s0,H); q.fillRect(s1,0,AW-s1,H);
  q.fillStyle='#0a0e0f'; q.fillRect(s0-2,0,2,H); q.fillRect(s1,0,2,H); q.fillStyle='rgba(2,4,5,.45)'; q.fillRect(s0,0,8,H); q.fillRect(s1-8,0,8,H);
  const sp=L=>L.map(r=>pxUp(A.img,r[0],r[1],r[2],r[3],k)), tint=(r,col)=>{const t=cv(r[2],r[3]); put(t,r,0,0); t.globalCompositeOperation='source-atop'; t.fillStyle=col; t.fillRect(0,0,r[2],r[3]); return pxUp(t.canvas,0,0,r[2],r[3],k);};
  const fume=col=>at.smoke.map(r=>{const W=r[2]*2, t=cv(W,r[3]); put(t,r,0,0); t.translate(W,0); t.scale(-1,1); put(t,r,0,0); if(col){t.globalCompositeOperation='source-atop'; t.fillStyle=col; t.fillRect(0,0,W,r[3]);} return pxUp(t.canvas,0,0,W,r[3],k);});
  const fr=at.flame[0], flame=[-2,-1,0,1,2].map(n=>{const t=cv(24,fr[3]); for(let y=0;y<fr[3];y++)t.drawImage(A.img,fr[0],fr[1]+y,fr[2],1,4+Math.round(n*Math.pow((fr[3]-y)/fr[3],1.5)),y,fr[2],1); return pxUp(t.canvas,0,0,24,fr[3],k);});
  const ch=at.chain[0];
  A.big={k,w:g.w,tx:g.tx,per:PER,band:pxUp(q.canvas,0,0,AW,H,k),niche:sp(at.niche)[0],skull:sp(at.skull),dark:at.skull.map(r=>tint(r,'rgba(3,4,6,.62)')),flame,lan:sp(at.lantern),
    out:at.lantern.map(r=>tint(r,'rgba(3,4,5,.8)')),chain:pxUp(A.img,ch[0],ch[1],ch[2],ch[3],k/2),fume:fume(''),far:fume('rgba(12,9,22,.45)'),wisp:sp(at.wisp)};
  return A.big;
}
/* a piece drawn in device pixels on a canvas whose units are CSS px, its corner on a whole device pixel */
function pxPut(c,im,x,y){c.drawImage(im,Math.round(x*DPR)/DPR,Math.round(y*DPR)/DPR,im.width/DPR,im.height/DPR);}
/* a ring of art pixels, each z across */
function pxRound(c,x,y,r,z,col){c.fillStyle=col; const n=Math.max(12,Math.ceil(r*TAU/z*1.4)); let lx=1e9, ly=1e9; for(let i=0;i<n;i++){const a=i/n*TAU, X=Math.round((x+Math.cos(a)*r)/z), Y=Math.round((y+Math.sin(a)*r)/z); if(X===lx&&Y===ly)continue; lx=X; ly=Y; c.fillRect(X*z-z/2,Y*z-z/2,z,z);}}
/* the skull in niche k of storey j */
function smoSkull(j,k){return Math.floor(hash(j,k,98)*6);}
function drawSmother(c,w,h,tm){
  const C=DESC, W=w/DPR, H=h/DPR, g=smoLay(W,H), s=g.s, still=reduceMotion, lite=gfxLite, sp=dscSprites(60*s), F2=smoSprites(), M=mirSprites();
  /* Pixel chosen: the columbarium's sheet (Criss: C); the wicks' light (pool, halo, the flame's strength), the fumes' height and the
     places are as they are */
  const A=DSC_PX.smother, B=dscPix('smother')?smotherBig(g):null, K=B?B.k/DPR:0;
  const {tx,tw,cx,lampY,rowY}=g, Hs=H, yOf=j=>rowY+(j-C.pos)*Hs;
  c.setTransform(1,0,0,1,0,0); c.globalAlpha=1; c.globalCompositeOperation='source-over';
  c.fillStyle='#050607'; c.fillRect(0,0,w,h);
  c.setTransform(DPR,0,0,DPR,0,0);
  if(C.shake>0&&!still){const a=C.shake*s*3; c.translate(Math.sin(tm*61)*a,Math.cos(tm*47)*a);}
  /* the tube: courses on its back wall rising as the lantern sinks; stone blocks beyond its sides */
  if(B){const bh=B.band.height/DPR, y0=-(((C.pos*Hs)%bh+bh)%bh); for(let y=y0;y<H;y+=bh)pxPut(c,B.band,0,y);}
  const crs=34*s, off=((C.pos*Hs)%crs+crs)%crs, px=Math.max(1,s);
  if(!B){
  c.fillStyle='#1B2124'; c.fillRect(tx,0,tw,H);
  c.fillStyle='rgba(0,0,0,.42)';
  for(let y=-off;y<H;y+=crs){c.fillRect(tx,y,tw,px);
    if(!lite){const k=Math.round((y+off+C.pos*Hs)/crs)&1; for(let x=tx+(k?crs*.9:crs*.35);x<tx+tw;x+=crs*1.8)c.fillRect(x,y,px,crs);}}
  c.fillStyle='#121618'; c.fillRect(0,0,tx,H); c.fillRect(tx+tw,0,W-tx-tw,H);
  if(!lite){c.fillStyle='rgba(6,8,9,.7)'; for(let y=-off;y<H;y+=crs*1.3){c.fillRect(0,y,tx,px); c.fillRect(tx+tw,y,W-tx-tw,px);}}
  c.fillStyle='rgba(0,0,0,.45)'; c.fillRect(tx,0,10*s,H); c.fillRect(tx+tw-10*s,0,10*s,H);
  }
  /* the fumes' height: rising through a plume, draining away as the lantern sinks to the next */
  const P=C.i>=0&&C.i<SMO_PLUMES?C.pl[C.i]:null;
  const fp=C.sub==='plume'&&P?Math.min(1,C.pt/P.rise):C.fumeEnd*(1-clamp(C.gt/SMO_GAP,0,1));
  /* the lantern's own light on the wall, thinner as the fumes close in */
  const lampK=1-.65*fp*fp*fp;
  c.save(); c.globalCompositeOperation=lite?'source-over':'lighter';
  let gw=62*s*lampK; c.globalAlpha=.5*lampK; c.drawImage(sp.warm,cx-gw,lampY-gw,gw*2,gw*2); c.restore();
  /* the niches of every storey on screen, and their wicks */
  const nw=58*s, nr=nw/2;
  for(let j=Math.max(0,Math.floor(C.pos));j<=Math.min(SMO_PLUMES-1,Math.ceil(C.pos)+1);j++){
    const by=yOf(j); if(by<-120*s||by>H+120*s)continue;
    const nTop=by-86*s, nBot=by+16*s, here=j===C.i&&C.sub==='plume', ws=C.pl[j].ws;
    const ramp=here?clamp(C.pt/.4,0,1):0;
    for(let k=0;k<SMO_WICKS;k++){
      const x=smoX(g,k), x0=x-nr, sk=B?smoSkull(j,k):0, sy=by-(A.candle-2)*K;
      if(B){pxPut(c,B.niche,x-B.niche.width/DPR/2,by+(A.base-A.candle+2-A.sill)*K);
        pxPut(c,B.dark[sk],x-24*K,sy);
        if(here&&C.lit[k]){c.globalAlpha=Math.min(1,(.08+.22*smoB(ws[k],C.pt))*ramp); pxPut(c,B.skull[sk],x-24*K,sy); c.globalAlpha=1;}}
      else{c.beginPath(); c.moveTo(x0,nBot); c.lineTo(x0,nTop+nr); c.arc(x,nTop+nr,nr,Math.PI,TAU); c.lineTo(x0+nw,nBot); c.closePath();
      c.fillStyle='#040506'; c.fill(); c.strokeStyle='rgba(54,64,69,.9)'; c.lineWidth=1.5; c.stroke();}
      if(here&&C.lit[k]){
        const b=smoB(ws[k],C.pt), fl=still?0:1;
        const sway=fl*(Math.sin(tm*7+k*2.1)*1.2+Math.sin(tm*13+k)*.6)*s, jit=1+fl*.03*Math.sin(tm*11+k*1.7);
        const hh=36*s*ramp*jit, fw=9.6*s;
        /* the three cues, all rising with brightness: the pool on the wall, the halo, the flame's own strength */
        c.save(); c.globalCompositeOperation=lite?'source-over':'lighter';
        gw=(30+24*b)*s; c.globalAlpha=Math.min(1,(.07+.075*b)/.85*ramp); c.drawImage(sp.warm,x-gw,by-30*s-gw*1.15,gw*2,gw*2.3);
        gw=(20+17*b)*s; c.globalAlpha=Math.min(1,(.25+.14*b)/.85*ramp); c.drawImage(sp.warm,x+sway*.5-gw,by-hh*.5-gw,gw*2,gw*2);
        c.restore();
        if(hh>1&&B){const im=B.flame[clamp(Math.round(sway/s),-2,2)+2]; c.globalAlpha=Math.min(1,.45+.19*b)*ramp; pxPut(c,im,x-12*K,by-A.foot*K); c.globalAlpha=1;}
        else if(hh>1){c.save(); c.globalAlpha=Math.min(1,.45+.19*b); c.translate(x,by); c.transform(1,0,-sway/hh,1,0,0);
          c.drawImage(F2.flame,-fw*1.07,-hh,fw*2.13,hh); c.restore();}
      }
      if(B){c.fillStyle='#0b0908'; c.fillRect(x-K,by-K,2*K,3*K);}
      else{c.fillStyle='#6b6454'; c.fillRect(x-3.5*s,by,7*s,9*s);}
      const age=C.t-C.out[k];
      if(j===C.i&&!(here&&C.lit[k])&&age>=0&&age<1.3){c.fillStyle='rgba(218,90,75,'+(.9*(1-age/1.3))+')'; if(B)c.fillRect(x-K,by-2*K,2*K,2*K); else{c.beginPath(); c.arc(x,by-.5*s,2.4*s,0,TAU); c.fill();}}
      if(here&&C.press&&C.press.k===k){c.strokeStyle=C.press.on?'rgba(228,221,204,.55)':'rgba(139,146,148,.25)'; c.lineWidth=1.5; c.beginPath(); c.arc(x,g.cy,g.R,0,TAU); c.stroke();}
    }
  }
  /* smoke from a snuffed wick; a ring the colour of a wound when it was the wrong one */
  for(const p of C.puffs){const age=C.t-p.t0, x=smoX(g,p.k), by=yOf(p.i); if(age<0||age>1.4)continue;
    if(B){c.globalAlpha=.6*(1-age/1.4); const im=B.wisp[Math.min(7,Math.floor(age/1.4*8))]; pxPut(c,im,x-12*K,by-36*K-(still?0:age*9*s)); c.globalAlpha=1;
      /* the wrong wick: its skull's eyes light, and a ring the colour of a wound */
      if(!p.ok){const e=A.eyes[smoSkull(p.i,p.k)], y=by+(e[2]-A.candle+2)*K; c.fillStyle='rgba(236,84,62,'+Math.min(1,2*(1-age/1.4))+')';
        for(let q=0;q<2;q++)c.fillRect(x+(e[q]-25)*K,y-K,2*K,2*K);
        if(age<.7)pxRound(c,x,by-22*s,(10+age*55)*s,2*K,'rgba(218,90,75,'+(.85*(1-age/.7))+')');}
      continue;}
    const a=.3*(1-age/1.4); c.fillStyle='rgba(139,146,148,'+a+')';
    for(let q=0;q<4;q++){c.beginPath(); c.arc(x+(still?0:Math.sin(age*3+q*1.9)*5*s),by-6*s-age*(24+q*6)*s,(5+age*17+q*3)*s,0,TAU); c.fill();}
    if(!p.ok&&age<.7){c.strokeStyle='rgba(218,90,75,'+(.85*(1-age/.7))+')'; c.lineWidth=3*s; c.beginPath(); c.arc(x,by-22*s,(10+age*55)*s,0,TAU); c.stroke();}}
  /* the fumes: black from below to just over the flames, a ragged front with a bruise at its edge */
  if(fp>.002){
    const yb=H, top=rowY-44*s, fy=yb-(yb-top)*fp, tt=still?0:tm;
    /* in pixels: the same height, the same dark over it; its front is two banks of smoke rolling across one another */
    if(B){const n=B.fume.length, fi=still?0:Math.floor(tm*5)%(2*n-2), im=fi<n?fi:2*n-2-fi, W2=B.fume[0].width/DPR, hh=B.fume[0].height/DPR, y1=fy-A.front*K, o1=still?0:tm*7*s, o2=still?0:tm*4*s;
      c.save(); c.beginPath(); c.rect(tx,0,tw,H); c.clip();
      c.globalAlpha=.65; for(let x=tx-(((-o2+W2*.31)%W2)+W2)%W2;x<tx+tw;x+=W2)pxPut(c,B.far[im],x,y1+2*K);
      c.globalAlpha=1; c.fillStyle='#050508'; c.fillRect(tx,y1+hh+2*K-1,tw,Math.max(0,yb-y1-hh-2*K+1));
      for(let x=tx-((o1%W2)+W2)%W2;x<tx+tw;x+=W2)pxPut(c,B.fume[n-1-im],x,y1+8*K);
      /* deeper, the smoke only just shows */
      if(!lite)for(let m=1,y=y1+38*K;y<yb&&m<7;m++,y+=34*K){c.globalAlpha=.4/m; const o=(o1*(m&1?-.6:.6)+W2*.37*m)%W2; for(let x=tx-(o+W2)%W2;x<tx+tw;x+=W2)pxPut(c,B.far[(im+m)%n],x,y);}
      c.globalAlpha=1;
      c.restore();}
    else{
    c.save(); c.translate(0,fy-46*s); c.scale(1,-1); c.drawImage(M.fade,tx,-76*s,tw,76*s); c.restore();
    c.fillStyle='rgba(4,5,6,.97)'; c.fillRect(tx,fy+30*s,tw,Math.max(0,yb-fy));
    const L=[[-12,0,'rgba(75,58,104,.32)'],[0,1.9,'rgba(4,5,6,.6)'],[10,3.7,'rgba(4,5,6,.55)']];
    for(let n=0;n<3;n++){c.beginPath(); c.moveTo(tx,yb);
      for(let x=0;x<=tw;x+=8)c.lineTo(tx+x,fy+L[n][0]*s+Math.sin(x*.035+tt*(1.1+n*.4)+L[n][1])*9*s+Math.sin(x*.09-tt*1.7+L[n][1])*3*s);
      c.lineTo(tx+tw,yb); c.closePath(); c.fillStyle=L[n][2]; c.fill();}
    c.restore();
    }
  }
  /* the floor below, as the lantern lets out of the tube */
  const fl=FLOORS[C.f1], ey=yOf(SMO_PLUMES)-40*s;
  if(ey<H+40&&fl){c.save(); c.globalAlpha=clamp(1-(ey-lampY)/(H*.6),0,1)*.9; c.textAlign='center'; c.textBaseline='middle';
    c.font='700 '+Math.round(30*s)+'px "Grenze Gotisch", Georgia, serif'; c.fillStyle='#EDB45A'; c.fillText(fl.name,cx,ey);
    c.font='500 '+Math.round(13*s)+'px "DM Mono", monospace'; c.fillStyle='#8B9294'; c.fillText(('Floor '+(C.f1+1)+' of '+FLOORS.length).toUpperCase(),cx,ey+28*s); c.restore();}
  /* the chain and the lantern: a hood, barred glass, dimmer as the smoke comes up */
  if(B){const ly=lampY-A.glass*K, f=still?0:Math.floor(tm*7)%4, im=f===3?1:f, ch=B.chain, hh=ch.height/DPR;
    for(let y=ly+5*K-hh;y>-hh;y-=hh)pxPut(c,ch,cx-ch.width/DPR/2,y);
    pxPut(c,B.lan[im],cx-24*K,ly); c.globalAlpha=1-lampK; pxPut(c,B.out[im],cx-24*K,ly); c.globalAlpha=1;}
  const u=60*s; if(!B){c.strokeStyle='#3a342e'; c.lineWidth=Math.max(1,u*.035);
  for(let yy=lampY-u*.56,k=0;yy>-u*.3;yy-=u*.17,k++){c.beginPath(); c.ellipse(cx,yy,k&1?u*.022:u*.055,u*.09,0,0,TAU); c.stroke();}
  c.fillStyle='#1c1814'; c.beginPath(); c.moveTo(cx-u*.1,lampY-u*.48); c.lineTo(cx+u*.1,lampY-u*.48); c.lineTo(cx+u*.27,lampY-u*.17); c.lineTo(cx-u*.27,lampY-u*.17); c.closePath(); c.fill();
  c.fillStyle='#e8b464'; c.fillRect(cx-u*.17,lampY-u*.17,u*.34,u*.3);
  c.fillStyle='#fff0c8'; c.fillRect(cx-u*.08,lampY-u*.1,u*.16,u*.16);
  c.fillStyle='rgba(5,6,7,'+(1-lampK)*.8+')'; c.fillRect(cx-u*.17,lampY-u*.17,u*.34,u*.3);
  c.fillStyle='#211b16'; for(const bx of [-.17,-.06,.03,.14])c.fillRect(cx+bx*u,lampY-u*.17,u*.03,u*.3);
  c.fillStyle='#1c1814'; c.beginPath(); c.moveTo(cx-u*.2,lampY+u*.13); c.lineTo(cx+u*.2,lampY+u*.13); c.lineTo(cx+u*.11,lampY+u*.25); c.lineTo(cx-u*.11,lampY+u*.25); c.closePath(); c.fill();}
  /* what became of the plume, said once in the smoke as the lantern sinks on */
  if(C.msg&&C.sub==='gap'){c.save(); c.globalAlpha=Math.min(1,(SMO_GAP-C.gt)/.5,C.gt/.15); c.textAlign='center'; c.textBaseline='middle';
    c.font='700 '+Math.round(26*s)+'px "Grenze Gotisch", Georgia, serif'; c.fillStyle=C.msg==='Clean.'?'#E4DDCC':'#DA5A4B';
    c.fillText(C.msg,cx,rowY+(H-rowY)*.42); c.restore();}
  c.setTransform(1,0,0,1,0,0);
  if(lite){const vw=Math.max(w,h)*1.1; c.globalAlpha=.45; c.drawImage(sp.vig,w/2-vw,lampY*DPR-vw,vw*2,vw*2); c.globalAlpha=1;}
  if(!B){c.strokeStyle='#2A3236'; c.lineWidth=2*DPR; c.strokeRect(tx*DPR,-4,tw*DPR,h+8);}
  if(C.flash>0){c.fillStyle='rgba(218,90,75,'+(.12*C.flash)+')'; c.fillRect(0,0,w,h);}
}
/* the Grimoire's picture of The Smothering: three wicks in their niches, one bright, one middling, one faint, over the smoke */
function smotherIcon(c,n){
  const sp=dscSprites(n/2), F2=smoSprites(), xs=[.27,.5,.73], bs=[1.95,1,2.5], s=n/150, by=n*.66;
  for(let k=0;k<3;k++){const x=n*xs[k], b=bs[k], nr=n*.09;
    c.fillStyle='#040506'; c.beginPath(); c.moveTo(x-nr,by+n*.06); c.lineTo(x-nr,by-n*.2); c.arc(x,by-n*.2,nr,Math.PI,TAU); c.lineTo(x+nr,by+n*.06); c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation='lighter'; let gw=(20+17*b)*s*1.4; c.globalAlpha=Math.min(1,(.25+.14*b)/.85); c.drawImage(sp.warm,x-gw,by-n*.08-gw,gw*2,gw*2); c.restore();
    c.save(); c.globalAlpha=Math.min(1,.45+.19*b); c.drawImage(F2.flame,x-n*.035,by-n*.17,n*.07,n*.17); c.restore();
    c.fillStyle='#6b6454'; c.fillRect(x-n*.012,by,n*.024,n*.03);}
  c.fillStyle='rgba(75,58,104,.45)'; c.beginPath(); c.moveTo(n*.08,n*.92);
  for(let x=.08;x<=.92;x+=.04)c.lineTo(n*x,n*(.8+Math.sin(x*14)*.025)); c.lineTo(n*.92,n*.92); c.closePath(); c.fill();
}

