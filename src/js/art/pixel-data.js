/* ---- glue between the art and the game ---- */
let glowCv=null, fogCv=null;
let gfxLite=!!store.get('ll-gfx-lite',false);
function shadeCol(hex,f){
  const n=parseInt(hex.slice(1),16); let r=n>>16, gg=(n>>8)&255, b=n&255;
  r=Math.round(r*(1+f)); gg=Math.round(gg*(1+f)); b=Math.round(b*(1+f));
  return 'rgb('+clamp(r,0,255)+','+clamp(gg,0,255)+','+clamp(b,0,255)+')';
}
function brSum(t){let s=0; for(const k in (t.br||{}))s+=t.br[k]; return s;}
function hasCap(t){for(const k in (t.br||{}))if(t.br[k]>=3)return true; return false;}
/* the pilot's art: PixelLab pieces, PNG files in src/art/ (tiles 32 px, props, creature sheets of 64 px frames) */
const PIX_SRC={"tiles":{"cistern":"@png(art/tiles/cistern.png)","ossuary":"@png(art/tiles/ossuary.png)","nave":"@png(art/tiles/nave.png)","throat":"@png(art/tiles/throat.png)","heart":"@png(art/tiles/heart.png)"},"props":{"cistern":"@png(art/props/cistern.png)","ossuary":"@png(art/props/ossuary.png)","nave":"@png(art/props/nave.png)","throat":"@png(art/props/throat.png)","heart":"@png(art/props/heart.png)"},"foes":{"crawler":"@png(art/foes/crawler.png)","skitter":"@png(art/foes/skitter.png)","gnasher":"@png(art/foes/gnasher.png)","pallbearer":"@png(art/foes/pallbearer.png)","veinwalker":"@png(art/foes/veinwalker.png)","watcher":"@png(art/foes/watcher.png)","shade":"@png(art/foes/shade.png)","wretch":"@png(art/foes/wretch.png)","shrieker":"@png(art/foes/shrieker.png)","elite":"@png(art/foes/elite.png)","stalker":"@png(art/foes/stalker.png)","behemoth":"@png(art/foes/behemoth.png)","gibberer":"@png(art/foes/gibberer.png)","gorger":"@png(art/foes/gorger.png)","husk":"@png(art/foes/husk.png)","keeper":"@png(art/foes/keeper.png)","boss":"@png(art/foes/boss.png)","boss2":"@png(art/foes/boss2.png)","lastkeeper":"@png(art/foes/lastkeeper.png)","tithetaker":"@png(art/foes/tithetaker.png)","bellfather":"@png(art/foes/bellfather.png)"},"fx":{"primB":"@png(art/fx/primB.png)","primF":"@png(art/fx/primF.png)","riftRed_cistern":"@png(art/fx/riftRed_cistern.png)","riftRed_ossuary":"@png(art/fx/riftRed_ossuary.png)","riftRed_nave":"@png(art/fx/riftRed_nave.png)","riftRed_throat":"@png(art/fx/riftRed_throat.png)","riftRed_heart":"@png(art/fx/riftRed_heart.png)"},"rifts":{"cistern":"@png(art/rifts/cistern.png)","ossuary":"@png(art/rifts/ossuary.png)","nave":"@png(art/rifts/nave.png)","throat":"@png(art/rifts/throat.png)","heart":"@png(art/rifts/heart.png)"}};
/* the five kit lamps (pixel stair step 1): PixelLab sheets of 48 px frames, read by LAMP_PX */
PIX_SRC.lamps={"lamplighter":"@png(art/lamps/lamplighter.png)","whaler":"@png(art/lamps/whaler.png)","occultist":"@png(art/lamps/occultist.png)","galvanist":"@png(art/lamps/galvanist.png)","bellringer":"@png(art/lamps/bellringer.png)"};
/* ---------------- the pixel board (the default since v21.0.0; begun as a pilot, the Cistern; Criss, 10 Nov 2026) ----------------
   Saltmouth is pixel art and the stair was painted (Criss's call on #116). He reopened it: the stair followed the town, a floor at a
   time, and since v21.0.0 (pixel stair step 13) pixel is what everyone sees. Settings, Board art still offers Painted (Criss, 2 Dec 2026:
   keep it), for whoever chose it or wants it. All five floors, every creature, ward and effect, the six descents, the Knucklebones
   table, the map's lamp and the icons are pixel. How it began, and what is pixel on the first floor: the Cistern's floor (PixelLab Wang tiles laid on a grid half a tile off the board's, as the town's ground is;
   since step 6c a flooded hall of columns with the path a causeway of hex slate through it, a stone pier under each thing built, props
   on the causeway, a rune-cut dais and a broken rift, PIX_FLOOR), and five creatures as animated
   sheets (Crawler, Skitterling, Gnasher, Watcher, Shade). The lamp is pixel too, a sheet a kit (pixLamp, step 1 of expansion/PIXEL_RUNBOOK.md), and so are the base wards (pixWard,
   step 2), every kit's own wards and marks (steps 3 and 4), what patrons and effects lay on it (step 5), and every creature but the
   Heralds, with the horrors' bindings (steps 6 and 6b; the Primordial since step 10). The dark and the
   light over it all stay gradients. The other floors followed (steps 7 to 10), the Heralds, rifts and forks in step 11.
   Nothing here changes play: paths, tiles, radii and timing are the game's own. The layouts are data (FLOORS), and the tiles are laid
   from the path, so every map of a floor, and any map added later, is drawn without new art.
   pixOn() is the question the floor, the wards and the marks ask; creatures ask pixFoes() (Pixel chosen, its art loaded, any floor).
   They come in through artOf(): the sprite cache, the dark silhouettes with their eyes, the rim light and the echo outlines are all
   made from whatever artOf() hands back. */
