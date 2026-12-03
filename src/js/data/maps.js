/* ---------------- map variants (#73) ----------------
   A floor's map 0 is the one written above (mapN names it). variants holds the others: each its own {n, paths, forks,
   lamp}, written in the same canonical form and flipped the same way, with as many roots as map 0 so the waves' gates
   still mean something. A map changes the shape of the floor, never its waves, stipend or name.
   One is drawn as the floor begins and kept in run.mapv, so a resumed floor never re-rolls; an old save has none and
   plays map 0. The draw comes from a bag per floor (ll-maps), so you meet every map of a floor before any comes back. */
let MAPV_FORCE=null;   // tests pin a map here (tests/hook.js sets 0); nothing in play sets it
function floorMaps(fi){const f=FLOORS[fi]; return [{n:f.mapN,lamp:f.lamp,paths:f.paths,forks:f.forks}].concat(f.variants||[]);}
function mapOf(fi,v){const M=floorMaps(fi), m=M[v]||M[0]; return {mapN:m.n||'',mapv:M[v]?v:0,lamp:m.lamp||FLOORS[fi].lamp,paths:m.paths,forks:m.forks||[]};}
/* the map's name, for floors that have more than one (the banner, the pause menu, the descent map) */
function mapTag(fi){fi=fi==null?run.floor:fi; return F&&F.def.mapN&&run.mapv&&run.mapv.floor===fi&&floorMaps(fi).length>1?' · '+F.def.mapN:'';}
function mapDraw(fi){
  const n=floorMaps(fi).length;
  if(n<2)return 0;
  if(MAPV_FORCE!=null)return clamp(MAPV_FORCE|0,0,n-1);
  /* a seeded run takes its map from the seed alone, and never reads or writes the bag: a replay would empty it */
  if(seedOn())return Math.floor(roll(run.seed,fi,SALT.map,0)*n);
  /* the very first descent (the walkthrough not yet offered) plays the map the walkthrough was written on */
  if(fi===0&&!tut().walk)return 0;
  const S=store.get('ll-maps',null)||{}, bags=S.b||{}, last=S.l||{};
  let bag=(bags[fi]||[]).filter(v=>v<n);
  if(!bag.length)bag=[...Array(n).keys()];
  /* a fresh bag never opens on the map you just played */
  let i=Math.floor(Math.random()*bag.length);
  if(bag.length>1&&bag[i]===last[fi])i=(i+1+Math.floor(Math.random()*(bag.length-1)))%bag.length;
  const v=bag.splice(i,1)[0];
  bags[fi]=bag; last[fi]=v; store.set('ll-maps',{b:bags,l:last});
  return v;
}
/* wave decks: each floor's waves above are its classic cards, one per slot, named here. Each floor also holds
   other cards for some slots; a run draws one card per slot when the floor begins. A wave with a boss or the
   Choirmaster keeps its slot. Alternatives use only creatures the floor already has, at about the same weight. */
