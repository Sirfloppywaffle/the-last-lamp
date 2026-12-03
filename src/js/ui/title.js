/* title canvas: the stair under its arch, the one lamp, and what waits past its light (Criss's all-nighter, 10 Nov 2026; the art is
   one PixelLab piece, TITLE_ART). The scene fills the screen behind the menu, drawn small (one art pixel a pixel) and scaled up whole,
   like the town. The game's loop calls drawTitle while the title shows.
   The title opens dark: only eyes. The first tap strikes the light (titleStrike), which is also the tap a browser needs before it
   lets any sound play. After that the finger is in the scene: every eye follows it, a tap in the dark draws an arm out of the wall
   and wakes the great eye at the head of the stair (Gemini's, from the scene before this one), and a tap on the lamp flares it and
   shuts them all for a breath. Every so often the dark leans in by itself. Reduce Motion: no sway, and no leaning in on its own.
   The scenes before this one: Gemini's (v18.10 to v20.0) is in git at 281281b; the first is in docs/OLD-TITLE-SCREEN.md. */
/* the stair under the arch: one PixelLab piece, 224 by 400, 44 colours */
const TITLE_ART='@png(art/title.png)';
const TITLE={lit:false};
const drawTitle=(()=>{
  const cv=$('#titleCv'), c=cv.getContext('2d'), sec=$('#title');
  const LX=114, LY=250, AW=224, AH=400;            /* the flame, and the art's size, in art pixels */
  let art=null, k=0, W=0, H=0, ax=0, ay=0, lx=0, ly=0, fw=0, fh=0, eyes=[], arms=[], motes=[], lastT=0;
  const P={x:0,y:0,seen:false,down:false,downT:0};
  const S={lit:0,flare:0,lean:0,leanHold:0,nextLean:9,great:0,hush:0,stage:0,was:false};
  const img=new Image();
  img.onload=()=>{
    const a=document.createElement('canvas'); a.width=AW; a.height=AH; const g=a.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(img,0,0);
    /* the piece was drawn with two lamps, and there is only one: plain steps from higher up are laid over the upper one */
    g.drawImage(img,96,84,48,46,96,131,48,46);
    /* its edges go to black, so it can stand in a screen wider or taller than itself */
    for(const [x0,x1] of [[0,22],[AW,AW-22]]){const gr=g.createLinearGradient(x0,0,x1,0); gr.addColorStop(0,'rgba(3,4,8,1)'); gr.addColorStop(1,'rgba(3,4,8,0)'); g.fillStyle=gr; g.fillRect(Math.min(x0,x1),0,22,AH);}
    for(const [y0,y1] of [[0,30],[AH,AH-46]]){const gr=g.createLinearGradient(0,y0,0,y1); gr.addColorStop(0,'rgba(3,4,8,1)'); gr.addColorStop(1,'rgba(3,4,8,0)'); g.fillStyle=gr; g.fillRect(0,Math.min(y0,y1),AW,Math.abs(y1-y0));}
    art=a;
  };
  img.src=TITLE_ART;
  const far=(x,y)=>Math.hypot(x-lx,y-ly);
  function fit(){
    const w=sec.clientWidth||innerWidth, h=sec.clientHeight||innerHeight; if(w===fw&&h===fh&&k)return;
    fw=w; fh=h; const side=w>h*1.45; sec.classList.toggle('is-side',side);
    k=Math.max(side?2:1,Math.round(Math.min(w/AW,h/AH)*1.1)); W=Math.ceil(w/k); H=Math.ceil(h/k); cv.width=W; cv.height=H;
    lx=Math.round(side?W*.27:W*.5); ly=Math.round(side?H*.62:H*(h<640?.4:.46)); ax=lx-LX; ay=ly-LY;
    /* eyes in the walls and in the dark beside them, never on the stair or in the lamp's own light */
    eyes=[]; const n=clamp(Math.round(W*H/3600),14,60);
    for(let i=0,tries=0;i<n&&tries<900;tries++){const x=4+Math.random()*(W-10), y=6+Math.random()*(H-10); if(Math.abs(x-lx)<50&&y>ay+30||far(x,y)<72)continue;
      const r=Math.random(); eyes.push({x:x|0,y:y|0,ph:Math.random()*20,sp:.5+Math.random()*.9,sz:r<.5?1:r<.86?2:3,col:r>.93?'95,224,208':r>.88?'169,124,226':'255,150,70',shy:i<n*.45?0:.25+Math.random()*.6,shut:0}); i++;}
    /* arms rooted in the walls, low and high, that reach for whatever moves */
    arms=[]; const na=side?5:W>300?6:4;
    for(let i=0;i<na;i++){const left=i%2===0, y=H*(.2+.72*((i>>1)+Math.random()*.6)/Math.ceil(na/2)); arms.push({rx:left?-4:W+4,ry:y,dir:left?1:-1,len:Math.min(W*.42,70+Math.random()*50),ph:Math.random()*9,lunge:0,tx:lx,ty:ly,th:5+Math.random()*3});}
    motes=Array.from({length:24},()=>({x:lx-44+Math.random()*88,y:ly-90+Math.random()*150,v:3+Math.random()*6,ph:Math.random()*6}));
  }
  /* the finger */
  const aim=ev=>{const r=sec.getBoundingClientRect(); P.x=(ev.clientX-r.left)/k; P.y=(ev.clientY-r.top)/k; P.seen=true;};
  sec.addEventListener('pointermove',ev=>{if(ev.pointerType==='mouse'||P.down)aim(ev);},{passive:true});
  sec.addEventListener('pointerdown',ev=>{aim(ev); P.down=true; P.downT=0;},{passive:true});
  const lift=()=>{P.down=false;};
  sec.addEventListener('pointerup',lift,{passive:true}); sec.addEventListener('pointercancel',lift,{passive:true});
  /* a tap on the scene itself, not on a button: the lamp flares, or the dark answers */
  sec.addEventListener('click',ev=>{
    if(!TITLE.lit||!k||ev.target.closest('button,h1,a,input'))return;
    const r=sec.getBoundingClientRect(), x=(ev.clientX-r.left)/k, y=(ev.clientY-r.top)/k;
    if(far(x,y)<30){S.flare=1; S.hush=1.3; S.lean=0; S.leanHold=0; S.stage=0; S.nextLean=10+Math.random()*6; for(const a of arms)a.lunge=0; AUDIO.kindle();}
    else{let best=null,bd=1e9; for(const a of arms){const d=Math.hypot(a.rx-x,a.ry-y); if(d<bd){bd=d;best=a;}} if(best){best.lunge=1; best.tx=x; best.ty=y;}
      for(const e of eyes)if(Math.hypot(e.x-x,e.y-y)<34)e.shut=.6+Math.random()*.8;
      S.leanHold=Math.max(S.leanHold,2.2); if(AUDIO.gate('titledark',900))AUDIO.answer();}
  });
  function lens(x,y,ww,hh,col){for(let dy=-hh;dy<=hh;dy++){const half=Math.round(ww*Math.pow(1-(dy*dy)/((hh+.5)*(hh+.5)),.7)); if(half>0){c.fillStyle=col; c.fillRect(x-half,y+dy,half*2,1);}}}
  return function drawTitle(tm){
    fit(); const dt=Math.min(.05,Math.max(0,tm-lastT)); lastT=tm;
    const calm=reduceMotion;
    S.lit+=((TITLE.lit?1:0)-S.lit)*Math.min(1,dt*1.5); S.flare=Math.max(0,S.flare-dt*.7); S.hush=Math.max(0,S.hush-dt);
    if(P.down)P.downT+=dt;
    /* the dark leans in: on its own now and then, when it is answered, and while a finger rests in it */
    if(TITLE.lit&&!calm){S.nextLean-=dt; if(S.nextLean<=0){S.leanHold=3; S.nextLean=12+Math.random()*7;}}
    if(P.down&&P.downT>.7&&far(P.x,P.y)>60)S.leanHold=Math.max(S.leanHold,.4);
    S.leanHold=Math.max(0,S.leanHold-dt);
    {const on=S.leanHold>0; if(on&&!S.was)S.stage=Math.min(3,S.stage+1); S.was=on;}
    const want=!TITLE.lit?1:S.hush>0?0:S.leanHold>0?1:0; S.lean+=(want-S.lean)*Math.min(1,dt*(want?1.1:.8));
    S.great+=((S.lean>.5&&S.hush<=0?1:0)-S.great)*Math.min(1,dt*(S.hush>0?6:1.4));
    $('#title .title-inner').classList.toggle('is-guttering',TITLE.lit&&S.lean>.6);
    const lean=S.lean, lit=S.lit, fx=P.seen?P.x:lx, fy=P.seen?P.y:ly-60;
    c.setTransform(1,0,0,1,0,0); c.globalCompositeOperation='source-over'; c.globalAlpha=1; c.imageSmoothingEnabled=false;
    c.fillStyle='#030408'; c.fillRect(0,0,W,H);
    if(art){c.globalAlpha=(.07+.93*lit)*(1-.22*lean*lit); c.drawImage(art,ax,ay); c.globalAlpha=1;}
    /* the flame's light, in hard steps; it gutters as the dark leans in and swells when the lamp is tapped */
    if(lit>.02){const fl=calm?1:1+Math.sin(tm*9)*.04+Math.sin(tm*14.3)*.03+(lean>.3?Math.sin(tm*31)*.05*lean:0), R=74*fl*(1-.28*lean+.55*S.flare);
      c.globalCompositeOperation='lighter';
      for(const [q,a] of [[1,.05],[.74,.06],[.5,.08],[.28,.12]]){c.fillStyle='rgba(255,180,96,'+(a*lit*(1+S.flare))+')'; c.beginPath(); c.arc(lx,ly-2,R*q,0,TAU); c.fill();}
      if(!calm)for(const m of motes){const y=m.y-((tm*m.v)%140), a=clamp(1-Math.hypot(m.x-lx,y-ly)/80,0,1)*lit*.7; if(a>.02){c.fillStyle='rgba(255,214,150,'+a+')'; c.fillRect(Math.round(m.x+Math.sin(tm*.7+m.ph)*5),Math.round(y),1,1);}}
      c.globalCompositeOperation='source-over';}
    /* the great eye at the head of the stair: it opens when the dark leans in, and its slit follows the finger */
    if(S.great>.03){const gx=lx, gy=clamp(ly-96,18,H-20), hh=Math.round(9*S.great), ww=24;
      if(hh>0){lens(gx,gy,ww+2,hh+1,'#05030a'); lens(gx,gy,ww,hh,'#1a0f2a');
        c.save(); c.beginPath(); for(let dy=-hh;dy<=hh;dy++){const half=Math.round(ww*Math.pow(1-(dy*dy)/((hh+.5)*(hh+.5)),.7)); if(half>0)c.rect(gx-half,gy+dy,half*2,1);} c.clip();
        const ix=gx+clamp((fx-gx)/14,-7,7), iy=gy+clamp((fy-gy)/40,-2,2), ir=Math.min(hh,7);
        c.fillStyle='#5a3596'; c.beginPath(); c.arc(ix,iy,ir,0,TAU); c.fill(); c.fillStyle='#a97ce2'; c.beginPath(); c.arc(ix,iy,Math.max(1,ir-2),0,TAU); c.fill();
        c.fillStyle='#07040c'; c.fillRect(Math.round(ix)-1,Math.round(iy)-ir,2,ir*2); c.fillStyle='rgba(255,236,255,.8)'; c.fillRect(Math.round(ix)+2,Math.round(iy)-Math.min(3,ir),1,1);
        c.restore();}}
    /* and something on the stair above the lamp: a step nearer each time the dark leans in and is left to. Tap the lamp and it is gone */
    if(lit>.5&&lean>.12&&S.stage>0){const st=Math.min(3,S.stage), q=1+st*.22, x0=lx+[0,-9,7,-3][st], y0=ly-84+st*16, a=Math.min(1,lean*1.6);
      c.fillStyle='rgba(4,6,10,'+a+')';
      for(let r=0;r<16;r++){const w=Math.round((r<2?3:r<6?5:6+(r-6)*.4)*q); c.fillRect(Math.round(x0-w/2),Math.round(y0+r*q),w,Math.ceil(q));}
      c.fillStyle='rgba(95,224,208,'+a*.9+')'; c.fillRect(Math.round(x0-1.5*q),Math.round(y0+3*q),1,1); c.fillRect(Math.round(x0+.8*q),Math.round(y0+3*q),1,1);}
    /* the arms: a chain of squares from the wall, thinner toward the tip, swaying; one lunges at a tap. They keep out of the light */
    for(const a of arms){a.lunge=Math.max(0,a.lunge-dt*.75);
      const reach=a.len*(.38+.34*lean+(lit<.5?.3:0))*(1-.5*S.flare)+a.lunge*a.len*.5, tx=a.lunge>0?a.tx:(P.seen&&lean>.2?fx:lx), ty=a.lunge>0?a.ty:(P.seen&&lean>.2?fy:ly);
      const ang=Math.atan2(ty-a.ry,tx-a.rx), n=18; let px=a.rx, py=a.ry;
      for(let i=1;i<=n;i++){const u=i/n, sw=calm?0:Math.sin(tm*1.3+a.ph+u*4.2)*(3+9*u)*(1-.6*a.lunge), bend=ang+Math.sin(u*2.6+a.ph)*.5*(1-a.lunge);
        const x=a.rx+Math.cos(bend)*reach*u-Math.sin(ang)*sw, y=a.ry+Math.sin(bend)*reach*u+Math.cos(ang)*sw;
        if(lit>.5&&far(x,y)<58-18*lean)break;
        const th=Math.max(1,Math.round(a.th*(1-u*.85)));
        for(let s=0;s<2;s++){const qx=Math.round(px+(x-px)*(s+1)/2), qy=Math.round(py+(y-py)*(s+1)/2); if(th>2){c.fillStyle='#1d3242'; c.fillRect(qx-(th>>1),qy-(th>>1)-1,th,1);} c.fillStyle='#05070b'; c.fillRect(qx-(th>>1),qy-(th>>1),th,th);}
        px=x; py=y;}}
    /* the eyes: more of them the further the dark leans in, each a blink of its own, each watching the finger */
    for(const e of eyes){e.shut=Math.max(0,e.shut-dt); if(e.shut>0||S.hush>.2||(lit>.5&&lean<e.shy))continue;
      const b=Math.sin(tm*e.sp+e.ph); if(b<-.62)continue; const a=clamp((b+.62)*2.2,0,1)*(lit>.5?.9:1), look=fx<e.x-6?-1:fx>e.x+6?1:0;
      c.fillStyle='rgba('+e.col+','+a+')';
      if(e.sz===1){c.fillRect(e.x,e.y,1,1); c.fillRect(e.x+3,e.y,1,1);}
      else{const w=e.sz===2?2:3, gap=w+2; c.fillRect(e.x,e.y,w,2); c.fillRect(e.x+gap,e.y,w,2);
        c.fillStyle='rgba(8,5,4,'+a+')'; const pxo=e.sz===2?(look>0?1:0):1+look; c.fillRect(e.x+pxo,e.y,1,2); c.fillRect(e.x+gap+pxo,e.y,1,2);}}
  };
})();
/* the first tap: a match to the wick. quiet is for the tests and for a title you come back to with the sound already awake */
function titleStrike(quiet){
  if(TITLE.lit)return; TITLE.lit=true;
  $('#titleStrike').hidden=true; $('#title .title-inner').hidden=false;
  if(!quiet){AUDIO.init(); AUDIO.strike();}
}
$('#titleStrike').addEventListener('click',()=>titleStrike(false));
$('#updBtn').addEventListener('click',()=>{location.reload();});