let boardArt=store.get('ll-board','pixel')==='painted'?'painted':'pixel';
const PIX={ready:false,n:0,tiles:{},props:{},TS:32,piers:new Set(),pierSig:0,inv:false,track:false,laid:0,edged:0,glows:[],fx:{},rifts:{},anims:[],animR:null,voids:[],vfx:null,big:null,bigK:0,bigOf:null};
/* the Wang sheet: a tile for each way its four corners can be stone (1) or water (0), keyed NW 8, NE 4, SW 2, SE 1 */
const PIX_AT={cistern:[[128,64],[192,64],[128,128],[64,128],[128,0],[192,128],[0,64],[192,192],[64,64],[128,192],[64,0],[0,128],[192,0],[0,0],[64,192],[0,192]],ossuary:[[128,64],[192,64],[128,128],[64,128],[128,0],[192,128],[0,64],[192,192],[64,64],[128,192],[64,0],[0,128],[192,0],[0,0],[64,192],[0,192]],nave:[[0,0],[64,0],[128,0],[192,0],[0,64],[64,64],[128,64],[192,64],[0,128],[64,128],[128,128],[192,128],[0,192],[64,192],[128,192],[192,192]],throat:[[0,0],[64,0],[128,0],[192,0],[0,64],[64,64],[128,64],[192,64],[0,128],[64,128],[128,128],[192,128],[0,192],[64,192],[128,192],[192,192]],
heart:[[0,0],[64,0],[128,0],[192,0],[0,64],[64,64],[128,64],[192,64],[0,128],[64,128],[128,128],[192,128],[0,192],[64,192],[128,192],[192,192]]};
/* how each pixel floor is laid (pixel stair step 6c, Criss, 18 Nov 2026: the Cistern in detail, "go with B"): ts, its tiles' size (64 px:
   an art pixel about a screen pixel on a folded Fold, as the creatures are); inv, turned inside out, so the path is the raised stone,
   a causeway through a flooded hall, and every other square is water, but for a stone pier under each thing you build (PIX.piers);
   at, the rects of its props in PIX_SRC.props[deco] (an atlas); props, laid on squares of the path by the floor's own numbers (p, the
   share of squares; rot, turned by quarter turns), never on a rift or beside the dais; cols, a column on every step-th corner of the
   grid that touches no square of the path (the Ossuary's are pyramids of skulls, every third, with no reflection: refl 0) (the lattice's offset is the one that stands the most), ay the art pixel row its plinth
   stands on the corner by, its shadow cast away from the lamp and its reflection in the water below it; with something built on a
   square its shaft rises through, only its broken base stands, stump art pixels of it (Criss, 19 Nov 2026: a column beside a ward
   "seems to overlap anything that's placed next to it").
   Since step 7 (the Ossuary): at.slab, a floor of slabs, one a square under the sheet with its joints on the square's edges, a variant
   by the square's own number (the Ossuary's set drew its slabs ten pixels off the board's squares, so its floor is cut away to its walls
   and laid again a slab at a time); tint, the slabs' darker and lighter patches ([r,g,b,strength] each); dry, no lamplight glinting on
   the path; edges, a strip laid along each side of a floor square that meets the path (the Ossuary's skulls and crossed bones, as over
   Sedlec's door; Criss, 26 Nov 2026: "number 2's design with the borders of 1"); and a prop may lie on the path (path) or share one draw
   with others (pick: [salt,n,i], the square's number in n ways is i), as the painted floor's props do (decoProp: one square in six).
   Since step 8 (the Drowned Nave, Criss's direction D from his photos of Gothic naves): cols.hug, piers only on corners a square back
   from the path (every third, as they stand taller than two squares), so they line it as a nave's arcade lines its aisle; and a prop on the floor gives way to anything built on
   its square (a pew under a ward), laid back when it is gone, on any floor that follows what is built (PIX.track).
   Since step 9 (the Throat, Criss's direction 1, the Gullet, with the Ribcage's ribs turned to fangs): a prop may glow (glow, the atlas's
   glow sprites for it, laid into the glow layer by pixGlow and pulsed over the dark: the veins), and a flat one does not give way to what
   is built; edges.flip mirrors a strip for the path below or right of a square, so the teeth along the gullet's lips always face it.
   Since step 10 (the Abyssal Heart, Criss's direction 2, the Abyss): a prop may move (anim, its frames: the eyes, laid shut and opened
   by pixAnim), an inset may be negative (the glass broken off out over the void), the dais may glow (daisG), and void lays stars and
   motes over the path's squares (pixAnim, through the dark) */
const PIX_FLOOR={cistern:{ts:64,riftW:1.75,inv:true,
  at:{col:[[0,0,48,128],[48,0,48,128],[96,0,48,128],[144,0,48,128]],grate:[[192,128,64,64],[0,224,64,64],[64,224,64,64],[128,224,64,64]],
    bones:[[192,224,48,48],[0,288,48,48],[48,288,48,48],[96,288,48,48],[144,288,48,48]],chain:[[192,288,48,48],[0,336,48,48],[48,336,48,48],[96,336,48,48],[144,336,48,48],[192,336,48,48]],
    cand:[[0,384,48,48],[48,384,48,48],[96,384,48,48],[144,384,48,48],[192,384,48,48],[0,432,48,48],[48,432,48,48]],dais:[[0,128,96,96]],rift:[[96,128,96,96]]},
  props:[{k:'grate',p:.08,salt:80},{k:'bones',p:.06,salt:86,rot:1,jit:.25},{k:'chain',p:.04,salt:87,rot:1,jit:.2},{k:'cand',p:.045,salt:88,jit:.25}],
  cols:{step:2,clear:1.6,ay:114,stump:40,refl:.22,shA:.38,shW:.3,shLen:7}},
  ossuary:{ts:64,riftW:1.75,dry:true,tint:[[0,0,0,.3],[210,190,150,.05]],
    at:{slab:[[416,0,64,64],[0,128,64,64],[64,128,64,64],[128,128,64,64],[192,128,64,64],[256,128,64,64],[320,128,64,64],[384,128,64,64]],
      col:[[0,0,48,128],[48,0,48,128],[96,0,48,128],[144,0,48,128]],
      friezeH:[[64,192,64,14]],friezeV:[[448,128,14,64]],dais:[[192,0,128,128]],rift:[[320,0,96,96]],chips:[[462,128,32,32],[0,192,32,32],[32,192,32,32]]},
    edges:{h:'friezeH',v:'friezeV',inset:[3,2,9,3]},
    cols:{step:3,gap:2.2,clear:1.6,ay:115,stump:40,refl:0,shA:.4,shW:.28,shLen:5},
    props:[{k:'chips',p:.16,salt:90,path:1,rot:1,jit:.3}]},
  nave:{ts:64,riftW:1.75,tint:[[0,0,0,.2],[120,150,170,.04]],
    at:{slab:[[368,0,64,64],[432,0,64,64],[0,160,64,64],[64,160,64,64],[128,160,64,64],[192,160,64,64],[256,160,64,64],[320,160,64,64]],col:[[0,0,48,160],[48,0,48,160],[96,0,48,160]],pew:[[144,272,64,40],[208,272,64,40],[272,272,64,40],[336,272,64,40],[400,272,64,40],[0,320,64,40]],dais:[[144,0,128,128]],rift:[[272,0,96,96]],shard:[[384,160,48,48],[432,160,48,48],[0,224,48,48],[48,224,48,48],[96,224,48,48],[144,224,48,48],[192,224,48,48]],fallen:[[240,224,48,48],[288,224,48,48],[336,224,48,48],[384,224,48,48],[432,224,48,48],[0,272,48,48]],book:[[64,320,32,32],[96,320,32,32]],weed:[[48,272,48,48],[96,272,48,48]]},
    cols:{step:3,hug:1,clear:1.6,ay:144,stump:46,refl:0,shA:.4,shW:.26,shLen:5},
    props:[{k:'pew',p:.55,salt:90},{k:'fallen',p:.05,salt:96,rot:1,jit:.1},{k:'shard',p:.16,salt:91,rot:1,jit:.25},{k:'book',p:.04,salt:93,path:1,rot:1,jit:.3},{k:'weed',p:.05,salt:94,path:1,jit:.3}]},
  throat:{ts:64,riftW:1.92,tint:[[0,0,0,.2],[200,150,140,.04]],
    at:{slab:[[0,128,64,64],[64,128,64,64],[128,128,64,64],[192,128,64,64],[256,128,64,64],[320,128,64,64],[384,128,64,64],[448,128,64,64]],col:[[0,0,48,128],[48,0,48,128],[96,0,48,128],[144,0,48,128],[192,0,48,128],[240,0,48,128]],dais:[[288,0,128,128]],rift:[[416,0,96,96]],vein:[[0,192,64,64],[64,192,64,64],[128,192,64,64],[192,192,64,64]],veinG:[[256,192,64,64],[320,192,64,64],[384,192,64,64],[448,192,64,64]],clus:[[16,256,48,48],[64,256,48,48],[112,256,48,48],[160,256,48,48]],polyp:[[208,256,48,48],[256,256,48,48],[304,256,48,48],[352,256,48,48]],teethH:[[32,320,64,16]],teethV:[[0,256,16,64]],mucus:[[400,256,32,32],[432,256,32,32]],loose:[[464,256,32,32],[0,320,32,32]]},
    edges:{h:'teethH',v:'teethV',inset:[2,2,2,2],flip:1},
    cols:{step:3,hug:1,clear:1.6,ay:116,stump:40,refl:0,shA:.4,shW:.26,shLen:5},
    props:[{k:'vein',p:.14,salt:90,rot:1,jit:.1,flat:1,glow:'veinG'},{k:'clus',p:.05,salt:91,jit:.2},{k:'polyp',p:.03,salt:92,jit:.25},{k:'mucus',p:.12,salt:93,path:1,rot:1,jit:.3},{k:'loose',p:.04,salt:94,path:1,rot:1,jit:.3}]},
  heart:{ts:64,riftW:2.0,dry:true,tint:[[0,0,0,.18],[150,110,220,.04]],
    at:{slab:[[352,0,64,64],[416,0,64,64],[0,192,64,64],[64,192,64,64],[128,192,64,64],[192,192,64,64],[256,192,64,64],[320,192,64,64]],brkH:[[412,576,64,12]],brkV:[[384,192,12,64]],eye:[[396,192,64,64]],eyeA:[[0,256,64,64],[64,256,64,64],[128,256,64,64],[192,256,64,64],[256,256,64,64],[320,256,64,64],[384,256,64,64],[448,256,64,64],[0,320,64,64],[64,320,64,64],[128,320,64,64],[192,320,64,64],[256,320,64,64],[320,320,64,64],[384,320,64,64],[448,320,64,64]],eyeC:[[0,384,64,64],[64,384,64,64],[128,384,64,64]],fis:[[192,384,64,64],[256,384,64,64],[320,384,64,64],[384,384,64,64],[448,384,64,64]],fisG:[[0,448,64,64],[64,448,64,64],[128,448,64,64],[192,448,64,64],[256,448,64,64]],shard:[[320,448,64,64],[384,448,64,64],[448,448,64,64],[0,512,64,64]],dais:[[0,0,128,192]],daisG:[[128,0,128,192]],rift:[[256,0,96,96]],twk:[[64,512,40,60],[104,512,40,60],[144,512,40,60],[184,512,40,60],[224,512,40,60],[264,512,40,60],[304,512,40,60],[344,512,40,60],[384,512,40,60],[424,512,40,60],[464,512,40,60],[0,576,40,60]],mote:[[40,576,31,36],[71,576,31,36],[102,576,31,36],[133,576,31,36],[164,576,31,36],[195,576,31,36],[226,576,31,36],[257,576,31,36],[288,576,31,36],[319,576,31,36],[350,576,31,36],[381,576,31,36]]},
    edges:{h:'brkH',v:'brkV',inset:[-9,-9,-9,-9],flip:1},
    props:[{k:'eye',p:.035,salt:90,jit:.15,anim:'eyeA'},{k:'eyeC',p:.025,salt:95,jit:.15},{k:'fis',p:.07,salt:91,rot:1,jit:.1,flat:1,glow:'fisG'},{k:'shard',p:.05,salt:92,jit:.25}],
    void:{twk:'twk',mote:'mote',motes:.3}}};
