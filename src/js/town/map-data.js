/* ---------------- Saltmouth (Expansion 3, the town above the stair) ----------------
   expansion/EXPANSION3_TOWN.md, section 0. A walkable square above the stair, drawn as pixel art (0.4): no anti-aliasing,
   integer scale, a dark ground with little contrast, and light only from small warm sources. It meets the game at three
   seams and nowhere else: the title (Walk Saltmouth, and Start in Saltmouth in Settings), newRun() (which closes it), and the
   Head-frame over the shaft, which opens the same Roster as Descend. Nothing on the stair changes.
   TOWN is what is kept, in ll-town: {v, startInTown, px, py, visits}. Developer mode works on an in-memory copy and never
   writes ll-town (rule 24). TWN is one visit: where you stand, the path, the rain, the canvases. Never saved.
   How it draws: every art pixel is one pixel of a small buffer (TWN.buf); the buffer is scaled to the screen by a whole
   number of device pixels (TWN.k), so every art pixel is the same size and nothing is smoothed. Light is a darkness mask
   with stepped, dithered pools carved out of it, the way the references draw it. */
const TOWN_W=36, TOWN_H=36, TOWN_T=16;
/* the town (map expansion, M1: expansion/MAP_EXPANSION.md). Two shelves on the cliff above the stair: the Rise above (rows 1 to
   12: the cemetery, the Keeper's Lodge in its yard, the black wood, the Cracked Belfry on the cliff's north-east corner), a cliff
   face two tiles high with two stairs up it (rows 13 and 14), and the Square below (rows 15 to 29: the Head-frame, the braziers, the
   Hearth Beacon, the Peddler's barrow, the Toothmonger's stall, the chandler's house; the lane to the west with the Ember Brazier,
   the Galvanic Smithy and the Drowned Oar; the Ossuary Menagerie to the east), then the shore (rows 30 to 32: shingle, the
   tide-pools, the Try-Works) and the sea. Today's square, as it stood up to v19.12.0 on a map of 24 by 24, is the middle of the
   Square, moved by TOWN_V2 (townV2() moves what was built with it, once). The Head-frame and its two braziers stand at the top of
   the Square, under the cliff, and the cobbles round the Hearth reach as far as its carving does (HEARTH_CARVE), so the whole
   design shows at its last level (Criss on #155).
   ^ rock (the cliff face too), ~ the sea, # a building, H the Head-frame over the shaft, o a brazier, T a tree, + a grave, | an
   iron fence, S a patron's shrine, B the Hearth Beacon, x a plot (TOWN_PLOTS): none can be walked. . earth, , cobbles, = the
   Head-frame's deck, where you stand to go down, / a stair up the cliff, : the shore's shingle. The two # tiles west of the
   Head-frame are the Peddler's barrow (TOWN_SOULS.peddler.box). Map expansion, M2: G a plot's gate, shut (solid), and D the dock
   over the sea, ruined (solid). This is the town as drawn; townMapSync() lays what the town in use has done over it: an open
   plot's x tiles become its ground and its gate g (walked through, never built on), each piece of debris not yet cleared is X
   (solid), and a restored dock is d (walked on, never built on) */
