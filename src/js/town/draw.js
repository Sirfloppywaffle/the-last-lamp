/* a flame's light steps a pixel or two in and out (still with Reduce Motion or Lite). A light by a flame drawn in frames (art pass
   A1, fk) swells and shrinks with the frame its flame shows */
function townFlick(L,tq,lite){if(reduceMotion||lite)return 0; if(L.fk)return Math.round(L.fk[(tq+L.ph)%L.fk.length]*2*L.f); return Math.round((thash(tq,L.x,L.y)-.5)*4*L.f);}
/* the rain lives in the buffer's pixels and stays put in the world when the camera moves */
function townRain(n){
  const R=new Float32Array(n*4); for(let i=0;i<n;i++)townDrop(R,i,true); return R;
}
function townDrop(R,i,any){const vw=TWN.vw||200, vh=TWN.vh||300; R[i*4]=Math.random()*(vw+vh*.5); R[i*4+1]=any?Math.random()*vh:-4-Math.random()*20;
  R[i*4+2]=(140+Math.random()*90)*(reduceMotion?.35:1); R[i*4+3]=R[i*4+1]+vh*.25+Math.random()*vh;}
let TOWN_DROPS=null;
function townDrops(){if(TOWN_DROPS)return TOWN_DROPS; const a=tCanvas(2,4), b=tCanvas(1,2); tp(a[1],1,0,'#566c7c'); tp(a[1],1,1,'#6d8494'); tp(a[1],0,2,'#7f97a8'); tp(a[1],0,3,'#93abbb'); tp(b[1],0,0,'#33424e',1,2);
  return (TOWN_DROPS={near:a[0],far:b[0],spl:TOWN_SPLASH.f.map(rows=>{const [cv,c]=tCanvas(rows[0].length,rows.length); tRows(c,rows,0,0,RAIN_PAL); return cv;})});}
/* how long a splash lasts, its frames spread over it */
const SPLASH_T=.32;
/* the dust puff's frames, made once */
let TOWN_PUFFS=null;
function townPuffs(){return TOWN_PUFFS||(TOWN_PUFFS=TOWN_PUFF.f.map(rows=>{const [cv,c]=tCanvas(rows[0].length,rows.length); tRows(c,rows,0,0); return cv;}));}
/* dust where a piece meets the floor (x, y: the middle of its foot, art pixels). Four at once at most; none with Lite or Reduce
   Motion. Per scene, so a change of scene clears them (townPuffClear()) */
function townPuff(x,y){
  if(gfxLite||reduceMotion||!TWN.on)return;
  const P=TWN.puff||(TWN.puff=new Float32Array(12).fill(-1)); let j=0;
  for(let i=0;i<P.length;i+=3)if(P[i+2]<0||P[i+2]>P[j+2])j=i;
  for(let i=0;i<P.length;i+=3)if(P[i+2]<0){j=i; break;}
  P[j]=x; P[j+1]=y; P[j+2]=0;
}
function townPuffClear(){if(TWN.puff)TWN.puff.fill(-1);}
/* dust under a piece standing on its footprint (a wall mount raises none) */
function townPuffAt(d,I){if(!d||!I||I.mount||I.small)return; const R=pieceRect(d,I); townPuff(R.x+R.w/2,R.y+R.h-2);}
/* size the canvas so one art pixel is a whole number of device pixels: about 48 CSS px a tile on any screen */
function townSize(){
  const o=$('#townOverlay'), cv=$('#townCv'), dpr=Math.min(3,window.devicePixelRatio||1), k=Math.max(1,Math.round(3*dpr));
  const W=Math.max(1,Math.round(o.clientWidth*dpr)), H=Math.max(1,Math.round(o.clientHeight*dpr));
  if(W!==TWN.W||H!==TWN.H||k!==TWN.k||!TWN.buf){
    TWN.W=W; TWN.H=H; TWN.k=k; TWN.dpr=dpr; cv.width=W; cv.height=H;
    TWN.vw=Math.ceil(W/k); TWN.vh=Math.ceil(H/k);
    [TWN.buf,TWN.bc]=tCanvas(TWN.vw,TWN.vh); [TWN.mask,TWN.mc]=tCanvas(TWN.vw,TWN.vh); [TWN.glow,TWN.gc]=tCanvas(TWN.vw,TWN.vh); [TWN.ecv,TWN.ec]=tCanvas(TWN.vw,TWN.vh);
    TWN.ctx=cv.getContext('2d'); TWN.ctx.imageSmoothingEnabled=false; TWN.rain=null; TWN.cx=null;
  }
}
/* a Keeper in the square (step 5): the shadow under their feet, then the figure, its upper half (the head, rows 0 to 11) a pixel
   lower on every other beat, which is all the breathing it takes (still with Reduce Motion). em: only the parts that glow, drawn
   again after the dark. A shade has no light on it: its dark silhouette, and nothing glows */