/* the creatures: a sheet of frames (64 px, or fs), the order they play in, how long a loop takes, how big the frame's box stands on the
   board (ext, in the creature's own radius, like ART's), and which of its pixels are eyes: those are what the dark keeps. flip:false
   keeps a creature that faces you from being mirrored as it walks left, as the paint does.
   Pixel stair step 6 gave every other creature a sheet; step 6b (Criss, 18 Nov 2026: "more terrifying, more Lovecraftian") redesigns
   them from his picks of PixelLab candidates drawn at 128 px: the Skitterling a spined louse with a cluster of red eyes and a small
   human mouth; the Ichor Wretch a drowned corpse whose belly is a glowing sac with the two Skitterlings it bursts into curled inside;
   the Shrieker a skinned throat that is all lamprey mouth, ruffed in torn membrane, crowned with red eyes; the Drowned Choirmaster a
   priest with a cephalopod head over an open ribcage of singing faces; the Abyssal Stalker a gaunt eel whose lure is a bare lantern,
   its glow laid in light (lure: where it hangs in each frame, lureGlows); the Trench Behemoth an isopod with a human face sunk in its
   head plate; the Gibberer a pale ball of human mouths with one red eye; the Gorger a bruise-purple glutton with the maw in its belly;
   the Choir-Husk a hooded shell with a column of black mouths; and the Keeper, horned, with a vertical maw and yellow slit eyes, red as
   the Keeper Below (boss) and magenta once bound (keeper), one drawing. The pilot's four were redone the same way, so every creature
   is of a piece: the Crawler a soft grey-green slug on rows of small human fingers, its milky eyes on stalks; the Gnasher a round,
   horned red beast that is mostly jaw (still red and round, as its lore says); the Watcher a lidless amber eye with a slit pupil in a
   ring of torn lids, trailing red nerves; the Shade a hunched thing of ink-blue shadow trailing smoke, two cold cyan eyes (its head
   tracked, as it turns away in its frames). A creature with legs (and the Keeper Below on its tentacles) also has a walk (Criss: they
   should not hover along the path): eight more frames after its loop, wseq, animated walking in place from the same drawing and framed
   with the loop so its box never jumps; it steps by the ground it covers, a cycle every stride tiles (artFrameOf), so its feet keep
   pace at any speed and a held one stops mid-stride. The robed, the flying and the Shrieker on its stalk glide on their loops, and a
   horror standing on the board plays its loop. Each was animated on a 144 px canvas with its last frame
   pinned to its first, so it loops; the small ones are shrunk into 64 px frames, the Choirmaster, the Behemoth and the Keeper keep
   128 (fs), since the board shows them 113 to 215 px across. Eyes are a few colours each sheet keeps for them alone (pxEye), found on
   the 144 px frames, carried through the shrink and kept at least two pixels across; where the generator lost a one-pixel eye (the
   Choirmaster, the Gorger, the Husk) the head was tracked and the eye set back. The Keeper shuts its eyes as its maw gapes, so its
   order holds the open frames longer */
