/* each Signal Mirror standing in the lamp's own light throws a beam straight out, away from the lamp. A beam that strikes another
   mirror stops at its glass; if that mirror stands outside the lamp's own light it throws the beam on once more (bounce 1), burning
   half as hard (MIRROR_BOUNCE). That is the last bounce: a bounced beam stops at any glass it meets, and the mirror there stays dark */
function mirrorBeams(ex){
  const out=[], R=lampBase(), M=[];
  for(const t of F.towers)if(t.type==='mirror'&&!t.dead&&t!==ex)M.push(t);
  const cast=(t,ix,iy,bounce)=>{
    const rot=t.rot!=null?t.rot:Math.atan2(iy,ix)+Math.PI/4, r=mirrorOut(ix,iy,rot), ux=r[0], uy=r[1], pts=[];
    /* edge-on to the light (a save from before the turn buttons skipped it) the glass catches none: no beam */
    if(ix*ux+iy*uy>MIRROR_STRAIGHT)return null;
    /* the nearest glass in its way stops it (glass standing at its very tip, within MIRROR_HIT, catches it too, as mirrorCatch says) */
    let end=MIRROR_LEN, hit=null;
    for(const m of M){if(m===t)continue; const px=m.x-t.x, py=m.y-t.y, s2=px*ux+py*uy; if(s2<=.3||s2>(hit?end:MIRROR_LEN+MIRROR_HIT)||Math.abs(px*uy-py*ux)>MIRROR_HIT)continue; end=s2; hit=m;}
    for(let s2=.5;s2<=end+1e-6;s2+=.7){const x=t.x+ux*s2, y=t.y+uy*s2; if(x<0||y<0||x>COLS||y>ROWS){end=s2; hit=null; break;} pts.push([x,y]);}
    const b={t,ux,uy,ix,iy,x0:t.x,y0:t.y,x1:t.x+ux*end,y1:t.y+uy*end,pts,hit,bounce}; out.push(b); return b;};
  /* the lamp's light strikes the glass and leaves it reflected (mirrorOut) */
  for(const t of M){if(dst(t.x,t.y,F.lx,F.ly)>R)continue; const dx=t.x-F.lx, dy=t.y-F.ly, l=Math.hypot(dx,dy)||1; cast(t,dx/l,dy/l,0);}
  const first=out.length;
  for(let i=0;i<first;i++){const b=out[i], m=b.hit; if(!m||dst(m.x,m.y,F.lx,F.ly)<=R||out.some(o=>o.t===m))continue; cast(m,b.ux,b.uy,1);}
  return out;
}
/* where a Signal Candle could stand in the dark: within reach of one that is lit now */
function signalReach(x,y){
  if(!signalKit())return false;
  for(const t of F.towers)if(t.kind==='ward'&&t.type==='candle'&&!t.dark&&!t.dead&&dst(x,y,t.x,t.y)<=candleLeap(t))return true;
  return false;
}
function supported(t,C){
  if(C.conn.has(t))return true;
  /* nothing on the Hallowed Ground goes dark */
  if(hallowT(t))return true;
  /* the Grasping Dead need no light; a Signal Mirror needs the lamp's own */
  if(t.type==='grasp'||t.type==='risen'||t.type==='pylon'||t.type==='bellwire'||t.type==='weir')return true;
  /* a Tuning Fork works while the lamp's sound reaches it; a ward in a fork's hum works in the dark, blind but for what is heard */
  if(t.type==='fork')return !!(F.forkNet&&F.forkNet.has(t));
  if(bellKit()&&inHum(t.x,t.y))return true;
  /* a mirror outside it, while a beam strikes its glass */
  if(t.type==='mirror')return dst(t.x,t.y,F.lx,F.ly)<=lampBase()||C.beams.some(b=>b.hit===t);
  if(isLightTower(t))return false;
  return C.src.some(s=>dst(t.x,t.y,s.x,s.y)<=s.r);
}
function lightsNow(){
  const C=connectedLights(null);
  const L=[{x:F.lx,y:F.ly,r:lampRadius(),reveal:lstat().sun,lamp:true}];
  for(const t of C.conn)L.push({x:t.x,y:t.y,r:towerLightR(t),reveal:true,gaze:t.type==='watcher',alien:t.type==='candle'&&hasOff('aliencandle')});
  /* passing lights: they show what is there, but you can't build in them and they never steer the crowd at a fork */
  for(const e of F.foes)if(e.kindleT>0&&!e.dead)L.push({x:e.x,y:e.y,r:KINDLE_R,reveal:true,temp:true,kindle:true});
  /* the Last Keeper's own lamp: you can see it coming, and what walks with it */
  for(const e of F.foes)if(e.type==='lastkeeper'&&!e.dead)L.push({x:e.x,y:e.y-.2,r:KEEPER_LIGHT,reveal:true,temp:true,kindle:true,corrupt:true});
  for(const gl of F.glints)L.push({x:gl.x,y:gl.y,r:gl.r*(.6+.4*gl.t/gl.max),reveal:true,temp:true,glint:true});
  for(const b of C.beams)for(const p of b.pts)L.push({x:p[0],y:p[1],r:MIRROR_R,beam:true});
  F.beams=C.beams;
  forkNet();
  for(const t of F.towers)t.dark = window.devNoDark ? false : !supported(t,C);
  F.arcOff=F.towers.some(t=>t.type==='candle'&&arcOff(t));
  gridSync();
  F.links=C.links;
  /* threads from a Fire Thread candle burn whatever crosses them */
  F.threads=C.links.length?C.links.filter(([a,b])=>(a.br&&a.br.signal>=3)||(b.br&&b.br.signal>=3)):NO_THREADS;
  return L;
}
function cutVictims(t){
  /* a pylon carries power, not light: what loses the mains without it is what it cuts */
  if(t.type==='pylon'){const pow=g=>{const o=new Set(); for(const n of g.on)if(n.t)o.add(n.t); return o;}, before=pow(gridBuild(null)), after=pow(gridBuild(t)); return [...before].filter(o=>o!==t&&!after.has(o));}
  if(!isLightTower(t)&&t.type!=='mirror')return [];
  const before=connectedLights(null), after=connectedLights(t);
  return F.towers.filter(o=>o!==t&&supported(o,before)&&!supported(o,after));
}
function litAt(x,y){if(F.flareT>0)return true; for(const L of F.L) if(dst(x,y,L.x,L.y)<=L.r) return true; return false;}
function revealedAt(x,y){if(F.flareT>0)return true; for(const L of F.L) if(L.reveal&&dst(x,y,L.x,L.y)<=L.r) return true; return false;}
function canSee(e){if(window.devNoDark)return true; if(e.hex&&e.hex.unmask)return true;
  /* a live wire lights what crosses it, for a moment */
  if(e.revealT>0)return true;
  /* the Bellringer hears it: outlined in the dark, veiled or not, for as long as the echo lasts */
  if(e.heardT>0)return true;
  /* Phosphor Tide's glowing water and Violet Husking's burning husks show what stands in them, veiled or not */
  if(glowAt(e)||(F.hlights&&F.hlights.length&&huskLightAt(e.x,e.y,HUSKL_R)))return true;
  /* Claimed: what walks in her water has gone under, and only something that unveils can find it there */
  if(F.under&&inWater(e))return revealedAt(e.x,e.y);
  /* the Wrong Sun: whatever stands in a bright spot is seen, veiled or not */
  if(inSpot(e))return true;
  /* a Choir-Husk veils what walks near it, like a Shade */
  return (e.def.veiled||(F.husks&&F.husks.length&&huskVeiled(e)))&&!has('veil')&&!has('eyes')?revealedAt(e.x,e.y):litAt(e.x,e.y);}
function buildLit(c,r){if(window.devNoDark)return true; const x=c+.5,y=r+.5; for(const L of F.L) if(!L.temp&&dst(x,y,L.x,L.y)<=L.r) return true; return bellKit()&&inHum(x,y);}