const TOWN_MAP=[
  '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
  '^|||||||||||||.......TxxxxTxxxxxxTx^',
  '^|.+S####S+.+|T.......xTxxxxxTxxxxx^',
  '^|.S.####....|........xxxxxxxxxTxxx^',
  '^|........+..|.#####..xxxxxxTxxxxxx^',
  '^|+.........+|.#####..xxxxxxxxxxxTx^',
  '^|...........|.#####..xxTxxxxxxxxxx^',
  '^|+.+......+.|.#####..xxxxxxxx.....^',
  '^||G||..||||||........xxxxxTxx.###.^',
  '^xxxx|..............T.xxxTxxxx.###.^',
  '^xxxx|....T...........xxGxxxxx.###.^',
  '^xxxx|.............................^',
  '^xxxx|.............................^',
  '^^^^^^^^//^^^^^^^^^^^^^^^^//^^^^^^^^',
  '^^^^^^^^//^^^^^^^^^^^^^^^^//^^^^^^^^',
  '^......T.....,,,,,,,,,,.....T......^',
  '^.T.........,,,,HHHH,,,,.........T.^',
  '^...........,,,oHHHHo,,,#####.###..^',
  '^#####......,,,,,==,,,,,#####.###..^',
  '^#####.##...,##,,,,,,,,,#####.###..^',
  '^#####.#####,,,,,,,,,,,,#####......^',
  '^#####.#####,,,,o,,o,,,,...........^',
  '^,,,,,,,,,,,,,,,,,,,,,,,......T....^',
  '^.......T...,,,,,,,,,,,,..T........^',
  '^...........,,,,,BB,,,,,.....xxGxxx^',
  '^...T.....T.,,,,,BB,,,,,..T..xxxxxx^',
  '^...........,,,,,,,,,,,,....Txxxxxx^',
  '^T......T.##.,,,,,,,,,,T.....xxxxxx^',
  '^....T........,,,,,,,,.......xxxxxx^',
  '^............................xxxxxx^',
  '^xxGxxx::::::::::::::###:::::::::::^',
  '^xxxxxx::::::::::::::###:::::::::::^',
  '^xxxxxx::::::::::::::::::::::::::::^',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~DD~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~DD~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~DD~~~~~~~'];
const TOWN_SOLID='^~#HoTS+|BxXGD';
/* the first row of the sea */
const TOWN_SEA_Y=TOWN_MAP.findIndex(r=>r[0]==='~');
/* map expansion, M1: where today's square went (dx, dy: a tile of the 24 by 24 map plus these is the same place on this one), and
   where the old cemetery's yard went (cx, cy), with what lay in each, as old tiles [x, y, w, h]. townV2() moves what was built
   in either; anything else that stood in the old town goes into Storage whole */
const TOWN_V2={dx:6,dy:9,square:[1,6,22,15],cx:-5,cy:0,yard:[8,2,8,3]};
/* the plots (map expansion): named areas of x tiles, shut. rects: the tiles, [x, y, w, h]. M2 (MAP_EXPANSION.md §3): each has a
   gate at its edge (gate, the G tile; front, where you stand to open it, kept clear), opened once with the haul (cost, shape), and
   debris laid by hand, the same in every town: lay is [x, y, rows] over the plot, one letter a tile (a key of TOWN_DEBRIS; a
   two-tile piece is its letter twice, read left to right), '.' open ground, T a tree M1 drew (it stays), G the gate, - not the
   plot's. A piece's index is its place in reading order: ll-town.plots keeps the indices cleared, so a lay is never reordered or
   changed, only added to at the end. ground: what an open plot's tiles become (the strand is shingle). shut and open: the gate's
   card */
const TOWN_PLOTS={
  acre:{n:'The north acre',rects:[[1,9,4,4]],ground:'.',gate:[3,8],front:[3,7],cost:{iron:15},
    shut:'A rusted gate in the cemetery’s south railing, chained through its bars. Beyond it the ground falls away to a strip of thorn, broken stone and the iron of older graves, with room for more of the dead.',
    open:'The chain lies in the grass where it fell. Thorn and broken stone fill the strip below the cemetery, and under them there is room for more of the dead.',
    lay:[1,9,['rb.b','i..r','br.i','rbbr']]},
  wood:{n:'The black wood',rects:[[22,1,13,6],[22,7,8,4]],ground:'.',gate:[24,10],front:[24,11],cost:{timber:20,iron:10,curios:1},
    shut:'Pine poles lashed across a gap in the briars, and a board nailed to them that has lost its word. Behind it the bent pines stand so close the rain hardly reaches the ground.',
    open:'The poles lie to one side. A track runs north into the bent pines, deadfall across it, toward a clearing nobody has stood in for years.',
    lay:[22,1,['bPPbTsDDbsbTb','sTbPPbsTbPPbs','bDDsbPPbsTbDD','sbPPbbT....sb','DDbsPPb....Tb','bsTPPb.....bs','DD.....b','bsPPbTbb','sb.TPPbs','bsGbDDbs']]},
  lofts:{n:'The net-lofts',rects:[[29,24,6,6]],ground:'.',gate:[31,24],front:[31,23],cost:{timber:15,iron:10},
    shut:'A plank gate, roped shut, with torn net hung over it to dry a long time ago. Behind it the net-lofts’ yard is heaped with what the boats brought back and never took out again.',
    open:'The rope is cut. The yard is nets, crates and tar, and a skiff stove in on its side, all of it left where it was dropped.',
    lay:[29,24,['ncGbtn','tb.cKK','nb.nct','KKc..n','cn...b','tbnKKc']]},
  strand:{n:'The drowned strand',rects:[[1,30,6,3]],ground:':',gate:[3,30],front:[3,29],cost:{timber:10,iron:10,tallow:5},
    shut:'A chain slung between two tarred posts, a drowned man’s coat hung on it. Past it the shingle runs west under kelp and wreck-wood to the ribs of a boat older than the town.',
    open:'The chain is down. Kelp, stones and wreck-wood lie along the shingle, and at the water’s edge the ribs of the old boat stand where the sea left them.',
    lay:[1,30,['koGkWW','ok.WWk','kWWRRo']]}};
/* what grows or lies in a plot (map expansion, M2), by its letter in a lay: n its name on the card, w its tiles (1 or 2, east to
   west), txt the card, clear what clearing it costs, gives what it gives back (both shape), fixed: it was there before the town and
   never clears (the strand's ribs). Its look is TOWN_DEBRIS_ROWS[letter] */
const TOWN_DEBRIS={
  b:{n:'Brambles',w:1,txt:'Black briars to the waist, thorned down to the root. They come away with a hook and a torn sleeve.'},
  s:{n:'A pine stump',w:1,clear:{iron:2},txt:'A stump with its roots splayed into the black earth. It takes a mattock and a chain to drag it out.'},
  P:{n:'A fallen pine',w:2,gives:{timber:3},txt:'A pine that came down in some storm, its needles long gone rust. Sawn up, it is timber.'},
  D:{n:'Deadfall',w:2,gives:{timber:1},txt:'A heap of dead limbs and snapped boughs, grey with lichen. Most of it is rot; a little will burn.'},
  r:{n:'Rubble',w:1,clear:{iron:1},txt:'Broken stone from a wall or a tomb nobody remembers. It takes an iron bar to lever it away.'},
  i:{n:'Rusted railings',w:1,gives:{iron:2},txt:'Iron railings from older graves, bent and heaped together. Under the rust there is iron still.'},
  n:{n:'Rotten nets',w:1,txt:'Nets left to dry and never taken in, rotted to a grey mat. They come apart in the hand.'},
  c:{n:'Crates',w:1,gives:{timber:1},txt:'Fish crates gone soft and green. A few boards in them are sound.'},
  t:{n:'Tar barrels',w:1,gives:{tallow:1},txt:'Barrels of pitch and fish oil, their hoops rusted through. What is left in them will render.'},
  K:{n:'A stove-in skiff',w:2,gives:{timber:2},txt:'A skiff on its side with its planks stove in, as if something below had come up through it.'},
  k:{n:'Kelp wrack',w:1,txt:'Black kelp the tide threw up, slick and stinking. It drags away easily enough.'},
  o:{n:'Stones',w:1,clear:{iron:1},txt:'Sea-worn stones heaped on the shingle, too heavy to roll without a bar.'},
  W:{n:'Wreckage',w:2,gives:{timber:2},txt:'Planks and a broken spar from some wreck, tarred and nailed. Some of it is still good wood.'},
  R:{n:'The wreck’s ribs',w:2,fixed:true,txt:'The ribs of a boat older than the town, black as the water that left them. Nobody will move them. They stay.'}};
const PLOT_KEYS=Object.keys(TOWN_PLOTS);
/* each plot's debris from its lay, in reading order (its index is what ll-town.plots keeps), and what each tile belongs to:
   PLOT_TILE a tile's plot, PLOT_DEBRIS_AT a tile's piece [plot, index], GATE_AT a gate's tile; PLOT_TER the terrain an open
   plot's ground is (the Wang sets read it, so a plot's tiles are that ground under whatever stands there) */
const PLOT_TILE=new Map(), PLOT_DEBRIS_AT=new Map(), GATE_AT=new Map(), PLOT_TER=new Uint8Array(TOWN_W*TOWN_H);
for(const k of PLOT_KEYS){const L=TOWN_PLOTS[k], [x0,y0,rows]=L.lay; L.k=k; L.debris=[]; L.act={plot:k};
  for(const [x,y,w,h] of L.rects)for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)PLOT_TILE.set(j*TOWN_W+i,k);
  PLOT_TILE.set(L.gate[1]*TOWN_W+L.gate[0],k); GATE_AT.set(L.gate[1]*TOWN_W+L.gate[0],k);
  rows.forEach((row,j)=>{for(let i=0;i<row.length;i++){const D=TOWN_DEBRIS[row[i]]; if(!D)continue;
    const d={k:row[i],c:x0+i,r:y0+j,w:D.w}, n=L.debris.length; L.debris.push(d);
    for(let a=0;a<D.w;a++)PLOT_DEBRIS_AT.set(d.r*TOWN_W+d.c+a,[k,n]); i+=D.w-1;}});
}
/* the dock (map expansion, M2): a pier from the shore into the sea at columns 27 and 28 (where the PixelLab layout map has it), its
   D tiles on TOWN_MAP, ruined until restored like a workshop, with a boat tied at its end. ll-town.dock is {lv}: 0 a ruin, 1
   restored, and then its planks are walked on. front: the shingle at its foot (kept clear); boat: where the boat lies beside it,
   [x, y, w, h]; stand: the plank you stand on to look at the boat. What the boat is for waits for the true ending */
