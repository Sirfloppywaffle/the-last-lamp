/* render()'s own lists, kept between frames: the creatures and the towers back to front, what is seen, and the draw list with its
   pool of entries. It used to copy and sort both arrays, make a Set and an object per thing, every frame (rule 17) */
const R_FS=[], R_TS=[], R_SEEN=new Set(), R_ITEMS=[], R_POOL=[]; let R_N=0;
const rByY=(a,b)=>a.y-b.y;
function rItem(y,k,o){const it=R_POOL[R_N]||(R_POOL[R_N]={y:0,k:0,o:null}); R_N++; it.y=y; it.k=k; it.o=o; return it;}
function render(){
  const s=T*DPR;
  let sx=0, sy=0;
  if(F.shake>0&&!reduceMotion){sx=rnd(-1,1)*F.shake*8*DPR; sy=rnd(-1,1)*F.shake*8*DPR;}
  const tm=F.time;
  g.setTransform(1,0,0,1,0,0);
  /* on a floor turned inside out, a pier rises under what was just built and sinks where it was taken down; on a floor with columns, the
     column beside it breaks to its base and stands whole again (pierSig) */
  if(PIX.track&&pixOn()&&pierSig()!==PIX.pierSig)pixPiers();
  g.fillStyle='#050607'; g.fillRect(0,0,cv.width,cv.height);
  g.drawImage(floorCv,sx,sy);
  g.setTransform(s,0,0,s,sx,sy);

  const pxb=pixOn();
  if(PIX.water&&!gfxLite&&!reduceMotion&&pxb)pixWater(g,tm);
  if(PIX.anims.length&&!gfxLite&&!reduceMotion&&pxb)pixAnim(g,tm,false);
  const due=riftDue(); if(pxb)drawRifts(tm,due,true);
  if(F.water&&F.water.size){if(pxb)pixFlood(tm,false); else drawWater(tm,false);}
  /* a Signal Mirror's beam, laid along the ground (on a pixel floor, a layer of art pixels) */
  if(F.beams&&F.beams.length&&pxb)pixBeams(g,tm);
  else if(F.beams&&F.beams.length){g.save(); g.globalCompositeOperation='lighter'; g.lineCap='round';
    for(const b of F.beams){if(!b.bounce){g.strokeStyle='rgba(255,214,140,.13)'; g.lineWidth=.14; g.beginPath(); g.moveTo(F.lx,F.ly); g.lineTo(b.x0,b.y0); g.stroke();}
      g.globalAlpha=b.bounce?.6:1;
      const gr=g.createLinearGradient(b.x0,b.y0,b.x1,b.y1); gr.addColorStop(0,'rgba(255,214,140,.32)'); gr.addColorStop(1,'rgba(255,170,80,.04)');
      g.strokeStyle=gr; g.lineWidth=.62; g.beginPath(); g.moveTo(b.x0,b.y0); g.lineTo(b.x1,b.y1); g.stroke();
      g.strokeStyle='rgba(255,240,200,'+(.22+.1*Math.sin(tm*7+b.x0))+')'; g.lineWidth=.09; g.beginPath(); g.moveTo(b.x0,b.y0); g.lineTo(b.x1,b.y1); g.stroke();}
    g.restore();}
  /* burning pitch */
  if(pxb)pixPools(tm);
  else for(const p of F.pools){
    const a=clamp(p.t/p.max,0,1), fl=.85+.15*Math.sin(tm*12+p.x*3);
    const pg=g.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);
    pg.addColorStop(0,'rgba(255,200,90,'+(.45*a*fl)+')'); pg.addColorStop(.5,'rgba(224,90,30,'+(.32*a)+')'); pg.addColorStop(1,'rgba(120,30,10,0)');
    g.fillStyle=pg; g.beginPath(); g.ellipse(p.x,p.y,p.r,p.r*.8,0,0,TAU); g.fill();
  }
  /* Salt Flats: a pale crust between two bridged circles. Tallow of Saints: the blessed edge of the lamp's light.
     Sealing Wax: a red seal under each sealed ward */
  const ls=lstat();
  if(pxb)pixGroundMarks(tm,ls);
  else{
  if(F.bridgePairs&&F.bridgePairs.length){g.save(); g.lineCap='round';
    for(const [a,b] of F.bridgePairs){if(a.dead||b.dead)continue;
      g.strokeStyle='rgba(236,232,222,.16)'; g.lineWidth=.34; g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.stroke();
      g.strokeStyle='rgba(236,232,222,.4)'; g.lineWidth=.04; g.setLineDash([.06,.09]); g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.stroke(); g.setLineDash([]);}
    g.restore();}
  if(has('tallow')){const R=lampRadius(); g.strokeStyle='rgba(255,214,140,.2)'; g.lineWidth=.03;
    g.beginPath(); g.arc(F.lx,F.ly,R,0,TAU); g.stroke(); g.beginPath(); g.arc(F.lx,F.ly,Math.max(.2,R-TALLOW_RIM),0,TAU); g.stroke();}
  if(has('wax'))for(const t of F.towers)if(t.sealed&&!t.dead){g.strokeStyle='rgba(170,40,40,.75)'; g.lineWidth=.05; g.beginPath(); g.ellipse(t.x,t.y+.22,.36,.17,0,0,TAU); g.stroke();}
  if(selTower){
    const R=towerRange(selTower);
    if(R){g.strokeStyle='rgba(237,180,90,.55)'; g.lineWidth=.035; g.setLineDash([.12,.1]); g.beginPath(); g.arc(selTower.x,selTower.y,R,0,TAU); g.stroke(); g.setLineDash([]);}
  }
  if(ls.fire){
    g.strokeStyle='rgba(224,102,46,'+(.35+.15*Math.sin(tm*9))+')'; g.lineWidth=.05; g.setLineDash([.08,.12]);
    g.beginPath(); g.arc(F.lx,F.ly,ls.fire.r,0,TAU); g.stroke(); g.setLineDash([]);
  }
  }

  /* everything standing on the floor is drawn back to front, so nearer things overlap farther ones */
  const fs=R_FS; fs.length=0; for(let i=0,n=F.foes.length;i<n;i++)fs.push(F.foes[i]); fs.sort(rByY);
  const seen=R_SEEN; seen.clear();
  for(const e of fs){
    if(e.px!==undefined){const d=e.x-e.px; if(Math.abs(d)>.0015)e.face=d>0?1:-1;}
    e.px=e.x;
    if(canSee(e))seen.add(e);
  }
  for(const e of seen)drawGroundShadow(g,e.x,e.y,e.def.r*foeScale(e),F.lx,F.ly,e.def.fly);
  /* the Many-Mouthed's own, when seen: the reach of a Choir-Husk's veil, and of a Gibberer's chatter */
  if(pxb){const rm=reduceMotion;
    /* the Pallbearer's guard: a pale ring, drawn round and to scale, as a ward's range is: what stands inside it is guarded */
    for(const b of F.bearers||[])if(seen.has(b)){g.fillStyle='rgba(232,222,190,'+(.62+.12*Math.sin(tm*2+b.wob))+')'; const a=rm?0:-tm*.2; pixArc(g,b.x,b.y,GUARD_R,GUARD_R,a,a+TAU,5,4,1);}
    for(const h of F.husks)if(seen.has(h)){g.fillStyle='rgba(150,160,140,'+(.22+.08*Math.sin(tm*2+h.wob))+')'; const a=rm?0:tm*.25; pixArc(g,h.x,h.y+.05,HUSK_R,HUSK_R*.62,a,a+TAU,3,4,1);}
    for(const gb of F.gibs)if(seen.has(gb)){g.fillStyle='rgba(214,150,136,'+(.32+.1*Math.sin(tm*9+gb.wob))+')'; const a=rm?0:tm*.3; pixArc(g,gb.x,gb.y+.04,GIB_R,GIB_R*.62,a,a+TAU,3,4,1);}}
  else{
  for(const b of F.bearers||[])if(seen.has(b)){const a=reduceMotion?0:-tm*.2; g.strokeStyle='rgba(232,222,190,'+(.55+.1*Math.sin(tm*2+b.wob))+')'; g.lineWidth=.035; g.setLineDash([.09,.13]);
    g.beginPath(); g.ellipse(b.x,b.y,GUARD_R,GUARD_R,0,a,a+TAU); g.stroke(); g.setLineDash([]);}
  for(const h of F.husks)if(seen.has(h)){g.strokeStyle='rgba(150,160,140,'+(.22+.08*Math.sin(tm*2+h.wob))+')'; g.lineWidth=.035; g.setLineDash([.09,.13]);
    g.beginPath(); g.ellipse(h.x,h.y+.05,HUSK_R,HUSK_R*.62,0,tm*.25,tm*.25+TAU); g.stroke(); g.setLineDash([]);}
  for(const gb of F.gibs)if(seen.has(gb)){g.strokeStyle='rgba(214,150,136,'+(.32+.1*Math.sin(tm*9+gb.wob))+')'; g.lineWidth=.03; g.setLineDash([.09,.13]);
    g.beginPath(); g.ellipse(gb.x,gb.y+.04,GIB_R,GIB_R*.62,0,tm*.3,tm*.3+TAU); g.stroke(); g.setLineDash([]);}}
  const ts=R_TS; ts.length=0; for(let i=0,n=F.towers.length;i<n;i++)ts.push(F.towers[i]); ts.sort(rByY);
  const items=R_ITEMS; items.length=0; R_N=0;
  for(const t of ts){
    if(t.kind==='ward'&&(t.type==='salt'||t.type==='trap'||t.type==='grasp')){drawWard(g,t,tm,false); continue;}
    /* a Bell Wire lies across the path like salt. The Bellringer's are drawn over the dark instead, with the path she hears; any other
       kit's (one that has learned hers) is drawn here, or it would not show at all */
    if(t.type==='bellwire'){if(!bellKit())drawWard(g,t,tm,false); continue;}
    if(t.kind==='ward'&&t.type==='effigy'&&!t.dark&&pxb){g.fillStyle='rgba(150,230,120,'+(.16+.06*Math.sin(tm*2))+')'; const a=reduceMotion?0:tm*.1, R=wstat(t).range; pixArc(g,t.x,t.y,R,R,a,a+TAU,5,4,1);}
    else if(t.kind==='ward'&&t.type==='effigy'&&!t.dark){g.strokeStyle='rgba(150,230,120,'+(.16+.06*Math.sin(tm*2))+')'; g.lineWidth=.03; g.setLineDash([.16,.12]); g.beginPath(); g.arc(t.x,t.y,wstat(t).range,tm*.1,tm*.1+TAU); g.stroke(); g.setLineDash([]);}
    items.push(rItem(t.y+.05,0,t));
  }
  items.push(rItem(F.ly+.05,1,null));
  for(const e of fs)if(seen.has(e))items.push(rItem(e.y,2,e));
  items.sort(rByY);
  for(const it of items){
    if(it.k===0){const t=it.o; if(t.kind==='ward'){drawWard(g,t,tm,false); if(t.ph)drawPhantom(t,tm);
        /* a ward a seen Gibberer is slowing is ringed in pink */
        for(const gb of F.gibs)if(seen.has(gb)&&dst(t.x,t.y,gb.x,gb.y)<=GIB_R&&pxb){g.fillStyle='rgba(224,140,124,'+(.7+.2*Math.sin(tm*6))+')'; const a=reduceMotion?0:-tm; pixArc(g,t.x,t.y+.1,.34,.2,a,a+TAU,2,2,1); break;}
        else if(seen.has(gb)&&dst(t.x,t.y,gb.x,gb.y)<=GIB_R){g.strokeStyle='rgba(224,140,124,'+(.7+.2*Math.sin(tm*6))+')'; g.lineWidth=.035; g.setLineDash([.07,.06]); g.beginPath(); g.ellipse(t.x,t.y+.1,.34,.2,0,-tm,-tm+TAU); g.stroke(); g.setLineDash([]); break;}}
        else drawHorror(g,t,tm,true);}
    else if(it.k===1){drawLamp(g,F.lx,F.ly,tm,1,kit(),true);}
    else{
      const e=it.o;
      const yy=e.y+(e.def.fly?Math.sin((tm+e.wob)*2.2)*.06-.14:0);
      const drawR=e.def.r*foeScale(e);
      let rim=null;
      if(!gfxLite){
        let best=null, bd=1e9;
        for(const L of F.L){const d=dst(e.x,e.y,L.x,L.y)-L.r; if(d<bd){bd=d; best=L;}}
        if(best){const dx=best.x-e.x, dy=best.y-e.y, d=Math.hypot(dx,dy)||1; rim={dx:dx/d*.04, dy:dy/d*.035, a:clamp(.95-d/(best.r+1.2)*.8,0,.85)};}
      }
      const lx=F.lx-e.x, ly=F.ly-e.y, ld=Math.hypot(lx,ly)||1;
      drawCreature(g,e.type,e.x,yy,drawR,tm,{ph:e.wob,face:e.face||1,rim,look:[lx/ld,ly/ld],flash:e.hitT*3,walk:e.d,foe:e});
      if(e.sack>0){const sr=Math.min(.32,.08+e.sack*.004); g.fillStyle='rgba(214,176,90,.85)'; if(pxb)pixEll(g,e.x-(e.face||1)*drawR*1.3,yy+drawR*.7,sr,sr*.8); else{g.beginPath(); g.ellipse(e.x-(e.face||1)*drawR*1.3,yy+drawR*.7,sr,sr*.8,0,0,TAU); g.fill();} g.fillStyle='rgba(255,236,170,.9)'; g.font='bold .22px sans-serif'; g.textAlign='center'; g.fillText(e.sack,e.x-(e.face||1)*drawR*1.3,yy+drawR*.7+.07);}
      if(pxb)pixFoeMarks(e,yy,drawR,tm,0);
      else if(e.hex){g.strokeStyle='rgba(150,230,120,.6)'; g.lineWidth=.025; g.setLineDash([.06,.05]); g.beginPath(); g.ellipse(e.x,e.y+drawR*.55,drawR*.95,drawR*.4,0,tm*1.5,tm*1.5+TAU); g.stroke(); g.setLineDash([]);}
      if(e.kindleT>0&&pxb)pixKindle(g,e.x,yy,drawR,tm);
      else if(e.kindleT>0){for(let k=0;k<3;k++){const f=(tm*2.6+k*.37)%1, fx=e.x+(k-1)*drawR*.45, fy=yy-drawR*(.3+f*.9);
        g.fillStyle='rgba('+(k===1?'255,214,140':'255,130,50')+','+(.85*(1-f))+')'; g.beginPath(); g.arc(fx,fy,drawR*.2*(1-f*.6),0,TAU); g.fill();}}
      if(pxb)pixFoeMarks(e,yy,drawR,tm,1);
      else{
      if(e.bleedT>0){g.fillStyle='#b81e1e'; for(let k=0;k<2;k++){g.beginPath(); g.arc(e.x-.08+k*.16,yy+e.def.r*.2+((tm*1.6+k*.5)%1)*.25,.025,0,TAU); g.fill();}}
      if(e.pinT>0){g.strokeStyle='rgba(200,190,170,.85)'; g.lineWidth=.03; g.beginPath(); g.moveTo(e.x-.2,e.y+e.def.r*.7); g.lineTo(e.x+.12,e.y-e.def.r*.2); g.stroke();}
      if(e.flenseT>0){g.strokeStyle='rgba(218,90,75,.7)'; g.lineWidth=.02; for(let k=0;k<3;k++){g.beginPath(); g.moveTo(e.x-.12+k*.1,yy-e.def.r*.3); g.lineTo(e.x-.06+k*.1,yy+e.def.r*.1); g.stroke();}}
      }
      /* tangled in a whaling net */
      if(e.tangleT>0&&pxb&&pixTangle(g,e.x,yy,drawR,Math.min(.9,e.tangleT))){}
      else if(e.tangleT>0){const R=drawR, al=Math.min(.9,e.tangleT); g.save(); g.lineCap='round';
        for(const [w,col] of [[.05,'rgba(28,20,12,'+(.5*al)+')'],[.024,'rgba(196,166,116,'+al+')']]){g.strokeStyle=col; g.lineWidth=w;
          g.beginPath(); g.ellipse(e.x,yy,R*1.02,R*.42,.5,0,TAU); g.stroke();
          g.beginPath(); g.ellipse(e.x,yy-R*.1,R*.9,R*.38,-.7,0,TAU); g.stroke();
          g.beginPath(); g.moveTo(e.x-R*.8,yy+R*.5); g.quadraticCurveTo(e.x,yy-R*.2,e.x+R*.8,yy+R*.45); g.stroke();}
        g.fillStyle='rgba(120,92,56,'+al+')'; for(const [kx,ky] of [[.35,.18],[-.4,-.15],[.05,-.32]]){g.beginPath(); g.arc(e.x+kx*R,yy+ky*R,.03,0,TAU); g.fill();}
        g.restore();}
      if(pxb)pixFoeMarks(e,yy,drawR,tm,2);
      else{
      if(F.named===e.type){g.strokeStyle='rgba(106,169,159,.8)'; g.lineWidth=.03; g.beginPath(); g.ellipse(e.x,e.y+e.def.r*.55,e.def.r+.12,(e.def.r+.12)*.45,0,0,TAU); g.stroke();}
      if(e.poisonT>0){g.fillStyle='#9BC23E'; for(let k=0;k<3;k++){g.beginPath(); g.arc(e.x-.15+k*.15,yy-e.def.r-.05-((tm*2+k*.3)%1)*.2,.03,0,TAU); g.fill();}}
      if(e.stunT>0){g.strokeStyle='rgba(236,232,222,.75)'; g.lineWidth=.025; g.setLineDash([.05,.05]); g.beginPath(); g.ellipse(e.x,yy-e.def.r-.08,e.def.r*.6,.08,tm*2,0,TAU); g.stroke(); g.setLineDash([]);}
      if(e.hp<e.max){
        const w=Math.max(.4,e.def.r*2), bx=e.x-w/2, by=yy-e.def.r*1.15-.2;
        g.fillStyle='rgba(0,0,0,.65)'; g.fillRect(bx-.01,by-.01,w+.02,.085);
        g.fillStyle=e.def.boss||e.def.elite?'#DA5A4B':'#E4DDCC'; g.fillRect(bx,by,w*clamp(e.hp/e.max,0,1),.065);
      }
      }
    }
  }
  if(pxb&&selTower){g.fillStyle='rgba(237,180,90,.7)'; const sc=selTower===F.lamp; pixBox(g,(sc?F.lampC:selTower.c)+.0625,(sc?F.lampR:selTower.r)+.0625,.875,1);}
  else if(selTower===F.lamp){g.strokeStyle='rgba(237,180,90,.7)'; g.lineWidth=.04; g.strokeRect(F.lampC+.05,F.lampR+.05,.9,.9);}
  else if(selTower){g.strokeStyle='rgba(237,180,90,.7)'; g.lineWidth=.04; g.strokeRect(selTower.c+.05,selTower.r+.05,.9,.9);}

  for(const sh of F.shots){
    if(pxb){pixShot(sh); continue;}
    if(sh.k==='bolt'||sh.k==='pierce'){
      g.save(); g.translate(sh.x,sh.y); g.rotate(sh.ang||0);
      g.strokeStyle='rgba(230,220,200,.25)'; g.lineWidth=.03; g.beginPath(); g.moveTo(-.5,0); g.lineTo(-.15,0); g.stroke();
      g.fillStyle='#6a4a2c'; g.fillRect(-.2,-.022,.3,.044);
      g.fillStyle=sh.k==='pierce'?'#fff4d0':'#d8d2c4'; g.beginPath(); g.moveTo(.08,-.07); g.lineTo(.24,0); g.lineTo(.08,.07); g.lineTo(.12,0); g.closePath(); g.fill();
      g.restore();
    }
    else if(sh.k==='lance'){
      g.strokeStyle='rgba(200,180,140,.7)'; g.lineWidth=.018; g.beginPath(); g.moveTo(sh.sx,sh.sy); g.quadraticCurveTo((sh.sx+sh.x)/2,(sh.sy+sh.y)/2+.25,sh.x,sh.y); g.stroke();
      g.save(); g.translate(sh.x,sh.y); g.rotate(sh.ang||0);
      g.fillStyle='#5a4028'; g.fillRect(-.42,-.03,.42,.06);
      g.fillStyle='#ece6d8'; g.beginPath(); g.moveTo(0,-.09); g.lineTo(.22,0); g.lineTo(0,.09); g.lineTo(.05,0); g.closePath(); g.fill();
      g.restore();
    }
    else if(sh.k==='spit'){const sg=g.createRadialGradient(sh.x-.02,sh.y-.02,0,sh.x,sh.y,.08); sg.addColorStop(0,'#e8ff9a'); sg.addColorStop(1,'#4a6a10'); g.fillStyle=sg; g.beginPath(); g.arc(sh.x,sh.y,.08,0,TAU); g.fill();}
    else if(sh.k==='tar'&&sh.t>=0){
      const p=clamp(sh.t/sh.dur,0,1), x=sh.sx+(sh.tx-sh.sx)*p, y=sh.sy+(sh.ty-sh.sy)*p-Math.sin(p*Math.PI)*.9;
      g.save(); g.globalCompositeOperation='lighter';
      const tg=g.createRadialGradient(x,y,0,x,y,.24); tg.addColorStop(0,'rgba(255,220,140,.9)'); tg.addColorStop(.4,'rgba(240,110,40,.6)'); tg.addColorStop(1,'rgba(200,60,20,0)');
      g.fillStyle=tg; g.beginPath(); g.arc(x,y,.24,0,TAU); g.fill(); g.restore();
    }
  }
  for(const f of F.fx){
    const p=f.t/f.dur;
    if(pxb&&pixFxLow(f,p))continue;
    if(f.k==='splash'){g.fillStyle='rgba(224,102,46,'+(.45*(1-p))+')'; g.beginPath(); g.arc(f.x,f.y,f.r*(.6+.4*p),0,TAU); g.fill();}
    else if(f.k==='bite'){g.strokeStyle='rgba(239,230,210,'+(1-p)+')'; g.lineWidth=.06; g.beginPath(); g.arc(f.x,f.y-.1+p*.1,.25,.2,Math.PI-.2); g.stroke(); g.beginPath(); g.arc(f.x,f.y+.1-p*.1,.25,Math.PI+.2,-.2); g.stroke();}
    else if(f.k==='beam'){g.strokeStyle='rgba(201,185,140,'+(.8*(1-p))+')'; g.lineWidth=.05; g.beginPath(); g.moveTo(f.x,f.y); g.lineTo(f.tx,f.ty); g.stroke();}
    else if(f.k==='snuff'){/* a candle put out: a curl of smoke rising from the wick */
      for(let k=0;k<3;k++){const q=clamp(p*1.2-k*.12,0,1); if(q<=0)continue; g.strokeStyle='rgba(150,150,150,'+(.5*(1-q))+')'; g.lineWidth=.04*(1-q*.5);
        g.beginPath(); g.moveTo(f.x,f.y); g.quadraticCurveTo(f.x+.12*Math.sin(k+q*4),f.y-.25*q,f.x-.05+.1*k,f.y-.6*q); g.stroke();}
    }
    else if(f.k==='shatter'){/* a creature shattering: shards of pale bronze-glass flying out and tumbling */
      g.save(); g.globalCompositeOperation='lighter';
      for(let k=0;k<10;k++){const a=k/10*TAU+f.seed, d=p*(f.r+.5)*(.6+hash(k,f.seed,3)*.6), sx=f.x+Math.cos(a)*d, sy=f.y+Math.sin(a)*d*.85-Math.sin(p*Math.PI)*.12, sz=.07*(1-p*.5), rot=a+p*6;
        g.fillStyle=k%3?'rgba(214,228,236,'+(.85*(1-p))+')':'rgba(255,214,140,'+(.8*(1-p))+')';
        g.beginPath(); g.moveTo(sx+Math.cos(rot)*sz,sy+Math.sin(rot)*sz); g.lineTo(sx+Math.cos(rot+2.3)*sz*.6,sy+Math.sin(rot+2.3)*sz*.6); g.lineTo(sx+Math.cos(rot+4)*sz*.8,sy+Math.sin(rot+4)*sz*.8); g.closePath(); g.fill();}
      g.restore();
    }
    else if(f.k==='burst'){
      const A=lit(hexRGB(f.col.length===7?f.col:'#B8433A'),-.2);
      for(let k=0;k<9;k++){const a=k/9*TAU+f.x*3, d=p*(.35+f.r*.9)*(.6+.4*((k*7)%3)/2); g.fillStyle=rgba(k%3?A:lit(A,.35),.85*(1-p)); g.beginPath(); g.arc(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d*.8-Math.sin(p*Math.PI)*.15,f.r*.16*(1-p*.6),0,TAU); g.fill();}
    }
  }

  /* drifting fog and dust, only seen where there is light */
  if(!gfxLite&&fogCv){
    /* one drifting layer, painted only where light can show it */
    let x0=COLS, y0=ROWS, x1=0, y1=0;
    for(const L of F.L){x0=Math.min(x0,L.x-L.r-.5); y0=Math.min(y0,L.y-L.r-.5); x1=Math.max(x1,L.x+L.r+.5); y1=Math.max(y1,L.y+L.r+.5);}
    x0=Math.max(0,x0); y0=Math.max(0,y0); x1=Math.min(COLS,x1); y1=Math.min(ROWS,y1);
    if(x1>x0&&y1>y0){
      g.setTransform(1,0,0,1,sx,sy);
      /* it drifts with the clock, but holds still under Reduce Motion (rule 18), as the dust below does */
      const ft=reduceMotion?0:tm, ox=-s+Math.sin(ft*.05)*s*.9, oy=-s+Math.cos(ft*.04)*s*.9, k=fogCv.width/((COLS+2)*s);
      const dx=x0*s, dy=y0*s, dw=(x1-x0)*s, dh=(y1-y0)*s;
      g.globalAlpha=.3; g.drawImage(fogCv,(dx-ox)*k,(dy-oy)*k,dw*k,dh*k,dx,dy,dw,dh); g.globalAlpha=1;
    }
    g.setTransform(s,0,0,s,sx,sy);
    g.globalCompositeOperation='lighter';
    const mt=reduceMotion?0:tm;   /* the dust holds still under Reduce Motion too */
    for(const m of MOTES){
      const x=((m.x*COLS+mt*.06*m.s+Math.sin(mt*.3+m.ph)*.4)%COLS+COLS)%COLS, y=((m.y*ROWS-mt*.04*m.s+Math.cos(mt*.25+m.ph)*.3)%ROWS+ROWS)%ROWS;
      const tw=.35+.65*Math.max(0,Math.sin(mt*1.3+m.ph));
      g.fillStyle='rgba(255,214,150,'+(.5*tw*m.z)+')'; if(pxb)g.fillRect(Math.floor(x/PXU)*PXU,Math.floor(y/PXU)*PXU,PXU,PXU); else g.fillRect(x,y,.025*m.z,.025*m.z);
    }
    g.globalCompositeOperation='source-over';
  }

  /* the dark */
  g.setTransform(1,0,0,1,0,0);
  dg.setTransform(1,0,0,1,0,0);
  dg.globalCompositeOperation='source-over';
  dg.clearRect(0,0,dark.width,dark.height);
  dg.fillStyle='rgba(2,3,7,'+(window.devNoDark ? 0 : (F.flareT>0?.25:.92))+')';
  dg.fillRect(0,0,dark.width,dark.height);
  dg.globalCompositeOperation='destination-out';
  const pxf=pixFoes();
  for(const L of F.L){
    const jit=L.lamp&&!reduceMotion?Math.sin(tm*7)*.05+Math.sin(tm*13.3)*.03:0;
    const px=L.x*s, py=L.y*s, R=(L.r+.4+jit)*s;
    const gr=dg.createRadialGradient(px,py,0,px,py,R), k=L.corrupt&&pxf?.6:1;   /* the Last Keeper's light only half-lifts the dark (step 11) */
    gr.addColorStop(0,'rgba(0,0,0,'+k+')');
    gr.addColorStop(clamp(L.r/(L.r+.4)*.78,0,.99),'rgba(0,0,0,'+(.95*k)+')');
    gr.addColorStop(1,'rgba(0,0,0,0)');
    dg.fillStyle=gr; dg.beginPath(); dg.arc(px,py,R,0,TAU); dg.fill();
  }
  dg.globalCompositeOperation='source-over';
  g.drawImage(dark,sx,sy);
  g.globalCompositeOperation='lighter';
  /* the Last Keeper's light, with the Heralds' sheets on (step 11): faint and cold, the dark got into it (L.corrupt) */
  for(const L of F.L){
    const px=L.x*s+sx, py=L.y*s+sy, R=L.r*s*(L.lamp?1:.75), cor=L.corrupt&&pxf;
    const gr=g.createRadialGradient(px,py,0,px,py,R);
    gr.addColorStop(0,cor?'rgba(110,190,140,.11)':L.gaze?'rgba(169,124,226,.12)':L.alien?'rgba(190,150,255,.3)':L.kindle?'rgba(255,120,40,.24)':L.glint?'rgba(255,226,170,.2)':'rgba(255,170,80,'+(L.lamp?.2:.11)+')');
    gr.addColorStop(.5,cor?'rgba(30,70,55,.035)':L.gaze?'rgba(169,124,226,.04)':L.alien?'rgba(132,90,226,.11)':L.kindle?'rgba(230,90,30,.08)':'rgba(237,140,60,'+(L.lamp?.07:.04)+')');
    gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gr; g.beginPath(); g.arc(px,py,R,0,TAU); g.fill();
  }
  {const fl=1+(reduceMotion?0:Math.sin(tm*11)*.06), px=F.lx*s+sx, py=(F.ly+.02)*s+sy, R=.75*s*fl;
   const bg=g.createRadialGradient(px,py,0,px,py,R); if(kit()==='galvanist'){bg.addColorStop(0,'rgba(215,235,255,.6)'); bg.addColorStop(.3,'rgba(130,175,255,.22)'); bg.addColorStop(1,'rgba(90,130,255,0)');} else{bg.addColorStop(0,'rgba(255,230,170,.5)'); bg.addColorStop(.3,'rgba(255,170,80,.18)'); bg.addColorStop(1,'rgba(255,140,60,0)');}
   g.fillStyle=bg; g.beginPath(); g.arc(px,py,R,0,TAU); g.fill();}
  if(glowCv&&!gfxLite){g.globalAlpha=.45+.3*(reduceMotion?0:Math.sin(tm*1.4)); g.drawImage(glowCv,sx,sy); g.globalAlpha=1;}
  if((PIX.anims.length||PIX.voids.length)&&!gfxLite&&!reduceMotion&&pixOn()){g.setTransform(s,0,0,s,sx,sy); pixAnim(g,tm,true); g.setTransform(1,0,0,1,0,0);}
  g.globalCompositeOperation='source-over';

  /* madness: the dark presses in, and sometimes it looks back */
  const tier=madTier();
  if(tier>=2&&!reduceMotion){
    const W=cv.width, H=cv.height, pul=.5+.5*Math.sin(tm*(tier>=3?2.4:1.4));
    const vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);
    vg.addColorStop(0,'rgba(80,0,40,0)'); vg.addColorStop(1,'rgba(80,0,40,'+(.18+.14*pul)*(tier>=3?1.4:1)+')');
    g.fillStyle=vg; g.fillRect(0,0,W,H);
    g.setTransform(s,0,0,s,sx,sy);
    const n=tier>=3?7:3;
    for(let i=0;i<n;i++){
      const slot=Math.floor(tm/4.5+i*.37), u=hash(slot,i,7), v=hash(i,slot,3);
      const ex=.6+u*(COLS-1.2), ey=.6+v*(ROWS-1.2);
      if(litAt(ex,ey))continue;
      const ph=(tm/4.5+i*.37)%1, open=Math.max(0,Math.sin(ph*Math.PI))*.9;
      if(open<.05)continue;
      if(pxb){for(const o of [-.09,.09]){g.fillStyle='rgba(255,90,40,'+(.18*open)+')'; pixEll(g,ex+o,ey,.12,.08*open); g.fillStyle='rgba(255,140,70,'+open+')'; pixEll(g,ex+o,ey,.035,Math.max(PXU/2,.03*open));} continue;}
      for(const o of [-.09,.09]){g.fillStyle='rgba(255,90,40,'+(.18*open)+')'; g.beginPath(); g.ellipse(ex+o,ey,.12,.08*open,0,0,TAU); g.fill(); g.fillStyle='rgba(255,140,70,'+open+')'; g.beginPath(); g.ellipse(ex+o,ey,.035,.03*open,0,0,TAU); g.fill();}
    }
  }
  g.setTransform(s,0,0,s,sx,sy);

  /* her water shows through the dark too, faintly, so you can plan around it */
  if(F.water&&F.water.size){if(pxb)pixFlood(tm,true); else drawWater(tm,true);}
  /* the Wrong Sun's spots are light: they burn through the dark */
  if((F.spots&&F.spots.size)||(F.hlights&&F.hlights.length)){if(pxb)pixSpots(tm); else drawSpots(tm);}
  /* the Occultist sees its dead: pale bones on the path, drawn over the dark so the candles can find them */
  if(corpseKit()&&F.bodies&&F.bodies.size&&!(pxb&&pixBodies(tm)))drawBodies(tm);
  /* the Galvanist's grid: rods, wires and their arcs, drawn over the dark because live current glows */
  if((F.grid||F.rods.length)&&!(pxb&&pixGrid(tm)))drawGrid(tm);
  /* the Bellringer hears the path's stone edges in the dark, and where she strung her wires; each toll sweeps over them */
  if(bellKit()){if(pxb){pixPathEcho(tm); pixHums(tm); pixSteps();} else{drawPathEcho(tm); drawHums(tm); drawSteps();}
    for(const t of F.towers)if(t.type==='bellwire')drawWard(g,t,tm,false);
    /* she knows where she built in the dark: her forks, and the wards standing in their hum, show over it, dimmed */
    for(const t of ts){if(t.type==='bellwire'||litAt(t.x,t.y))continue; if(t.type!=='fork'&&!inHum(t.x,t.y))continue;
      g.globalAlpha=t.type==='fork'?.9:.6; if(t.kind==='ward')drawWard(g,t,tm,false); else drawHorror(g,t,tm,true); g.globalAlpha=1;}}
  if(F.ghosts.length)drawGhosts(tm);
  /* what moves in the dark: shapes and burning eyes */
  for(const e of fs){
    if(seen.has(e))continue;
    /* gone under: only its wake shows */
    if(F.under&&inWater(e)){if(pxb)pixWake(e,tm); else drawWake(e,tm); continue;}
    if(e.def.veiled){
      if(litAt(e.x,e.y))drawCreature(g,e.type,e.x,e.y,e.def.r*foeScale(e),tm,{ph:e.wob,face:e.face||1,alpha:.16+.08*Math.sin(tm*6+e.wob),walk:e.d});
      continue;
    }
    drawCreature(g,e.type,e.x,e.y+(e.def.fly?-.14:0),e.def.r*foeScale(e),tm,{ph:e.wob,face:e.face||1,sil:true,walk:e.d});
  }
  /* the Stalker's false lamp burns over the dark */
  lureGlows(tm,seen);
  /* the Veinwalker's tear, for its second: a pale violet ring closing round it, and the same ring where it will come out, over the dark */
  for(let i=0,n=F.foes.length;i<n;i++){const e=F.foes[i]; if(e.dead||!(e.tearT>0))continue;
    const P=F.paths[e.tearGate], q=posAt(P,Math.max(0,P.len-(F.paths[e.gate].len-e.d))), r=.3+.45*e.tearT/VEIN_T;
    for(let k=0;k<2;k++){const x=k?q[0]:e.x, y=k?q[1]:e.y;
      if(pxb){g.fillStyle='rgba(160,90,255,.9)'; pixArc(g,x,y,r+.04,r+.04,0,TAU,5,2,3); g.fillStyle='rgba(240,228,255,.95)'; pixArc(g,x,y,r,r,0,TAU,5,2,1);}
      else{g.strokeStyle='rgba(160,90,255,.9)'; g.lineWidth=.1; g.beginPath(); g.arc(x,y,r,0,TAU); g.stroke(); g.strokeStyle='rgba(240,228,255,.95)'; g.lineWidth=.04; g.beginPath(); g.arc(x,y,r,0,TAU); g.stroke();}}}
  /* what she hears: outlined in bone-white over the dark, fading as the echo dies */
  for(const e of seen)if(e.heardT>0&&!litAt(e.x,e.y))drawEcho(g,e,tm,Math.min(1,e.heardT/.4));
  if(F.tolls.length){if(pxb)pixTolls(tm); else drawTolls(tm);}
  if(bellKit()){if(pxb){pixCracks(tm,seen); pixShells(tm); if(F.phase==='wave'&&lstat().peal)pixBeat(tm);} else{drawCracks(tm,seen); drawShells(tm); if(F.phase==='wave'&&lstat().peal)drawBeat(tm);}}
  /* wards reeling from the Bellfather's toll: a wobbling ring of bronze dashes */
  for(const t of F.towers){if(!(t.dazeT>0))continue;
    if(pxb){g.fillStyle='rgba(226,170,110,'+Math.min(.9,t.dazeT)+')'; const a=reduceMotion?0:tm*5; pixArc(g,t.x,t.y-.45,.26,.09,a,a+TAU,2,3,1); continue;}
    g.save(); g.strokeStyle='rgba(226,170,110,'+Math.min(.9,t.dazeT)+')'; g.lineWidth=.035; g.setLineDash([.07,.09]); g.beginPath(); g.ellipse(t.x,t.y-.45,.26,.09,0,tm*5,tm*5+TAU); g.stroke(); g.restore();}
  for(const t of F.towers){
    if(!t.dark)continue;
    if(pxb){g.fillStyle='rgba(139,146,148,.6)'; pixArc(g,t.x,t.y,.38,.38,0,TAU,3,3,1); pixSeg(g,t.x-.12,t.y-.12,t.x+.12,t.y+.12,1,0,1); continue;}
    g.strokeStyle='rgba(139,146,148,.6)'; g.lineWidth=.035; g.setLineDash([.08,.08]);
    g.beginPath(); g.arc(t.x,t.y,.38,0,TAU); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(t.x-.12,t.y-.12); g.lineTo(t.x+.12,t.y+.12); g.stroke();
  }
  /* the forks: a chevron shows which way the crowd will go */
  drawForkMarks(tm);
  if(F.wisp){
    const fk=F.forks[F.wisp.fi], dv=fk.dirs[F.wisp.k], fade=Math.min(1,F.wisp.t/1.2), bob=reduceMotion?0:Math.sin(tm*4)*.06;
    const wx=fk.x+dv[0]*1.35, wy=fk.y+dv[1]*1.35-.15+bob, fl=1+(reduceMotion?0:Math.sin(tm*17)*.12);
    g.save(); g.globalCompositeOperation='lighter';
    const wg=g.createRadialGradient(wx,wy,0,wx,wy,.7*fl); wg.addColorStop(0,'rgba(220,255,240,'+(.9*fade)+')'); wg.addColorStop(.25,'rgba(120,230,200,'+(.45*fade)+')'); wg.addColorStop(1,'rgba(60,160,140,0)');
    g.fillStyle=wg; g.beginPath(); g.arc(wx,wy,.7*fl,0,TAU); g.fill(); g.restore();
  }
  /* an unbound horror, charging down the stair */
  for(const ch of F.charges){
    g.save(); g.globalCompositeOperation='lighter';
    const cg=g.createRadialGradient(ch.x,ch.y,0,ch.x,ch.y,.8); cg.addColorStop(0,'rgba(190,140,255,.55)'); cg.addColorStop(1,'rgba(120,60,200,0)');
    g.fillStyle=cg; g.beginPath(); g.arc(ch.x,ch.y,.8,0,TAU); g.fill(); g.restore();
    drawCreature(g,ch.type,ch.x,ch.y-.05,Math.min(.4,(FOES[ch.type]||FOES.gnasher).r),tm,{ph:ch.d,face:1,alpha:.85,walk:ch.d});
  }
  /* the rifts, and the ones a Herald or a boss will climb out of (riftDue, once a frame, at the top) */
  drawRifts(tm,due,false);
  /* the Hallowed Ground: chalk round each patch and a cross scratched on each free tile, drawn over the dark so you can
     see where you may build before any light reaches it */
  if(F.hallowG&&pxb)pixHallow(tm);
  else if(F.hallowG){const H=F.hallowG, pul=reduceMotion?.5:.5+.5*Math.sin(tm*1.5);
    g.fillStyle='rgba(232,220,190,'+(.05+.03*pul)+')';
    for(const p of H.tiles)g.fillRect(p[0],p[1],1,1);
    g.strokeStyle='rgba(232,220,190,'+(.34+.16*pul)+')'; g.lineWidth=.035; g.setLineDash([.14,.09]); g.beginPath();
    for(const e of H.edges){g.moveTo(e[0],e[1]); g.lineTo(e[2],e[3]);}
    g.stroke(); g.setLineDash([]);
    g.strokeStyle='rgba(232,220,190,'+(.24+.14*pul)+')'; g.lineWidth=.03; g.beginPath();
    for(const p of H.tiles){if(towerAt(p[0],p[1]))continue; const x=p[0]+.5, y=p[1]+.5;
      g.moveTo(x+.17,y); g.arc(x,y,.17,0,TAU); g.moveTo(x,y-.27); g.lineTo(x,y+.24); g.moveTo(x-.13,y-.08); g.lineTo(x+.13,y-.08);}
    g.stroke();}
  /* the rift a Herald or a boss will climb out of: a red ring and its sign, from the break before until it arrives. A boss's ring is wider and doubled */
  if(pxb)pixRiftDue(due,tm);
  else for(const R of due){const [x,y]=F.paths[R.gate].start, pul=.5+.5*Math.sin(tm*3), s=R.boss?1.35:1;
     g.strokeStyle='rgba(218,90,75,'+(.55+.35*pul)+')'; g.lineWidth=.05; g.beginPath(); g.arc(x,y,(.62+.08*pul)*s,0,TAU); g.stroke();
     g.setLineDash([.1,.1]); g.lineWidth=.03; g.beginPath(); g.arc(x,y,(.85+.1*pul)*s,-tm*.6,-tm*.6+TAU); g.stroke(); g.setLineDash([]);
     g.fillStyle='rgba(218,90,75,.95)'; g.font='bold .38px Georgia,serif'; g.textAlign='center'; g.fillText(R.boss?'!!':'!',x,y-.72*s);}
  for(const so of F.souls){
    if(so.cage||so.core){if(pxb)pixCage(so,tm); else drawCage(so,tm); continue;}
    if(pxb){pixSoul(so,tm); continue;}
    const a=so.t<1.5?(.4+.6*Math.abs(Math.sin(tm*10))):1;
    g.save(); g.translate(so.x,so.y); g.rotate(tm*2); if(so.big)g.scale(1.5,1.5);
    g.strokeStyle='rgba(169,124,226,'+a+')'; g.lineWidth=.05;
    g.beginPath(); for(let i=0;i<=5;i++){const ang=-Math.PI/2+i*4*Math.PI/5; g[i?'lineTo':'moveTo'](Math.cos(ang)*.3,Math.sin(ang)*.3);} g.stroke();
    g.beginPath(); g.arc(0,0,.4*(so.t/so.max)+.05,0,TAU); g.stroke();
    g.restore();
    g.fillStyle='rgba(169,124,226,'+(.15*a)+')'; g.beginPath(); g.arc(so.x,so.y,.45,0,TAU); g.fill();
  }
  /* a Tether Harpoon's line, taut to what it holds */
  for(const t of F.towers){const e=t.tethered; if(t.type!=='harpoon'||!e)continue;
    if(e.dead||e.tetherBy!==t){t.tethered=null; continue;}
    if(!canSee(e))continue;
    const k=Math.min(1,(e.tetherT||0)/3);
    if(pxb){g.globalAlpha=.45+.35*k; pixRope(g,t.x,t.y-.2,(t.x+e.x)/2,(t.y+e.y)/2+.25*(1-k),e.x,e.y,k>.5); g.globalAlpha=1; continue;}
    g.strokeStyle='rgba(201,184,150,'+(.45+.35*k)+')'; g.lineWidth=.02+.02*k;
    g.beginPath(); g.moveTo(t.x,t.y-.2); g.quadraticCurveTo((t.x+e.x)/2,(t.y+e.y)/2+.25*(1-k),e.x,e.y); g.stroke();}
  /* the threads a Signal Candle's light leaps along, drawn over the dark so you can see what holds an outpost up */
  if(F.links.length&&pxb)pixThreads(g,tm);
  else if(F.links.length){
    g.strokeStyle='rgba(237,180,90,'+(.3+.08*Math.sin(tm*2.2))+')'; g.lineWidth=.035; g.setLineDash([.1,.12]);
    for(const [a,b] of F.links){g.beginPath(); g.moveTo(a.x,a.y-.25); g.lineTo(b.x,b.y-.25); g.stroke();}
    g.setLineDash([]);
    /* a Fire Thread burns along the ground, where creatures cross it */
    if(F.threads.length){g.strokeStyle='rgba(255,120,40,'+(.45+.2*Math.sin(tm*6))+')'; g.lineWidth=.06;
      for(const [a,b] of F.threads){g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.stroke();}}
  }
  if(sel&&!mode){
    g.strokeStyle='rgba(237,180,90,.32)'; g.lineWidth=.03;
    if(pxb){g.fillStyle='rgba(237,180,90,.32)'; for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(!placeProblem(sel,c,r))pixBox(g,c+.09375,r+.09375,.8125,1);}}
    else for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(!placeProblem(sel,c,r))g.strokeRect(c+.08,r+.08,.84,.84);}
  }
  for(const f of F.fx){
    const p=f.t/f.dur;
    if(pxb&&pixFxHigh(f,p))continue;
    if(f.k==='ring'){g.strokeStyle='rgba('+f.col+','+(.75*(1-p))+')'; g.lineWidth=.05; g.beginPath(); g.arc(f.x,f.y,f.r0+(f.r1-f.r0)*p,0,TAU); g.stroke();}
    else if(f.k==='arc'&&pxb)pixArcFx(f,p);
    else if(f.k==='arc'){
      g.save(); g.globalCompositeOperation='lighter'; g.lineCap='round'; g.lineJoin='round';
      const P=f.pts, sd=Math.floor(F.time*40)+f.seed, pts=[];
      for(let i=0;i<P.length-1;i++){const [ax,ay]=P[i],[bx,by]=P[i+1], n=5, nx=-(by-ay), ny=bx-ax, L=Math.hypot(nx,ny)||1;
        for(let j=0;j<n;j++){const u=j/n, o=j?(hash(sd,i,j)-.5)*.3:0; pts.push([ax+(bx-ax)*u+nx/L*o,ay+(by-ay)*u+ny/L*o]);}}
      pts.push(P[P.length-1]);
      for(const [w,col] of [[f.big?.2:.13,'rgba(120,150,255,'+(.35*(1-p))+')'],[.035,'rgba(235,240,255,'+(1-p)+')']]){g.strokeStyle=col; g.lineWidth=w; g.beginPath(); pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])); g.stroke();}
      g.restore();
    }
    else if(f.k==='kbeam'){
      g.save(); g.globalCompositeOperation='lighter'; g.lineCap='round';
      for(const [w,col] of [[.22,'rgba(200,40,40,'+(.3*(1-p))+')'],[.08,'rgba(255,90,70,'+(.75*(1-p))+')'],[.025,'rgba(255,220,200,'+(1-p)+')']]){g.strokeStyle=col; g.lineWidth=w; g.beginPath(); g.moveTo(f.x,f.y); g.lineTo(f.tx,f.ty); g.stroke();}
      g.restore();
    }
    /* a tongue lashing out and back: a Gorger at your horror or candle, Living Bait, the dark biting first */
    else if(f.k==='tongue'){const reach=p<.4?p/.4:1-(p-.4)/.6, tx=f.x+(f.tx-f.x)*reach, ty=f.y+(f.ty-f.y)*reach, mx=(f.x+tx)/2, my=(f.y+ty)/2-.25*reach;
      g.save(); g.lineCap='round';
      for(const [w,col] of [[.09,f.dark?'rgba(4,2,4,.75)':'rgba(40,10,18,.6)'],[.05,f.dark?'rgba(60,20,30,.9)':'rgba(176,82,96,.95)']]){g.strokeStyle=col; g.lineWidth=w; g.beginPath(); g.moveTo(f.x,f.y-.1); g.quadraticCurveTo(mx,my,tx,ty); g.stroke();}
      g.fillStyle=f.dark?'rgba(90,30,40,.9)':'rgba(210,120,130,.95)'; g.beginPath(); g.arc(tx,ty,.05,0,TAU); g.fill(); g.restore();}
    else if(f.k==='hexlink'){g.save(); g.globalCompositeOperation='lighter'; g.strokeStyle='rgba(150,230,120,'+(.8*(1-p))+')'; g.lineWidth=.03; g.setLineDash([.05,.05]); g.beginPath(); g.moveTo(f.x,f.y); g.lineTo(f.tx,f.ty); g.stroke(); g.setLineDash([]); g.restore();}
    else if(f.k==='net'){if(!(pxb&&pixNet(g,f,p)))drawNet(f,p);}
    else if(f.k==='surge'&&pxb)pixSurge(f,p);
    else if(f.k==='static'&&pxb)pixStatic(f,p);
    else if(f.k==='fry'&&pxb)pixFry(f,p);
    else if(f.k==='surge'){/* Overload: every wire blazes at once, and the floor flashes cold */
      g.save(); g.globalCompositeOperation='lighter'; g.lineCap='round'; g.lineJoin='round';
      if(p<.25){g.fillStyle='rgba(150,190,255,'+(.22*(1-p/.25))+')'; g.fillRect(0,0,COLS,ROWS);}
      const sd=Math.floor(F.time*30)+f.seed;
      for(const [ax,ay,bx,by] of f.segs)for(let k=0;k<3;k++)strokeBolt(boltPath(ax,ay,bx,by,sd+k*31+ax*7,.22),.24,'rgba(110,165,255,'+(.3*(1-p))+')',.04,'rgba(240,248,255,'+(1-p)+')');
      g.restore();}
    else if(f.k==='static'){/* the lamp discharges: a ring of lightning racing outward */
      g.save(); g.globalCompositeOperation='lighter'; g.lineJoin='round';
      const rr=f.r*Math.min(1,p*1.6), sd=Math.floor(F.time*30)+f.seed, pts=[];
      for(let i=0;i<=40;i++){const a=i/40*TAU, o=(hash(sd,i,3)-.5)*.25; pts.push([f.x+Math.cos(a)*(rr+o), f.y+Math.sin(a)*(rr+o)*.85]);}
      strokeBolt(pts,.2,'rgba(110,165,255,'+(.35*(1-p))+')',.035,'rgba(235,245,255,'+(1-p)+')');
      for(let k=0;k<6;k++){const a=k/6*TAU+f.seed; strokeBolt(boltPath(f.x,f.y-.2,f.x+Math.cos(a)*rr,f.y+Math.sin(a)*rr*.85,sd+k,.2),.1,'rgba(110,165,255,'+(.25*(1-p))+')',.02,'rgba(235,245,255,'+(.8*(1-p))+')');}
      g.restore();}
    else if(f.k==='fry'){/* a pylon burns out: sparks fly, smoke rises */
      g.save(); g.globalCompositeOperation='lighter';
      for(let k=0;k<14;k++){const a=hash(k,f.x,f.y)*TAU, d=(.2+hash(f.y,k,f.x)*.7)*Math.min(1,p*2.5); g.strokeStyle='rgba(255,'+(200+Math.floor(55*hash(k,1,f.x)))+',150,'+(1-p)+')'; g.lineWidth=.025;
        g.beginPath(); g.moveTo(f.x+Math.cos(a)*d*.6,f.y+Math.sin(a)*d*.6+p*p*.4); g.lineTo(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d+p*p*.5); g.stroke();}
      g.globalCompositeOperation='source-over';
      for(let k=0;k<4;k++){const u=Math.max(0,p-k*.1); g.fillStyle='rgba(60,58,56,'+(.35*(1-u))+')'; g.beginPath(); g.arc(f.x+(hash(k,f.x,2)-.5)*.3,f.y-u*1.1,.12+u*.25,0,TAU); g.fill();}
      g.restore();}
    else if(f.k==='hline'){/* the line snapping taut from the harpoon as it hauls */
      if(f.e&&!f.e.dead&&pxb){g.globalAlpha=.9*(1-p); pixRope(g,f.x,f.y,(f.x+f.e.x)/2,(f.y+f.e.y)/2,f.e.x,f.e.y,true); g.globalAlpha=1;}
      else if(f.e&&!f.e.dead){g.strokeStyle='rgba(222,206,170,'+(.9*(1-p))+')'; g.lineWidth=.045; g.beginPath(); g.moveTo(f.x,f.y); g.lineTo(f.e.x,f.e.y); g.stroke();}}
    else if(f.k==='pillar'){g.fillStyle='rgba(236,232,222,'+(.6*(1-p))+')'; g.fillRect(f.x-.18,f.y-1.4*(1-p*.3),.36,1.4*(1-p*.3)+.1);}
  }
  if(F.intro){
    const I=F.intro, e=I.e, p=I.t/I.dur, env=Math.min(1,p/.12)*Math.min(1,(1-p)/.14);
    const P=F.paths[e.gate], rx=P.start[0], ry=P.start[1];
    g.setTransform(1,0,0,1,0,0);
    g.fillStyle='rgba(0,0,0,'+(.66*env)+')'; g.fillRect(0,0,cv.width,cv.height);
    g.setTransform(s,0,0,s,sx,sy);
    g.save(); g.globalCompositeOperation='lighter';
    const R2=1+2.2*Math.min(1,p*2.2), rg=g.createRadialGradient(rx,ry,0,rx,ry,R2);
    rg.addColorStop(0,'rgba('+I.info.rift+','+(.7*env)+')'); rg.addColorStop(.4,'rgba('+I.info.rift+','+(.22*env)+')'); rg.addColorStop(1,'rgba('+I.info.rift+',0)');
    g.fillStyle=rg; g.beginPath(); g.arc(rx,ry,R2,0,TAU); g.fill();
    for(let k=0;k<14;k++){const a=k/14*TAU+F.time, d=(p*3+k*.07)%1*2.4; g.fillStyle='rgba('+I.info.rift+','+(.8*env*(1-d/2.4))+')'; g.fillRect(rx+Math.cos(a)*d-.02,ry+Math.sin(a)*d-.02,.04,.04);}
    g.restore();
    /* the reveal: it rises in the middle of the floor, huge, then sinks back into its rift */
    const A=artOf(e.type), cx=COLS/2, cy=ROWS/2-ROWS*.12, rI=Math.min(COLS,ROWS)*.2/A.ext*2.1;
    const rise=clamp((p-.05)/.4,0,1), ease=1-Math.pow(1-rise,3);
    g.save(); g.globalCompositeOperation='lighter';
    const hg=g.createRadialGradient(cx,cy,0,cx,cy,rI*A.ext*1.2); hg.addColorStop(0,'rgba('+I.info.rift+','+(.35*env)+')'); hg.addColorStop(1,'rgba('+I.info.rift+',0)');
    g.fillStyle=hg; g.beginPath(); g.arc(cx,cy,rI*A.ext*1.2,0,TAU); g.fill(); g.restore();
    g.globalAlpha=Math.min(1,rise*1.6)*env;
    drawCreature(g,e.type,cx,cy+(1-ease)*ROWS*.18,rI*(.55+.45*ease),F.time,{ph:e.wob,big:true});
    g.globalAlpha=1;
  }
  g.setTransform(1,0,0,1,sx,sy);
  g.textAlign='center'; g.textBaseline='middle';
  for(const f of F.fx){
    if(f.k!=='float')continue;
    const p=f.t/f.dur;
    g.globalAlpha=1-p; g.fillStyle=f.col;
    g.font='500 '+Math.round(f.size*s)+'px "DM Mono", ui-monospace, monospace';
    g.fillText(f.txt,f.x*s,(f.y-p*.5)*s);
  }
  g.globalAlpha=1;
  if(F.hurtFlash>0){
    g.setTransform(1,0,0,1,0,0);
    const gr=g.createRadialGradient(cv.width/2,cv.height/2,cv.width*.3,cv.width/2,cv.height/2,cv.width*.8);
    gr.addColorStop(0,'rgba(218,90,75,0)'); gr.addColorStop(1,'rgba(218,90,75,'+(F.hurtFlash*.5)+')');
    g.fillStyle=gr; g.fillRect(0,0,cv.width,cv.height);
  }
}

