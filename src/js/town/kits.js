/* you stand here to go down: the deck in front of the shaft */
const TOWN_DECK={x:18,y:18.6}, TOWN_SPAWN={x:18,y:23};
const TOWN_SPEED=3.4, TOWN_NIGHT='rgba(3,4,8,.83)';
/* the art palette (0.4 and the draft's P_PAL, with the Blood Forest's purple-brown earth). Uppercase letters belong to each
   Keeper's own colours (TOWN_KITS); everything else is shared */
const PX={'0':'#07090c','1':'#101419','2':'#1a2028','3':'#28303b','4':'#3b4654','5':'#1d1612','6':'#33241b','7':'#4f3829',
  '8':'#7a331e','9':'#ad5428',a:'#d98a36',b:'#f5c26b',c:'#fff0c2',d:'#c9bfa8',e:'#7a8a74',f:'#3b6e5c',g:'#5ab8a8',h:'#4a7bc7',
  i:'#9ecbff',j:'#782238',k:'#c93b5b',l:'#1a1318',m:'#221a20',n:'#2c2229',q:'#262e3b',r:'#36404f',s:'#04070b',t:'#0a1118',
  u:'#4d5544',v:'#b03a22',y:'#232f25',
  /* Expansion 4, step 2: worn leather's light and tarnished brass, for the Armchair from PixelLab (nothing here was close) */
  o:'#755941',p:'#a38545',
  /* Expansion 4, step 5: the Primordial's violet, for the eye in its trophy's jar (its iris and its light; nothing was close) */
  w:'#7a4fb8',x:'#c79bff'};
const PX_RGB={}; for(const k in PX){const v=parseInt(PX[k].slice(1),16); PX_RGB[k]=[v>>16,(v>>8)&255,v&255];}
/* the Keepers, 16 by 24 (Pixel Heroes: big heads, one tool each, faces from two or three pixels). Heads are drawn per facing:
   d (toward you), u (away), r (to the right; left is the mirror). Bodies and legs are shared. em: the letters that glow,
   drawn again after the dark so they show through it (Ambrose's lantern, Jonah's blubber lamp, the Nameless's eyes, Voss's
   spark) */
