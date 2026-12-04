/* things that can happen off the stair. Each choice returns what happened, and may ask for a relic pick or open a merchant */
const EVENTS={
  choir:{n:'The Drowned Choir',body:'Below the stair, voices rise out of black water. They are singing your name, slightly wrong.',opts:[
    {l:'Listen',d:'Lose 3 oil. Choose a relic.',fn:()=>{loseOil(3); return {text:'The song leaves something behind on the step.',pick:1};}},
    {l:'Sing back',d:'Half the time 120 essence, half the time lose 4 oil.',fn:()=>{if(RNG()<.5){run.ess+=120; return {text:'They fall silent, and leave essence on the water. +120 essence.'};} loseOil(4); return {text:'Your voice cracks. The water rises over the lamp. −4 oil.'};}},
    {l:'Walk past',d:'Nothing happens.',fn:()=>({text:'You keep your head down. The singing follows you a long way.'})}]},
  corpse:{n:'A Lantern-bearer’s Corpse',body:'Someone made it this far. Their lamp is cracked and dry, but their pack is still full.',opts:[
    {l:'Take their oil',d:'+5 oil.',fn:()=>{addOil(5); return {text:'There is a little left in the bottom of the reservoir. +5 oil.'};}},
    {l:'Search the pack',d:'Learn a ward you do not have.',fn:()=>{const w=pick(Object.keys(WARDS).filter(learnable)||[]); if(w){run.wards.push(w); return {text:'Drawings of a '+wdef(w).n+', and how to build one. You can build it now.'};} run.ess+=80; return {text:'Nothing you do not already know. You take 80 essence instead.'};}},
    {l:'Bury them',d:'The next floor starts with 60 more essence.',fn:()=>{run.bonusStipend=(run.bonusStipend||0)+60; return {text:'You do it properly. Something in the dark seems to approve.'};}}]},
  grave:{n:'An Open Grave',body:'It is freshly dug and exactly your size. Something at the bottom glints.',opts:[
    {l:'Climb in',d:'Take a cursed relic, then choose a relic.',fn:()=>{const c=pick(relicPool(true)); addRelic(c); return {text:c?'You climb out holding '+RELICS[c].n+'. It is warm.':'The grave is empty after all.',pick:1};}},
    {l:'Fill it in',d:'The lamp holds 2 more oil.',fn:()=>{run.baseOilMax=(run.baseOilMax!=null?run.baseOilMax:run.oilMax)+2; updateOilMax(); addOil(2); return {text:'Whatever it was for, it will not be you. The lamp steadies. +2 capacity.'};}},
    {l:'Walk on',d:'Nothing happens.',fn:()=>({text:'You do not look back. You hear dirt moving.'})}]},
  altar:{n:'A Salt-crusted Altar',body:'An old altar furred white with salt. Something was sacrificed here, and the salt kept it.',opts:[
    {l:'Pray',d:RELICS_RESTING?'Gain the Brined Ledger, and learn Salt if you have not.':'Gain Salt Flats, or the Brined Ledger if you have it, and learn Salt if you have not.',fn:()=>{const k=RELICS_RESTING?(!has('ledger')?'ledger':null):!has('saltflats')?'saltflats':(!has('ledger')?'ledger':null); if(k){addRelic(k); if(!run.wards.includes('salt'))run.wards.push('salt'); return {text:'The salt answers. You carry '+RELICS[k].n+'.'};} run.ess+=60; return {text:'The salt has nothing more for you. +60 essence.'};}},
    {l:'Pocket the salt',d:'+70 essence.',fn:()=>{run.ess+=70; return {text:'It sells. +70 essence.'};}},
    {l:'Smash it',d:'The lamp holds 3 more oil, but you lose 2 oil now.',fn:()=>{run.baseOilMax=(run.baseOilMax!=null?run.baseOilMax:run.oilMax)+3; updateOilMax(); loseOil(2); return {text:'Brine pours out and runs toward the lamp. +3 capacity, −2 oil.'};}}]},
  door:{n:'A Door That Was Not There',pack:'events_more',body:'Set into the wall of the stair. The hinges are still wet.',opts:[
    {l:'Open it',d:'Half the time a merchant. Half the time the next floor turns elite.',fn:()=>{if(RNG()<.5)return {text:'Behind it, something with too many hands is selling things.',room:'merchant'}; if(run.next)run.next.elite=true; return {text:'Behind it, the stair goes down steeper. The next floor is elite.'};}},
    {l:'Leave it shut',d:'Nothing happens.',fn:()=>({text:'You leave it. When you look back, there is no door.'})}]},
  mirror:{n:'The Black Mirror',pack:'events_more',body:'Your reflection is carrying a lamp too. Its flame is brighter than yours.',opts:[
    {l:'Trade lamps',d:'The lamp holds 5 less oil, but burns half a tile wider for the rest of the run.',fn:()=>{const b=run.baseOilMax!=null?run.baseOilMax:run.oilMax; run.baseOilMax=Math.max(6,b-5); updateOilMax(); run.lampBonus=(run.lampBonus||0)+.5; return {text:'Your hand comes away holding the brighter lamp. It is lighter than it should be.'};}},
    {l:'Break it',d:'Bind a Watcher from the shards.',fn:()=>{run.roster.watcher=(run.roster.watcher||0)+1; run.bound++; checkOccultistDeed(); return {text:'One shard keeps looking at you. It is bound to you now.'};}},
    {l:'Look away',d:'Nothing happens.',fn:()=>({text:'You do not meet its eyes. It does not meet yours.'})}]},
  teeth:{n:'The Toothmonger',pack:'events_more',body:'A thing with too many hands offers to buy whatever you no longer need.',opts:[
    {l:'Sell a relic',d:'Lose a random relic. Gain 200 essence.',fn:()=>{const k=pick(run.relics); if(!k)return {text:'You have nothing it wants. It looks at your hands for a while.'}; removeRelic(k); run.ess+=200; return {text:'It takes '+RELICS[k].n+' and counts out 200 essence.'};}},
    {l:'Sell oil',d:'Lose 4 oil. Gain 100 essence.',fn:()=>{loseOil(4); run.ess+=100; return {text:'It drinks the oil in front of you. +100 essence.'};}},
    {l:'Decline',d:'Nothing happens.',fn:()=>({text:'It shrugs with several shoulders.'})}]}
};


