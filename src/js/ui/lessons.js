/* ---------------- the walkthrough and first-time tips ----------------
   A coach bubble, and a ring around whatever it talks about. The bubble docks over the HUD (or over the command
   bar when the HUD is what it explains), and only its buttons take taps, so the board under it still works (rule 1).
   The walkthrough runs once, offered on the first descent, and teaches by doing: choose a ward, build it, open its
   branches, call the dark. Tips appear the first time something new turns up, and hold the wave while they're read.
   Progress lives in ll-tut: {walk:'done'|'skipped'|'', seen:[tip keys], off:true once tips are switched off}. */
const COACH={on:false,list:null,i:0,kind:'',key:'',held:false,raf:0,last:0};
function tut(){const t=store.get('ll-tut',null); return t&&typeof t==='object'?{walk:t.walk||'',seen:Array.isArray(t.seen)?t.seen:[],off:!!t.off}:{walk:'',seen:[],off:false};}
function tutSave(t){store.set('ll-tut',t);}
/* a tip shown where it happens rather than on the board (TIPS with where): not yet seen, and tips are on */
function tipFresh(k){const t=tut(); return !t.off&&!t.seen.includes(k);}
function tipSeen(k){const t=tut(); if(!t.seen.includes(k)){t.seen.push(k); tutSave(t);}}
function coachEl(el){if(typeof el==='string')el=$(el); if(!el||el.hidden||el.closest('[hidden]'))return null; const r=el.getBoundingClientRect(); return r.width&&r.height?{left:r.left,top:r.top,width:r.width,height:r.height}:null;}
/* a circle on the board, in tile units */
function coachBoard(x,y,rad){const r=cv.getBoundingClientRect(), sx=r.width/COLS, sy=r.height/ROWS; return {left:r.left+(x-rad)*sx,top:r.top+(y-rad)*sy,width:2*rad*sx,height:2*rad*sy,round:true};}
function coachTrayBtn(type){const ix=trayItems().findIndex(i=>i.type===type); return ix<0?null:$('#tray .titem[data-ix="'+ix+'"]');}
function coachTray(type){return coachEl(coachTrayBtn(type));}
/* the tray scrolls sideways on a narrow screen: bring the item a step talks about into view */
function coachShowTray(type){const b=coachTrayBtn(type); if(b)b.scrollIntoView({block:'nearest',inline:'center'});}
function coachStat(id){const e=$(id); return e?coachEl(e.closest('.stat')):null;}
/* the picture on a lesson card: a small canvas drawn in tiles, 9.2 across and 3 high, so a sprite, a ring and a few words can say
   what a paragraph can't. A step gives it as art:(c,tm)=>{...} */
