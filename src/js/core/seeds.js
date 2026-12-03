/* ---------------- seeds (#95) ----------------
   Every new run carries run.seed, a 32-bit number, and every stair roll is a pure function of it: roll(seed, floor, salt, i).
   The stair rolls are the map, the wave cards, the Herald, the gift, the patrons' offers, the doors with their omens and
   Trials, the rooms and what is in them, events, the Hallowed Ground, Sealed, her water and the Sun's spots. Each decision
   owns one fixed salt in SALT, and i counts draws inside it. Nothing about the stream is saved, so a resume cannot drift.
   Rolls inside a fight (spawns, slips, souls, a patron's water rising, the Knucklebones, jitter) stay on Math.random, so
   the same stair still plays differently if you play it differently.
   NEVER reuse or renumber a salt: every old code would walk a different stair. Add new ones at the end.
   Never hash() here (rule 11): it needs three numbers, and a missing one gives NaN. roll() turns anything into an integer. */
const SALT={map:1,waves:2,herald:3,heraldGate:4,gift:5,giftPatron:6,relics:7,doors:8,merchant:9,shrine:10,event:11,reliquary:12,
  pick:13,pact:14,eventRoll:15,seal:16,hallow:17,water:18,spots:19,phos:20,swarm:21,patronBreak:22,cleanse:23,
  /* the descents (Expansion 2): sub 0 is which door and which descent, sub 1 lays out the gallery, sub 2 the Mirror Stair,
     sub 3 The Binding's sigils, sub 4 the creature it holds, sub 5 the relics pulled for its pledge, sub 6 The Cast's rings,
     sub 7 The Winch's shaft, sub 8 The Smothering's wicks */
  descent:24,townGift:25,
  /* Expansion 3, step 7: which door holds a cage, and who is in it (cageDoor) */
  cage:26,
  /* Expansion 4, step 6: the Peddler's wares, rolled on ll-town.trips (a counter of runs ended), not a run's seed */
  peddler:27};
/* a decision that is made more than once a floor (a wave's break, a second relic) passes which one as sub */
const SEED_SUB=4096;
function mix32(h){h^=h>>>16; h=Math.imul(h,0x7feb352d); h^=h>>>15; h=Math.imul(h,0x846ca68b); h^=h>>>16; return h>>>0;}
/* 0 to 1, never 1; the same four numbers always give the same answer */
function roll(seed,floor,salt,i){
  let h=mix32((seed|0)^0x9e3779b9);
  h=mix32(h^Math.imul((floor|0)+1,0x85ebca6b));
  h=mix32(h^Math.imul((salt|0)+1,0xc2b2ae35));
  h=mix32(h^Math.imul((i|0)+1,0x27d4eb2f));
  return h/4294967296;
}
/* an old save has no seed and plays unseeded, as it always did (rule 15) */
function seedOn(){return !!(run&&typeof run.seed==='number');}
function dice(salt,sub){if(!seedOn())return Math.random; const sd=run.seed, f=run.floor; let i=(sub|0)*SEED_SUB; return ()=>roll(sd,f,salt,i++);}
/* run fn with rnd(), pick() and shuffle() drawing from this decision's stream (fn must not wait on anything) */
function seeded(salt,sub,fn){const keep=RNG; RNG=dice(salt,sub); try{return fn();}finally{RNG=keep;}}
function newSeed(){try{return crypto.getRandomValues(new Uint32Array(1))[0]>>>0;}catch(e){return Math.floor(Math.random()*4294967296)>>>0;}}
/* the stair's name and code. Six bits name the first word, six the second, twenty the four letters after them, so the
   code holds the whole seed and the name is read straight off it: BRINE-HOLLOW-7F2A is the Brine-Hollow stair */
const SEED_A=['Brine','Salt','Tallow','Wick','Bone','Ash','Wrack','Kelp','Silt','Tar','Rust','Chalk','Pitch','Cinder','Marrow','Gall',
  'Lye','Soot','Tide','Fog','Mire','Grave','Hook','Net','Bell','Moth','Eel','Crab','Gull','Rook','Ember','Wax',
  'Coal','Peat','Reed','Rope','Chain','Iron','Lead','Pewter','Slate','Flint','Clay','Mud','Shell','Pearl','Scale','Fin',
  'Gill','Tooth','Claw','Horn','Hide','Blood','Bile','Rot','Mould','Moss','Thorn','Nettle','Hemlock','Wormwood','Candle','Lantern'];