const PX_SEQ=(n)=>{const a=[]; for(let i=0;i<n;i++)a.push(i); for(let i=n-2;i>0;i--)a.push(i); return a;}, PX_RUN=(n)=>{const a=[]; for(let i=0;i<n;i++)a.push(i); return a;};
/* a sheet's eye colours, as hex: the dark keeps exactly those pixels */
/* the Bellfather's strike (step 11): the arm comes up and swings the hammer into the bell over the last BELL_SWING seconds before it
   tolls, so the hammer lands on the BONG, and comes back as tollT runs out; -1 when it is only walking, or under Reduce Motion */
const BELL_SWING=.42;
function bellAct(e){if(reduceMotion)return -1;
  if(e.tollT>0)return 8+Math.round(Math.min(1,e.tollT/.5)*6);
  if(e.bellT>0&&e.bellT<BELL_SWING&&!(e.stunT>0))return 8+Math.round((1-e.bellT/BELL_SWING)*6);
  return -1;}
/* the Last Keeper's lantern (step 11; Criss: its light "corrupted and is now a part of the darkness that is trying to go after the
   lantern"): flecks of the dark drift off it toward your lamp (lk, the way to the lamp, in the creature's own units), a pale sick rim
   on some. Left out in Lite and on its shape alone; still under Reduce Motion */
function keeperWisps(c,w,M,lk){if(M.sil||gfxLite)return; const A=ART_PX.lastkeeper, ex=A.ext, ox=36/64*ex, oy=26/64*ex, ph=reduceMotion?0:w/TAU2;
  for(let k=0;k<6;k++){const p=((ph*.7+k/6)%1+1)%1, d=p*1.6, px=ox+(lk[0]||0)*d+Math.sin(k*2.1+p*5)*.12*p, py=oy+(lk[1]||0)*d-.25*p+Math.cos(k*1.7+p*4)*.08*p, z=.11*(1-p*.5);
    c.fillStyle='rgba(6,8,10,'+(.85*(1-p))+')'; c.fillRect(px-z/2,py-z/2,z,z);
    if(k%2){c.fillStyle='rgba(150,220,170,'+(.35*(1-p))+')'; c.fillRect(px-z/2,py-z/2,z/3,z/3);}}}
const pxEye=(hex)=>{const s=new Set(hex.split(' ').map(h=>parseInt(h,16))); return (r,g,b)=>s.has(r<<16|g<<8|b);};
const ART_PX={
  crawler:{n:16,seq:PX_RUN(8),wseq:[8,9,10,11,12,13,14,15],stride:.45,period:.75,ext:1.56,eye:pxEye('e5dcd4 e0d5cd dbd2c9 dad1ca d9d0c7 d8cec6 d4ccc4 cfc7c0 ccc4bd cac2bb c9c0ba c5bdb8')},
  skitter:{n:16,seq:PX_RUN(8),wseq:[8,9,10,11,12,13,14,15],stride:.4,period:.45,ext:1.341,eye:pxEye('e81d24 dd1b22 cc161d c3121b bd141b bd1119 b50f18 b00f18 b50e18 ac0e16 a70d15 a20d15')},
  gnasher:{n:16,seq:PX_RUN(8),wseq:[8,9,10,11,12,13,14,15],stride:.45,period:1.15,ext:1.423,eye:pxEye('f1dd9a f8c849 ddbe71 d0ad79 f0a126 ee9994 cc7124')},
  watcher:{n:8,seq:PX_RUN(8),period:2.7,ext:1.625,flip:false,eye:pxEye('f9a633 f49931 ee9352 f09340 ec8e44 ea883b e98238 e77d2f e5772c e77528 e17027 da6622')},
  shade:{n:16,seq:PX_RUN(8),wseq:[8,9,10,11,12,13,14,15],stride:.7,period:1.7,ext:1.932,eye:pxEye('98e8e6 63eef0')},
  wretch:{n:16,seq:PX_RUN(8),wseq:[8,9,10,11,12,13,14,15],stride:.75,period:1.7,ext:1.074,eye:pxEye('e7dfd6')},
  shrieker:{n:8,seq:PX_RUN(8),period:1,ext:1.46,flip:false,eye:pxEye('e8262e e0222b dc1f2b d81d2a d61c29 d41c29 d11928 cd1728 c81426 c61225 c51225 c11024')},
  elite:{n:8,fs:128,seq:PX_RUN(8),period:2.6,ext:1.458,flip:false,eye:pxEye('6ef4ec')},
  stalker:{n:16,seq:PX_RUN(8),wseq:[8,9,10,11,12,13,14,15],stride:.8,period:1.15,ext:1.626,eye:pxEye('f7e6b7 bdeeeb f0ce91 ebc382 ebbf7a e8b971 e8b66b e6b166 e4ab5d e2a55a e09d4f df994d'),lure:[[60.5,47.5],[60.5,47.5],[60.5,46.6],[60.5,46.6],[60.5,46.6],[60.5,47.5],[60.5,47.5],[60.5,47.5],[60.5,47.6],[60.5,48.5],[60.5,47.6],[60.5,47.5],[60.5,47.5],[60.5,48.5],[60.5,48.6],[60.5,47.6]]},
  behemoth:{n:16,fs:128,seq:PX_RUN(8),wseq:[8,9,10,11,12,13,14,15],stride:.4,period:2.2,ext:1.622,eye:pxEye('e0e4d9')},
  gibberer:{n:16,seq:PX_RUN(8),wseq:[8,9,10,11,12,13,14,15],stride:.4,period:.9,ext:1.029,eye:pxEye('b53640')},
  gorger:{n:16,seq:PX_RUN(8),wseq:[8,9,10,11,12,13,14,15],stride:.55,period:1.4,ext:1.251,eye:pxEye('f6ea9e')},
  husk:{n:8,seq:PX_RUN(8),period:2.6,ext:1.268,flip:false,eye:pxEye('f7f7f5')},
  keeper:{n:8,fs:128,seq:[0,1,2,3,4,5,6,7,0,7,0,7],period:3.6,ext:1.878,flip:false,eye:pxEye('fcf742 f7ea5b edd53b e7c03b')},
  boss:{n:16,fs:128,seq:[0,1,2,3,4,5,6,7,0,7,0,7],wseq:[8,9,10,11,12,13,14,15],stride:.55,period:3.6,ext:1.878,flip:false,eye:pxEye('fcf742 f7ea5b edd53b ecd232 e7c03b')},
  /* step 10: the Primordial redrawn at 256 px (its painted self spans five squares with its arms), its idle played forward and back */
  /* step 11: the Heralds (Criss, 30 Nov 2026: the Last Keeper 7, the Bellfather 4, a new Tithe-taker B3), each walking. The Last
     Keeper's lantern burns black at its heart, the dark in it drifting toward your lamp (keeperWisps); the Bellfather's arm swings its
     hammer into the bell as it tolls (act: its frames 8-14, timed by bellT and tollT, bellAct). Each stands a little taller than its
     paint, about 1.2 squares (ext), so walking along a row it keeps to the path and does not stand on the squares beside it (Criss) */
  /* the Nave's own (Criss, 3 Dec 2026: look 1), one walk for both its loop and its stride */
  /* the Heart's own (Criss, 3 Dec 2026: look 1), the same way */
  veinwalker:{n:8,seq:PX_RUN(8),wseq:PX_RUN(8),stride:.7,period:1.4,ext:1.6,eye:pxEye('a13cf6')},
  pallbearer:{n:8,seq:PX_RUN(8),wseq:PX_RUN(8),stride:.5,period:1.8,ext:1.45,eye:pxEye('f0f2e4')},
  lastkeeper:{n:8,fs:128,seq:PX_RUN(8),wseq:PX_RUN(8),stride:.5,period:1.6,ext:1.3,eye:pxEye('62995b 86d2bd dc894a e98637'),post:(c,w,M,lk)=>keeperWisps(c,w,M,lk)},
  tithetaker:{n:8,fs:128,seq:PX_RUN(8),wseq:PX_RUN(8),stride:.45,period:1.6,ext:1.48,eye:pxEye('86d2bd 87c2ac 92ceb6 9ee1c8 b66866')},
  bellfather:{n:15,fs:128,seq:PX_RUN(8),wseq:PX_RUN(8),stride:.55,period:2,ext:1.27,eye:pxEye('eaf6ff'),act:e=>bellAct(e)},
  boss2:{n:8,fs:256,aura:{b:'primB',f:'primF',n:24,fps:12,foot:[128,246],cols:5,behind:[280,66,-141,-169],front:[282,69,-142,-116]},seq:PX_SEQ(8),period:4.2,ext:2.3,flip:false,eye:pxEye('858869 8709e5 929e6e 9665c0 970df7 9a18ef 9d78c3 a715eb ab89c1 b320f5 bc16fb bf8ce2 d13bf7 d21efe d466f7 d75af6 d884f4 e74cfe e969fa ef7ffa')}
};
/* the lamp, a sheet a kit (pixel stair step 1): 48 px frames in a row, played in seq order over period seconds. u is how many board
   units an art pixel stands, so each is as tall as its painted lamp; [ox,oy] is the art pixel that stands where the painted lamp's
   foot does (.3 below the lamp's point). The Lamplighter, the Whaler and the Occultist shared one painted lantern; each now has its
   own, the same lantern in its kit's iron. The Bellringer's comes in layers: frame 0 the oak frame and its rope, then the bell's
   own frames (the light in its mouth), and last its crack, which burns white as it tolls; the bell swings from piv */