const WAVE_NAMES=[
  ['The first crawl','Crawl and skitter','Teeth','Everything wakes'],
  ['Pale shapes','Wings in the bone','Burst','Teeth in the dark','The screaming'],
  ['Twin tides','Veil and vigil','Drowned teeth','Black water','The Choirmaster'],
  ['Swallowed','Bile and wings','The Keeper Below','Hunters in the gullet','A weight in the gullet'],
  ['The hunt begins','Something heavy','The Choirmaster','Leviathans','The Primordial']
];
const DECKS=[
  [ {n:'A trickle',at:[0],w:[['crawler',5,1.5,0],['skitter',4,1,4]]},
    {n:'The skittering',at:[1],w:[['skitter',14,.6,0],['crawler',3,1.4,5]]},
    {n:'Two mouths',at:[2],w:[['gnasher',3,4,0],['crawler',6,1.1,3]]},
    {n:'Eyes above',at:[2],w:[['watcher',3,3,0],['crawler',8,1.1,2],['skitter',4,.7,8]]},
    {n:'The flood',at:[3],w:[['crawler',16,.7,0],['gnasher',1,1,10]]},
    {n:'Gnawing',at:[3],w:[['gnasher',5,3,0],['skitter',4,.6,6]]} ],
  [ {n:'The pale ones',at:[0],w:[['shade',7,1.6,0],['crawler',5,1.2,4]]},
    {n:'Rattle',at:[1],w:[['crawler',10,.9,0],['skitter',4,.6,5]]},
    {n:'Brood',at:[2],w:[['wretch',7,2,0],['shade',3,2,6]]},
    {n:'Gnashing dark',at:[3],w:[['gnasher',5,3.5,0],['shade',3,2,3],['crawler',4,1,8]]},
    {n:'Choir of screams',at:[4],w:[['shrieker',4,4,0],['crawler',10,.8,2],['shade',6,1.2,8]]} ],
  [ {n:'Tide and shadow',at:[0],w:[['crawler',10,1.1,0,1],['shade',4,2,1,0],['skitter',6,.6,4,0]]},
    {n:'Watchers’ vigil',at:[1],w:[['watcher',6,2.4,0,0],['crawler',8,1,2,1]]},
    {n:'Drowned shriek',at:[2],w:[['shrieker',3,4,0,1],['crawler',10,.9,1,0],['gnasher',3,4,6,1]]},
    {n:'Veils',at:[3],w:[['shade',12,.9,0,0],['wretch',4,2.5,3,1],['crawler',6,1,8,1]]} ],
  [ {n:'Eyes in the gullet',at:[0],w:[['watcher',5,2.4,0,1],['crawler',10,.8,2,0],['shade',5,1.3,6,1],['gnasher',1,1,10,0]]},
    {n:'The gullet',at:[0],w:[['gnasher',4,3,0,1],['crawler',10,.8,2,0],['shade',4,1.4,7,1]]},
    {n:'Peristalsis',at:[1],w:[['crawler',18,.6,0,0],['shrieker',4,3.5,3,1],['gnasher',2,4,9,1]]},
    {n:'Bile',at:[1],w:[['wretch',8,1.4,0,1],['shade',3,1.6,4,0],['skitter',8,.45,8,0]]} ],
  [ {n:'Hunters',at:[0],w:[['stalker',4,1.6,0,0],['stalker',3,1.6,2,2],['crawler',6,1.1,1,1],['shade',3,1.5,5,2],['gnasher',2,4,6,1]]},
    {n:'The weight below',at:[1],w:[['behemoth',1,1,0,2],['crawler',8,.9,2,0],['wretch',3,2,4,1]]},
    {n:'Leviathan’s wake',at:[3],w:[['behemoth',1,1,0,1],['behemoth',1,1,6,2],['stalker',8,1,2,0],['shrieker',4,3,5,0],['crawler',6,1,9,1]]} ]
];
/* a floor's own creature (Criss, 2 Dec 2026): met once in the floor's first wave and again in its fourth, on every draw, whichever
   card comes. Each group is one creature, so its count is never scaled up ([type, count, interval, delay, gate], as in the waves). Gate -1
   is the road that card sends the most Crawlers up, so the first meeting always has something to guard: it is slow, so it sets off first and
   the Crawlers behind catch up with it near the lamp, where the wards stand */
const FLOOR_OWN={2:{0:[['pallbearer',1,1,0,-1]],3:[['pallbearer',1,1,5,0],['pallbearer',1,1,9,1]]},
  4:{0:[['veinwalker',1,1,3,1]],3:[['veinwalker',1,1,4,0],['veinwalker',1,1,8,1],['veinwalker',1,1,12,2]]}};
function mostCrawlers(w){const n={}; let best=0; for(const g of w)if(g[0]==='crawler')n[g[4]||0]=(n[g[4]||0]||0)+g[1]; for(const k in n)if(n[k]>(n[best]||0))best=+k; return best;}
/* a slot keeps its classic wave when that wave brings a boss or the Choirmaster */
function fixedWave(w){return w.some(g=>g[0]==='boss'||g[0]==='boss2'||g[0]==='elite');}
/* one card per slot: 'c' (the classic wave) or the index of a card in the floor's deck */
function drawWaves(fi){
  const def=FLOORS[fi], deck=DECKS[fi]||[];
  return def.waves.map((w,i)=>{
    if(fixedWave(w))return 'c';
    const opts=['c'].concat(deck.map((c,k)=>c.at.includes(i)?k:-1).filter(k=>k>=0));
    return opts[Math.floor(RNG()*opts.length)];
  });
}
/* the waves and their names for a draw; an unknown card (an old save, a changed deck) falls back to the classic wave */
function drawnWaves(fi,cards){
  const def=FLOORS[fi], deck=DECKS[fi]||[];
  return def.waves.map((w,i)=>{const c=cards&&cards[i], d=typeof c==='number'?deck[c]:null;
    const own=FLOOR_OWN[fi]&&FLOOR_OWN[fi][i], add=x=>own?x.concat(own.map(g=>g[4]<0?g.slice(0,4).concat(mostCrawlers(x)):g)):x;
    return d&&d.at.includes(i)?{w:add(d.w),n:d.n,alt:true}:{w:add(w),n:(WAVE_NAMES[fi]||[])[i]||'',alt:false};});
}
const COUNT_MUL=1.35, GAP_MUL=1.3, DELAY_MUL=1.25;
function scaledGroup(g){
  const [type,count,intv,delay,gate]=g;
  return {type,count:count>1?Math.round(count*COUNT_MUL):count,intv:intv*GAP_MUL,delay:delay*DELAY_MUL,gate:gate||0};
}
const TIERNAMES=['Calm','Whispers','Slipping','Leaning'];