const SEED_B=['Hollow','Gullet','Throat','Well','Cellar','Vault','Sump','Drain','Shaft','Weir','Sluice','Crypt','Nave','Cistern','Steps','Reach',
  'Deep','Sound','Mouth','Pit','Hold','Keel','Wharf','Quay','Jetty','Pier','Dock','Locks','Gate','Door','Landing','Gallery',
  'Chapel','Altar','Font','Belfry','Tower','Spire','Cloister','Ossuary','Barrow','Cairn','Kirk','Yard','Lane','Row','Close','Wynd',
  'Mill','Forge','Kiln','Furnace','Hearth','Chimney','Flue','Grate','Trench','Ditch','Dyke','Fen','Marsh','Shoal','Narrows','Fathom'];
/* Crockford's letters: no I, L, O or U, so nothing copied by hand reads as something else */
const SEED_B32='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function stairWords(seed){seed>>>=0; return [SEED_A[seed>>>26],SEED_B[(seed>>>20)&63]];}
function stairName(seed){const w=stairWords(seed); return 'the '+w[0]+'-'+w[1]+' stair';}
function stairCode(seed){seed>>>=0; const w=stairWords(seed); let t=seed&0xFFFFF, tail='';
  for(let k=0;k<4;k++){tail=SEED_B32[t&31]+tail; t>>>=5;}
  return (w[0]+'-'+w[1]+'-'+tail).toUpperCase();}
/* a code back to its seed, or null. Case, spaces and dashes don't matter; O reads as 0, I and L as 1. A bare number is a seed */
function parseStair(txt){
  const w=String(txt==null?'':txt).toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim().split(' ').filter(Boolean);
  if(w.length===1&&/^\d{1,10}$/.test(w[0])){const n=Number(w[0]); return n<=4294967295?n>>>0:null;}
  if(w.length!==3||w[2].length!==4)return null;
  const a=SEED_A.findIndex(x=>x.toUpperCase()===w[0]), b=SEED_B.findIndex(x=>x.toUpperCase()===w[1]);
  if(a<0||b<0)return null;
  let t=0;
  for(const ch of w[2].replace(/O/g,'0').replace(/[IL]/g,'1')){const v=SEED_B32.indexOf(ch); if(v<0)return null; t=t*32+v;}
  return ((a<<26)|(b<<20)|t)>>>0;
}
/* a fresh seed for a new run. On the very first descent the walkthrough is written on map 0 of the Cistern, so that run
   is given a seed whose Cistern is map 0: its replays and its code then walk the same stair as it did */
function freshSeed(){
  let sd=newSeed();
  const n=floorMaps(0).length;
  if(n>1&&!tut().walk)for(let k=0;k<64&&Math.floor(roll(sd,0,SALT.map,0)*n)!==0;k++)sd=newSeed();
  return sd;
}
/* the copy button: the clipboard where it can be had, a hidden textarea where it can't. Resolves true if it copied */
function copyText(t){
  const old=()=>{try{const ta=document.createElement('textarea'); ta.value=t; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select(); const ok=document.execCommand('copy'); ta.remove(); return ok;}catch(e){return false;}};
  try{if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t).then(()=>true,()=>old());}catch(e){}
  return Promise.resolve(old());
}
/* the stair's name, its code and a copy button, for the pause, death and morning screens; nothing for an unseeded run */
function seedLine(again){
  if(!seedOn())return '';
  const c=stairCode(run.seed), nm=stairName(run.seed);
  return '<span class="seed-line"><span class="seed-name">'+nm.charAt(0).toUpperCase()+nm.slice(1)+(run.replay?', walked again':'')+'</span>'
    +'<span class="seed-row"><code class="seed-code">'+c+'</code><button class="btn seed-copy" data-seedcopy="'+c+'">Copy</button></span>'
    +(again?'<span class="seed-again">Descend the same stair walks it again: the same maps, waves and doors. It leaves no embers.</span>':'')+'</span>';
}
$('#mBody').addEventListener('click',ev=>{
  const b=ev.target.closest('[data-seedcopy]'); if(!b)return;
  const code=b.dataset.seedcopy;
  copyText(code).then(ok=>{if(b.isConnected)b.textContent=ok?'Copied':'Not copied';});
});