const LAMP_PX={
  lamplighter:{seq:[0,1,2,3,4,5,6,7,8],period:.9,u:.8/45,ox:24,oy:45},
  whaler:{seq:[0,1,2,3,4,5,6,7,8],period:.8,u:.8/47,ox:23.5,oy:48},
  occultist:{seq:[0,1,2,3,4,5,6],period:1.1,u:.8/45,ox:23,oy:46},
  galvanist:{seq:[0,1,2,3,4,5,6,7,8],period:.55,u:.83/47,ox:24,oy:47},
  bellringer:{seq:[1,2,3,2],period:.6,u:.86/47,ox:24,oy:48,bell:true,crack:4,piv:[25.5,7]}
};
const LAMP_FS=48;
PIX_SRC.wards={"harpoon":"@png(art/wards/harpoon.png)","salt":"@png(art/wards/salt.png)","chime":"@png(art/wards/chime.png)","trap":"@png(art/wards/trap.png)","tithe":"@png(art/wards/tithe.png)","effigy":"@png(art/wards/effigy.png)","censer":"@png(art/wards/censer.png)","coil":"@png(art/wards/coil.png)","lance":"@png(art/wards/lance.png)","cap":"@png(art/wards/cap.png)","candle:lamplighter":"@png(art/wards/candle-lamplighter.png)","candle:whaler":"@png(art/wards/candle-whaler.png)","mirror":"@png(art/wards/mirror.png)","trypot":"@png(art/wards/trypot.png)","candle:occultist":"@png(art/wards/candle-occultist.png)","candle:galvanist":"@png(art/wards/candle-galvanist.png)","pylon":"@png(art/wards/pylon.png)","risen":"@png(art/wards/risen.png)","grasp":"@png(art/wards/grasp.png)","fork":"@png(art/wards/fork.png)","tocsin":"@png(art/wards/tocsin.png)","tocsin:bell":"@png(art/wards/tocsin-bell.png)","galv:rod":"@png(art/wards/galv-rod.png)","galv:anchor":"@png(art/wards/galv-anchor.png)","occ:bones":"@png(art/wards/occ-bones.png)","weir":"@png(art/wards/weir.png)","candle:plain":"@png(art/wards/candle-plain.png)"};
PIX_SRC.marks={"net":"@png(art/marks/net.png)","tangle":"@png(art/marks/tangle.png)"};
PIX_SRC.descents={"carry":"@png(art/descents/carry.png)","mirror":"@png(art/descents/mirror.png)","binding":"@png(art/descents/binding.png)","cast":"@png(art/descents/cast.png)","smother":"@png(art/descents/smother.png)","winch":"@png(art/descents/winch.png)","bones":"@png(art/descents/bones.png)","map":"@png(art/descents/map.png)"};
/* the base wards (pixel stair step 2): a sheet a ward, 48 px frames in a row, read by pixWard. Every ward's art pixel is the same size
   (WARD_U board units, so each stands as tall as its painted ward), and [ox,oy] is the art pixel that stands on the ward's own point.
   seq is the order its loop plays over period seconds; dark the frame it holds when cut off from the light. No candle: every kit that
   can build one builds its own (KIT_WARDS), and the Bellringer cannot learn one, so the plain Candle Ward is never built; the kit
   candles are steps 3 and 4. The trap's frames are its snap, open (0) to shut. The harpoon and the whaling gun are a drum (0) and what turns
   on it (turret), turned to aim from piv, at ty above the ward's point, tu units an art pixel, so the kit bolt heads sit where they did.
   Kit wards (pixel stair step 3) add: fh, a frame taller than 48 (the two kit candles); a kit candle keyed 'candle:<kit>', its Burner
   frames from ember on and its wick (the art pixel its smoke curls from when it is snuffed); the harpoon's kits, a drum and a turret each
   with that kit's own bolt head and foot pixelled on; the Signal Mirror's stand,
   the stand locked for a wave (lock), its glass and the glass gone dark, the glass turned from piv; the Try-pot's fire, the fire out
   (dark) and its oil at one to four measures (oil on).
   Pixel stair step 4 (the Occultist, the Galvanist, the Bellringer) adds fw, a frame narrower than 48 (an arm of the Grasping Dead, the
   Tocsin's bell, a planted rod, the Anchor's spike, a body's bones); the Corpse Candle and the Arc Lamp ('candle:<kit>', the Arc Lamp's
   bulb its glow's middle); the Pylon (lit, dark, the jar's glass and the copper ball); the Risen (its sway, its eyes); the Grasping Dead
   (one arm: its sway, clench the arm closed on something); the Tuning Fork (still, ring its tines flung wide as it rings, dark); the
   Tocsin's carriage and its bell turned on piv; each of the three kits' own harpoon (kits) */