function townCrowdDraw(bc,A,e,cx,cy,em,cut){
  /* gone into the Lodge (Expansion 4, step 9): not in the square */
  if(e.away)return;
  const fx=Math.round(e.x*16)-cx, fy=Math.round(e.y*16)-cy;
  /* cut: the figure alone, no shadow, to cut its silhouette out of the glow layer */
  if(e.shade){if(!em){if(!cut)bc.drawImage(A.shadow,fx-6,fy-2); bc.drawImage(A.shade[e.k],fx-8,fy-22);} return;}
  const L=A.spr[e.k][e.face];
  /* a figure drawn whole (art pass A2) breathes in its own frames instead of bobbing its head */
  /* walking (Expansion 4, step 9), the walk's frames by how far they have gone, as yours are */
  if(L.idle){const sp=e.moving?townFigPick(L,true,e.wt,0,false):townFigPick(L,false,0,TWN.t+e.ph*FIG_IDLE_DT*3,reduceMotion||gfxLite), im=em?sp.em:sp.c; if(!im)return;
    if(!em&&!cut)bc.drawImage(A.shadow,fx-6,fy-2); bc.drawImage(im,fx-8,fy-22);
    /* wading the Cellar's brine, as you do */
    if(!em&&!cut&&e.inside&&A.wade)bc.drawImage(A.wade,fx-6,fy+1-A.wade.height); return;}
  const sp=L[0], im=em?sp.em:sp.c; if(!im)return;
  const bob=reduceMotion?0:((TWN.t*1.2+e.ph)|0)&1;
  if(!em&&!cut)bc.drawImage(A.shadow,fx-6,fy-2);
  bc.drawImage(im,0,12,16,12,fx-8,fy-10,16,12);
  bc.drawImage(im,0,0,16,12,fx-8,fy-22+bob,16,12);
}
/* what a figure burns (a lantern) is drawn last, over the dark, so anything standing in front of its feet has to be cut out of
   it again: a lantern held behind an armchair stays behind it. draw(ctx) paints the glow at its place on a canvas the size of the
   view; fx, fy is the figure's feet and the glow reaches 16 across and 24 up from them. Most frames nothing is in front, and the
   glow goes straight onto bc. e: a Keeper of the crowd, or null for you (then spr is your sprite) */
function townGlowPaint(g,A,e,spr,fx,fy,cx,cy){if(e)townCrowdDraw(g,A,e,cx,cy,true); else g.drawImage(spr.em,fx-8-cx,fy-22-cy);}
function townGlowOver(bc,A,e,spr,fx,fy,base,cx,cy,propIm){
  const props=A.props, x0=fx-8-cx, y0=fy-22-cy;
  let hid=false;
  for(let i=props.length-1;i>=0;i--){const o=props[i]; if(o.base<=base)break;
    if(o.x-cx<x0+16&&o.x+o.c.width-cx>x0&&o.y-cy<y0+24&&o.y+o.c.height-cy>y0){hid=true; break;}}
  if(!hid){townGlowPaint(bc,A,e,spr,fx,fy,cx,cy); return;}
  const ec=TWN.ec; ec.globalCompositeOperation='source-over'; ec.clearRect(0,0,TWN.vw,TWN.vh); townGlowPaint(ec,A,e,spr,fx,fy,cx,cy);
  ec.globalCompositeOperation='destination-out';
  for(let i=props.length-1;i>=0;i--){const o=props[i]; if(o.base<=base)break;
    if(o.x-cx<x0+16&&o.x+o.c.width-cx>x0&&o.y-cy<y0+24&&o.y+o.c.height-cy>y0)ec.drawImage(propIm(o),o.x-cx,o.y-cy);}
  ec.globalCompositeOperation='source-over';
  bc.drawImage(TWN.ecv,0,0);
}
/* the square, drawn: ground, rain, everything that stands in order of where it stands, the dark with its pools of light
   carved out, a warm glow (Full only), then what glows through the dark. Lite: a third of the rain, no splashes, no glow */
