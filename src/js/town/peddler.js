/* ---- Expansion 4, step 6: the Peddler's wares. A blueprint opens a furniture set for good (ll-town.blueprints); a rare dye
   joins every piece it changes (ll-town.dyes). He shows PEDDLER_N of what you lack, rolled on SALT.peddler keyed on
   ll-town.trips (+1 each time a run ends, in victory() and defeat()), and keeps that stock in ll-town.wares {trip, items} until
   the next run ends: closing the town or buying never rerolls it, and what you buy shows as sold. Prices: shape ---- */
const PEDDLER_N=3;
const PEDDLER_WARES={
  'bp:chapel':{bp:'chapel',cost:{curios:3},d:'A pew, a font, a lectern, a drowned saint, a ship’s bell, votives, a candelabra and a pilgrim’s skull.'},
  'bp:observ':{bp:'observ',cost:{curios:4},d:'A brass telescope, an orrery, a chart table, a stopped clock, a star chart, a wall lamp and an hourglass.'},
  'bp:coral':{bp:'coral',cost:{curios:5},d:'Coral that grew in the dark: a cluster, an urn, a table, a fan, a pearl-eyed mask, a glow-anemone and a conch.'},
  /* Expansion 4, step 7: the square's packs of variants (TOWN_PACKS): a pack is a blueprint too */
  'pk:posts':{pk:'posts',cost:{curios:3},d:'Five more posts for the square’s lanterns: driftwood, a candle bollard, a hook, a mast stump, a whale’s rib.'},
  'pk:benches':{pk:'benches',cost:{curios:3},d:'A log, a stone slab, a hatch cover on barrels, an iron frame, a chapel pew.'},
  'pk:planters':{pk:'planters',cost:{curios:3},d:'Black kelp in a barrel, a cauldron, an urn, a boat and a crate.'},
  'pk:statues':{pk:'statues',cost:{curios:4},d:'A drowned sailor, a mermaid, a kneeling figure, a blind saint and a squid-headed idol.'},
  'pk:fences':{pk:'fences',cost:{curios:2},d:'A plank rail, a greened railing, a rope between posts.'},
  'pk:paving':{pk:'paving',cost:{curios:3},d:'Pale shells, tarred boards and outlined boards: other ways to lay a path.'},
  'dye:drown':{dye:'drown',cost:{tallow:20},d:'Wood gone green and black in the brine.'},
  'dye:gilt':{dye:'gilt',cost:{tallow:25},d:'Gilt scraped from a wreck’s stern, for brass and wood.'},
  'dye:bone':{dye:'bone',cost:{tallow:20},d:'Wood scoured pale as old bone.'},
  'dye:pearl':{dye:'pearl',cost:{tallow:20},d:'Coral and green things gone the colour of pearl.'}};
function wareName(k){const W=PEDDLER_WARES[k]; return W.bp?'Blueprint: '+LODGE_SETS[W.bp].n:W.pk?'Pack: '+TOWN_PACKS[W.pk].n:'Dye: '+LODGE_DYES[W.dye].n;}
function wareHeld(k,T){const W=PEDDLER_WARES[k]; T=T||townData(); return W.bp||W.pk?blueprintsFix(T.blueprints).includes(W.bp||W.pk):rareDyesFix(T.dyes).includes(W.dye);}
function waresFix(w){
  if(!w||typeof w!=='object')return null;
  const items=[...new Set((Array.isArray(w.items)?w.items:[]).filter(k=>PEDDLER_WARES[k]))].slice(0,PEDDLER_N);
  return {trip:Math.max(0,w.trip|0),items};
}
/* this trip's stock: the one kept, or a new roll from what you lack once a run has ended since */
function peddlerStock(T){
  T=T||townData(); const trip=Math.max(0,T.trips|0);
  if(T.wares&&T.wares.trip===trip)return T.wares.items;
  const pool=Object.keys(PEDDLER_WARES).filter(k=>!wareHeld(k,T));
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(roll(trip,0,SALT.peddler,i)*(i+1)); const x=pool[i]; pool[i]=pool[j]; pool[j]=x;}
  T.wares={trip,items:pool.slice(0,PEDDLER_N)}; townSave();
  return T.wares.items;
}
/* buy one of his wares: '' when done, or why not */
function peddlerBuy(k){
  const T=townData(), W=PEDDLER_WARES[k]; if(!W||!townRescued('peddler',T))return 'He has nothing like that.';
  if(!peddlerStock(T).includes(k))return 'He has none of that this time.';
  if(wareHeld(k,T))return 'Sold.';
  T.res=haulFix(T.res); const short=townShort(W.cost,T.res); if(short)return 'You need '+short+'.';
  for(const m of HAUL_KEYS)if(W.cost[m])T.res[m]-=W.cost[m];
  if(W.bp||W.pk)T.blueprints=blueprintsFix((T.blueprints||[]).concat(W.bp||W.pk)); else T.dyes=rareDyesFix((T.dyes||[]).concat(W.dye));
  townSave(); townHud();
  return '';
}
/* a run has ended (won or lost): his stock turns over before you next see him */
function townTrip(){const T=townData(); T.trips=Math.max(0,T.trips|0)+1; townSave();}
/* Expansion 4, step 9: the cellar's tide, ll-town.tide {lv, mark}: lv steps risen, mark the highest it has stood since the kelp it
   left was last cleared. A lamp gone out raises it a step; a win drains it, and the kelp stays until the win after that */
function tideFix(t){t=t&&typeof t==='object'?t:{}; const lv=clamp(t.lv|0,0,TIDE_MAX); return {lv,mark:clamp(Math.max(t.mark|0,lv),0,TIDE_MAX)};}
function tideRun(won){
  const T=townData(), q=tideFix(T.tide);
  if(won){if(q.lv>0)q.lv=0; else q.mark=0;}
  else{q.lv=Math.min(TIDE_MAX,q.lv+1); q.mark=Math.max(q.mark,q.lv);}
  T.tide=q; townSave();
}
/* the brine's depth over the cellar floor, and how high the kelp it left reaches (0: none), in art pixels. Make nothing */
function tideBrine(T){const q=(T||townData()).tide; return LODGE_ROOMS.cellar.brine+clamp((q&&q.lv)|0,0,TIDE_MAX)*TIDE_PX;}
function tideKelp(T){const q=(T||townData()).tide, m=clamp((q&&q.mark)|0,0,TIDE_MAX); return m?LODGE_ROOMS.cellar.brine+m*TIDE_PX:0;}
/* one piece's cost as it stands: what it cost, a colourway not its own, and everything standing on it */
function lodgeCostOf(d){
  const I=d&&LODGE_ITEMS[d.id]; if(!I)return {};
  const c=d.free===true?{}:Object.assign({},I.cost);
  if(d.dye)for(const k in DYE_COST)c[k]=(c[k]|0)+DYE_COST[k];
  for(const o of Array.isArray(d.on)?d.on:[]){const q=lodgeCostOf(o); for(const k in q)c[k]=(c[k]|0)+q[k];}
  return c;
}