const WARD_FS=48, WARD_U=1/46;
const WARD_PX={
  harpoon:{seq:[0],period:1,ox:24,oy:26.4,turret:1,piv:[14,24],tu:1/50,ty:-.22},
  salt:{seq:[0],period:1,ox:24,oy:23},
  chime:{seq:[0,1,2,3,4,5,6,7,8,7,6,5,4,3,2,1],period:2.4,ox:24,oy:30.4},
  trap:{seq:[0],period:1,ox:24,oy:23,shut:8},
  tithe:{seq:[0,1,2,3,4,5,6,7,6,5,4,3,2,1],period:2.2,ox:24,oy:25.4},
  effigy:{seq:[0,1,2,3,4,5,6,7,8,7,6,5,4,3,2,1],period:2.2,ox:24,oy:30.4,dark:9},
  censer:{seq:[0,1,2,3,4,5,6,7,8],period:.9,ox:24,oy:27.4,dark:9},
  coil:{seq:[0,1,0,2],period:.4,ox:24,oy:30.4,dark:3},
  lance:{seq:[0],period:1,ox:24,oy:28.4,turret:1,piv:[15,24],tu:1/52,ty:-.14},
  'candle:lamplighter':{seq:[0,1,2,3,4,5,6,7,8],period:.9,ox:24,oy:38,fh:56,ember:9,dark:18,wick:[24,14]},
  'candle:whaler':{seq:[0,1,2,3,4,5,6],period:.8,ox:24,oy:38,fh:56,dark:7,wick:[24,22]},
  mirror:{seq:[0],period:1,ox:24,oy:29,lock:1,glass:2,glassDark:3,piv:[24,16]},
  trypot:{seq:[0,1,2,3,4,5,6,7,8],period:.9,ox:24,oy:28,dark:9,oil:10},
  'candle:occultist':{seq:[0,1,2,3,4,5,6,7,8],period:.9,ox:24,oy:38,fh:56,dark:9,wick:[24,18]},
  'candle:galvanist':{seq:[0,6,7,8,3,0,5,4,1],period:1.1,ox:24,oy:42,fh:60,dark:9,bulb:[24,18]},
  /* no kit builds it (learnable()): only its Grimoire page shows it (Criss, 2 Dec 2026: nothing left painted) */
  'candle:plain':{seq:[0],period:1,ox:24,oy:36,dark:0,wick:[24,11]},
  pylon:{seq:[0],period:1,ox:24,oy:44,fh:64,dark:1,jar:[35,33,5,6],ball:[26,12]},
  risen:{seq:[0,1,2,3,2,1],period:2.4,ox:24,oy:36,fh:56,eyes:[21,13,25,13]},
  grasp:{seq:[0,1,2,3,2,1],period:2.2,ox:14,oy:26,fw:32,fh:32,clench:4},
  fork:{seq:[0],period:1,ox:24,oy:40,fh:56,ring:[1,2],dark:3},
  tocsin:{seq:[0],period:1,ox:24,oy:14,fh:32},
  'tocsin:bell':{seq:[0],period:1,ox:16,oy:26,fw:32,fh:32},
  'galv:rod':{seq:[0],period:1,ox:14,oy:24,fw:32,fh:32},
  'galv:anchor':{seq:[0],period:1,ox:16,oy:40,fw:32,fh:48},
  'occ:bones':{seq:[0],period:1,ox:16,oy:16,fw:32,fh:32}
};
WARD_PX.harpoon.kits={lamplighter:[2,3],whaler:[4,5],occultist:[6,7],galvanist:[8,9],bellringer:[10,11]};
/* marks the kits lay on the board (pixel stair step 3): the Whaler's net as it is cast (a PixelLab sheet from the painted net's own mesh,
   u board units an art pixel at the net's full NET_R) and the tangle it leaves round what it hauls (r, the art pixels a creature's radius) */
const MARK_PX={net:{u:1/26},tangle:{r:20}};
/* the capstone's mark: a ring of gold runes under a ward whose branch is complete; [ox,oy] its middle */
const WARD_CAP={ox:32,oy:20};
/* the Weir (pixel stair step 11; Criss: B5, an iron double gate, standing straight across the way it shuts, either way): six 64 x 128
   cells, each standing on row base: front (across a way that runs up or down), front gone dark, front smashed, and the same end-on (across
   a way that runs left or right: its near post at the front, the far one a square behind). tools/pixel/weir.py */
const WEIR_PX={cell:64,h:128,base:124};
/* the descents in pixel art (pixel stair step 12), one sheet each in PIX_SRC.descents, at 64 art pixels a descent unit. The Carry (Criss:
   B, the drowned stair; tools/pixel/carry_sheet.py): wall and step squares that meet any way round; three sleepers, each a run of frames
   from asleep to awake (its head lifting, its eyes opening: Criss, 1 Dec 2026), each frame's feet on row foot and its eyes at eyes, art
   pixels in its cell, facing +x; the alcove each sits in; the dark lantern hung from a hand (Criss: "why not a lantern?"), its flame's
   flicker (frames 0-4) and its shutter sliding shut (5-9), its lens's middle at lens */