const FLOORS=[
  {name:'The Cistern',hue:188,mark:'puddle',lamp:[6,7],stipend:130,mapN:'The Spillway',
   /* in from the west, doubled back once along the top, then right round the floor (Criss: the old road left a third of
      the board bare, so it now reaches every side) */
   paths:[[[0,2],[8,2],[8,4],[2,4],[2,11],[10,11],[10,7],[6,7]]],
   variants:[
     /* in from the far corner and right round the floor, then up into the lamp from below */
     {n:'The Ring Drain',paths:[[[11,12],[2,12],[2,2],[9,2],[9,9],[6,9],[6,7]]]},
     /* in from the top corner, round the floor the other way, and down into the lamp from above */
     {n:'The Overflow',paths:[[[11,2],[2,2],[2,11],[9,11],[9,5],[6,5],[6,7]]]}],
   waves:[
     [['crawler',8,1.5,0]],
     [['crawler',8,1.2,0],['skitter',6,.8,7]],
     [['crawler',10,1.1,0],['gnasher',2,5,6]],
     [['skitter',10,.6,0],['crawler',8,1,4],['watcher',2,4,8],['gnasher',1,1,14]]
   ]},
  {name:'The Ossuary',hue:36,mark:'bone',lamp:[6,7],stipend:110,mapN:'The Upper Gallery',
   paths:[[[11,0],[11,3],[1,3],[1,12],[10,12],[10,7],[6,7]]],
   /* the upper gallery: a long, dark loop far from the lamp */
   forks:[{gate:0,from:[8,3],via:[[8,0],[3,0]],to:[3,3]}],
   variants:[
     /* the fork splits the whole floor: up the west wall, or round by the east and the top. A Weir picks the half you hold */
     {n:'The Two Galleries',paths:[[[1,13],[1,12],[10,12],[10,10],[2,10],[2,3],[8,3],[8,7],[6,7]]],
      forks:[{gate:0,from:[10,10],via:[[10,1],[2,1]],to:[2,3]}]},
     /* the fork at your doorstep: light the west wall and they turn in through the cloister, right past the lamp.
        Then round by the bottom and the east, and down into the lamp from above */
     {n:'The Charnel Cloister',paths:[[[8,0],[8,1],[1,1],[1,12],[10,12],[10,3],[6,3],[6,7]]],
      forks:[{gate:0,from:[1,4],via:[[4,4],[4,9]],to:[1,9]}]}],
   waves:[
     [['crawler',10,1.2,0],['shade',3,2.5,6]],
     [['skitter',14,.55,0],['watcher',3,3,5]],
     [['wretch',5,2.2,0],['crawler',8,1,3]],
     [['shade',7,1.4,0],['gnasher',3,4,5],['crawler',6,1,10]],
     [['shrieker',2,6,0],['crawler',12,.8,1],['skitter',8,.5,6],['wretch',3,2.5,10]]
   ]},
  {name:'The Drowned Nave',hue:205,mark:'ripple',lamp:[6,7],stipend:120,mapN:'The Flooded Aisle',
   paths:[[[0,0],[9,0],[9,2],[3,2],[3,5],[6,5],[6,7]],[[11,13],[2,13],[2,11],[9,11],[9,7],[6,7]]],
   /* the flooded aisle: the lower vein can swing wide along the east wall */
   forks:[{gate:1,from:[9,11],via:[[11,11],[11,5],[8,5]],to:[8,7]}],
   variants:[
     /* both veins climb out of the west and come at the lamp's two faces, above and below; the east is open floor */
     {n:'The Transept',paths:[[[0,5],[2,5],[2,1],[10,1],[10,4],[6,4],[6,7]],[[0,7],[1,7],[1,12],[9,12],[9,10],[6,10],[6,7]]],
      forks:[{gate:1,from:[9,12],via:[[11,12],[11,8],[8,8]],to:[8,10]}]},
     /* the lamp stands off in a side chapel by the west wall: both veins cross the dark from the east to reach it */
     {n:'The Side Chapel',lamp:[4,8],paths:[[[11,0],[11,2],[1,2],[1,4],[7,4],[7,8],[4,8]],[[11,13],[11,10],[8,10],[8,12],[0,12],[0,10],[4,10],[4,8]]],
      forks:[{gate:1,from:[11,10],via:[[11,7],[9,7]],to:[9,10]}]}],
   waves:[
     [['crawler',9,1.1,0,0],['crawler',9,1.1,.5,1]],
     [['skitter',12,.5,0,1],['shade',6,1.5,2,0],['watcher',3,3,6,1]],
     [['gnasher',4,3,0,0],['wretch',4,2.5,2,1],['shrieker',2,5,6,0]],
     [['shade',8,1.1,0,1],['crawler',14,.75,0,0],['gnasher',3,4,8,1]],
     [['elite',1,1,0,0],['crawler',10,1,3,1],['skitter',10,.5,6,0],['shrieker',2,5,8,1]]
   ]},
  {name:'The Throat',hue:358,mark:'rib',lamp:[6,7],stipend:130,mapN:'The Gullet',
   /* the gullet, two roads (Criss, 28 Nov 2026: the Throat was the one floor after the first with a single road, between the
      Nave's two and the Heart's three, and the simulator found it the easiest; he asked for a second). They coil round each
      other like a throat swallowing: one in from the foot of the west wall, up it and over the top, and down into the lamp
      from above; the other in from the head of the east wall, down it and under the bottom, and up into the lamp from below.
      31 and 32 long (the old single road was 72), none crossing. The second turns up two squares in from the west wall, not one:
      beside the first road, the two looked like one wide road (Criss's playtest, 3 Dec 2026) */
   paths:[[[0,13],[0,0],[11,0],[11,4],[3,4],[3,7],[6,7]],[[11,13],[2,13],[2,10],[9,10],[9,7],[6,7]]],
   variants:[
     /* the ribs, two roads: the two ribs across the top feed the lamp from the west, the two across the bottom from the
        east. The long straight runs are where a line of wards, or light carried out, pays. 33 and 31 long */
     {n:'The Ribs',paths:[[[0,0],[11,0],[11,2],[1,2],[1,5],[9,5],[9,7],[6,7]],[[11,13],[0,13],[0,9],[4,9],[4,7],[6,7]]]}],
   /* the Keeper Below stands in the middle of the floor now, not at its end, and what climbs after it is the Heart's own: the first
      Abyssal Stalkers, then a lone Trench Behemoth (Criss, 28 Nov 2026: the last floor came out of nowhere. The balance simulator
      found the Throat the easiest floor after the first, three waves on one road, and the Heart the first sight of stalkers and
      behemoths at once, on three roads. So the hunters are met here first, on one road, the way Bloons shows a new balloon
      before it brings a swarm of them) */
   waves:[
     [['crawler',14,.8,0,0],['shade',6,1.2,4,1],['gnasher',3,3,8,1]],
     [['wretch',6,1.6,0,0],['shrieker',3,4,3,1],['watcher',4,2.5,6,0],['skitter',14,.4,10,1]],
     [['boss',1,1,0,0],['crawler',10,1.2,6,1],['gnasher',4,5,10,0]],
     [['stalker',8,1.2,0,1],['crawler',12,.8,2,0],['shade',5,1.3,6,1],['gnasher',3,3.5,9,0]],
     [['behemoth',2,8,0,0],['skitter',14,.45,3,1],['stalker',7,1.1,6,0],['wretch',5,1.8,9,1]]
   ]},
  {name:'The Abyssal Heart',hue:275,mark:'ripple',lamp:[6,7],stipend:200,mapN:'The Three Veins',
   /* three veins into the heart: a long one from above, two winding up from the lower corners. None cross. */
   paths:[[[0,1],[10,1],[10,3],[2,3],[2,5],[6,5],[6,7]],
          [[0,12],[4,12],[4,9],[1,9],[1,7],[6,7]],
          [[11,12],[7,12],[7,9],[10,9],[10,7],[6,7]]],
   variants:[
     /* the veins turn about the heart like water down a drain, each curling the same way. The long one (the Primordial's)
        runs the whole top and down the east wall in the dark, then curls back and drops into the lamp from above; one
        climbs from the bottom edge into it from below; one runs up the west wall and curls in from the west.
        A first try hooked the long vein in from the east and kept it all in the dark: a greedy headless Whaler lost
        every run on wave 3 there, so it now curls closer. The same build now fares about as on the Three Veins, a shade better */
     {n:'The Whorl',paths:[[[0,0],[11,0],[11,8],[9,8],[9,4],[6,4],[6,7]],
                           [[11,13],[3,13],[3,10],[6,10],[6,7]],
                           [[0,10],[0,3],[3,3],[3,7],[6,7]]]}],
   waves:[
     [['wretch',4,2,0,0],['stalker',4,1.6,3,1],['crawler',8,1.1,2,2]],
     [['behemoth',1,1,0,1],['skitter',14,.45,2,0],['shade',6,1.2,4,2]],
     [['elite',1,1,0,0],['stalker',10,.9,3,1],['shrieker',3,3,6,2],['crawler',8,1,8,0]],
     [['behemoth',2,7,0,0],['crawler',12,.7,2,1],['watcher',4,2.2,4,2],['stalker',5,1,8,2]],
     [['boss2',1,1,0,0],['stalker',10,1,5,1],['wretch',6,1.6,9,2],['behemoth',1,1,16,1]]
   ]}
];