const TOWN_KITS={
  lamplighter:{pal:{H:'#1d2027',h:'#121419',T:'#a8743a',S:'#c79c78',s:'#93694f',E:'#1a1210',W:'#9a9c9a',w:'#6b6d6c',C:'#3a2c22',c:'#261c16',L:'#5a3f28',K:'#c79c78',B:'#140f0c',D:'#d8cdb2',I:'#4a4f57',G:'#f5c26b',g:'#fff0c2',
    /* art pass A2: his gold where it is not the lantern (the buckle on his belt): G's colour, but it does not glow */
    Y:'#f5c26b'},em:'Gg',
    head:{d:['................','......hhhh......','.....hHHHHh.....','.....HHHHHH.....','.....HHHHHH.....','.....TTTTTT.....','..hHHHHHHHHHHh..','...hhhhhhhhhh...','....SSSSSSSS....','....SESSSSES....','....WSSssSSW....','....WWWWWWWW....'],
      u:['................','......hhhh......','.....hHHHHh.....','.....HHHHHH.....','.....HHHHHH.....','.....TTTTTT.....','..hHHHHHHHHHHh..','...hhhhhhhhhh...','....WWWWWWWW....','....WwWWWWwW....','....wWWWWWWw....','.....wwwwww.....'],
      r:['................','......hhhh......','.....hHHHHh.....','.....HHHHHH.....','.....HHHHHH.....','.....TTTTTT.....','...hHHHHHHHHHHh.','....hhhhhhhhhh..','.....WSSSSSS....','.....WSSSSES....','.....WWSSssSS...','......WWWWWW....']},
    body:{d:[[6,12,'WWWW'],[10,13,'D'],[10,14,'DD']],u:[],r:[[7,12,'WWW']]},
    /* the lantern he carried down, held low: it is the light you walk by */
    tool:{d:[[2,14,'I'],[1,15,'III'],[1,16,'GgG'],[1,17,'GGG'],[1,18,'III']],u:[[13,14,'I'],[12,15,'III'],[12,16,'GgG'],[12,17,'GGG'],[12,18,'III']],r:[[11,14,'I'],[10,15,'III'],[10,16,'GgG'],[10,17,'GGG'],[10,18,'III']]}},
  whaler:{pal:{H:'#6e5a2a',h:'#4a3c1c',T:'#c9bfa8',S:'#c08f6a',s:'#8a6046',E:'#140d0a',W:'#4e3220',w:'#36220f',C:'#33402f',c:'#222b21',L:'#5b4128',K:'#c08f6a',B:'#120e0b',P:'#6b5034',I:'#9aa3ab',G:'#d98a36',
    /* art pass A2: colours of the figure drawn whole (TOWN_FIG) */ A:'#26161a',D:'#3d2022',F:'#c49a29',J:'#cdccc3',M:'#d1b030',N:'#dd9f8c',O:'#ab8124',Q:'#3f774d',R:'#dbbf61',U:'#9b702e',V:'#e1cb88',X:'#365c46',Y:'#837778',Z:'#c57a6c',a:'#955239',b:'#514d55',d:'#dad6a1',e:'#ca8d34',f:'#dbb792',i:'#d0b37e',g:'#fe9830'},em:'Gg',
    head:{d:['................','................','......hHHh......','.....hHHHHh.....','....hHHHHHHh....','...hHHHHHHHHh...','..hHHHHHHHHHHh..','....SSSSSSSS....','....SESSSSES....','...WSSSssSSSW...','...WWWSSSSWWW...','....WWWWWWWW....'],
      u:['................','................','......hHHh......','.....hHHHHh.....','....hHHHHHHh....','...hHHHHHHHHh...','..hHHHHHHHHHHh..','..hhhhhhhhhhhh..','....WWWWWWWW....','...wWWWWWWWWw...','....wWWWWWWw....','.....wwwwww.....'],
      r:['................','................','......hHHh......','.....hHHHHh.....','....hHHHHHHh....','...hHHHHHHHHh...','..hHHHHHHHHHHh..','.hhhhWSSSSSS....','.hh.WWSSSSES....','....WWSSSSSSS...','....WWWWWWss....','.....WWWWWW.....']},
    body:{d:[[5,12,'WWwWWW'],[4,13,'T'],[5,14,'T'],[6,15,'T'],[9,14,'G'],[9,15,'G']],u:[[11,13,'T'],[10,14,'T'],[9,15,'T']],r:[[7,12,'WW'],[9,14,'G']]},
    /* the harpoon: tall, so he reads by his silhouette alone */
    tool:{d:[[2,1,'I'],[1,2,'III'],[2,3,'I'],[2,4,'P'],[2,5,'P'],[2,6,'P'],[2,7,'P'],[2,8,'P'],[2,9,'P'],[2,10,'P'],[2,11,'P'],[2,12,'P'],[2,13,'P'],[2,14,'P'],[2,17,'P'],[2,18,'P'],[2,19,'P'],[2,20,'P']],
      u:[[13,1,'I'],[12,2,'III'],[13,3,'I'],[13,4,'P'],[13,5,'P'],[13,6,'P'],[13,7,'P'],[13,8,'P'],[13,9,'P'],[13,10,'P'],[13,11,'P'],[13,12,'P'],[13,13,'P'],[13,14,'P'],[13,17,'P'],[13,18,'P'],[13,19,'P'],[13,20,'P']],
      r:[[13,2,'I'],[12,3,'III'],[13,4,'I'],[13,5,'P'],[13,6,'P'],[13,7,'P'],[13,8,'P'],[13,9,'P'],[13,10,'P'],[13,11,'P'],[13,12,'P'],[13,13,'P'],[13,14,'P'],[13,15,'P'],[13,16,'P'],[13,17,'P'],[13,18,'P'],[13,19,'P'],[13,20,'P']]}},
  occultist:{pal:{H:'#17121c',h:'#0c090f',T:'#782238',C:'#1e1924',c:'#121016',L:'#782238',K:'#a49c88',B:'#0c090f',G:'#c93b5b',
    /* art pass A2: colours of the figure drawn whole (TOWN_FIG) */ A:'#31323c',D:'#67091e',E:'#7a0117',F:'#1f0003',I:'#4f0115',J:'#970525',M:'#b7213e',N:'#c97063',O:'#500f2b',P:'#ec827d',Q:'#f79e93',R:'#b32981',S:'#880f1b',U:'#5f2e3e',V:'#2f194e',W:'#e3d6db',X:'#d0b5c1',Y:'#f6b59a',Z:'#422041',a:'#e13796',b:'#cb5657',g:'#ff6f86'},em:'Gg',robe:true,
    head:{d:['................','......hHHh......','.....hHHHHh.....','....hHHHHHHh....','...hHHHHHHHHh...','...HHH0000HHH...','..hHH000000HHh..','..hH00G00G00Hh..','..hH000000G0Hh..','..hH00000000Hh..','..hHH000000HHh..','...hHHHHHHHHh...'],
      u:['................','......hHHh......','.....hHHHHh.....','....hHHHHHHh....','...hHHHHHHHHh...','...HHHHHHHHHH...','..hHHHHHHHHHHh..','..hHHHHHHHHHHh..','..hHHHHhHHHHHh..','..hHHHHhHHHHHh..','..hHHHHHHHHHHh..','...hHHHHHHHHh...'],
      r:['................','......hHHh......','.....hHHHHhh....','....hHHHHHHHh...','...hHHHHHHHHHh..','...hHHHHH000H...','..hHHHHH00000...','..hHHHHH0G000...','..hHHHHH00000...','..hHHHHHH000H...','..hHHHHHHHHHh...','...hHHHHHHHh....']},
    body:{d:[[7,13,'T'],[7,14,'T'],[7,15,'T'],[7,16,'T']],u:[],r:[]},tool:{d:[],u:[],r:[]}},
  galvanist:{pal:{W:'#c4c6c8',w:'#8a8d91',S:'#c39b7f',s:'#8f6b55',T:'#3a3f46',O:'#4d6f7e',Y:'#a9d8e8',C:'#9d998f',c:'#6b675f',L:'#3a3f46',K:'#c39b7f',B:'#121214',Q:'#b06a38',G:'#9ecbff',g:'#ffffff',
    /* art pass A2: colours of the figure drawn whole (TOWN_FIG) */ A:'#332327',D:'#eeeded',E:'#e4e0e0',F:'#6a333b',H:'#a6a1a5',I:'#e5b9ae',J:'#7e7679',M:'#dba395',N:'#4f272d',P:'#524444',R:'#b73243',U:'#ac2a33',V:'#9e7a5a',X:'#e05c60',Z:'#223441',a:'#a37843',b:'#b9aaae',d:'#a04050',e:'#aaeeec',f:'#605452'},em:'Gg',
    head:{d:['................','...W..W.W..W....','..WWwWWWWWwWW...','..WWWWWWWWWWW...','...WWWWWWWWWw...','...wWSSSSSSWw...','...WSSSSSSSSW...','...TOOOTTOOOT...','...TOYOTTOYOT...','....SSSSSSSS....','....SSSssSSS....','.....sSSSSs.....'],
      u:['................','...W..W.W..W....','..WWwWWWWWwWW...','..WWWWWWWWWWW...','..WWWWWWWWWWWW..','..WWWwWWWWwWWW..','...WWWWWWWWWW...','...TTTTTTTTTT...','...wWWWWWWWWw...','....wWWWWWWw....','....sSSSSSSs....','.....sSSSSs.....'],
      r:['................','....W..W.W......','...WWwWWWWW.....','..WWWWWWWWWW....','.WWWWWWWWWWW....','..WWWWWSSSSS....','..WWWWSSSSSS....','..TTTTTTOOOT....','...WWWSSOYOS....','....WWSSSSSSS...','.....SSSSsss....','......sSSSs.....']},
    body:{d:[[4,12,'Q'],[11,12,'Q'],[4,11,'G'],[11,11,'G']],u:[[4,12,'Q'],[11,12,'Q']],r:[[9,12,'Q'],[9,11,'G']]},
    /* a copper rod with a spark at its tip */
    tool:{d:[[2,7,'g'],[2,8,'G'],[2,9,'Q'],[2,10,'Q'],[2,11,'Q'],[2,12,'Q'],[2,13,'Q'],[2,14,'Q'],[2,17,'Q'],[2,18,'Q']],u:[[13,7,'g'],[13,8,'G'],[13,9,'Q'],[13,10,'Q'],[13,11,'Q'],[13,12,'Q'],[13,13,'Q'],[13,14,'Q'],[13,17,'Q'],[13,18,'Q']],
      r:[[12,7,'g'],[12,8,'G'],[12,9,'Q'],[12,10,'Q'],[12,11,'Q'],[12,12,'Q'],[12,13,'Q'],[12,14,'Q'],[12,17,'Q'],[12,18,'Q']]}},
  bellringer:{pal:{H:'#4b5361',h:'#333943',T:'#d8d0bc',S:'#c9a88c',s:'#97765f',W:'#7d7f84',C:'#3d4452',c:'#292e37',L:'#292e37',K:'#c9a88c',B:'#121316',Q:'#b07a32',q:'#7a5222',
    /* art pass A2: colours of the figure drawn whole (TOWN_FIG) */ A:'#583d17',D:'#b5837f',E:'#d5d0d2',F:'#e5b2ab',I:'#5b3544',J:'#774552',M:'#3b1a24',N:'#8b856d',O:'#c7b7b6',P:'#b2696e',R:'#a47875',U:'#c0958c'},em:'',
    head:{d:['................','......hHHh......','.....hHHHHh.....','....hHHHHHHh....','...hHHHHHHHHh...','...hHWSSSSWHh...','...hHWSSSSWHh...','...hHTTTTTTHh...','...hHWSSSSWHh...','...hHWSssSWHh...','...hHHSSSSHHh...','....hHHHHHHh....'],
      u:['................','......hHHh......','.....hHHHHh.....','....hHHHHHHh....','...hHHHHHHHHh...','...hHHHHHHHHh...','...hHHHHHHHHh...','...hHHHTTHHHh...','...hHHHTTHHHh...','...hHHHHHHHHh...','...hHHHHHHHHh...','....hHHHHHHh....'],
      r:['................','......hHHh......','.....hHHHHh.....','....hHHHHHHh....','...hHHHHHHHHh...','...hHHHHWSSSh...','...hHHHHWSSSS...','..TThHHHTTTTT...','..T.hHHHWSSSS...','....hHHHWSssS...','....hHHHHSSS....','.....hHHHHH.....']},
    body:{d:[],u:[],r:[]},
    /* the bell from St. Agatha's, small enough to carry */
    tool:{d:[[2,15,'q'],[2,16,'QQ'],[1,17,'QQQq'],[1,18,'QQQq'],[2,19,'0']],u:[[13,15,'q'],[12,16,'QQ'],[11,17,'QQQq'],[11,18,'QQQq'],[12,19,'0']],r:[[12,15,'q'],[11,16,'QQ'],[10,17,'QQQq'],[10,18,'QQQq'],[11,19,'0']]}}};