const DSC_PX={carry:{at:{wall:[[288,288,64,64],[352,288,64,64],[416,288,64,64],[0,384,64,64],[64,384,64,64],[128,384,64,64],[192,384,64,64],[256,384,64,64]],
  step:[[320,384,64,64],[384,384,64,64],[448,384,64,64],[0,448,64,64],[64,448,64,64],[128,448,64,64],[192,448,64,64],[256,448,64,64]],
  sl:[[[0,0,96,96],[96,0,96,96],[192,0,96,96],[288,0,96,96],[384,0,96,96],[0,96,96,96],[96,96,96,96]],
    [[192,96,96,96],[288,96,96,96],[384,96,96,96]],
    [[0,192,96,96],[96,192,96,96],[192,192,96,96],[288,192,96,96],[384,192,96,96],[0,288,96,96],[96,288,96,96]]],
  alcove:[[192,288,96,96]],lantern:[[320,448,64,64],[384,448,64,64],[448,448,64,64],[0,512,64,64],[64,512,64,64],[128,512,64,64],[192,512,64,64],[256,512,64,64],[320,512,64,64],[384,512,64,64]]},
  foot:[[89,89,89,89,89,89,88],[84,84,83],[89,89,90,91,92,92,91]],
  eyes:[[[[58.5,23.5],[64.5,23.5]],[[57.5,23.5],[63.5,23.5]],[[57.5,23.5],[63.5,23.5]],[[57.5,23.5],[63.5,23.5]],[[58.5,23.5],[64.5,23.5]],[[58.5,23.5],[64.5,23.5]],[[58.5,24.5],[64.5,24.5]]],[[[65.5,25.5],[71.5,25.5]],[[65.5,25.5],[71.5,25.5]],[[65.5,26.5],[71.5,26.5]]],[[[58.5,26.5],[64.5,26.5]],[[57.5,26.5],[63.5,26.5]],[[57.5,25.5],[63.5,25.5]],[[56.5,24.5],[62.5,24.5]],[[55.5,22.5],[61.5,22.5]],[[55.5,23.5],[61.5,23.5]],[[56.5,24.5],[62.5,24.5]]]],
  wake:[[0,1,2,3,4,5,6],[0,0,1,2,2,2,2],[0,1,2,3,4,5,6]],lens:[32.5,47.5]},
  /* the Mirror Stair (Criss: the mine shaft, drained after a flood; tools/pixel/mirror_sheet.py): lagging planks whose rows meet, a
     post stacked down each wall, a crossbeam (its plated ends and a middle that repeats); the sconce unlit (0), lit and flickering (1-5),
     burnt out (6), its cup's top at cup and the wall at wall, art pixels of its cell (facing -x, for the right wall); the miner's lantern,
     its glass's middle at glass; the chain; the mirror near edge-on, turned in 32 steps over half a turn */
  mirror:{at:{plank:[[32,0,64,64],[96,0,64,64],[160,0,64,64],[224,0,64,64],[288,0,64,64],[352,0,64,64],[416,0,64,64],[0,128,64,64]],post:[[0,0,32,128]],beam:[[96,336,128,32]],
    sconce:[[144,128,48,48],[192,128,48,48],[240,128,48,48],[288,128,48,48],[336,128,48,48],[384,128,48,48],[432,128,48,48]],lantern:[[64,128,64,64]],chain:[[128,128,16,64]],
    mirror:[[0,192,48,48],[48,192,48,48],[96,192,48,48],[144,192,48,48],[192,192,48,48],[240,192,48,48],[288,192,48,48],[336,192,48,48],[384,192,48,48],[432,192,48,48],[0,240,48,48],[48,240,48,48],[96,240,48,48],[144,240,48,48],[192,240,48,48],[240,240,48,48],[288,240,48,48],[336,240,48,48],[384,240,48,48],[432,240,48,48],[0,288,48,48],[48,288,48,48],[96,288,48,48],[144,288,48,48],[192,288,48,48],[240,288,48,48],[288,288,48,48],[336,288,48,48],[384,288,48,48],[432,288,48,48],[0,336,48,48],[48,336,48,48]]},
  cup:[20,25],wall:35,glass:[32,38]},
  /* the Binding (Criss: A, the rune well; tools/pixel/binding_sheet.py): seen from above, its wall laid out flat, as if unrolled, and
     wrapped round in perspective by bindWell(): stone squares whose courses meet, rune stones for the course that circles it and each
     rune's carving alone (glow, violet); the lantern seen from above and its light's flicker (top); and the five creatures a Binding
     holds, each seen from above coming up the well toward you, face up, a crawl's frames each (Criss, 1 Dec 2026) */
  binding:{at:{wall:[[192,256,32,32],[224,256,32,32],[256,256,32,32],[288,256,32,32],[320,256,32,32],[352,256,32,32],[384,256,32,32],[416,256,32,32]],rune:[[448,256,16,16],[464,256,16,16],[480,256,16,16],[496,256,16,16],[0,304,16,16],[16,304,16,16],[32,304,16,16],[48,304,16,16],[64,304,16,16],[80,304,16,16],[96,304,16,16],[112,304,16,16]],glow:[[128,304,16,16],[144,304,16,16],[160,304,16,16],[176,304,16,16],[192,304,16,16],[208,304,16,16],[224,304,16,16],[240,304,16,16],[256,304,16,16],[272,304,16,16],[288,304,16,16],[304,304,16,16]],top:[[0,256,48,48],[48,256,48,48],[96,256,48,48],[144,256,48,48]],gnasher:[[0,0,64,64],[64,0,64,64],[128,0,64,64],[192,0,64,64],[256,0,64,64],[320,0,64,64],[384,0,64,64]],watcher:[[448,0,64,64],[0,64,64,64],[64,64,64,64],[128,64,64,64]],wretch:[[192,64,64,64],[256,64,64,64],[320,64,64,64],[384,64,64,64],[448,64,64,64],[0,128,64,64],[64,128,64,64]],shrieker:[[128,128,64,64],[192,128,64,64],[256,128,64,64],[320,128,64,64],[384,128,64,64],[448,128,64,64],[0,192,64,64]],elite:[[64,192,64,64],[128,192,64,64],[192,192,64,64],[256,192,64,64],[320,192,64,64],[384,192,64,64],[448,192,64,64]]}},
  /* the Cast (Criss: B, the belfry; tools/pixel/cast_sheet.py): the tower's courses as strips of one long block (one) or two short (two),
     laid in running bond; the corner stones (lit edge to the right, for the left side), the bell frame's beams and post, rope ends; five
     bells, one a ring, each turned on its crown loop (pivot; its clapper ends clap below it), and its bracket (eye, where the bell hangs;
     plate to the right, for the right wall); the ring (ring its radius), iron and lit gold, its middle hang below the clapper; the
     lantern's flicker, its hook's foot on row foot; the cable's rope and the lead weight, art pixels all */
  cast:{at:{one:[[240,128,64,32],[304,128,64,32],[368,128,64,32],[432,128,64,32],[0,176,64,32],[64,176,64,32],[128,176,64,32],[192,176,64,32],[256,176,64,32],[320,176,64,32]],two:[[384,176,64,32],[448,176,64,32],[0,208,64,32],[64,208,64,32],[128,208,64,32],[192,208,64,32]],jamb:[[0,0,32,128]],beam:[[256,208,128,32],[384,208,128,32]],post:[[32,0,32,128]],frag:[[64,0,24,64],[88,0,24,64],[112,0,24,64],[136,0,24,64]],bell:[[160,0,64,64],[224,0,64,64],[288,0,64,64],[352,0,64,64],[416,0,64,64]],brk:[[0,240,48,32]],ring:[[48,240,32,32],[80,240,32,32]],lantern:[[0,128,48,48],[48,128,48,48],[96,128,48,48],[144,128,48,48],[192,128,48,48]],rope:[[112,240,5,24]],wt:[[117,240,16,16]]},
  pivot:[32,5],clap:57,eye:[13,16],hang:20,ring:15,foot:45},
  /* the Smothering (Criss: C, the columbarium; tools/pixel/smother_sheet.py): the wall of the dead's courses, 64 wide: sealed slabs with a
     name plate, slabs without, and pairs of blocks; the niche (its sill's top on row sill); six skulls, a candle on each crown (its top on
     row candle, the teeth over row base; eyes: each one's two sockets across and down); the one flame (its foot on row foot); the cage
     lantern's flicker (its glass's middle on row glass) and the Mirror Stair's chain; the fumes' front rolling (its ragged top within a dozen rows of row
     front), tiled with its own mirror; a snuffed wick's smoke thinning, art pixels all */
  smother:{at:{plate:[[192,130,64,34],[256,130,64,34],[320,130,64,34],[384,130,64,34],[448,130,64,34],[0,167,64,34],[64,167,64,34],[128,167,64,34],[192,167,64,34],[256,167,64,34]],slab:[[320,167,64,34],[384,167,64,34],[448,167,64,34],[0,201,64,34]],two:[[64,201,64,30],[128,201,64,30],[192,201,64,30],[256,201,64,30],[320,201,64,30],[384,201,64,30],[448,201,64,30],[0,235,64,30]],niche:[[0,0,48,86]],skull:[[64,0,48,48],[112,0,48,48],[160,0,48,48],[208,0,48,48],[256,0,48,48],[304,0,48,48]],flame:[[64,235,16,26]],lantern:[[352,0,48,48],[400,0,48,48],[448,0,48,48]],chain:[[48,0,16,64]],smoke:[[0,86,102,44],[102,86,102,44],[204,86,102,44],[306,86,102,44],[408,86,102,44]],wisp:[[0,130,24,37],[24,130,24,37],[48,130,24,37],[72,130,24,37],[96,130,24,37],[120,130,24,37],[144,130,24,37],[168,130,24,37]]},
  foot:26,candle:11,base:47,sill:77,eyes:[[20,28,36],[20,28,36],[20,28,33],[20,28,31],[20,28,33],[20,28,34]],glass:28,front:12},
  /* the Winch (Criss: C, the prison, with A's arm, still shackled, and A's ribs; tools/pixel/winch_sheet.py): the prison wall's courses
     as 64x32 strips (long plain blocks, long marked ones, short pairs) and the Cast's corner stones; three ribs, their points at the
     cell's right edge (for the left wall), the middle of each on row ribY; the shackled arm reaching left (for the right wall), its hand
     shut (0) to open (4), the edge that snags at column palm, its middle on row armY; the fingers round a bar, the barred window (win:
     its middle in its cell, and how far in from the wall it hangs), shackles; the purse and the drowned man's; the Cast's lantern with
     a hook (its body's middle on row body) and its cable, art pixels all */
  winch:{at:{one:[[0,250,64,32],[64,250,64,32],[128,250,64,32],[192,250,64,32],[256,250,64,32],[320,250,64,32],[384,250,64,32]],odd:[[448,250,64,32],[0,282,64,32],[64,282,64,32],[128,282,64,32],[192,282,64,32],[256,282,64,32],[320,282,64,32]],two:[[384,282,64,32],[448,282,64,32],[0,314,64,32],[64,314,64,32],[128,314,64,32],[192,314,64,32],[256,314,64,32],[320,314,64,32]],jamb:[[0,0,32,128]],rib:[[144,192,112,40],[256,192,112,40],[368,192,112,40]],arm:[[32,0,146,64],[178,0,146,64],[324,0,146,64],[0,128,146,64],[146,128,146,64]],fin:[[384,314,32,32]],win:[[96,192,48,48]],shk:[[292,128,32,64]],purse:[[416,314,32,32]],pale:[[448,314,32,32]],lantern:[[324,128,48,58],[372,128,48,58],[420,128,48,58],[0,192,48,58],[48,192,48,58]],rope:[[480,314,5,24]]},
  ribY:[17,17,22],palm:20,armY:27,body:29,win:[24,26,17]},
  /* the Knucklebones table (Criss, 2 Dec 2026: A's hooded thing, more decrepit, in C's catacomb; tools/pixel/bones_sheet.py), W by H art
     pixels: the room, its columns carved at cx, mid, gap, pitch and col; the Hooded Thing and it a breath lower (fig its corner), its
     eyes' places in its own drawing; where the stake lies (pot), its hand, and the candles' flames */
  bones:{at:{room:[[0,0,288,222]],fig:[[288,0,168,128],[0,222,168,128]]},
  W:288,H:222,cx:144,mid:160,gap:6,pitch:14.5,col:34,fig:[63,0],eyes:[[74,52],[87,52]],pot:[79,160],hand:[206,120],
  flames:[[70,59],[92,56],[103,58],[199,55],[210,49],[220,58],[1,123],[14,130],[275,128]]},
  /* the map (Criss, 2 Dec 2026: "a full rework", then C, the chart; tools/pixel/map_sheet.py): the inked chart (page its parchment's box,
     floors each drawing's), a blot over each floor not reached yet, the wax on one cleared; where a floor's name goes, the stair's points
     down the page and which of them the lantern stands on at each floor (stop) */
  map:{at:{chart:[[0,0,384,688]],blot:[[0,688,272,146],[390,834,162,126],[0,834,226,142],[226,834,164,127],[272,688,234,146]],seal:[[552,834,32,32]]},
  W:384,H:688,page:[28,38,358,644],floors:[[78,52,306,170],[136,172,254,270],[112,280,294,394],[134,402,254,501],[118,508,308,626]],name:[[302,192],[304,230],[303,312],[304,446],[306,505]],
  stair:[[178,152],[140,185],[112,225],[130,262],[150,278],[108,322],[98,345],[130,385],[150,402],[112,440],[104,465],[132,505],[140,522],[106,560],[96,590]],stop:[0,2,6,10,14]}};
