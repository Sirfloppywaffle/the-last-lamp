function showMap(animating, f0, f1, msg) {
  MAP_SYS.active = true; MAP_SYS.anim = animating; MAP_SYS.t = 0;
  MAP_SYS.f0 = f0; MAP_SYS.f1 = f1; MAP_SYS.pendingMsg = msg;
  MAP_SYS.dur = (f1 === FLOORS.length - 1) ? 6 : 4.5;
  $('#mapOverlay').hidden = false;
  $('#mapSkip').hidden = !animating;
  if (animating) AUDIO.rumble();
}

/* the kit's pixel lamp on the map, whose unit is lampS px: many times the board's, so it keeps a blown-up sheet of its own beside the
   board's (one sheet shared would be rebuilt twice a frame while both are drawn) */
function mapLamp(c, lampS, tm){
  const A=LAMP_PX[kit()]||LAMP_PX.lamplighter, big=A.big, up=A.up; A.big=A.mapBig||null; A.up=A.mapUp||0;
  const ok=pixLamp(c,0,0,tm,1,kit(),lampS); A.mapBig=A.big; A.mapUp=A.up; A.big=big; A.up=up; return ok;
}
/* the pixel map's pieces at k device pixels an art pixel, made only when that changes */
function mapBig(k){
  const A=DSC_PX.map; if(A.big&&A.big.k===k)return A.big;
  const sp=L=>L.map(q=>pxUp(A.img,q[0],q[1],q[2],q[3],k));
  A.big={k,chart:sp(A.at.chart)[0],blot:sp(A.at.blot),seal:sp(A.at.seal)[0],dis:null}; return A.big;
}
/* floor n's blot drying away: stage 0 whole to 8 gone, its art pixels leaving in an order of their own; made again only as the stage moves */
function mapBlot(B,n,stage){
  if(stage<=0)return B.blot[n]; if(stage>=8)return null; if(B.dis&&B.dis.n===n&&B.dis.stage===stage)return B.dis.cv;
  const A=DSC_PX.map, q=A.at.blot[n], t=document.createElement('canvas'); t.width=q[2]; t.height=q[3]; const g=t.getContext('2d',{willReadFrequently:true}); g.drawImage(A.img,q[0],q[1],q[2],q[3],0,0,q[2],q[3]);
  const im=g.getImageData(0,0,q[2],q[3]), d=im.data; for(let y=0;y<q[3];y++)for(let x=0;x<q[2];x++){const e=Math.hypot((x-q[2]/2)/(q[2]/2),(y-q[3]/2)/(q[3]/2)); if(hash(x>>1,y>>1,61)*.75+(1-e)*.45<stage/8*1.1)d[(y*q[2]+x)*4+3]=0;} g.putImageData(im,0,0);
  B.dis={n,stage,cv:pxUp(t,0,0,q[2],q[3],B.k)}; return B.dis.cv;
}
/* where on the stair, in art pixels, f floors down (a whole number is a floor's own stop): into MAP_AT, so nothing is made a frame */
const MAP_AT=[0,0];
function mapStair(f){
  const A=DSC_PX.map, i=Math.min(A.stop.length-2,Math.max(0,Math.floor(f))), q=clamp(f-i,0,1), a=A.stop[i], b=A.stop[i+1], u=a+(b-a)*q, j=Math.min(A.stair.length-2,Math.floor(u)), v=u-j, P=A.stair[j], Q=A.stair[j+1];
  MAP_AT[0]=P[0]+(Q[0]-P[0])*v; MAP_AT[1]=P[1]+(Q[1]-P[1])*v; return MAP_AT;
}
/* the map in pixels: the keepers' chart on its table, dim but where your lantern stands on the stair. A floor not reached lies under ink,
   where eyes open now and then; a cleared one bears a seal. Going down, the chart is brought nearer and follows the lantern down the
   stair, and the ink over the new floor dries away as it arrives. p, ease and the light's colour are drawMap's own */