const TOWN_DOCK={x:27,y:33,w:2,h:3,front:[[27,32],[28,32]],boat:[29,34,2,2],stand:[28,34],cost:{timber:40,iron:20,tallow:10},
  ruin:'A pier runs out from the shingle into the black water, or did. Half its planks are gone and its pilings lean like bad teeth. At its end a boat lies swamped to the gunwales, still tied.',
  built:'The pier stands on its pilings again, tarred and sound, and the lamp at its end burns. The boat rides at its rope, bailed and caulked, its oars shipped.',
  boatTxt:'It rides low on the black water, tied fast, as if it waits for someone. Whoever rows it out will not need the oars where it goes. Not yet.'};
TOWN_DOCK.act='dock';
/* the buildings on the map: the Keeper's Lodge (a ruin for now), a chandler's house with a light in one window, the Drowned
   Oar with a candle someone left, and the crypt in the cemetery. win: tile columns of the front windows, lit: which burn */
const TOWN_HOUSES=[
  {x:15,y:4,w:5,h:4,door:2,win:[0,4],lit:[false,false],ruin:true,art:'lodge'},
  {x:24,y:17,w:5,h:4,door:2,win:[0,4],lit:[true,false],chim:3,art:'chandler'},
  {x:1,y:18,w:5,h:4,door:1,win:[0,3],lit:[false,true],ruin:true,art:'oar'},
  {x:5,y:2,w:4,h:2,crypt:true,art:'crypt'}];
/* the Head-frame over the shaft: its four tiles by two, and where its tower rises over the rows behind it */
const TOWN_FRAME_AT={x:16,y:16,w:4,h:2};