(function(){
  /* once the art is in, anything drawn before it (sprites, the lesson cards' icons, the wave preview) is drawn again from it */
  let left=0; const done=()=>{if(--left>0)return; PIX.ready=true; if(boardArt!=='pixel')return; for(const k in ART_ICONS)delete ART_ICONS[k]; for(const k in PIX_ICONS)delete PIX_ICONS[k]; SPRITES.clear(); spriteBytes=0; if(F&&run&&floorCv.width){paintFloor(); forceUI();}};
  const load=(src,set)=>{left++; const im=new Image(); im.onload=()=>{set(im); done();}; im.onerror=done; im.src=src;};
  for(const k in PIX_SRC.tiles)load(PIX_SRC.tiles[k],im=>{PIX.tiles[k]=im;});
  for(const k in PIX_SRC.props)load(PIX_SRC.props[k],im=>{PIX.props[k]=im;});
  for(const k in PIX_SRC.fx||{})load(PIX_SRC.fx[k],im=>{PIX.fx[k]=im;});
  for(const k in PIX_SRC.rifts||{})load(PIX_SRC.rifts[k],im=>{PIX.rifts[k]=im;});
  for(const k in ART_PX){const A=ART_PX[k]; A.frames=A.seq.length; A.flip=A.flip!==false; A.pix=true; A.ready=false; load(PIX_SRC.foes[k],im=>{A.img=im; A.ready=true;});}
  for(const k in LAMP_PX){const A=LAMP_PX[k]; A.ready=false; A.big=null; A.up=0; load(PIX_SRC.lamps[k],im=>{A.img=im; A.ready=true;});}
  for(const k in WARD_PX){const A=WARD_PX[k]; A.ready=false; A.big=null; A.up=0; load(PIX_SRC.wards[k],im=>{A.img=im; A.ready=true;});}
  WARD_CAP.ready=false; WARD_CAP.up=0; load(PIX_SRC.wards.cap,im=>{WARD_CAP.img=im; WARD_CAP.ready=true;});
  WEIR_PX.ready=false; if(PIX_SRC.wards.weir)load(PIX_SRC.wards.weir,im=>{WEIR_PX.img=im; WEIR_PX.ready=true;});
  for(const k in MARK_PX){const A=MARK_PX[k]; A.ready=false; A.big=null; A.up=0; load(PIX_SRC.marks[k],im=>{A.img=im; A.ready=true;});}
  for(const k in DSC_PX){const A=DSC_PX[k]; A.ready=false; A.big=null; if(PIX_SRC.descents&&PIX_SRC.descents[k])load(PIX_SRC.descents[k],im=>{A.img=im; A.ready=true;});}
})();