function drawMapPixel(c,w,h,tm,p,ease,cR,cG,cB,fl){
  const A=DSC_PX.map, an=MAP_SYS.anim, N=FLOORS.length, fit=Math.min(w/(A.page[2]-A.page[0]+6),h/(A.page[3]-A.page[1]+24)), k=fit*(an?1.35:1), B=mapBig(k);
  const at=mapStair(an?MAP_SYS.f0+(MAP_SYS.f1-MAP_SYS.f0)*ease:MAP_SYS.f1), ax=at[0], ay=at[1];
  /* where the chart lies: whole and in the middle (on a wide screen, the chart and the names beside it in the middle together), or (going
     down) brought round to the lantern and the drawings beside it */
  const pw=(A.page[2]-A.page[0])*k, wide=!an&&w-pw>340*DPR, gap=34*k, col=wide?Math.min(250*DPR,w-pw-gap-40*DPR):0;
  const ox=Math.round(an?(w>A.W*k?(w-A.W*k)/2:clamp(w/2-192*k,w-A.W*k,0)):wide?(w-pw-gap-col)/2-A.page[0]*k:(w-A.W*k)/2), cy=h/2-((A.page[1]+A.page[3])/2)*k;
  const oy=Math.round(an?clamp(h*.45-(ay+20)*k,h-A.H*k-h*.12,h*.04):cy), X=x=>ox+x*k, Y=y=>oy+y*k;
  c.fillStyle='#070504'; c.fillRect(0,0,w,h); c.drawImage(B.chart,ox,oy);
  const open=q=>q<MAP_SYS.f1||(q===MAP_SYS.f1&&!an)||(an&&q<=MAP_SYS.f0), dry=an?clamp((p-.7)/.22,0,1):1;
  for(let i=0;i<N;i++){const F0=A.floors[i], q=A.at.blot[i], bx=Math.round(X((F0[0]+F0[2]-q[2])/2)), by=Math.round(Y((F0[1]+F0[3]-q[3])/2));
    if(i<(an?MAP_SYS.f0:MAP_SYS.f1)||(an&&i===MAP_SYS.f0&&dry>.5))c.drawImage(B.seal,Math.round(X(F0[2]-18)),Math.round(Y(F0[3]-36)));
    if(open(i))continue;
    const im=mapBlot(B,i,i===MAP_SYS.f1?Math.floor(dry*8.99):0); if(im)c.drawImage(im,bx,by);}
  /* the dark over it all, less where the lantern is; its light red on the last way down */
  const gx=X(ax), gy=Y(ay-16), R=Math.max(150*k,Math.min(w,h)*.3);
  let g=c.createRadialGradient(gx,gy,R*.3,gx,gy,R*2.1); g.addColorStop(0,'rgba(6,4,3,0)'); g.addColorStop(.5,'rgba(6,4,3,.34)'); g.addColorStop(1,'rgba(6,4,3,.62)'); c.fillStyle=g; c.fillRect(0,0,w,h);
  c.save(); c.beginPath(); c.rect(ox,oy,A.W*k,A.H*k); c.clip(); c.globalCompositeOperation='lighter'; g=c.createRadialGradient(gx,gy,0,gx,gy,R*fl); g.addColorStop(0,'rgba('+cR+','+cG+','+cB+',.34)'); g.addColorStop(.45,'rgba('+cR+','+cG+','+cB+',.13)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(gx-R*1.1,gy-R*1.1,R*2.2,R*2.2); c.restore();
  /* eyes in the ink */
  if(!reduceMotion&&!gfxLite)for(let i=0;i<N;i++){if(open(i)||(i===MAP_SYS.f1&&dry>0))continue; const F0=A.floors[i], z=Math.max(1,Math.round(k)), o=clamp((Math.sin(tm*(.5+hash(i,7,0))+hash(i,8,0)*20)+.2)*2,0,1); if(o<=0)continue;
    const ex=X((F0[0]+F0[2])/2+(hash(i,5,0)-.5)*50), ey=Y((F0[1]+F0[3])/2-12+(hash(i,6,0)-.5)*16);
    for(let q=0;q<2;q++){const x=ex+(q-.5)*17*z; c.fillStyle='rgba(240,120,58,'+(.2*o)+')'; pixEll(c,x,ey,7*z,5*z*o,z); c.fillStyle='rgba(242,134,74,'+o+')'; pixEll(c,x,ey,3*z,2*z*o,z);}}
  /* the sides, where the table runs out */
  if(ox>0||ox+A.W*k<w){const q=Math.min(60*k,A.W*k*.16); for(let sd=ox>0?0:1;sd<2;sd++){const x=sd?ox+A.W*k-q:ox; g=c.createLinearGradient(x,0,x+q,0); g.addColorStop(sd?1:0,'#070504'); g.addColorStop(sd?0:1,'rgba(7,5,4,0)'); c.fillStyle=g; c.fillRect(x,0,q,h);}}
  /* the lantern, standing on the stair */
  const L=58*k, bob=an&&!reduceMotion?Math.abs(Math.sin(tm*5))*3*k*Math.sin(Math.PI*clamp(ease,0,1)):0; c.setTransform(L,0,0,L,gx,Y(ay)-.3*L-bob); if(!mapLamp(c,L,tm))drawLamp(c,0,0,tm,1); c.setTransform(1,0,0,1,0,0);
  /* the names beside each drawing, pale and edged dark, so they read in the gloom too; on a wide screen beside the chart. The floor you are on carries what is known of it */
  c.textAlign='center'; c.textBaseline='middle';
  const sub=q=>{let t='Floor '+(q+1)+' of '+N; if(q===MAP_SYS.f1&&F&&!an){t+=mapTag(q); if(F.elite)t+=' · Elite'; if(F.omen)t+=' · '+OMENS[F.omen].n; if(F.trial)t+=' · Trial: '+TRIALS[F.trial].short;} return t.toUpperCase();};
  const line=(t,x,y,px,max)=>{let f=px; c.font='500 '+Math.round(f)+'px "DM Mono", monospace'; const m=c.measureText(t).width; if(m>max){f*=max/m; c.font='500 '+Math.max(8,Math.floor(f))+'px "DM Mono", monospace';} c.fillText(t,x,y);};
  if(!an){
    const right=X(A.page[2]);
    for(let i=0;i<N;i++){const cur=i===MAP_SYS.f1, deep=i>MAP_SYS.f1, F0=A.floors[i], my=Y((F0[1]+F0[3])/2);
      if(wide){const t=deep?'???':FLOORS[i].name, x=right+gap; let f=Math.round(Math.min(26*DPR,h*.06)); c.textAlign='left'; c.font='700 '+f+'px "Grenze Gotisch", Georgia, serif'; const m=c.measureText(t).width; if(m>col){f=Math.floor(f*col/m); c.font='700 '+f+'px "Grenze Gotisch", Georgia, serif';}
        c.fillStyle=deep?'#4a4038':cur?'#EDB45A':'#9c8f7c'; c.fillText(t,x,my); if(!deep){const u=sub(i), q=u.indexOf(' · '), px=Math.max(9*DPR,f*.46); c.fillStyle=cur?'#b7a27a':'#6f665a'; line(q<0?u:u.slice(0,q),x,my+f*.85,px,col); if(q>0)line(u.slice(q+3),x,my+f*.85+px*1.35,px,col);}}
      else if(deep){c.font='700 '+Math.round(22*k)+'px "Grenze Gotisch", Georgia, serif'; c.fillStyle='#6a5a4a'; c.fillText('???',X((F0[0]+F0[2])/2),my+18*k);}
      else{const n=FLOORS[i].name.replace(/^The /,''), x=X(A.name[i][0]), y=Y(A.name[i][1]); let f=22*k; c.font='700 '+Math.round(f)+'px "Grenze Gotisch", Georgia, serif'; const m=c.measureText(n).width, max=100*k; if(m>max){f*=max/m; c.font='700 '+Math.round(f)+'px "Grenze Gotisch", Georgia, serif';}
        c.lineJoin='round'; c.lineWidth=4*k; c.strokeStyle='rgba(16,10,6,.85)'; c.strokeText(n,x,y); c.fillStyle=cur?'#ffd27a':'#d6c29a'; c.fillText(n,x,y);}}
    c.textAlign='center';
    if(!wide){const y=Math.min(h-16*DPR,Y(A.page[3]+20)); c.fillStyle='rgba(7,5,4,.72)'; c.fillRect(0,y-13*DPR,w,26*DPR); c.fillStyle='#d9b878'; line(sub(MAP_SYS.f1),w/2,y,12.5*DPR,w-20*DPR);}
  }else{
    /* going down: the new floor's name, large, as it is reached */
    const a=clamp((p-.74)/.16,0,1), y=h*.87, f=Math.min(44*DPR,w*.11); g=c.createLinearGradient(0,h*.72,0,h); g.addColorStop(0,'rgba(5,4,3,0)'); g.addColorStop(.6,'rgba(5,4,3,'+(.8*a)+')'); g.addColorStop(1,'rgba(5,4,3,'+(.94*a)+')'); c.fillStyle=g; c.fillRect(0,h*.72,w,h*.28);
    c.globalAlpha=a; c.font='700 '+Math.round(f)+'px "Grenze Gotisch", Georgia, serif'; c.fillStyle='#EDB45A'; c.fillText(FLOORS[MAP_SYS.f1].name,w/2,y); c.fillStyle='#b9a98a'; line(('Floor '+(MAP_SYS.f1+1)+' of '+N).toUpperCase(),w/2,y+f*.8,14*DPR,w-20*DPR); c.globalAlpha=1;}
}
function drawMap(c, w, h, tm) {
  const p = MAP_SYS.anim ? clamp(MAP_SYS.t / MAP_SYS.dur, 0, 1) : 1;
  const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  
  c.setTransform(1,0,0,1,0,0);
  c.fillStyle = '#050607'; c.fillRect(0,0,w,h);

  const cx = w * 0.5, N = FLOORS.length;
  /* REVIEW(Claude) 6: the still map (pause menu) fits all five floors; the descent keeps the roomy spacing */
  const spacing = MAP_SYS.anim ? Math.max(220 * DPR, h * 0.4) : Math.min(h * 0.4, h * 0.74 / (N - 1));
  const lampY = MAP_SYS.anim ? h * 0.42 : h * 0.13;
  const scrollY = MAP_SYS.anim ? (MAP_SYS.f0 * spacing + (MAP_SYS.f1 - MAP_SYS.f0) * spacing * ease) : 0;
  /* REVIEW(Claude) 1: drawLamp works in unit space (the lamp is ~0.75 units tall), so the scale is a pixel size, not /128.
     While descending it hangs just above the floor name instead of covering it. */
  const lampS = Math.min(w, h) * (MAP_SYS.anim ? 0.24 : 0.09);
  const bob = (MAP_SYS.anim && !reduceMotion) ? Math.sin(tm*2)*8*DPR : 0;
  const lampCY = (MAP_SYS.anim ? lampY - lampS * 0.62 : lampY + MAP_SYS.f1 * spacing) + bob;
  const glowY = MAP_SYS.anim ? lampCY : lampY + MAP_SYS.f1 * spacing;

  /* Gemini: the last drop, into the Abyssal Heart, bleeds the lantern's glow from warm yellow to deep red */
  const isFinal = MAP_SYS.anim && MAP_SYS.f1 === FLOORS.length - 1;
  const rT = isFinal ? p * p : 0;
  const cR = 237 - 47 * rT, cG = 170 - 130 * rT, cB = 80 - 60 * rT;
  const fl = reduceMotion ? 1 : 1 + Math.sin(tm*7)*.03 + Math.sin(tm*13)*.02;
  if(dscPix('map')){drawMapPixel(c,w,h,tm,p,ease,Math.round(cR),Math.round(cG),Math.round(cB),fl); return;}
  const gr = c.createRadialGradient(cx,glowY,0,cx,glowY,Math.max(w,h)*.45*fl);
  gr.addColorStop(0, `rgba(${cR},${cG},${cB},.25)`);
  gr.addColorStop(0.5, `rgba(${cR},${cG},${cB},.08)`);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = gr; c.fillRect(0,0,w,h);

  c.textAlign = 'center'; c.textBaseline = 'middle';
  let hereX = cx;
  
  for(let i=0; i<N; i++) {
    const def = FLOORS[i];
    const fy = lampY + (i * spacing) - scrollY;
    if (fy < -150 || fy > h + 150) continue;
    
    const isCleared = i < MAP_SYS.f1;
    const isCurrent = i === MAP_SYS.f1;
    const isDeep = i > MAP_SYS.f1;

    if (i > 0 && !reduceMotion) {
      c.strokeStyle = isDeep ? 'rgba(30,40,50,.3)' : 'rgba(237,180,90,.15)';
      c.lineWidth = 2 * DPR;
      c.beginPath(); c.moveTo(cx, fy - spacing*.15); c.lineTo(cx + Math.sin(i*7)*w*.05, fy - spacing*.5); c.lineTo(cx, fy - spacing*.85); c.stroke();
    }

    if (!gfxLite && !reduceMotion) {
      /* REVIEW(Claude) 5: an ellipse that fades to nothing on its own, instead of a gradient clipped to a band (hard seams) */
      const Rr = spacing * 0.55;
      c.setTransform(w * 0.55 / Rr, 0, 0, 1, cx, fy);
      const bgGr = c.createRadialGradient(0, 0, 0, 0, 0, Rr);
      bgGr.addColorStop(0, `hsla(${def.hue}, 40%, 30%, ${isCurrent ? .18 : .06})`);
      bgGr.addColorStop(1, `hsla(${def.hue}, 40%, 30%, 0)`);
      c.fillStyle = bgGr; c.fillRect(-Rr, -Rr, 2*Rr, 2*Rr);
      c.setTransform(1,0,0,1,0,0);
    }

    /* REVIEW(Claude) 9: a floor name fades while the lantern passes over it, so the two never fight */
    c.globalAlpha = MAP_SYS.anim ? clamp(Math.abs(fy - lampCY) / (lampS * 0.7), 0.12, 1) : 1;
    c.font = '700 ' + Math.round(28*DPR) + 'px "Grenze Gotisch", Georgia, serif';
    c.fillStyle = isDeep ? '#2A3236' : (isCleared ? '#8B9294' : '#EDB45A');
    const name = isDeep ? '???' : def.name;
    c.fillText(name, cx, fy);
    if (isCurrent) hereX = cx - c.measureText(name).width / 2 - lampS * 0.45;
    
    if (!isDeep) {
      c.font = '500 ' + Math.round(14*DPR) + 'px "DM Mono", monospace';
      let sub = 'Floor ' + (i+1) + ' of ' + N;
      if (isCurrent && F) sub += mapTag(i);
      if (isCurrent && F && F.elite) sub += ' · Elite';
      if (isCurrent && F && F.omen) sub += ' · ' + OMENS[F.omen].n;
      if (isCurrent && F && F.trial) sub += ' · Trial: ' + TRIALS[F.trial].short;
      c.fillStyle = isCleared ? '#4A5254' : '#8B9294';
      c.fillText(sub.toUpperCase(), cx, fy + 24*DPR);
    }
    c.globalAlpha = 1;
  }

  if (!gfxLite && !reduceMotion) {
    /* REVIEW(Claude) 2: the game's hash() takes three arguments; with two, every value was NaN and nothing drew */
    /* Gemini: parallax - the dust rushes upward as the camera sinks, nearer motes faster than far ones.
       Claude: at full speed a mote stretches into a short streak (about two frames of travel) so the drop reads as speed */
    const dropV = MAP_SYS.anim ? (MAP_SYS.f1 - MAP_SYS.f0) * spacing * (p < 0.5 ? 4 * p : 4 - 4 * p) / MAP_SYS.dur : 0;
    for(let m=0; m<30; m++) {
      const depth = 0.4 + hash(m,9,0);
      const parallax = MAP_SYS.anim ? scrollY * depth : 0;
      const mx = hash(m,1,0)*w, my = (hash(m,2,0)*h - tm*40*DPR*(hash(m,3,0)+.5) - parallax) % h;
      const myy = my < 0 ? my + h : my;
      c.fillStyle = `rgba(255,214,150, ${.1 + hash(m,4,0)*.3})`;
      c.fillRect(mx, myy, 2*DPR, Math.max(2*DPR, dropV * depth * 0.03));
    }
    for(let j=0; j<8; j++){
      const side = j%2 ? 1 : -1;
      const ex = cx + side * (w*.2 + hash(j,5,0)*w*.2);
      const ey = (hash(j,6,0)*h - scrollY*.5) % (h*1.5);
      const eyy = ey < -h*.25 ? ey + h*1.5 : ey;
      if(dst(ex,eyy,cx,glowY) < h*.25 || Math.abs(ex-cx) < w*.15) continue;
      const blink = Math.sin(tm*(.5+hash(j,7,0)) + hash(j,8,0)*20);
      if(blink < -.5) continue;
      const open = clamp((blink+.5)*2, 0, 1);
      /* in pixels: the same two eyes, laid in blocks */
      if(boardArt==='pixel' && PIX.ready){const z=2*DPR;
        c.fillStyle='rgba(240,120,58,'+(.18*open)+')'; pixEll(c,ex,eyy,16*DPR,10*DPR*open,z); pixEll(c,ex+24*DPR,eyy,16*DPR,10*DPR*open,z);
        c.fillStyle='rgba(242,134,74,'+open+')'; pixEll(c,ex,eyy,6*DPR,4*DPR*open,z); pixEll(c,ex+24*DPR,eyy,6*DPR,4*DPR*open,z);
        continue;}
      c.fillStyle = `rgba(240,120,58,${.18*open})`;
      c.beginPath(); c.ellipse(ex,eyy,16*DPR,10*DPR*open+.01,0,0,TAU); c.ellipse(ex+24*DPR,eyy,16*DPR,10*DPR*open+.01,0,0,TAU); c.fill();
      c.fillStyle = `rgba(242,134,74,${open})`;
      c.beginPath(); c.ellipse(ex,eyy,6*DPR,4*DPR*open+.01,0,0,TAU); c.ellipse(ex+24*DPR,eyy,6*DPR,4*DPR*open+.01,0,0,TAU); c.fill();
    }
  }

  /* with Pixel chosen, the kit's own lamp from its sheet */
  const pxm = boardArt==='pixel' && PIX.ready;
  if (MAP_SYS.anim) {
    c.strokeStyle = '#2A3236'; c.lineWidth = 2*DPR;
    c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, lampCY - lampS * 0.42); c.stroke();
    c.setTransform(lampS, 0, 0, lampS, cx, lampCY);
    if(!(pxm && mapLamp(c, lampS, tm)))drawLamp(c, 0, 0, tm, 1);
  } else {
    /* REVIEW(Claude) 6: the still map marks where you are with a small lantern beside the current floor */
    c.setTransform(lampS, 0, 0, lampS, hereX - (pxm ? lampS * 0.12 : 0), lampCY - lampS * 0.05);
    if(!(pxm && mapLamp(c, lampS, tm)))drawLamp(c, 0, 0, tm, 1);
  }

  c.setTransform(1,0,0,1,0,0);
}