const ART_W=9.2, ART_ICONS={};
function artIcon(kind,type){const k=kind+':'+type; if(!ART_ICONS[k]){const cv=document.createElement('canvas'); cv.width=cv.height=72; drawIcon(cv,{kind,type}); ART_ICONS[k]=cv;} return ART_ICONS[k];}
function artIc(c,kind,type,x,y,sz){c.drawImage(artIcon(kind,type),x-sz/2,y-sz/2,sz,sz);}
function artFoe(c,type,x,y,r,tm,o){drawCreature(c,type,x,y,r,tm,Object.assign({ph:0,face:1},o||{}));}
function artText(c,txt,x,y,col,al,sz){c.fillStyle=col||'#e8e0cc'; c.font='bold '+(sz||.34)+'px sans-serif'; c.textAlign=al||'center'; c.fillText(txt,x,y);}
function artRing(c,x,y,r,col,tm){c.strokeStyle=col; c.lineWidth=.05; c.setLineDash([.12,.14]); c.beginPath(); c.ellipse(x,y,r,r*.62,0,tm*.25,tm*.25+TAU); c.stroke(); c.setLineDash([]);}
function artPill(c,txt,x,y,w,col){c.fillStyle=col; c.beginPath(); c.roundRect?c.roundRect(x,y-.27,w,.54,.27):c.rect(x,y-.27,w,.54); c.fill(); artText(c,txt,x+w/2,y+.12,'#f4ecd8','center',.32);}
const ART_NAME={gibberer:['Gibberer','hunts wards'],gorger:['Gorger','hunts horrors'],husk:['Choir-Husk','veils its pack']};
function artLineup(c,tm){
  const ts=['gibberer','gorger'].concat(patTier('mouths')>=3?['husk']:[]), n=ts.length;
  ts.forEach((t,i)=>{const x=ART_W*(i+.5)/n; artFoe(c,t,x,1.05,t==='gibberer'?.8:t==='gorger'?.85:1,tm); artText(c,ART_NAME[t][0],x,2.25,'#f4ecd8'); artText(c,ART_NAME[t][1],x,2.72,'#c9b9a8','center',.3);});
}
function artGibberer(c,tm){
  artFoe(c,'gibberer',2.1,1.35,.95,tm); artText(c,'Gibberer',2.1,2.7,'#f4ecd8');
  artPill(c,'22 life, quick',4.5,.75,4.3,'#5a3a58'); artPill(c,'drops nothing',4.5,1.5,4.3,'#4f5a44'); artPill(c,'1 oil at the lamp',4.5,2.25,4.3,'#6a5530');
}
function artChatter(c,tm){
  artRing(c,2.3,1.35,GIB_R,'rgba(214,150,136,.9)',tm); artFoe(c,'gibberer',2.3,1.4,.7,tm);
  artIc(c,'ward','candle',3.15,1.2,1); artText(c,'slowed',3.15,2.45,'#e6a898','center',.3);
  artIc(c,'ward','candle',5.1,1.2,1); artText(c,'normal',5.1,2.45,'#c9b9a8','center',.3);
  artPill(c,'25% slower',6.2,.8,2.9,'#7e4a40'); artPill(c,'+2 dread each',6.2,1.7,2.9,'#5a3a58'); artText(c,'(6 at most)',7.65,2.5,'#c9b9a8','center',.28);
}
function artGorger(c,tm){
  artFoe(c,'gnasher',2.2,1.45,.85,tm); artText(c,'Gnasher',2.2,2.75,'#c9b9a8','center',.32); artText(c,'red and round',2.2,.4,'#c9b9a8','center',.3);
  artFoe(c,'gorger',6.5,1.45,.95,tm); artText(c,'Gorger',6.5,2.75,'#f4ecd8','center',.32); artText(c,'purple, with a tongue',6.5,.4,'#e6c0e0','center',.3);
}
function artTongue(c,tm){
  const gx=1.5, hx=3.9, y=1.55, w=Math.sin(tm*5)*.12;
  artFoe(c,'gorger',gx,y,.95,tm);
  artIc(c,'horror',Object.keys(HORRORS)[0],hx,y-.05,1.15); artText(c,'your horror',hx,2.75,'#c9b9a8','center',.28);
  c.strokeStyle='#d98aa4'; c.lineWidth=.1; c.lineCap='round'; c.beginPath(); c.moveTo(gx+.55,y+.1); c.quadraticCurveTo((gx+hx)/2,y+.6+w,hx-.5,y); c.stroke();
  artText(c,'dazed 2s',hx,.45,'#9fc8d8'); artText(c,'+8 life',gx,.45,'#9fd89a');
  artPill(c,'horrors hit it 35% less',5.1,.85,4.1,'#5a3a58');
  if(patTier('mouths')>=2)artPill(c,'Watched: candles too',5.1,1.75,4.1,'#7e4a40');
}
function artHusk(c,tm){
  artFoe(c,'husk',2.1,1.35,1.05,tm); artText(c,'Choir-Husk',2.1,2.75,'#f4ecd8');
  artPill(c,'95 life, slow',4.5,.75,4.3,'#5a3a58'); artPill(c,'one each wave',4.5,1.5,4.3,'#4f5a44'); artPill(c,'2 oil at the lamp',4.5,2.25,4.3,'#6a5530');
}
function artVeil(c,tm){
  artRing(c,2.3,1.4,HUSK_R,'rgba(170,182,158,.95)',tm); artFoe(c,'husk',2.3,1.1,.75,tm);
  artFoe(c,'crawler',3.2,1.95,.55,tm,{alpha:.28}); artText(c,'hidden',3.2,2.8,'#c9b9a8','center',.28);
  artFoe(c,'crawler',5.1,1.55,.55,tm); artText(c,'seen',5.1,2.5,'#c9b9a8','center',.28);
  artPill(c,'Candle shows it',6.1,.8,3,'#4f5a44'); artPill(c,'kill the Husk',6.1,1.7,3,'#7e4a40');
}
/* the madness bar, with dread laid over it in stripes: what a horror brings, and what the Many-Mouthed brings */
function artDread(c,tm){
  const x=.5, y=1.1, w=8.2, h=.62;
  c.fillStyle='#1c1f22'; c.fillRect(x,y,w,h);
  c.fillStyle='#a8503e'; c.fillRect(x,y,3.2,h);
  c.save(); c.beginPath(); c.rect(x+3.2,y,2.4,h); c.clip(); c.fillStyle='#7a4a78'; c.fillRect(x+3.2,y,2.4,h);
  c.strokeStyle='rgba(240,200,236,.55)'; c.lineWidth=.1; for(let k=-2;k<10;k++){c.beginPath(); c.moveTo(x+3.2+k*.3,y+h); c.lineTo(x+3.2+k*.3+.62,y); c.stroke();} c.restore();
  [[3.6,'Whispers'],[5.4,'Slipping'],[7.2,'Leaning']].forEach(([t,n])=>{c.fillStyle='#e8e0cc'; c.fillRect(x+t-.02,y-.12,.05,h+.24); artText(c,n,x+t,2.3,'#c9b9a8','center',.28);});
  artText(c,'madness from horrors',x+1.6,.7,'#e2a090'); artText(c,'dread',x+4.4,.7,'#d8a8d4');
  artText(c,corpseKit()?'only horrors you paid for feed your madness bonuses':'only horrors you paid for open free horrors',ART_W/2,2.85,'#c9b9a8','center',.28);
}
function coachArtDraw(tm){
  const cv=$('#coachArt'), s=COACH.list&&COACH.list[COACH.i];
  if(!cv)return; if(!s||!s.art){cv.hidden=true; return;}
  cv.hidden=false;
  const dpr=Math.min(2,window.devicePixelRatio||1), W=Math.max(1,Math.round(cv.clientWidth*dpr)), H=Math.round(120*dpr);
  if(cv.width!==W||cv.height!==H){cv.width=W; cv.height=H;}
  const c=cv.getContext('2d'), u=Math.min(H/3,W/ART_W);
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,W,H);
  c.setTransform(u,0,0,u,(W-ART_W*u)/2,(H-3*u)/2);
  try{s.art(c,tm);}catch(err){reportError(err);}
}
const SIGNAL_LESSON='Your Signal Candles pass light to one another. Build one in the dark, up to 4 tiles from a lit one, and the light leaps across. A dotted thread shows each leap. Take away a link and everything past it goes dark.';
/* the rites lesson names rites this kit really holds */
function riteLesson(){
  const rs=ritesNow(), now=rs.find(r=>r==='flare'||r==='bell'), aim=rs.find(r=>r!==now&&r!=='wisp');
  return 'Rites are spells on a cooldown.'+(now?' Some, like '+RITES[now].n+', strike the moment you tap them.':'')+(aim?' Others, like '+RITES[aim].n.replace(/^Pillar/,'the Pillar')+', then wait for you to tap the board.':'');
}
function coachWalkSteps(){
  /* the Occultist can't light a candle until something has died, so its walkthrough doesn't ask it to */
  const candle=run.wards.includes('candle')&&!corpseKit();
  return [
    {title:'Lamp oil',text:'Each creature that reaches the lamp drains its oil. When the oil runs out, the run is over.',target:()=>coachStat('#oilV'),next:true},
    {title:'Essence',text:'Essence pays for everything you build. Kills earn more, and so does calling a wave early. Most of what you hold burns away on the stair, so spend it.',target:()=>coachStat('#essV'),next:true},
    {title:'Madness',text:'Creatures you bind can fight for you, but every one you field adds madness. The higher it climbs, the worse the dark gets.',target:()=>coachStat('#madV'),next:true},
    {title:'The light',text:'You can only build on lit tiles. They come up the path toward the lamp, and your wards cannot hit what the dark hides.',target:()=>coachBoard(F.lx,F.ly,Math.min(4,lampRadius()+.3)),next:true},
    {title:'Choose a ward',enter:()=>{if(candle)coachShowTray('candle');},text:candle?'Tap the '+wdef('candle').n+' below. Candles carry the light outward, so you can build further out.':'Tap a ward below to choose it.',target:()=>candle?coachTray('candle'):coachEl('#tray'),until:()=>!!sel},
    {title:'Build it',text:'Now tap a lit tile. Anything you build refunds in full if you take it down before you call the dark.',target:()=>coachEl(cv),until:()=>F.towers.length>0,back:()=>!sel&&!F.towers.length},
    {title:'Branches',text:'Tap what you just built, or the lamp, to open its branches.',enter:()=>{sel=null; forceUI();},target:()=>{const t=F.towers[F.towers.length-1]; return t?coachBoard(t.c+.5,t.r+.5,.7):null;},until:()=>!!selTower},
    {title:'Branches',text:'Each ward has three branches. It can take two of them, and only one reaches its capstone. Everything is stripped when the floor ends, and half of it comes back.',target:()=>coachEl('#sheet'),next:true},
    /* the Lamplighter learns its candle here, at the start, instead of from a tip later */
    {title:'Signal Candles',teaches:'signal',text:SIGNAL_LESSON,enter:()=>{selTower=null; forceUI();},skip:()=>!(candle&&signalKit()),
      target:()=>{const t=F.towers.find(t=>t.kind==='ward'&&t.type==='candle'&&!t.dark); return t?coachBoard(t.x,t.y,candleLeap(t)):null;},next:true},
    {title:'Rites',text:riteLesson(),enter:()=>{selTower=null; forceUI();},target:()=>coachEl('#rites'),next:true,skip:()=>!ritesNow().length},
    {title:'Call the dark',text:'When you are ready, call the dark. Once a wave has finished arriving, you can call the next one early for more essence.',enter:()=>{selTower=null; sel=null; forceUI();},target:()=>coachEl('#callBtn'),until:()=>F.phase!=='build'},
    {title:'Speed and pause',text:'Speed the dark up here. The pause beside it holds everything still so you can look at the board; the button at the top pauses with the menu. New things get a tip the first time you meet them. The book at the top is the Grimoire: everything you have met, and every ward and rite.',target:()=>coachEl('#speedBtn'),next:true}
  ];
}
/* first-time tips: when each turns up, and what it says */
/* a ring on the creature a lesson is about, while it lives and can be seen */
function foeTarget(e){return rad=>()=>e&&!e.dead&&canSee(e)?coachBoard(e.x,e.y,rad||Math.max(.6,e.def.r*1.6)):null;}
const TIPS={
  /* shown where they happen, not on the board (coachPoll skips a tip with where): the landing's fork, and each descent's first card
     (keyed by DSC_GAME[k].tip: 'mirror' was already the Signal Mirror's) */
  /* Expansion 3, step 7: the first time a landing hangs a cage, shown on the fork like the descent's */
  cagedoor:{where:'landing',when:()=>false,title:'A cage',text:'Someone from Saltmouth is caged behind one door. Pay the lock and they climb the shaft to the town, and open their place there; they go up with the haul, even if your lamp goes out. A cage hangs at most once a descent, never on a Trial or descent door.'},
  descentdoor:{where:'landing',when:()=>false,title:'A descent',text:'A door marked with a cupped flame has a descent behind it: a short game on the way down, played after the toll. It pays, and it costs. Failing it never ends the run. The other doors are only stairs.'},
  carry:{where:'descent',when:()=>false,title:'The Carry',get text(){const px=dscPix('carry'); return 'Hold your thumb down anywhere to '+(px?'shutter the lantern':'cup the flame')+'. A sleeper inside its light begins to stir, and its eyes start to open; hidden, it settles again. Hold too long and you stumble: the flask spills and the '+(px?'lantern':'flame')+' flares. Lift between sleepers. Wake '+(['one','two','three','four','five'][CARRY_FAIL-1]||CARRY_FAIL)+' and you lose the flask.';}},
  binding:{where:'descent',when:()=>false,title:'The Binding',get text(){return 'Three sigils hold the thing in the light. Trace each on the dots below, from its bright dot, one stroke, dot to dot; the strip at the top shows it too, out from under your thumb. Touch a dot that is not next and that sigil starts again. Lift before it closes and it starts again. Draw all three before the bar runs out.';}},
  pledge:{where:'descent',when:()=>false,title:'The pledge',text:'What you lay on the stone comes back if the binding holds, and stays there if it breaks. It is taken from what the toll left you, so it is never income, only risk. A pledged relic keeps working until then. The plain stair asks nothing.'},
  cast:{where:'descent',when:()=>false,title:'The Cast',get text(){return 'Iron rings hang on the walls, seen only in the lantern’s light. Drag back anywhere and let go: the weight flies the other way, and the dotted arc shows where it would go if nothing moved. But the lantern swings while you aim and the rings rise while it flies, so lead them. Each line weighs a tenth of what you arrived with, 5 to 20 essence, caught or not. Each ring is a rite charge, three at most; a fourth gives its line back.';}},
  smothering:{where:'descent',when:()=>false,title:'The Smothering',text:'Four wicks burn in the wall, each a different brightness. Tap them out, dimmest first, before the fumes reach them. Read the light, not the flame: the pool on the stone and the glow round it. From the second plume they gutter, and the order can change as you watch. Out of order, the smoke comes down with you.'},
  winch:{where:'descent',when:()=>false,title:'The Winch',text:'Drag left or right to steer. The cable hangs over the middle: let go and the lantern swings back there, and every jerk knocks it. Ribs and arms show only in the light, and the arms reach across the middle. Be under a purse when it falls. A pale one holds a relic. Touch a rib or an arm and you snag: the lamp gives up an oil, never its last, and the lantern dims.'},
  /* Saltmouth's first visit (Expansion 3), shown on a card in the town, never on the board */
  town:{where:'town',when:()=>false,title:'Saltmouth',text:'The rain has not stopped since the lamps went out. Tap the ground to walk there, or hold and drag to steer. The Head-frame over the shaft in the square takes you down: stand on its deck, or tap it. Up either stair in the cliff is the Rise, with the cemetery and the Keeper’s Lodge.'},
  townhaul:{where:'town',when:()=>false,title:'The haul',text:'Every descent brings something back up the shaft: timber and iron from cleared floors, iron from Heralds, tallow and curios from bosses, and tallow rendered from the essence the stair burns as its toll. Build spends it about the town.'},
  townbuild:{where:'town',when:()=>false,title:'Build',text:'Choose a piece on the tray, then tap the ground: green, it stands; red, the line above the tray says why not. Tap a piece you built to lift it. Lamps and braziers push back the dark. Nothing may wall off the Head-frame. Each lamp that goes out below leaves a name waiting: a Mossy Headstone carves the oldest, and a tap reads it.'},
  townkeepers:{where:'town',when:()=>false,title:'The Keepers',text:'Those you have freed wait about the town, in the square and on the Rise, each at their own footing. A dark footing is a Keeper you have not freed: tap it to see what frees them. Talk to one to carry the lamp down as them, or to set them to a chore.'},
  townchore:{where:'town',when:()=>false,title:'A chore',text:'A Keeper at a chore goes to their work and puts materials by for every floor you clear. Never embers, never anything on the stair: it comes up with the haul. The Keeper you carry down does no chore. One at a time; two once the Keeper’s Lodge stands.'},
  croupier:{where:'town',when:()=>false,title:'The Croupier',text:'You freed him from a cage, and the Drowned Oar is lit again. He plays knucklebones for town materials, never essence or embers, and keeps the Loaded Bone behind the bar: one town gift, like a workshop’s.'},
  toothmonger:{where:'town',when:()=>false,title:'The Toothmonger',text:'You freed her from a cage, and her stall is open. She trades materials at fixed rates, always less back than you give. Name a relic you have carried and pay 25 tallow, and as the Pawned Relic she keeps it off the stair on your next descent. It is your one town gift, and once pawned it stays with her until you go down.'},
  townpeddler:{where:'town',when:()=>false,title:'The Peddler',text:'You freed him from a cage, and his barrow by the Head-frame is open. He has three things at a time, from what you lack: a blueprint opens a set of the Lodge’s furniture for curios, a rare dye joins every piece it changes for tallow. Both are yours for good. When a descent ends, won or lost, he has a new three.'},
  townshrines:{where:'town',when:()=>false,title:'Three shrines',text:'In the north cemetery three graves have been opened to the old things below. Raise a shrine with iron, tallow and curios, and its black candle is a town gift: its patron notices you before the stair, and reaches out at the first break. Its first tier is on from floor 1, and the price is the same tier. One candle, like any town gift.'},
  townlift:{where:'town',when:()=>false,title:'Lift, turn, store, salvage',text:'Tap a piece you built to lift it. Drag it, or tap where it goes, then Place; Cancel sets it back exactly where it stood. Store puts it away whole, and it waits in Storage on the tray to be set down again for nothing. Salvage, on the lifted piece, breaks it up at once and gives back all it cost (a piece in Storage can be salvaged there too). Undo takes back your last ten deeds until you close Build. ⟳, or a tap on the lifted piece, turns it an eighth; hold either to turn it back. A chair in a corner can face the room.'},
  townfree:{where:'town',when:()=>false,title:'Grid or Free',text:'Grid sets every piece square on the tiles. Free sets it where your thumb puts it, to the pixel, wherever its footprint fits; it still blocks the tiles it covers most of, and nothing may wall off a door or a Keeper’s place. Paths and fences keep to the tiles. Build remembers which you chose.'},
  lodge:{where:'town',when:()=>false,title:'The Keeper’s Lodge',text:'One room above the stair, and it is yours. Build here as in the square: tap a floor or a wall on the tray to lay it over the room, or choose a piece of furniture and tap the floor. Tap a piece to lift it, as in the square; a floor or a wall you change gives back all it cost. The shelf by the back wall holds the Grimoire. With the Lodge standing, two Keepers can work at chores at once. The hatch in the floor and the ladder by the shelf lead to two more rooms, opened with the haul. The door takes you back out into the rain.'},
  lodgemount:{where:'town',when:()=>false,title:'Wall mounts',text:'A mount hangs on the back wall, never on the floor: tap the wall, or any square of the room, and it goes up in that column. It cannot hang over the ladder, the shelf or a lamp, and no two share a place. Lift one and it moves along the wall like any piece.'},
  lodgesmall:{where:'town',when:()=>false,title:'Small things',text:'Candles, books, a skull: choose one and tap a desk, a chest, a shelf or a table. It stands in the free place nearest your thumb, half a tile from the next. Tap one to lift it and move it, or Store it. Lift the table and everything on it comes too.'},
  townvillage:{where:'town',when:()=>false,title:'The village',text:'The first chip of the tray turns to the next group: paths, lights, benches, plants, stones, fences and the Keepers’ huts. Paths you lay meet the earth with a rim of their own. A variant with a padlock waits for a pack from the Peddler; a hut opens once its Keeper is freed, one to a Keeper. Set it down with open ground before its door, and its Keeper stands there when not at work.'},
  townplots:{where:'town',when:()=>false,title:'Overgrown ground',text:'Four stretches of Saltmouth lie shut behind gates: the north acre under the cemetery, the black wood on the Rise, the net-lofts by the shore and the drowned strand at its west end. Open a gate once with the haul. Nothing inside clears itself: in Build, tap a fallen pine, a stump or a heap of nets and its card says what clearing it costs or gives back. Clear only what you like. You build only on ground you have cleared, and nothing grows back. Shut, or open with nothing burning in it, a plot lies deeper in the dark than the square; a light you build there lifts it.'},
  towndock:{where:'town',when:()=>false,title:'The dock',text:'A pier runs out from the shingle into the black water, a boat tied at its end. Restore it with the haul and you can walk out to the boat. What the boat is for, the town does not say. Nothing on the stair changes.'},
  townhearth:{where:'town',when:()=>false,title:'The Hearth Beacon',text:'The iron basket below the Head-frame, at the head of the south lane, was built to be seen from the sea. Feed it tallow and curios, a level at a time, five in all: each level thins the rain and lifts the dark in a wider ring round it, and dries more of the stone under the square, showing what is carved there. It changes nothing on the stair.'},
  townpaint:{where:'town',when:()=>false,title:'Paint and trim',text:'Paint lists every building that stands: the Lodge, the Oar and the workshops you have restored. Tap a building or its chip for its next colourway, Tarred, Kelp-green or Bone-washed, for 4 tallow while it is worn; its own colours give the tallow back. Undo takes a coat back.'},
  lodgedye:{where:'town',when:()=>false,title:'Dyes',text:'Dye, while a piece is lifted, gives it its next colourway: each costs 2 tallow, and going back to its own colours gives the tallow back. Every piece has two to four. Undo takes a dye back.'},
  /* Expansion 4, step 9: the Keepers react */
  townwander:{where:'town',when:()=>false,title:'The Keepers wander',text:'A Keeper with no chore does not stand at their post all night. They walk to a bench, to the Hearth Beacon once it burns, or in through the Lodge’s door to stand by a stove, a fireplace or an armchair, and come back. Each has a favourite set: Ambrose the Old Library, Jonah the Fisherman’s, the Nameless the Deep-One Coral, Voss the Brass Observatory, Agathe the Drowned Chapel. They stay longer where something of theirs stands, and say so if you talk to them there.'},
  townchalk:{where:'town',when:()=>false,title:'Chalk on the stones',text:'A Keeper has left a note in chalk by their post: something of their favourite set stands near it. Tap the note to read it. Each Keeper leaves one, once, and it stays. An unread note shows faintly through the dark.'},
  lodgetide:{where:'town',when:()=>false,title:'The tide in the cellar',text:'The brine stands higher than it did. It rises a step each time a lamp goes out on the stair, four at most, and drains when you win the stair. What it reaches it leaves kelp and barnacles on, and they stay until the win after it drains. Nothing on the stair changes.'},
  lodgecellar:{where:'town',when:()=>false,title:'The Flooded Cellar',text:'Brine stands over the cellar floor. It rises a step each time a lamp goes out below, and drains when you win the stair. It is a room like the one above, with its own floor, wall and furniture: set a piece down and it stands in the water; it comes up for all it cost. Storage is the same in every room. The ladder takes you back up.'},
  lodgeattic:{where:'town',when:()=>false,title:'The Attic',text:'A room under the roof, with its own floor, wall and furniture, built as below. The round window looks out on the rain over Saltmouth, and lets a little of the night in. Storage is the same in every room. The hatch takes you back down.'},
  lodgedark:{where:'town',when:()=>false,title:'Dark until you light it',text:'The Lodge’s sconces have been cold since the harbour went under. Tap one, or a lamp, a candle, the stove or a fireplace, and walk up to light it or put it out. Each light you set burning pushes the room’s dark back a little, and throws the shadows of what stands near it across the floor. The sconces on the wall cost nothing and are yours to move: in Build, lift one and hang it elsewhere, or store it. Furniture stands on a rug as well as beside it.'},
  lodgetrophy:{where:'town',when:()=>false,title:'Trophies',text:'Each boss you put down on the stair leaves a trophy, and so does a wave you hold with nothing but candles (no other ward, no horror, no rite, nothing reaching the lamp), carried up with the haul even if your lamp goes out after. One of each, for nothing: hang it, set it on its plinth, lift and store it like any piece. Tap it in the room to read what the Grimoire says of what it came from.'},
  lodgeshelf:{where:'town',when:()=>false,title:'The Grimoire',text:'The book floats over its podium and opens when you stand near it. A faint light gathers round it for every creature you have met and every relic you have found, on any descent. Tap it to read the Grimoire; close it and you are back in the Lodge. In Build you can lift the podium, turn it, set it down elsewhere, or put it away in Storage, but it cannot be salvaged.'},
  ledger:{where:'town',when:()=>false,title:'The Keeper’s Ledger',text:'The Ledger keeps the feats you have done below: floors cleared, Heralds and bosses slain, morning seen with each Keeper and in the Deeper Dark, the Grimoire filled, every Trial passed and every descent walked, and what you have raised in Saltmouth. A feat done is fulfilled: a gold banner says so between waves, and the lectern glows until you come and claim it. Tap Claim and its timber, iron, tallow or curios are yours, once, and a gold mote hangs over the book. Only a few feats are open at a time, and only Saltmouth’s until you first open the Ledger: claim one and the next opens. Two feats give a trophy for the Lodge as well, binding every kind of horror and morning at depth 5, and each Herald you slay leaves one of its own. Nothing in it helps you on the stair, and a replayed stair counts for nothing. A feat you cannot see yet reads ??? until something beside it is done. Its Keepers page counts the floors you have cleared with each. Like the Grimoire, the lectern can be lifted, turned and stored, but never salvaged.'},
  bounty:{where:'town',when:()=>false,title:'Bounties',text:'The Ledger posts bounties now: small tasks that change from run to run, each done within one descent. Slay so many of a creature you have met, clear a floor with few wards, break a wave deep in madness, bind a horror, clear a floor without calling a wave early, or walk a descent. One done is fulfilled when the haul comes up, and another is drawn in its place; claim its timber, iron or tallow at the lectern, as you claim a feat. Once a visit you may tear one up for 5 tallow and draw another. A second posts when the Grimoire holds 20 things, a third at 30. Nothing in them helps you on the stair, and a replayed stair counts none. Find them on the Ledger’s Bounties page.'},
  townpools:{where:'town',when:()=>false,title:'The tide-pools',text:'Three pools on the south shore. The tide leaves a little timber, iron, tallow or, rarely, a curio in them, and now and then a bottle. Gather what is there; each fills again after you come back up from a descent.'},
  gift:{where:'town',when:()=>false,title:'Workshops and the town gift',text:'Spend the haul at a ruined workshop’s door to restore it, and again to light its windows. Each restored workshop offers one gift for the next descent, and every gift carries a price on the stair. You may carry only one town gift down at a time; it is off on a replayed stair and on any floor under a Trial.'},
  gift_dip:{when:()=>!!(run&&!run.replay&&run.gift==='dip'&&!(F&&F.trial)&&run.floor===0&&F.phase==='build'),title:'The Chandler’s Dip',text:'Your first Candle Ward on floor 1 costs no essence, but the lamp burns 0.5 smaller until floor 2.',target:()=>coachEl('#relChips [data-rel="gift:dip"]')},
  gift_ration:{when:()=>!!(run&&!run.replay&&run.gift==='ration'&&!(F&&F.trial)&&run.floor===0&&F.phase==='build'),title:'Whaler’s Ration',text:'Each Rest on the stair restores 2 more oil, but the merchant asks 10% more essence this descent.',target:()=>coachEl('#relChips [data-rel="gift:ration"]')},
  gift_tune:{when:()=>!!(run&&!run.replay&&run.gift==='tune'&&!(F&&F.trial)&&run.floor===0&&F.phase==='build'),title:'Capacitor Tune',text:'You start floor 1 with +1 rite charge, but every rite’s first wait on floor 1 is 25% longer.',target:()=>coachEl('#relChips [data-rel="gift:tune"]')},
  gift_echo:{when:()=>!!(run&&!run.replay&&run.gift==='echo'&&!(F&&F.trial)&&run.floor===0&&F.phase==='build'),title:'Echoing Iron',text:'Floor 1 shows both wave 1 and wave 2 in the strip above the board, but calling a wave early on floor 1 pays half the bonus.',target:()=>coachEl('#relChips [data-rel="gift:echo"]')},
  gift_tether:{when:()=>!!(run&&!run.replay&&run.gift==='tether'&&!(F&&F.trial)&&run.floor===0&&F.phase==='build'),title:'Familiar’s Tether',text:'You start the descent with a bound Watcher in your roster, and its madness counts from the first wave whether you field it or not.',target:()=>coachEl('#relChips [data-rel="gift:tether"]')},
  gift_bone:{when:()=>!!(run&&!run.replay&&run.gift==='bone'&&!(F&&F.trial)&&run.floor===0&&F.phase==='build'),title:'The Loaded Bone',text:'A single bone is rolled as you step onto the stair: 4 to 6 adds 15 essence on floor 1, and 1 to 3 takes 10.',target:()=>coachEl('#relChips [data-rel="gift:bone"]')},
  /* step 7: the Pawned Relic acts the first time a relic could be offered, so it is taught on floor 1's first build */
  gift_pawn:{when:()=>!!(pawned()&&run.floor===0&&F.phase==='build'),title:'The Pawned Relic',get text(){return 'The Toothmonger holds '+(RELICS[run&&run.pawn]?RELICS[run.pawn].n:'a relic')+' this descent: no gift, merchant, reliquary or Herald will offer it. You paid her 25 tallow for it.';},target:()=>coachEl('#relChips [data-rel="gift:pawn"]')},
  /* on the floor below The Cast, the first time a rite cools while a charge is held */
  charge:{when:()=>chargesNow()>0&&ritesNow().some(k=>chargeable(k)&&(F.cd[k]||0)>0&&!riteSilent(k)),title:'A rite charge',
    text:'You carry a rite charge down from The Cast. Tap a rite that is still cooling and it casts at once; its own wait goes on as it was. Charges last this floor only.',
    target:()=>{const k=ritesNow().find(k=>chargeable(k)&&(F.cd[k]||0)>0); return k?coachEl('#rites [data-r="'+k+'"]'):null;}},
  mirrorstair:{where:'descent',when:()=>false,title:'The Mirror Stair',text:'A mirror swings on each side of the lantern, one for each wall. Hold either side of the screen and drag up or down: that mirror turns, and its light runs up or down the wall. Hold the light on a cold sconce until it catches. The shaft keeps sinking, so follow the sconce up. One that rises out of reach unlit stays dark.'},
  fork:{when:()=>F.phase==='build'&&F.forks.length,steps:()=>{
    const out=[{title:'The stair forks',text:'Here the stair splits. They take the darker way, and only light you cast counts, never the lamp’s. The gold chevron shows where they will go. Shades and Stalkers hunt your light instead.',target:()=>F.forks[0]?coachBoard(F.forks[0].x,F.forks[0].y,.9):null}];
    if(trayItems().some(i=>i.type==='weir'))out.push({title:'The Weir',enter:()=>coachShowTray('weir'),text:'Build a Weir on the fork, lit or dark, and it shuts one way. Tap it between waves to flip it. Watchers fly over it, and a Behemoth breaks it.',target:()=>coachTray('weir')});
    if(ritesNow().includes('wisp'))out.push({title:'The Will-o’-Wisp',text:'Mid-wave, tap the Wisp, then tap a way at the fork. For eight seconds everything but a boss follows it.',target:()=>coachEl('#rites [data-r="wisp"]')});
    return out;}},
  signal:{when:()=>signalKit()&&((sel&&sel.kind==='ward'&&sel.type==='candle')||F.towers.some(t=>t.kind==='ward'&&t.type==='candle'&&!t.dark)),title:'Signal Candles',
    text:SIGNAL_LESSON,
    target:()=>{const t=F.towers.find(t=>t.kind==='ward'&&t.type==='candle'&&!t.dark); return t?coachBoard(t.x,t.y,candleLeap(t)):coachTray('candle');}},
  flarebolt:{when:()=>signalKit()&&F.phase==='wave'&&F.glints.length>0,title:'Flare bolts',
    text:'Your harpoons fire flare bolts. Each one lights and unveils what stands near the creature it strikes, for a moment, so your other wards can hit it.',
    target:()=>{const gl=F.glints[F.glints.length-1]; return gl?coachBoard(gl.x,gl.y,GLINT_R):null;}},
  kindle:{when:()=>ritesNow().includes('kindle')&&F.phase==='wave'&&F.foes.some(e=>!e.dead&&e.d>1.2&&canSee(e)),title:'Kindle',
    text:'Tap Kindle, then a creature you can see. It burns for eight seconds and lights the dark around it, waking any ward cut off there. It also runs faster, so kindle it far from the lamp.',
    target:()=>coachEl('#rites [data-r="kindle"]')},
  blubber:{when:()=>kit()==='whaler'&&((sel&&sel.kind==='ward'&&sel.type==='candle')||F.towers.some(t=>t.kind==='ward'&&t.type==='candle')),title:'Blubber Lamps',
    text:'Your Blubber Lamps burn almost a tile wider than candles, but they drink. As each wave begins, every one takes a measure from a Try-pot, or 1 oil from the lamp if the pots are dry. The strip above the board shows what the next wave will cost.',
    target:()=>{const t=F.towers.find(t=>t.kind==='ward'&&t.type==='candle'); return t?coachBoard(t.x,t.y,1):coachTray('candle');}},
  trypot:{when:()=>kit()==='whaler'&&(F.towers.some(t=>t.type==='candle')||(sel&&sel.type==='trypot')),title:'The Try-pot',
    text:'Build the Try-pot where things die. Each death near it renders oil; the ring around the pot fills, and each full ring is a measure, a gold dot. A measure feeds one Blubber Lamp for one wave. A full pot pours into the lamp, and so does whatever is left when the floor ends.',
    enter:()=>coachShowTray('trypot'),target:()=>{const t=F.towers.find(t=>t.type==='trypot'); return t?coachBoard(t.x,t.y,POT_R):coachTray('trypot');}},
  tether:{when:()=>kit()==='whaler'&&F.phase==='wave'&&F.foes.some(e=>!e.dead&&e.tetherBy),title:'The line',
    text:'Your harpoons hold what they hit on a line. The longer it holds, the slower that creature walks. It lets go when the harpoon fires at something else, so aim at the strongest to keep the big ones held.',
    target:()=>{const e=F.foes.find(e=>!e.dead&&e.tetherBy); return e?coachBoard(e.x,e.y,.8):null;}},
  deck:{when:()=>F.wave>=1&&F.wave<F.def.waves.length&&(F.phase==='build'||(F.phase==='wave'&&!F.queue.length)),title:'The dark draws its waves',
    text:'No floor comes the same way twice. Each one draws its waves from a deck, and the strip above the board names the next one and shows what it holds. A wave with a boss or the Choirmaster always keeps its place.',
    target:()=>coachEl('#preview')},
  /* the Occultist's first descent: a short lesson on the bones it starts with, before the first wave */
  occwalk:{when:()=>corpseKit()&&run.floor===0&&F.wave===0&&F.phase==='build'&&F.bodies.size>0&&!F.towers.some(t=>t.corpse),steps:()=>[
    {title:'The Occultist',text:'Your light comes from the dead. These bones were left by whoever carried the lamp down here last.',target:()=>{for(const b of F.bodies.values())return coachBoard(b.x,b.y,.7); return null;},next:true},
    {title:'Choose a Corpse Candle',text:'Tap Corpse below. It costs nothing.',enter:()=>coachShowTray('candle'),target:()=>coachTray('candle'),until:()=>!!(sel&&sel.kind==='ward'&&sel.type==='candle')},
    {title:'Light it on the dead',text:'Now tap one of the marked tiles beside the bones. It needs no lamp: it burns on the dead, and uses one body up.',target:()=>{for(const b of F.bodies.values())return coachBoard(b.x,b.y,1.6); return null;},
      until:()=>F.towers.some(t=>t.corpse),back:()=>!sel&&!F.towers.some(t=>t.corpse)},
    {title:'It goes out',teaches:'corpse',text:'When this wave breaks, it goes out. Every kill leaves new bones, and they keep for the rest of the floor, lit or dark. Light the next candles where the killing was.',enter:()=>{sel=null; forceUI();},
      target:()=>{const t=F.towers.find(t=>t.corpse); return t?coachBoard(t.x,t.y,1):null;},next:true}]},
  corpse:{when:()=>corpseKit()&&F.phase==='build'&&((sel&&sel.kind==='ward'&&sel.type==='candle')||F.bodies.size>0),title:'Corpse Candles',
    text:'Your candles burn on the dead. Each death leaves bones on the path, and they keep for the rest of the floor, lit or dark. A Corpse Candle is free and needs no lamp, but it must stand beside bones, it uses one body up, and it goes out when the wave ends. Every floor begins dark, so your light follows the killing.',
    target:()=>{for(const b of F.bodies.values())return coachBoard(b.x,b.y,.7); return coachTray('candle');}},
  grasp:{when:()=>corpseKit()&&run.wards.includes('grasp')&&F.phase==='build'&&[...F.bodies.values()].some(b=>b.n>=PILE_MAX),title:'The Grasping Dead',
    text:'A full pile of bones, three bodies on one tile, can rise. Choose Grasp and tap the pile: dead arms seize each creature that walks over them and hold it for 2 seconds, lit or unseen. After six they crumble.',
    enter:()=>coachShowTray('grasp'),target:()=>{for(const b of F.bodies.values())if(b.n>=PILE_MAX)return coachBoard(b.x,b.y,.7); return null;}},
  grid:{when:()=>gridKit()&&F.phase==='build'&&((sel&&sel.type==='pylon')||F.towers.some(t=>t.type==='pylon')),title:'The grid',
    text:'Pylons string live wires to each other, up to 3.5 tiles apart. Anything crossing a wire is shocked, stunned and lit for a moment, Shades too; then the wire needs a moment to recharge, so a swarm can pour through. Power comes from the lamp: at least one pylon must stand in the lamp’s own light, and anything cut off from it is dead.',
    target:()=>{const t=F.towers.find(t=>t.type==='pylon'); return t?coachBoard(t.x,t.y,1.2):coachTray('pylon');}},
  arclamp:{when:()=>gridKit()&&F.phase==='wave'&&F.towers.some(t=>t.kind==='ward'&&t.type==='candle'),title:'Arc Lamps flicker',
    text:'Your Arc Lamps burn brighter than candles, but every few seconds they cut out for half a second, and whatever needs their light goes dark with them. When one comes back on, it shocks everything in its light.',
    target:()=>{const t=F.towers.find(t=>t.kind==='ward'&&t.type==='candle'); return t?coachBoard(t.x,t.y,1):null;}},
  rod:{when:()=>gridKit()&&F.rods.length>0,title:'Lightning Rods',
    text:'Your harpoon bolts stay planted where they strike for a few seconds. While a rod stands, it is a pylon: wires reach it from your grid, and coil lightning arcs through it. Aim the harpoon where you want a fence.',
    target:()=>{const r=F.rods[0]; return r?coachBoard(r.x,r.y,.8):null;}},
  overload:{when:()=>ritesNow().includes('overload')&&F.phase==='wave'&&F.grid&&F.grid.edges.some(e=>e.live)&&run.oil>OVER_OIL+2&&F.foes.filter(e=>!e.dead).length>=4,title:'Overload',
    text:'Overload costs no time, only oil: 2 from the lamp, and every live wire fires at triple strength. Each one adds Heat, which cools 1 every 10 seconds. Cast at 3 Heat or more and your hardest-worked pylons fry. The button shows what the next one will cost.',
    target:()=>coachEl('#rites [data-r="overload"]')},
  anchor:{when:()=>ritesNow().includes('anchor')&&F.phase==='wave'&&F.grid&&F.grid.edges.some(e=>e.live)&&F.foes.some(e=>!e.dead&&(e.def.bind||e.def.elite)&&canSee(e)),title:'The Grounding Anchor',
    text:'No ritual binds for you. Tap the Grounding Anchor, then the floor: every powered pylon within 3.5 tiles links to it. A creature you could bind that dies inside a triangle of the Anchor and two wired pylons is caught in a cage. The Anchor’s wires never shock, and it burns out when it catches something.',
    target:()=>coachEl('#rites [data-r="anchor"]')},
  cage:{when:()=>F.souls.some(so=>so.t>0&&so.cage),title:'Caught',
    text:'Something is caught in your cage. Tap it before the ring runs out to capture it as a specimen. Capturing draws 2 Heat out of your grid.',
    target:()=>{const so=F.souls.find(s=>s.t>0&&s.cage); return so?coachBoard(so.x,so.y-.15,.8):null;}},
  heat:{when:()=>gridKit()&&(F.heat||0)>=2,title:'Running hot',
    text:'Your grid is hot. Overload now and your hardest-worked pylon burns out, and whatever it powered goes dark with it. Let it cool: 1 Heat every 10 seconds.',
    target:()=>coachEl('#rites [data-r="overload"]')},
  mirror:{when:()=>run.wards.includes('mirror')&&F.phase==='build'&&(sel&&sel.type==='mirror'||F.towers.some(t=>t.type==='mirror')),title:'The Signal Mirror',
    text:'Build the Mirror inside the lamp’s own light, and it reflects the lamp in a beam 5 tiles long. Tap the mirror, then Aim the beam and tap where it should go, or turn it a step at a time. It locks when a wave begins. The beam lights the ground, so you can build along it, and burns whatever walks through. Build a second mirror in the beam, outside the lamp’s light, and it bounces the beam once more at half the burn.',
    target:()=>{const t=F.towers.find(t=>t.type==='mirror'); return t?coachBoard(t.x,t.y,1):coachTray('mirror');}},
  chimedeaf:{when:()=>F.phase==='wave'&&F.foes.some(e=>!e.dead&&e.def.boss&&e.deafT>0)&&F.towers.some(t=>t.type==='chime'),title:'Deaf to the Chime',
    text:'Once a Bone Chime stuns a boss, the boss is deaf to every chime for 4 seconds: they still strike it, but cannot stun it. The dull grey ring is it shrugging them off. Chimes hold crowds; a boss needs more than bells.',
    target:()=>{const e=F.foes.find(e=>!e.dead&&e.def.boss); return e?coachBoard(e.x,e.y,1):null;}},
  toll:{when:()=>ritesNow().includes('toll')&&F.phase==='wave'&&F.foes.some(e=>!e.dead&&!canSee(e)),title:'She sees by sound',
    text:'Tap Toll and the lamp rings. Everything its ring touches is heard for a moment: outlined in the dark, veiled or not, and every ward can strike it. When the echo fades it leaves a ghost where it was. Each toll makes 1 Noise.',
    target:()=>coachEl('#rites [data-r="toll"]')},
  noise:{when:()=>bellKit()&&F.phase==='wave'&&(F.noise||0)>=3,title:'Noise',
    text:'The dark hears you too. Noise fades 1 every 8 seconds. Let it reach 5 and the dark answers: two Abyssal Stalkers climb out at the head of the path, and only sound can find them. The Toll button warns you when the next one will call them.',
    target:()=>coachEl('#rites [data-r="toll"]')},
  bellwire:{when:()=>run.wards.includes('bellwire')&&F.phase==='build'&&bellKit(),title:'Bell Wires',
    text:'She hears the path even in the dark: its edges show as faint stone lines. A Bell Wire can be strung anywhere on it, lit or dark. It does no harm, but whatever crosses it is heard for 4 seconds, and its jangle hears what walks beside it. Three at most; Gnashers chew through them.',
    target:()=>coachTray('bellwire')},
  peal:{when:()=>bellKit()&&F.phase==='wave'&&lstat().peal>0,title:'Peal',
    text:'The lamp now tolls on its own, a quieter heartbeat that reaches 5 tiles and makes no Noise, and a ring closes on it before each beat. It hears only the ordinary dark, and cracks nothing. Tap Toll as the ring lands, when the button glows, for a Perfect Toll: half again as far, and faster. It makes as much Noise as any Toll.',
    target:()=>coachBoard(F.lx,F.ly,1.2)},
  hoodeye:{when:()=>!!run.newEye&&F.phase==='build',title:'Eyes in the hood',
    text:'Something you bound has never been bound before. Its eyes now open in the Nameless’s hood, on the roster when you next descend, and they stay there for good. There are six kinds to find.',
    target:()=>null},
  herald:{when:()=>F.phase==='build'&&!!heraldNext(),title:'A Herald comes',
    text:'A Herald walks in the next wave: its name is on the strip, and a red ring marks the rift it will climb out of, so build for it there. Each is a named terror with its own way of hurting you (the Grimoire has them once met), and drains 8 oil if it reaches the lamp, but none is a boss. Stuns and holds slow it, but none keeps it for long: held 3 seconds, it breaks free for a while. Kill it and it pays a relic.',
    target:()=>coachEl('#preview')},
  bossrift:{when:()=>F.phase==='build'&&riftDue().some(x=>x.boss),title:'It comes from there',
    text:'The boss waits in the next wave, and a wide red ring with two marks shows the rift it will climb out of. It comes by that road and no other, so build your hardest line along it. The rest of its wave comes by the other roads.',
    target:()=>coachEl('#preview')},
  rationed:{when:()=>F.phase==='build'&&trialOn('rationed'),title:'Trial: Rationed',
    text:'This floor, six wards at most stand beside the path; the count is beside the floor’s name. What you lay on the path doesn’t count, and neither do horrors. Sell a ward to build another, and put your essence into branches. Pass the floor and a relic waits.',
    target:()=>coachEl('#floorNo')},
  hallowed:{when:()=>F.phase==='build'&&trialOn('hallowed')&&!!F.hallowG,title:'Trial: The Hallowed Ground',
    text:'This floor, you build only on the four patches marked in chalk, lit or dark. Nothing there goes dark, and a candle there burns without the lamp; but your wards still strike only what is seen or heard. The path is yours as ever. Pass the floor and a relic waits.',
    target:()=>{const p=F.hallowG.tiles[0]; return p?coachBoard(p[0]+.5,p[1]+.5,1.6):null;}},
  sealed:{when:()=>F.phase==='build'&&trialOn('sealed')&&!!run.seal,title:'Trial: Sealed',
    text:'This floor, two of your wards are locked: they carry a lock in the tray, and nothing builds them. Your light and your harpoon are never sealed. Pass the floor and a relic waits.',
    target:()=>coachEl('#tray')},
  once:{when:()=>F.phase==='build'&&trialOn('once'),title:'Trial: One of Each',
    text:'This floor, each kind of ward stands only once; once built, it carries a lock in the tray. What makes your light is spared, so build as many of those as you like. Choose where each one stands with care. Pass the floor and a relic waits.',
    target:()=>coachEl('#tray')},
  bare:{when:()=>F.phase==='build'&&trialOn('bare'),title:'Trial: Bare Hands',
    text:'This floor, your rites are silent. Only a Bellringer’s Toll still rings, because it is how she sees. Your wards hold the stair alone. Pass the floor and a relic waits.',
    target:()=>coachEl('#rites')},
  unbranched:{when:()=>F.phase==='build'&&trialOn('unbranched'),title:'Trial: Unbranched',
    text:'This floor, nothing can be upgraded, not even the lamp. Put your essence into more wards instead. Pass the floor and a relic waits.',
    target:()=>coachEl('#tray')},
  night:{when:()=>F.phase==='build'&&trialOn('night'),title:'Trial: The Long Night',
    text:'This floor, candles shine half as far, Tuning Forks hum half as wide, and the lamp burns a tile smaller. Build close, and build more light. Pass the floor and a relic waits.',
    target:()=>coachBoard(F.lx,F.ly,lampBase())},
  shifted:{when:()=>F.phase==='build'&&F.def.mapv>0,steps:()=>[{title:'The stair has shifted',
    text:'This floor runs another way than you remember: '+F.def.mapN+'. Its name sits beside the floor’s, in the banner and the pause menu. The waves and the dark are the same; where they climb out, and where you build, are not.',
    target:()=>{const [x,y]=F.paths[0].start; return coachBoard(x,y,1.1);}}]},
  tuningfork:{when:()=>bellKit()&&F.phase==='build'&&run.wards.includes('fork'),title:'Tuning Forks',
    text:'She builds no candles. A Tuning Fork gives no light: it hums. It stands within 5 tiles of the lamp or 3.5 of another fork, lit or dark, and you can build inside its hum in the dark. But wards there are blind: they strike only what is heard. Keep the bell ringing.',
    target:()=>coachTray('fork')},
  tocsin:{when:()=>run.wards.includes('tocsin')&&F.phase==='build'&&bellKit()&&F.towers.some(t=>t.type==='bellwire'),title:'The Tocsin',
    text:'The Tocsin never aims at what is near it. When a Bell Wire jangles, it waits a breath, then shells that wire, however far away and however dark. It reloads slowly, so string your wires where they gather.',
    target:()=>coachTray('tocsin')},
  resonance:{when:()=>bellKit()&&F.phase==='wave'&&F.foes.some(e=>!e.dead&&e.cracks>=2&&canSee(e)),title:'Resonance',
    text:'Her bells crack what they strike: her Tolls, the Great Bell, Bell Wires, Clapper bolts and Tocsin shells (not the lamp’s heartbeat, echoes or chimes). Three cracks and it shatters, hurting and cracking what stands beside it, so a cracked crowd can break in a chain. Cracks fade if nothing rings for 3 seconds. Bosses take 8, Behemoths and elites 5.',
    target:()=>{const e=F.foes.find(e=>!e.dead&&e.cracks>=2&&canSee(e)); return e?coachBoard(e.x,e.y,.8):null;}},
  haul:{when:()=>ritesNow().includes('haul')&&F.phase==='wave'&&F.foes.filter(e=>!e.dead&&e.d>1.2).length>=4,title:'Haul Away',
    text:'Tap Haul Away, then the path where they crowd. A whaling net lands there: everything under it, and everything already on your lines, is hauled 3 tiles back and tangled, 50% slower for 3 seconds.',
    target:()=>coachEl('#rites [data-r="haul"]')},
  raise:{when:()=>ritesNow().includes('raise')&&(F.phase==='wave'||F.phase==='build')&&F.wave>=1&&[...F.bodies.values()].some(b=>b.n>=2)&&!(F.cd.raise>0),title:'Raise the Dead',
    text:'Tap Raise the Dead, then a pile of bones. Its dead stand up beside the path and bite whatever comes near, even in the dark, until the wave breaks. A full pile bites three times as hard as one bone.',
    target:()=>coachEl('#rites [data-r="raise"]')},
  madfeeds:{when:()=>corpseKit()&&boundMadTier()>=1&&F.towers.some(t=>t.kind==='horror'),title:'Madness feeds you',
    text:'Your madness is rising, and you are stronger for it: each tier your paid horrors bring makes your Bone Spears hit 25% harder and your horrors 20% harder. The dark still gets worse with every tier.',
    target:()=>coachStat('#madV')},
  unbind:{when:()=>ritesNow().includes('unbind')&&F.phase==='wave'&&F.towers.some(t=>t.kind==='horror')&&F.foes.filter(e=>!e.dead).length>=4,title:'Unbind',
    text:'Tap Unbind, then one of your horrors. It breaks free and charges down the path toward where they come from, tearing through everything in its way. Then it is gone for good, and so is its madness.',
    target:()=>coachEl('#rites [data-r="unbind"]')},
  water:{when:()=>F.water&&F.water.size>0,title:'Her water',
    text:'The Drowned Mother has noticed you, and her water stands on the path. Its current carries creatures through 30% faster. Some of her offerings turn the water against them. Tap her sign beside the Grimoire to see what her Attention does next.',
    target:()=>{const w=F.waterPts; return w&&w.length?coachBoard(w[0],w[1],.8):null;}},
  rising:{when:()=>patTier('mother')>=2&&F.phase==='wave'&&F.wave>=1,title:'The water rises',
    text:'She is watching now. As each wave begins, her flood creeps one tile further up the path.',
    target:()=>{const w=F.waterPts; return w&&w.length?coachBoard(w[w.length-2],w[w.length-1],.8):null;}},
  under:{when:()=>F.under&&F.phase==='wave'&&F.foes.some(e=>!e.dead&&inWater(e)),title:'Gone under',
    text:'She has claimed you. Whatever walks in her water goes under, and your wards cannot see it there. A candle’s light, a Flare or a bound Watcher finds it. So does a trap.',
    target:()=>{const e=F.foes.find(e=>!e.dead&&inWater(e)); return e?coachBoard(e.x,e.y,.8):null;}},
  spots:{when:()=>F.spots&&F.spots.size>0,title:'The Wrong Sun',
    text:'It has noticed you. Its bright spots burn on the path: whatever stands in one is seen, veiled or not. But a Stalker that crosses one has seen the lamp, and runs. Tap its sign beside the Grimoire to see what its Attention does next.',
    target:()=>{const s=F.spotPts; return s&&s.length?coachBoard(s[0],s[1],.8):null;}},
  /* the relics that came back (#89): each says what it does the first time it matters */
  r_tallow:{when:()=>has('tallow')&&F.phase==='build'&&F.towers.some(t=>t.kind==='ward'),title:'Tallow of Saints',
    text:'The two thin gold rings mark the outermost tile of the lamp’s light. A ward standing between them fires a quarter faster. When madness shrinks the lamp, the edge moves in, and a ward out there can go dark.',
    target:()=>coachBoard(F.lx,F.ly,lampRadius())},
  r_reserve:{when:()=>has('reserve')&&run.spill>0,title:'Spilled oil',
    text:'Your lamp was full, so the oil spilled. The number on the Oil Reserve’s seal is the spill. In a wave it burns, a little each second, on the path under whatever is nearest the lamp.',
    target:()=>coachEl('#relChips [data-rel="reserve"]')},
  r_whetted:{when:()=>has('whetted')&&F.phase==='wave'&&F.foes.some(e=>!e.dead&&e.barbs),title:'Whetted Barbs',
    text:'Your harpoons leave barbs in what they strike, and each barb slows it. When it dies, the barbs tear free into the nearest thing beside it. Strike the leaders early.',
    target:()=>{const e=F.foes.find(e=>!e.dead&&e.barbs); return e?coachBoard(e.x,e.y,1):null;}},
  r_salt:{when:()=>has('saltflats')&&F.bridgePairs&&F.bridgePairs.length>0,title:'A salt bridge',
    text:'Two Salt Circles this close salt the path between them. The bridge wears the nearer circle, and refilling one refills both.',
    target:()=>{const [a,b]=F.bridgePairs[0]; return coachBoard((a.x+b.x)/2,(a.y+b.y)/2,1.5);}},
  r_quiet:{when:()=>stillNow(),title:'Still',
    text:'You have held still for ten seconds. Madness counts three lower until you build, upgrade or cast, and your next ward or upgrade costs less. Spend it on something that matters.',
    target:()=>coachStat('#madV')},
  r_wax:{when:()=>has('wax')&&F.towers.some(t=>t.sealed),title:'Sealing Wax',
    text:'The red seal marks a ward the wax holds for this floor. It fires slower and cannot be sold, but what it strikes takes more from everything else, and each seal eases your madness. On the next floor, choose what stands nearest the lamp with care.',
    target:()=>{const t=F.towers.find(t=>t.sealed); return t?coachBoard(t.x,t.y,.8):null;}},
  r_bounty:{when:()=>has('bounty')&&F.phase==='build',title:'Bounty of the Deep',
    text:'Kills on the far half of the path, toward where they climb out, pay more. Kills on the near half pay less. Reach into the dark to meet them.',
    target:()=>coachEl('#relChips [data-rel="bounty"]')},
  r_key:{when:()=>has('key')&&run.keyLeft>0&&F.phase==='build',title:'The bone debt',
    text:'You bought on the Ossuary Key. For two waves, kills within two and a half tiles of the lamp pay three more. Let a few come close.',
    target:()=>coachBoard(F.lx,F.ly,KEY_R)},
  r_leech:{when:()=>has('leech')&&(run.leech||0)>0,title:'Leech Jar',
    text:'The jar fed. Only what dies held, stunned, on a line, tangled, in salt or in water feeds it. At eight it bursts: oil for the lamp, and a bleed on everything in its light.',
    target:()=>coachEl('#relChips [data-rel="leech"]')},
  r_marrow:{when:()=>has('marrow')&&F.towers.some(t=>t.marrowT>F.time),title:'Thunder Marrow',
    text:'Thunder leapt from a stunned creature to the nearest ward that strikes, and it fired at once. Build your stuns beside your slowest, hardest ward.',
    target:()=>{const t=F.towers.find(t=>t.marrowT>F.time); return t?coachBoard(t.x,t.y,1):null;}},
  r_choir:{when:()=>has('choirwalls')&&F.towers.some(t=>t.sung),title:'Choir in the Walls',
    text:'This horror costs no madness, but it is spent. Recall it, or carry it down the stair, and the walls keep it. Bind more, or field only what the floor needs.',
    target:()=>{const t=F.towers.find(t=>t.sung); return t?coachBoard(t.x,t.y,1):null;}},
  r_reckon:{when:()=>has('witchsalt')&&F.phase==='build',title:'Dead Reckoning',
    text:'Your lamp burns 1.5 tiles smaller, and every light you build costs double. Pay to light the dark past its edge, and build there: a ward standing out past the lamp\'s own light reaches 40% farther and deals 25% more. Tap a ward to see if it counts.',
    /* the Occultist's candles are free, so his card names what he pays instead */
    steps:()=>[{title:'Dead Reckoning',text:corpseKit()?'Your lamp burns 1.5 tiles smaller. Your candles stay free, but out past the lamp\'s own light they shine 40% less far: it takes more of them to reach out. A ward standing out there reaches 40% farther and deals 25% more. Tap a ward to see if it counts.':TIPS.r_reckon.text,target:()=>coachBoard(F.lx,F.ly,lampRadius())}],
    target:()=>coachBoard(F.lx,F.ly,lampRadius())},
  glare:{when:()=>patTier('sun')>=3&&F.towers.some(t=>t.kind==='ward'&&nearSpot(t.x,t.y)),title:'In the glare',
    text:'It has claimed you. A ward that stands within the halo of a bright spot fires a quarter slower. Build back from the glare, or build there knowing it.',
    target:()=>{const t=F.towers.find(t=>t.kind==='ward'&&nearSpot(t.x,t.y)); return t?coachBoard(t.x,t.y,SPOT_GLARE):null;}},
  /* conjunctions (#87): the Witness, then each one the first time it shows on the board */
  witness:{when:()=>!!run.witness&&F.phase==='build',title:'A witness',
    text:'Two of them offered that gift together. The one whose Attention lagged paid for it. The other watched, and as the next wave begins it makes itself felt: her water rises a tile, the Sun opens another spot, or one more Gibberer climbs.'},
  phosphor:{when:()=>hasOff('phosphor')&&!!F.glowT&&F.glowT.some(t=>t>0),title:'Phosphor Tide',
    text:'Your blow landed in her water beside a bright spot, and the whole stretch glows violet. For 6 seconds whatever stands in it is seen, veiled or not, and takes a quarter more. Her current runs faster than it did.',
    target:()=>{const e=F.foes.find(e=>!e.dead&&glowAt(e)); return e?coachBoard(e.x,e.y,1):null;}},
  gorgedrag:{when:()=>hasOff('gorgedrag')&&F.phase==='wave'&&F.foes.some(e=>!e.dead&&inWater(e)),title:'Gorger’s Undertow',
    text:'Kill them in her water. Each death there drags what walks within 2 tiles of it a tile back, and a Gibberer in water brings half the dread. But a Gorger that steps into water raises it, and rides her current faster.',
    target:()=>{const e=F.foes.find(e=>!e.dead&&inWater(e)); return e?coachBoard(e.x,e.y,DRAG_R):null;}},
  brinechoir:{when:()=>hasOff('brinechoir')&&F.phase==='wave'&&F.foes.filter(e=>!e.dead&&inWater(e)).length>=2,title:'Brine-Choir',
    text:'A blow on anything in her water rings through that stretch: everything else in it takes a fifth as much. Every tile her water gains on this floor brings you 1 dread, 3 at most.',
    target:()=>{const e=F.foes.find(e=>!e.dead&&inWater(e)); return e?coachBoard(e.x,e.y,1):null;}},
  sundrunk:{when:()=>hasOff('sundrunk')&&F.foes.some(e=>!e.dead&&e.def.patron==='mouths'&&inSpot(e)),title:'Sun-Drunk Chorus',
    text:'It stopped to stare at the Wrong Sun. Each of the Many-Mouthed’s creatures stands still a second in the first bright spot it reaches. Kill it there: one that walks out alive runs faster and brings you 1 dread until the wave breaks.',
    target:()=>{const e=F.foes.find(e=>!e.dead&&e.def.patron==='mouths'&&inSpot(e)); return e?coachBoard(e.x,e.y,.8):null;}},
  husking:{when:()=>hasOff('husking')&&!!F.hlights&&F.hlights.length>0,title:'Violet Husking',
    text:'The body burns violet where it fell, for 6 seconds. Whatever stands in its light is seen, and Gibberers near it slow. Kill something else in that light before it gutters, or it leaves you 1 dread for a while.',
    target:()=>{const h=F.hlights[0]; return h?coachBoard(h.x,h.y,HUSKL_R):null;}},
  mouths:{foe:e=>e.def.patron==='mouths',title:'The Many-Mouthed sends its own',art:artLineup,
    text:'As each wave begins it reads what you built, and sends a few creatures of its own up the stair, in the second half of the wave. They are not like the others: when they die they leave no essence, bones or sigils. You will meet each one as it climbs.'},
  gibberer:{foe:e=>e.type==='gibberer',steps:e=>{const at=foeTarget(e);return [
    {title:'A Gibberer',art:artGibberer,target:at(),text:'The small pale one, covered in mouths. It is sent for your wards. It is weak and dies fast, but while it lives it does two things, and the next card shows them.'},
    {title:'Its chatter',art:artChatter,target:at(GIB_R),text:'The faint pink ring at its feet is its chatter. Any ward inside it waits 25% longer between shots, and is ringed in pink while it does. And every Gibberer alive adds 2 dread (up to 6), which counts toward your madness. Kill it first.'}];}},
  gorger:{foe:e=>e.type==='gorger',steps:e=>{const at=foeTarget(e);return [
    {title:'A Gorger',art:artGorger,target:at(),text:'The big purple one with a gaping mouth and a long tongue. It is not a Gnasher: the Gnasher is red and round. In the dark both are only eyes and teeth. It is sent for your horrors.'},
    {title:'Its tongue',art:artTongue,target:at(GORGE_R),text:'When a horror is within 2 tiles, it lashes its tongue every few seconds: the horror is dazed and does nothing for 2 seconds, and the Gorger heals 8. Horrors hurt it 35% less, so use your wards and your harpoon.'+(patTier('mouths')>=2?' Watched: with no horror in reach it snuffs a candle or silences a fork instead.':'')}];}},
  husk:{foe:e=>e.type==='husk',steps:e=>{const at=foeTarget(e);return [
    {title:'A Choir-Husk',art:artHusk,target:at(),text:'Tall and grey and hollow, with a column of black mouths. It climbs once each wave, and only because the Many-Mouthed has claimed you. And now your bindings may break even at Whispers.'},
    {title:'Its veil',art:artVeil,target:at(HUSK_R),text:'Everything inside the grey ring is veiled like a Shade: your wards cannot see or hit it, even in light. A Candle, a Flare or a bound Watcher shows it. Or kill the Husk, which can always be seen, and the veil lifts. Bosses and Heralds are never veiled.'+(run.wards.includes('effigy')?' A green ring under a creature is something else: an Effigy hex.':'')}];}},
  dread:{when:()=>dread()>0&&F.phase!=='draft',title:'Dread',art:artDread,
    get text(){return 'You carry dread now. It counts with your madness toward Whispers, Slipping and Leaning, so the dark comes for you just the same, and the bar shows it striped. But only madness from horrors you paid for '+(corpseKit()?'makes your Bone Spears and horrors stronger':'opens free horrors')+'. Dread brings only the dark.';},
    target:()=>coachStat('#madV')},
  feed:{when:()=>run.rites.includes('feed')&&F.phase==='wave'&&F.foes.filter(e=>!e.dead&&dst(e.x,e.y,F.lx,F.ly)<=FEED_R).length>=2,title:'Feed the Dark',
    text:'Tap Feed the Dark when they crowd the lamp. It gutters: what is near is dragged back, and your horrors strike twice as fast and into the dark for a moment. The lamp burns smaller while it does, and you carry 4 dread until the wave breaks.',
    target:()=>coachEl('#rites [data-r="feed"]')},
  unpaid:{when:()=>F.phase==='build'&&freeOpen()&&trayItems().some(i=>i.kind==='horror'&&avail(i.type)>0),title:'Unpaid Teeth',
    text:'Your paid horrors have opened a free one: the next horror you field costs nothing, though it still brings its madness. If your paid madness falls, it goes back to your roster.',
    target:()=>{const i=trayItems().find(i=>i.kind==='horror'&&avail(i.type)>0); return i?coachTray(i.type):null;}},
  phantom:{when:()=>F.towers.some(t=>t.ph),title:'Borrowed Flesh',
    text:'A Corpse Candle lit on a body that remembers what it was raises its phantom. It strikes as that horror did, at no madness, until the candle goes out.',
    target:()=>{const t=F.towers.find(t=>t.ph); return t?coachBoard(t.x,t.y,.8):null;}},
  ebb:{when:()=>run.rites.includes('ebb')&&F.phase==='wave'&&F.foes.some(e=>!e.dead&&inWater(e)),title:'The Ebb',
    text:'Tap The Ebb and the water draws back, dragging everything in it two tiles down the path. Wait until it is full.',
    target:()=>coachEl('#rites [data-r="ebb"]')},
  veiled:{foe:e=>e.def.veiled,title:'Something veiled',text:'Shades and Stalkers cannot be seen or hit, even in lamplight, until a Candle, a Flare or a bound Watcher unveils them.'},
  gnasher:{foe:e=>e.type==='gnasher',title:'A Gnasher',text:'Slow and hard to kill. It drains two oil if it reaches the lamp, and it never leaves the main way.'},
  watcher:{foe:e=>e.type==='watcher',title:'A Watcher',text:'It flies, so a Weir cannot stop it. Bound, it unveils what the dark hides.'},
  wretch:{foe:e=>e.type==='wretch',title:'An Ichor Wretch',text:'When it dies it bursts into two Skitterlings. Kill it where your wards can reach the young.'},
  pallbearer:{foe:e=>e.type==='pallbearer',title:'A Pallbearer',text:'Your Harpoons (your kit’s own too) and Whaling Guns never strike what walks inside its pale ring, and a piercing bolt passes through what it guards. They strike the Pallbearer if they can reach it, else something outside the ring, or they wait. Your other wards and your horrors strike as they always do. Or pour everything into it.'},
  veinwalker:{foe:e=>e.type==='veinwalker',title:'A Veinwalker',text:'Below half its life it tears through to another road, as far from the lamp as it was: the one with the least of your light. Two violet rings show it for a second first. Finish it fast, or guard every road.'},
  shrieker:{foe:e=>e.type==='shrieker',title:'A Shrieker',text:'Everything near it moves faster. Kill it first.'},
  /* the first time a bound Shrieker has a Choirmaster or a Herald in its range (#128) */
  shriekbig:{when:()=>!!(F&&F.phase==='wave'&&F.towers.some(t=>t.type==='shrieker'&&!t.dark&&F.foes.some(e=>!e.dead&&(e.def.elite||e.def.herald)&&dst(e.x,e.y,t.x,t.y)<=HORRORS.shrieker.range))),
    title:'Too heavy to scream back',text:'A Choirmaster or a Herald goes back only a third as far when your Shrieker screams, and no scream moves it again for 3 seconds. More Shriekers will not hold it.'},
  behemoth:{foe:e=>e.def.heavy,title:'A Trench Behemoth',text:'It cannot be stunned or pushed back, and nothing slows it by more than 15%. Out-damage it.'},
  elite:{foe:e=>e.type==='elite',title:'The Drowned Choirmaster',text:'Its hymn hastens everything near it, and it drains six oil if it arrives.'},
  sigil:{when:()=>F.souls.some(so=>so.t>0&&!so.big&&!so.cage),title:'A sigil',text:'Tap the violet sigil before it fades and that creature is bound to you. Bound horrors are built like wards, and each one you field adds madness.',
    target:()=>{const so=F.souls.find(s=>s.t>0&&!s.big); return so?coachBoard(so.x,so.y,.75):null;}},
  madness:{when:()=>F.towers.some(t=>t.kind==='horror'),title:'Madness',text:'Every horror you field adds madness. At Whispers the lamp flickers. Deeper, a horror may break loose, and when the dark leans in the lamp shrinks.',target:()=>coachStat('#madV')},
  dark:{when:()=>!flickering()&&F.towers.some(t=>t.dark&&t.kind==='ward'),title:'Cut off',text:'This ward stands outside the lamp’s light, so it does nothing. Light has to connect back to the lamp through lit tiles.',
    target:()=>{const t=F.towers.find(t=>t.dark&&t.kind==='ward'); return t?coachBoard(t.c+.5,t.r+.5,.7):null;}},
  /* the hourglass: on the second floor's second wave, once the first floor's own tips are behind you and never on the heels of a creature's */
  hold:{when:()=>F.phase==='wave'&&run.floor>=1&&F.wave>=2&&!paused,title:'Hold the dark',text:'The hourglass stops everything on the stair, and you can go on building. Wards cost what they cost in a wave: nothing set down while it is held comes back whole. Rites wait, and souls cannot be bound, until you let the dark go.',
    target:()=>coachEl('#holdBtn')},
  /* seeds (#95): last, so any tip about the floor itself goes first; in a break after the second floor's first wave, a quiet moment */
  stair:{when:()=>seedOn()&&run.floor>=1&&F.phase==='build'&&F.wave>=1,title:'The stair has a name',
    text:'Every descent is drawn from a seed: its maps, waves, doors and offers. Pause to read this stair’s name and copy its code. If the lamp goes out, you can descend the same stair again, but it leaves no embers.',
    target:()=>coachEl('#pauseBtn')}
};
Object.keys(KITS).forEach(k=>{if(KITS[k].deed)TIPS['deed_'+k]={when:()=>!!(run.deeds&&run.deeds.includes(k)),title:'A deed is done',
  text:'You have earned '+KITS[k].n+'. Choose it from the title on your next descent.'};});