/* Step 6: Workshops and the one town gift, with its price (EXPANSION3_TOWN.md §0.3 & §6.1) */
const TOWN_BUILDING_KEYS=['brazier','quay','smithy','belfry','menagerie'];
const TOWN_GIFTS={
  dip:{k:'dip',n:'The Chandler’s Dip',from:'The Ember Brazier',workshop:'brazier',glyph:'C',
    gain:'Your first Candle Ward on floor 1 is free.',
    price:'The lamp burns 0.5 smaller until floor 2.'},
  ration:{k:'ration',n:'Whaler’s Ration',from:'The Try-Works',workshop:'quay',glyph:'W',
    gain:'+2 oil at each Rest.',
    price:'The merchant asks 10% more this descent.'},
  tune:{k:'tune',n:'Capacitor Tune',from:'The Galvanic Smithy',workshop:'smithy',glyph:'T',
    gain:'+1 rite charge on floor 1.',
    price:'Every rite’s first wait on floor 1 is 25% longer.'},
  echo:{k:'echo',n:'Echoing Iron',from:'The Cracked Belfry',workshop:'belfry',glyph:'E',
    gain:'Floor 1 shows waves 1 and 2 exactly.',
    price:'The early-call bonus is halved on floor 1.'},
  tether:{k:'tether',n:'Familiar’s Tether',from:'The Ossuary Menagerie',workshop:'menagerie',glyph:'F',
    gain:'Start with a bound Watcher.',
    price:'Its madness counts from the first wave, fielded or not.'},
  bone:{k:'bone',n:'The Loaded Bone',from:'The Drowned Oar',soul:'croupier',glyph:'L',
    gain:'Roll: 4 to 6 is +15 essence on floor 1.',
    price:'1 to 3 is −10 essence on floor 1.'},
  /* step 7: the gifts of the rescued souls. soul: who must be home to offer it (in place of a workshop) */
  pawn:{k:'pawn',n:'The Pawned Relic',from:'The Toothmonger',soul:'toothmonger',glyph:'P',
    gain:'One relic you name is never offered on your next descent.',
    price:'The Toothmonger keeps 25 tallow, paid as you pawn it. It stays pawned until you go down.'},
  /* step 8: a black candle at a patron's shrine. shrine: which shrine must be raised to offer it. Its patron is among floor 1's
     offers and its Attention starts at 1, which is the price too: its first tier takes hold from the first floor */
  cmother:{k:'cmother',n:'The Drowned Mother’s Candle',from:'Her shrine',shrine:'mother',glyph:'M',
    gain:'She is among floor 1’s offers, and her Attention starts at 1.',
    price:'Water stands on the path from floor 1, and its current carries creatures through it 30% faster.'},
  csun:{k:'csun',n:'The Wrong Sun’s Candle',from:'Its shrine',shrine:'sun',glyph:'S',
    gain:'The Wrong Sun is among floor 1’s offers, and its Attention starts at 1.',
    price:'Three bright spots burn on the path from floor 1. A Stalker that crosses one runs 40% faster for 3 seconds.'},
  cmouths:{k:'cmouths',n:'The Many-Mouthed’s Candle',from:'Its shrine',shrine:'mouths',glyph:'G',
    gain:'The Many-Mouthed is among floor 1’s offers, and its Attention starts at 1.',
    price:'Its creatures climb with every wave from floor 1, shaped by what you build. Nothing it sends leaves essence, bones or sigils.'}
};
const TOWN_WORKSHOPS={
  brazier:{id:'brazier',n:'The Ember Brazier',keeper:'lamplighter',gift:'dip',
    x:9,y:20,w:3,h:2,door:1,win:[0,2],chim:1,
    costs:[{iron:20,tallow:15},{iron:40,tallow:35,curios:2}],
    ruinTxt:'A cold chandlery kettle and cracked brick at the head of the west lane.',
    builtTxt:'Tallow simmers in the iron pan. Ambrose dips spare wicks for the stair.'},
  quay:{id:'quay',n:'The Try-Works',keeper:'whaler',gift:'ration',
    x:21,y:30,w:3,h:2,door:1,win:[0,2],chim:2,
    costs:[{timber:30,iron:20},{timber:50,iron:35,tallow:15}],
    ruinTxt:'Collapsed try-pots and salt-rotted beams on the shingle above the tide.',
    builtTxt:'Blubber-oil renders slow and clear under the flue, bottled for the landings below.'},
  smithy:{id:'smithy',n:'The Galvanic Smithy',keeper:'galvanist',gift:'tune',
    x:7,y:19,w:2,h:3,door:0,win:[0,1],chim:1,
    costs:[{timber:20,iron:30},{timber:40,iron:55,tallow:20}],
    ruinTxt:'A roofless forge of drowned iron and tangled copper bus-bars.',
    builtTxt:'Leyden jars hum along the bench, wound tight enough to jump a rite’s cooldown once.'},
  belfry:{id:'belfry',n:'The Cracked Belfry',keeper:'bellringer',gift:'echo',
    x:31,y:8,w:3,h:3,door:1,win:[0,2],
    costs:[{timber:25,iron:25},{timber:45,iron:45,curios:2}],
    ruinTxt:'Fallen bell-timbers and split slate on the north-east cliff.',
    builtTxt:'The bronze hangs plumb again; its hum carries back what climbs the first two waves.'},
  menagerie:{id:'menagerie',n:'The Ossuary Menagerie',keeper:'occultist',gift:'tether',
    x:30,y:17,w:3,h:3,door:1,win:[0,2],
    costs:[{timber:30,tallow:15,curios:1},{timber:50,iron:30,tallow:25,curios:2}],
    ruinTxt:'Broken iron ribs and chalkless pens east of the square.',
    builtTxt:'A Watcher perches inside the chalk ring, tethered to follow you down.'}
};
for(const k of TOWN_BUILDING_KEYS){
  const W=TOWN_WORKSHOPS[k]; W.dx=W.x+W.door; W.dy=W.y+W.h; W.act={w:k};
  const hObj={id:W.id,x:W.x,y:W.y,w:W.w,h:W.h,door:W.door,win:W.win.slice(),lit:W.win.map(()=>false),ruin:true,chim:W.chim,art:W.id};
  W.house=hObj; TOWN_HOUSES.push(hObj);
}
/* Step 7: the rescued souls (EXPANSION3_TOWN.md §0.3, §0.5). Freed from a cage on a landing, each comes home and opens a place in
   the square. st: where they stand once home; box: the tiles of their place (a tap there walks you to it); dx, dy: the tile in
   front of it, where you stand to deal with them (st and dx, dy are kept clear, TOWN_KEEP). art: their figure, the same shape
   as TOWN_KITS (16 by 24, a big head, one thing held). him: for the landing's lines */