function townDraw(){
  townSize();
  /* inside the Lodge (step 9) the same renderer draws the room: its own ground, props and lights, no rain, a lighter dark */
  const IN=!!TWN.inside, A=IN?(LODGE_STALE||!LODGE_ART?lodgeArt():LODGE_ART):townArt(), S=A.spr[TWN.kit], P=TWN.p, bc=TWN.bc, vw=TWN.vw, vh=TWN.vh, lite=gfxLite, MW=A.mw, MH=A.mh;
  /* the camera follows a beat behind (at once with Reduce Motion), held inside the map; a narrow map is centred. While a piece
     is lifted (Expansion 4, step 1) it follows the piece, so the piece is never left under the tray on a short screen */
  const HL=TWN.build&&TWN.lift, fxp=HL?HL.x+8:P.x*16, fyp=HL?HL.y+18:P.y*16;
  const tx=MW<=vw?Math.round((MW-vw)/2):clamp(fxp-vw/2,0,MW-vw), ty=MH<=vh?Math.round((MH-vh)/2):clamp(fyp-10-vh/2,0,MH-vh);
  if(TWN.cx===null||reduceMotion){TWN.cx=tx; TWN.cy=ty;} else{const f=Math.min(1,TWN.dt*7); TWN.cx+=(tx-TWN.cx)*f; TWN.cy+=(ty-TWN.cy)*f;
    /* within half a pixel it settles exactly, so a camera held at the map's edge sits on a whole pixel */
    if(Math.abs(tx-TWN.cx)<.5)TWN.cx=tx; if(Math.abs(ty-TWN.cy)<.5)TWN.cy=ty;}
  /* the camera trails you by a fraction of a pixel. Rounding it and you apart made your figure hop a pixel back and forth against
     the screen every frame at full speed (Criss, #127); rounding how far it trails you keeps you still on the screen while the
     square scrolls under you in whole pixels. A camera at rest on a whole pixel gives the same as rounding it */
  const cx=Math.round(fxp)-Math.round(fxp-TWN.cx), cy=Math.round(fyp)-Math.round(fyp-TWN.cy), dcx=cx-(TWN.lcx==null?cx:TWN.lcx), dcy=cy-(TWN.lcy==null?cy:TWN.lcy); TWN.lcx=cx; TWN.lcy=cy;
  bc.globalCompositeOperation='source-over'; bc.globalAlpha=1;
  bc.fillStyle=PX.s; bc.fillRect(0,0,vw,vh);
  const sx=Math.max(0,cx), sy=Math.max(0,cy), sw=Math.min(MW,cx+vw)-sx, sh=Math.min(MH,cy+vh)-sy;
  if(sw>0&&sh>0)bc.drawImage(A.ground,sx,sy,sw,sh,sx-cx,sy-cy,sw,sh);
  /* the carving the Hearth Beacon has dried (Expansion 4, step 8), on the ground and under all that stands */
  if(!IN&&A.carve)bc.drawImage(A.carve,A.carve.x0-cx,A.carve.y0-cy);
  /* the Keepers' notes in chalk (Expansion 4, step 9), on the stones, under all that stands */
  const CK=IN?null:TWN.chalk;
  if(CK&&CK.length){bc.globalAlpha=CHALK_A; for(let i=0;i<CK.length;i++){const q=CK[i]; bc.drawImage(q.cv,q.x-cx,q.y-cy);} bc.globalAlpha=1;}
  /* art pass A1: flames step every FIRE_DT, water every WATER_DT; still (frame 0) with Lite or Reduce Motion */
  const still=reduceMotion||lite, tq=Math.max(0,Math.floor(TWN.t/FIRE_DT)), tw=still?0:Math.max(0,Math.floor(TWN.t/WATER_DT));
  /* the sea moving along the shore, and the Cellar's brine over its floor */
  if(!IN&&A.sea){const sf=A.sea[tw%A.sea.length]; if(sf.y0-cy<vh)bc.drawImage(sf,-cx,sf.y0-cy);}
  if(IN&&A.brine)bc.drawImage(A.brine[tw%A.brine.length],17-cx,33-cy);
  /* rain, before the dark: it shows where there is light to see it by */
  const n=IN?0:lite?30:90, D=townDrops(), dt=TWN.dt;
  if(!TWN.rain||TWN.rain.length!==n*4){TWN.rain=townRain(n); TWN.splash=new Float32Array(24*3); TWN.si=0;}
  const R=TWN.rain;
  /* the Hearth Beacon (Expansion 4, step 8) thins the rain in a circle round it: a drop there falls faint, and only a share of them
     falls at all (each drop's own fixed share, so none blinks), more toward the circle's edge; fewer and fainter as it burns higher */
  const HS=IN?null:A.hearth, HR=HS?HS.r:0, HR2=HR*HR, HK=HS?HS.keep:1, hx=HS?HS.x-cx:0, hy=HS?HS.y-cy:0; let rn=0;
  for(let i=0;i<n;i++){const j=i*4; R[j]-=dcx+R[j+2]*.5*dt; R[j+1]+=R[j+2]*dt-dcy; R[j+3]-=dcy;
    let th=0; if(HR2){const ex=R[j]-hx, ey=R[j+1]-hy, q=ex*ex+ey*ey; if(q<HR2){const e=Math.sqrt(q)/HR, k=e<.7?HK:HK+(1-HK)*(e-.7)/.3; th=(i*.6180339)%1<k?1:2;}}
    if(R[j+1]>R[j+3]||R[j+1]>vh+4||R[j]<-6){if(th<2&&!lite&&!reduceMotion&&R[j+1]<vh){const s=TWN.si*3; TWN.splash[s]=R[j]; TWN.splash[s+1]=R[j+1]; TWN.splash[s+2]=SPLASH_T; TWN.si=(TWN.si+1)%24;} townDrop(R,i,false);}
    else if(th<2){bc.drawImage(th||i%3===0?D.far:D.near,R[j]|0,R[j+1]|0); rn++;}}
  TWN.rainN=rn;
  /* where a drop lands it splashes (art pass A1): a crown, the drips falling back, a ring, frame by frame as its time runs out */
  if(!lite&&!IN){const SP=D.spl, ns=SP.length;
    for(let i=0;i<24;i++){const s=i*3; if(TWN.splash[s+2]<=0)continue; TWN.splash[s]-=dcx; TWN.splash[s+1]-=dcy;
      const k=Math.min(ns-1,((1-TWN.splash[s+2]/SPLASH_T)*ns)|0); TWN.splash[s+2]-=dt;
      bc.drawImage(SP[k],(TWN.splash[s]|0)-TOWN_SPLASH.ox,(TWN.splash[s+1]|0)-TOWN_SPLASH.oy);}}
  /* inside (Expansion 4, step 3): the rain beyond the Attic's window, and the Cellar's brine catching the light */
  if(IN&&A.win)lodgeWinRain(bc,A.win,cx,cy);
  if(IN&&A.glints&&!lite)lodgeGlints(bc,cx,cy,Math.floor(TWN.t/.11));
  /* what stands, back to front, with the Keeper in among it */
  const pfx=Math.round(P.x*16), pfy=Math.round(P.y*16), face=P.face, cyc=TOWN_WALK[face==='l'?'r':face];
  const fr=P.moving?cyc[Math.floor(P.wt*TOWN_SPEED*2.4)%4]:0, spr=S[face].walk?townFigPick(S[face],P.moving,P.wt,TWN.t,still):S[face][fr];
  /* the Keepers (step 5) stand among the props the same way you do: each goes in just before the first prop in front of its feet */
  const cr=TWN.crowd, cn=cr.length; let drawn=false, ci=0;
  /* the Grimoire opens as you come near (shut again when you leave) and bobs on its podium; Lite and Reduce Motion do not bob */
  const BK=TWN.bk||(TWN.bk={k:0,s:0,b:0});
  if(IN&&A.bookAt){const d=Math.hypot(P.x*16-A.bookAt.gx,P.y*16-A.bookAt.gy), want=d<(BK.k>.5?56:40)?1:0;
    BK.k=still?want:BK.k+Math.max(-1,Math.min(1,want-BK.k))*Math.min(1,TWN.dt*3.5); BK.s=Math.round(BK.k*4); BK.b=still?0:[0,1,2,1][Math.floor(TWN.t/.4)&3];}
  const propIm=o=>o.book?lodgeBookFrame(o.g,BK.s,BK.b):o.fr&&!still?o.fr[((o.wk?tw:tq)+o.ph)%o.fr.length]:o.c;
  for(let i=0,n=A.props.length;i<=n;i++){
    const o=i<n?A.props[i]:null;
    for(;;){
      const kb=ci<cn&&(!o||o.base>cr[ci].base)?cr[ci].base:1e9, pb=!drawn&&(!o||o.base>pfy)?pfy:1e9;
      if(kb>=1e9&&pb>=1e9)break;
      if(pb<=kb){bc.drawImage(A.shadow,pfx-6-cx,pfy-2-cy); bc.drawImage(spr.c,pfx-8-cx,pfy-22-cy); if(A.wade)bc.drawImage(A.wade,pfx-6-cx,pfy+1-A.wade.height-cy); drawn=true;}
      else{townCrowdDraw(bc,A,cr[ci],cx,cy,false); ci++;}
    }
    if(!o||o.x-cx>vw||o.y-cy>vh||o.x+o.c.width-cx<0||o.y+o.c.height-cy<0)continue;
    /* a burning piece or a tide-pool shows its frame (art pass A1) */
    /* the Keeper Below's trophy shaking (Expansion 4, step 5), a pixel either way */
    const sh=o===A.rumble&&TWN.shake>0&&!reduceMotion?(tq&1?1:-1):0;
    bc.drawImage(propIm(o),o.x+sh-cx,o.y-cy);
  }
  /* the dust a piece raises as it is set down or put away (art pass A1; Full only): before the dark, so only light shows it */
  if(TWN.puff)for(let i=0;i<TWN.puff.length;i+=3){const t=TWN.puff[i+2]; if(t<0)continue; const k=(t/PUFF_DT)|0;
    if(k>=TOWN_PUFF.f.length){TWN.puff[i+2]=-1; continue;} TWN.puff[i+2]+=TWN.dt;
    bc.drawImage(townPuffs()[k],(TWN.puff[i]|0)-TOWN_PUFF.ox-cx,(TWN.puff[i+1]|0)-TOWN_PUFF.oy-cy);}
  /* the dark, and the light carved out of it; flames flicker in steps (still, with Reduce Motion) */
  const mc=TWN.mc;
  mc.globalCompositeOperation='source-over'; mc.clearRect(0,0,vw,vh); mc.fillStyle=IN?A.night:TOWN_NIGHT; mc.fillRect(0,0,vw,vh);
  /* the outer dark (map expansion, M3): a plot nothing burns in lies deeper than the square, and the lights carve it like the rest */
  if(!IN&&A.outer)for(let i=0;i<A.outer.length;i++){const o=A.outer[i]; if(o.a<=0||o.x-cx>vw||o.y-cy>vh||o.x+o.cv.width-cx<0||o.y+o.cv.height-cy<0)continue;
    mc.globalAlpha=o.a; mc.drawImage(o.cv,o.x-cx,o.y-cy); mc.globalAlpha=1;}
  mc.globalCompositeOperation='destination-out';
  /* and the dark lifts a little round the Hearth Beacon (step 8), as wide as the rain thins */
  if(HS&&HS.lift){mc.globalAlpha=HS.lift; mc.drawImage(townStamp(HR,false),hx-HR,hy-HR); mc.globalAlpha=1;}
  for(const L of A.lights){const r=L.r+townFlick(L,tq,lite), x=L.x-cx, y=L.y-cy; if(x+r<0||y+r<0||x-r>vw||y-r>vh)continue; mc.drawImage(townStamp(r,false),x-r,y-r);}
  /* inside (Expansion 4, step 5): the shadows the room's lights throw, and what stands dark against them, put back into the dark
     before the Keeper's own lantern carves its pool */
  if(IN&&A.sil){mc.globalCompositeOperation='source-over'; mc.drawImage(A.sil,-cx,-cy); mc.globalCompositeOperation='destination-out';}
  const pr=38, plx=pfx-cx, ply=pfy-10-cy; mc.drawImage(townStamp(pr,false),plx-pr,ply-pr);
  /* a Keeper come into the Lodge (Expansion 4, step 9) carries their small pool of light in with them */
  if(IN)for(let i=0;i<cn;i++){const e=cr[i], x=Math.round(e.x*16)-cx, y=Math.round(e.y*16)-11-cy; mc.drawImage(townStamp(22,false),x-22,y-22);}
  const NODARK=devOn&&window.devNoDark;
  if(!NODARK)bc.drawImage(TWN.mask,0,0);
  /* the surf shows through the dark, faintly */
  if(!IN&&A.surf&&!NODARK){const sf=A.surf[tw%A.surf.length]; if(sf.y0-cy<vh){bc.globalAlpha=SURF_ALPHA; bc.drawImage(sf,-cx,sf.y0-cy); bc.globalAlpha=1;}}
  /* the fog over the shore and the cemetery (map expansion, M3), after the dark, faint; the still with Lite or Reduce Motion */
  if(!IN&&A.fog)townFog(bc,cx,cy,vw,vh,still,A);
  if(!lite&&!NODARK){bc.globalCompositeOperation='lighter';
    for(const L of A.lights){const r=L.r+townFlick(L,tq,lite), x=L.x-cx, y=L.y-cy; if(x+r<0||y+r<0||x-r>vw||y-r>vh)continue; bc.drawImage(townStamp(r,true,L.col),x-r,y-r);}
    bc.drawImage(townStamp(24,true),plx-24,ply-24);
    bc.globalCompositeOperation='source-over';}
  /* what glows shows through the dark: flames, lit panes, the Head-frame's lantern, and whatever on the Keeper burns */
  /* they go into their own layer back to front, and each figure (you, a Keeper, a freed soul) cuts its silhouette out of what is
     there already when its feet are reached: a lit window or a flame behind someone never shows through them (Criss, #127) */
  const gc=TWN.gc; gc.globalCompositeOperation='source-over'; gc.clearRect(0,0,vw,vh);
  let cut=0, youCut=false;
  const cutTo=b=>{gc.globalCompositeOperation='destination-out';
    for(;;){const kb=cut<cn?cr[cut].base:1e9, pb=youCut?1e9:pfy; if(Math.min(kb,pb)>=b)break;
      if(pb<=kb){gc.drawImage(spr.c,pfx-8-cx,pfy-22-cy); youCut=true;} else townCrowdDraw(gc,A,cr[cut++],cx,cy,false,true);}
    gc.globalCompositeOperation='source-over';};
  /* the carving's letters (map expansion, M1), under all that glows: on the ground, so every figure standing on them cuts them */
  if(!IN&&A.glyph&&HS){const k=HEARTH_GLYPH, b=k.lv[HS.lv]*(still?1:1-k.swing*(.5+.5*Math.sin(TWN.t*Math.PI*2/k.breath)));
    if(!lite){gc.globalAlpha=b*.7; gc.drawImage(A.glyphHalo,A.glyphHalo.x0-cx,A.glyphHalo.y0-cy);}
    gc.globalAlpha=b; gc.drawImage(A.glyph,A.glyph.x0-cx,A.glyph.y0-cy); gc.globalAlpha=1;}
  /* a note not yet read shows faintly through the dark, so it can be found (Expansion 4, step 9); never under a piece */
  if(CK&&CK.length&&!NODARK){const b=still?.5:.35+.15*Math.sin(TWN.t*1.7);
    for(let i=0;i<CK.length;i++){const q=CK[i]; if(q.read||TOWN_AT.get(q.ty*TOWN_W+q.tx))continue; gc.globalAlpha=b*CHALK_SHINE; gc.drawImage(q.cv,q.x-cx,q.y-cy);} gc.globalAlpha=1;}
  for(const o of A.em){cutTo(o.base); if(o.book)gc.drawImage(lodgeBookEm(o.g,BK.s,BK.b,o.n),o.x-cx,o.y-cy); else if(o.fl)gc.drawImage(o.fl[still?0:(tq+o.ph)%o.fl.length],o.x-cx,o.y-cy); else gc.drawImage(o.c,o.x-cx,o.y-cy);}
  /* and whoever stands in front of the last glow of all */
  cutTo(1e9);
  bc.drawImage(TWN.glow,0,0);
  if(spr.em)townGlowOver(bc,A,null,spr,pfx,pfy,pfy,cx,cy,propIm);
  for(let i=0;i<cn;i++){const e=cr[i]; if(!e.away)townGlowOver(bc,A,e,null,Math.round(e.x*16),Math.round(e.y*16),e.base,cx,cy,propIm);}
  /* where a tap is taking you, and the stick while you steer */
  if(TWN.mark>0&&((TWN.mark*10)|0)%2===0)bc.drawImage(A.mark,Math.round(TWN.mx*16)-4-cx,Math.round(TWN.my*16)-4-cy);
  /* build mode: the footprint under the thumb, green where it can stand, red where it can't, gold on a piece to take up */
  const G=TWN.build&&TWN.ghost;
  const GD=G&&(IN?LODGE_ITEMS:TOWN_DECOS)[G.id];
  if(GD&&!TWN.lift){const gc=townGhost(G.up?'b':G.why?'k':'g'), t=pieceFoot(GD,G.f).t, gx=G.x!=null?G.x:G.c*16, gy=G.y!=null?G.y:G.r*16;
    for(let i=0;i<t.length;i++)bc.drawImage(gc,gx+t[i][0]*16-cx,gy+t[i][1]*16-cy);}
  /* a lifted piece (Expansion 4, step 1): its footprint, green where it can go and red where it can't, and the piece itself over
     it, drawn after the dark so it can be seen wherever it is carried */
  const LF=TWN.build&&TWN.lift, LD=LF&&(IN?LODGE_ITEMS:TOWN_DECOS)[LF.id];
  /* turned (Expansion 4, step 2), its footprint is the tiles it covers facing that way: on a diagonal, its own mask */
  if(LD){const gc=townGhost(LF.why?'k':'g'), t=pieceFoot(LD,LF.f).t;
    for(let i=0;i<t.length;i++)bc.drawImage(gc,LF.x+t[i][0]*16-cx,LF.y+t[i][1]*16-cy);
    if(LF.art)for(let i=0;i<LF.art.length;i++){const o=LF.art[i]; bc.drawImage(o.c,LF.x+o.x-cx,LF.y+o.y-cy);}}
  const Rp=TWN.ptr;
  if(Rp&&Rp.steer){const k=TWN.k/TWN.dpr, ax=Math.round(Rp.x0/k), ay=Math.round(Rp.y0/k), dx=Rp.x-Rp.x0, dy=Rp.y-Rp.y0, L=Math.hypot(dx,dy), m=Math.min(L,40)/k;
    bc.globalAlpha=.55; bc.drawImage(A.ring,ax-10,ay-10);
    bc.drawImage(A.dot,Math.round(ax+(L?dx/L*m:0))-1,Math.round(ay+(L?dy/L*m:0))-1); bc.globalAlpha=1;}
  /* up to the screen, a whole number of device pixels to an art pixel, never smoothed */
  const c=TWN.ctx; c.imageSmoothingEnabled=false; c.drawImage(TWN.buf,0,0,vw,vh,0,0,vw*TWN.k,vh*TWN.k);
}