const TOWN_SOULS={
  croupier:{n:'The Croupier',who:'the Croupier',him:'him',place:'the Drowned Oar',act:'The Drowned Oar',st:[1,22],box:[1,18,5,4],dx:2,dy:22,house:2,
    cage:'An iron cage hangs over the drop on a rusted chain. A man in a dealer’s green eyeshade sits inside, turning a bone over in his fingers. He dealt knucklebones at the Drowned Oar the night the town went under.',
    gives:'He goes up the shaft to Saltmouth and opens the Drowned Oar: knucklebones for town materials, and the Loaded Bone.',
    freed:'The lock takes the essence and falls open. He climbs the chain toward the light without a word, and does not look down. In Saltmouth, the Drowned Oar will be lit.',
    ruin:'Rain comes through the roof onto the dice tables. A candle burns in one window, and no one tends it. Whoever dealt here went down the stair.',
    barks:['Sit. The bones do not care what you hauled up, only what you stake.','I dealt to drowned men for a week before you came. None of them paid.'],
    art:{pal:{H:'#8d8a83',h:'#5d5a55',V:'#2f6b4f',v:'#1d4532',S:'#c49a7c',s:'#90684f',E:'#140e0b',C:'#3a2a38',c:'#241a23',T:'#d8d0bc',W:'#c9bfa8',L:'#782238',K:'#c49a7c',B:'#121014',Q:'#e8dfc8',q:'#9d927a',
    /* art pass A2: colours of the figure drawn whole (TOWN_FIG) */ A:'#e8e5e5',D:'#443f44',F:'#dad9db',I:'#deb7a2',J:'#7d797b',M:'#949198',N:'#a5a2a4',O:'#c5c4c3',P:'#686067',R:'#a22839',U:'#bea298',X:'#9f6a62',Y:'#a47a75',Z:'#67913e',a:'#53a33e',b:'#5b2e36',d:'#2b302b',e:'#5e4346',f:'#897066',i:'#b0b2b6',j:'#8b3139',k:'#d5c5d8',l:'#7e525a',m:'#501b28',n:'#d56754'},em:'',
    head:{d:['................','.....hHHHHh.....','....hHHHHHHh....','....HHHHHHHH....','..vVVVVVVVVVVv..','...vVVVVVVVVv...','....SSSSSSSS....','....SESSSSES....','...hSSSSSSSSh...','...hSSSssSSSh...','....hSSSSSSh....','.....sSSSSs.....'],
      u:['................','.....hHHHHh.....','....hHHHHHHh....','....HHHHHHHH....','..vVVVVVVVVVVv..','...hHHHHHHHHh...','....HHHHHHHH....','....HHHHHHHH....','....hHHHHHHh....','....sHHHHHHs....','.....sSSSSs.....','.....sSSSSs.....'],
      r:['................','......hHHHh.....','.....hHHHHHh....','.....HHHHHHH....','.....VVVVVVVVVv.','.....hVVVVVVv...','.....hSSSSSS....','.....HSSSSES....','.....hSSSSSSS...','.....SSSSsss....','.....hSSSSS.....','......sSSSs.....']},
    /* white shirtsleeves with red garters under a plum waistcoat */
    body:{d:[[3,15,'L'],[12,15,'L'],[3,16,'W'],[12,16,'W']],u:[[3,15,'L'],[12,15,'L']],r:[[8,15,'L'],[8,16,'W']]},
    /* a bone die in his fingers */
    tool:{d:[[13,17,'QQ'],[13,18,'qQ']],u:[[1,17,'QQ'],[1,18,'Qq']],r:[[11,16,'QQ'],[11,17,'Qq']]}}},
  toothmonger:{n:'The Toothmonger',who:'the Toothmonger',him:'her',place:'the stall below the lane',act:'The Toothmonger’s Stall',st:[11,26],box:[10,27,2,1],dx:10,dy:28,
    cage:'Something small and hunched rattles a string of teeth along the bars. She sold them on the wharf, before. She says she still has some, and she remembers who owes her.',
    gives:'She goes up the shaft to Saltmouth and opens her stall: materials traded at fixed rates, and the Pawned Relic.',
    freed:'She is up the chain before the lock hits the step. Her laugh comes down the shaft a long time after she is gone. Her stall in Saltmouth will open again.',
    ruin:'An empty stall below the lane: a counter of salt-grey boards and a post with nothing hanging from it. Whoever kept it went down the stair.',
    barks:['Every tooth has a story. Most of them end on that stair.','I take what you bring and give back less. That is how a stall stays open.'],
    art:{pal:{H:'#4a4038',h:'#2e2620',S:'#b8a07a',s:'#86704f',E:'#140e0b',W:'#e8dfc8',C:'#5a3f28',c:'#3a2818',T:'#7a5a3a',L:'#2a1f18',K:'#b8a07a',B:'#121014',P:'#4f5257',I:'#9aa3ab',
    /* art pass A2: colours of the figure drawn whole (TOWN_FIG) */ A:'#ca928e',D:'#90585b',F:'#bd7973',J:'#452d2b',M:'#ab6d6f',N:'#8a6a6c',O:'#6f3e3c',Q:'#af8b89',R:'#dca49b',U:'#918387',V:'#e3e1e5',X:'#b25863',Y:'#752e2e',Z:'#c9c5b6',a:'#501825',b:'#c6d3d2',d:'#fdede8',e:'#8f2c3e',f:'#bbb3b8',i:'#48223d',j:'#a60c29',k:'#a31e36'},em:'',
    head:{d:['................','................','......SSSS......','.....SSSSSS.....','....SSSSSSSS....','....HSSSSSSH....','...HHSSSSSSHH...','....SESSSSES....','....SSSSSSSS....','....SSsWWsSS....','....hSSSSSSh....','.....sSSSSs.....'],
      u:['................','................','......SSSS......','.....SSSSSS.....','....SSSSSSSS....','....HSSSSSSH....','...HHHHHHHHHH...','....HHHHHHHH....','....hHHHHHHh....','....sSSSSSSs....','.....sSSSSs.....','.....sSSSSs.....'],
      r:['................','................','.......SSSS.....','......SSSSSS....','.....SSSSSSSS...','.....HSSSSSSS...','....HHHSSSSES...','....HHHSSSSSSS..','.....hSSSSWss...','.....SSSSSS.....','.....hSSSSS.....','......sSSSs.....']},
    /* a string of teeth round her neck */
    body:{d:[[5,13,'W'],[7,14,'W'],[9,14,'W'],[11,13,'W']],u:[],r:[[8,13,'W'],[9,14,'W']]},
    /* tooth-pulling pliers, jaws up */
    tool:{d:[[1,9,'I.I'],[1,10,'I.I'],[2,11,'P'],[2,12,'P'],[2,13,'P'],[1,14,'P.P'],[1,17,'P.P']],u:[[12,9,'I.I'],[12,10,'I.I'],[13,11,'P'],[13,12,'P'],[13,13,'P'],[12,14,'P.P'],[12,17,'P.P']],
      r:[[11,9,'I.I'],[11,10,'I.I'],[12,11,'P'],[12,12,'P'],[12,13,'P'],[11,14,'P.P'],[11,17,'P.P']]}}},
  /* Expansion 4, step 6: the Peddler, who sold what washed up. Home, he keeps a barrow west of the Head-frame and sells
     blueprints and rare dyes (PEDDLER_WARES), a new three after each descent. He is drawn whole (TOWN_FIG.peddler, Criss's pick of
     four on #148); the hand rows here are the fallback and the comparison sheet's, as for everyone else */
  peddler:{n:'The Peddler',who:'the Peddler',him:'him',place:'the barrow by the Head-frame',act:'The Peddler’s Barrow',st:[15,19],box:[13,19,2,1],dx:15,dy:20,
    cage:'A cage swings over the drop, heavier than the others. Inside, a gaunt man sits on a pack of driftwood and bottles, sorting shells by touch. He sold what the tide brought in, from a barrow by the Head-frame. He asks what you have to trade.',
    gives:'He goes up the shaft to Saltmouth and opens his barrow by the Head-frame: blueprints for the Lodge, for curios, and rare dyes, for tallow. His wares change after every descent.',
    freed:'The lock gives. He shoulders his pack and climbs, and the bottles on it knock together all the way up. By the Head-frame, his barrow will be open.',
    ruin:'A barrow of driftwood planks beside the Head-frame, its awning torn to strings. A glass float lies in the mud under it, unbroken. Whoever kept it went down the stair.',
    barks:['The tide brings it in. I only put a price on it.','This washed up the night the town went under. So did I.','Nothing here is new. All of it has been somewhere you have not.'],
    /* his colours are those of his figure drawn whole (TOWN_FIG, candidate A on #148), taken from its standing frames; the hand
       rows' letters keep their parts (H hat, S skin, C coat, P pack, F the float) */
    art:{pal:{H:'#5a5760',h:'#3f3c43',S:'#e0b79f',s:'#b97c65',E:'#1f191a',C:'#4c4a54',c:'#312e34',T:'#706f73',L:'#5c3927',K:'#d6997d',B:'#462618',P:'#825a42',p:'#5d2518',F:'#25a72f',f:'#40aa4f',
    /* art pass A2's way: the rest of the figure's colours */ G:'#116721',A:'#724b31',D:'#9b7e75',I:'#6c534c',J:'#cfbcb6',M:'#9ba6b6',N:'#8c6562',O:'#efd7c1',Q:'#900c23',R:'#b45e46',U:'#3c0a0e',V:'#1d283b',W:'#3d7833',X:'#9e0213',Y:'#365e81',Z:'#34523d'},em:'',
    head:{d:['................','.....hHHHHh.....','....hHHHHHHh....','....HHHHHHHH....','.hHHHHHHHHHHHHh.','..hhhhhhhhhhhh..','....SSSSSSSS....','....SESSSSES....','...sSSSSSSSSs...','....SSSssSSS....','....sSSSSSSs....','.....sSSSSs.....'],
      u:['................','.....hHHHHh.....','....hHHHHHHh....','....HHHHHHHH....','.hHHHHHHHHHHHHh.','..hhhhhhhhhhhh..','....hhhhhhhh....','....hhhhhhhh....','....shhhhhhs....','....sSSSSSSs....','.....sSSSSs.....','.....sSSSSs.....'],
      r:['................','......hHHHh.....','.....hHHHHHh....','.....HHHHHHH....','..hHHHHHHHHHHHh.','...hhhhhhhhhhh..','.....hSSSSSS....','.....hSSSSES....','.....hSSSSSSS...','.....SSSSsss....','.....hSSSSS.....','......sSSSs.....']},
    /* the straps of the pack on his back, and the pack seen from behind and beside */
    body:{d:[[5,12,'L'],[10,12,'L'],[5,13,'L'],[10,13,'L']],u:[[4,12,'PPPPPPPP'],[4,13,'PpPPPPpP'],[4,14,'PPPPPPPP'],[4,15,'pppppppp'],[4,16,'PpPPPPpP']],
      r:[[3,12,'PP'],[3,13,'Pp'],[3,14,'PP'],[3,15,'pp'],[3,16,'PP']]},
    /* a green glass float in his hand */
    tool:{d:[[13,16,'FF'],[12,17,'FfF'],[13,18,'FF']],u:[[1,16,'FF'],[1,17,'FfF'],[1,18,'FF']],r:[[11,16,'FF'],[11,17,'FfF'],[11,18,'FF']]}}}};
for(const k in TOWN_SOULS)TOWN_SOULS[k].near={s:k};
/* what the Croupier plays for (each material), and what the Toothmonger keeps for the Pawned Relic. Shape only, for playtest */
const BONES_WAGER=10, PAWN_PRICE=25;
const TOWN_PAWNED='The Toothmonger holds your one town gift until you go down.';
/* the Toothmonger's fixed rates: always less back than you give, so no round of trades ever comes out ahead. Shape only */
const TOWN_TRADES=[{give:{timber:10},get:{iron:5}},{give:{iron:10},get:{tallow:5}},{give:{tallow:10},get:{timber:5}},
  {give:{curios:1},get:{tallow:20}},{give:{tallow:40},get:{curios:1}}];
/* Step 8: the patrons' shrines in the cemetery, and the tide-pools on the south overlook (EXPANSION3_TOWN.md §0.3, §0.5).
   A shrine is one tile of the map ('S'); dx, dy: the tile in front of it, where you stand to deal with it (kept clear, TOWN_KEEP).
   Raised, it offers its patron's black candle as a town gift (TOWN_GIFTS, shrine:). Costs are shape only, for playtest.
   ll-town.shrines is {mother, sun, mouths}: true once raised */
const SHRINE_COST={iron:25,tallow:25,curios:2};
const TOWN_SHRINES={
  mother:{n:'The Drowned Mother’s Shrine',short:'Her shrine',p:'mother',x:4,y:2,dx:4,dy:3,gift:'cmother',
    ruin:'A basin of black stone in the corner of the cemetery, cracked across, with brine standing in it. Someone laid its first stones before the water rose, and the water came all the same.',
    built:'The basin is whole, and the water in it does not move when the rain falls. A black candle stands at its lip. She will notice a flame.'},
  mouths:{n:'The Many-Mouthed’s Shrine',short:'Its shrine',p:'mouths',x:3,y:3,dx:3,dy:4,gift:'cmouths',
    ruin:'A low wall of stones set with small hollows, each worn smooth, the way a tongue would wear them. Every hollow faces the shaft.',
    built:'The hollows are clean, and something is still wet at the back of them. A black candle stands among them. The wall says your name, softly, in your own voice, and then does not.'},
  sun:{n:'The Wrong Sun’s Shrine',short:'Its shrine',p:'sun',x:9,y:2,dx:9,dy:3,gift:'csun',
    ruin:'A pillar of grey stone with a ring of rust where something bright was bolted. Moss grows on its north face and never on its south.',
    built:'A disc of beaten brass is bolted to the pillar again, facing the shaft. It throws no light of its own. A black candle stands on the ledge below it, and the disc seems to watch the wick.'}};
const SHRINE_AT={};
for(const k in TOWN_SHRINES){const S=TOWN_SHRINES[k]; S.cost=SHRINE_COST; S.act={sh:k}; SHRINE_AT[S.y*TOWN_W+S.x]=k; SHRINE_AT[S.dy*TOWN_W+S.dx]=k;}
/* the tide-pools: three spots on the bottom of the square. Each holds a small stack of one material, or rarely a bottle, and is
   filled again when a descent's haul comes up (haulCredit). They roll with Math.random: they are not on the stair. ll-town.pools
   is three entries, each null (empty), {k, n} or {bottle:true}; null for the whole field means never filled yet (townOpen). Shape only */
const TOWN_POOLS=[[12,31],[17,32],[31,31]];
const POOL_AT={}, POOL_ACT=TOWN_POOLS.map(([x,y],i)=>{POOL_AT[y*TOWN_W+x]=i; return {pool:i};});
const POOL_MATS=['timber','timber','timber','iron','iron','iron','tallow','tallow','tallow','curios'];
const TOWN_BOTTLES=[
  'The slip inside is a tide table. Every line for the night the lamps went out is blank.',
  'The note says the stair is longer going down than it was coming up. It is signed with a tally of eleven marks.',
  'The paper has been written over until it is black. In one corner, still plain: she answers when you stop listening.',
  'A child’s hand: the man who rowed the supply boat is sitting in the cistern, waiting for the water to go down.',
  'Wax seals the neck. Inside is a single tooth, and a line: do not pay the toll in anything you wish to keep.',
  'A page from a ship’s log. The last entry says the sun came up, and it was the wrong sun, and they closed their eyes.',
  'A note, smeared by brine: the mouths will say your name in your own voice. Do not answer. Do not stop listening.',
  'The bottle is empty. When you hold it to your ear, it tells you how many floors are left.'];
function shrinesFix(s){s=s&&typeof s==='object'?s:{}; const o={}; for(const k in TOWN_SHRINES)o[k]=s[k]===true; return o;}
function townShrineBuilt(k,T){T=T||townData(); return !!shrinesFix(T.shrines)[k];}
/* Expansion 4, step 8: the Hearth Beacon (EXPANSION4_RUNBOOK.md §5), the seed of the true ending. A fixed place in the middle of the
   south square, two tiles by two ('B' on the map), fed tallow and curios a level at a time up to HEARTH_MAX. Each level thins the
   rain in a widening circle round it (HEARTH_RAIN, a radius in art pixels: inside it only HEARTH_KEEP of the drops fall, all of
   them faint), lifts the dark a little there (HEARTH_LIFT), burns brighter (HEARTH_LIGHT), and shows more of the drowned carving
   in the stone under the square (HEARTH_SHOW, a radius). It changes nothing on the stair, and nothing but the town. ll-town.hearth
   is {lv}. It stands at the mouth of the south lane, just south of where you climb out of the shaft (TOWN_SPAWN). front: the
   tiles before it, kept clear (TOWN_KEEP); sx, sy where you stand to feed it; cx, cy the middle of its circles, by its fire; kx, ky
   the middle of the carving, in the open square (art pixels). Every number is shape only, for playtest */
const HEARTH={x:17,y:24,w:2,h:2,front:[[17,26],[18,26]],sx:18,sy:26.5,cx:288,cy:392,kx:288,ky:376};
const HEARTH_MAX=5;
const HEARTH_COST=[{tallow:15,curios:1},{tallow:30,curios:2},{tallow:45,curios:3},{tallow:65,curios:4},{tallow:90,curios:5}];
const HEARTH_RAIN=[0,56,88,120,152,192], HEARTH_KEEP=[1,.6,.45,.34,.25,.16], HEARTH_LIFT=[0,.08,.12,.16,.2,.25];
const HEARTH_SHOW=[0,28,42,56,68,80], HEARTH_LIGHT=[0,40,48,56,64,72];
/* the carving's letters glow (map expansion, M1: Criss on #155): the ring of letters (radii in the carving's pixels, from its
   middle) blue, the writing round its rim violet; the halo's reach; how bright it burns at each level, and how far it swells and
   fades over its slow breath (a period in seconds; still with Lite or Reduce Motion). Shape only, for playtest */
const HEARTH_GLYPH={ring:[54,63],rim:[63.5,73],blue:'h',violet:'w',halo:3,lv:[0,.35,.45,.55,.65,.8],swing:.25,breath:4.5};
const HEARTH_TEXT={
  cold:'A broad iron basket on a plinth of three steps, cold, its coals black with old rain. Someone built it to be seen from the sea. Nobody has lit it since the water came.',
  lv:['The coals take. Round the plinth the rain falls thinner, and where the cobbles dry you can see they were laid over something older: a groove cut deep in the stone, curving away under them.',
    'The fire stands knee-high. The rain gives way a few paces further, and the groove is one of many, coiling, like the arms of something drawn lying down.',
    'The flame is taller than you. The arms run out under the square to where you climb from the shaft, and the cobbles over them have begun to lift, as if the stone underneath were warm.',
    'The heat reaches the Head-frame. Between the braziers an eye is cut into the stone, open, as wide as a cartwheel. The rain does not fall on it.',
    'The Hearth burns as high as it will. The whole carving lies bare: a thing with many arms, asleep, in a ring of letters nobody here can read. Over the square the rain thins to a drizzle, and through it, for the first time, something shows where the stars should be.']};
/* read every frame (townDressSig), so it makes nothing */
function hearthLv(T){const h=(T||townData()).hearth; return h&&typeof h==='object'?Math.max(0,Math.min(HEARTH_MAX,h.lv|0)):0;}
function hearthFix(h){return {lv:hearthLv({hearth:h})};}
/* its tiles, the tiles before it, and the row behind it, where its basket rises: a tap on any of them goes to the Hearth */
function hearthAt(tx,ty){return (tx>=HEARTH.x&&tx<HEARTH.x+HEARTH.w&&ty>=HEARTH.y-1&&ty<HEARTH.y+HEARTH.h)||HEARTH.front.some(([x,y])=>x===tx&&y===ty);}
function poolsFix(p){
  const o=[];
  for(let i=0;i<TOWN_POOLS.length;i++){const q=Array.isArray(p)?p[i]:null;
    o.push(q&&q.bottle?{bottle:true}:q&&HAUL_KEYS.includes(q.k)&&(q.n|0)>0?{k:q.k,n:Math.min(6,q.n|0)}:null);}
  return o;
}
function poolRoll(){
  if(Math.random()<.12)return {bottle:true};
  const k=POOL_MATS[(Math.random()*POOL_MATS.length)|0];
  return {k,n:k==='curios'?1:3+((Math.random()*4)|0)};
}
/* every empty pool fills; one still holding its stack keeps it, so skipping a descent never stacks them up */
function poolsRefill(T){const p=poolsFix(T.pools); for(let i=0;i<p.length;i++)if(!p[i])p[i]=poolRoll(); T.pools=p;}
/* a bottle's line: one you have not read first, then any */
function poolBottle(T){
  const read=Array.isArray(T.lore)?T.lore:[], un=TOWN_BOTTLES.map((_,i)=>i).filter(i=>!read.includes(i));
  const i=un.length?un[(Math.random()*un.length)|0]:(Math.random()*TOWN_BOTTLES.length)|0;
  if(!read.includes(i))T.lore=read.concat([i]);
  return TOWN_BOTTLES[i];
}
