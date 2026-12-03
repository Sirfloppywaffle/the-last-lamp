/* ---- Expansion 4, step 3: the ways between the rooms, and what the Cellar and the Attic have of their own. Art from PixelLab
   through tools/png2rows.py (EXPANSION4_RUNBOOK.md §3), every colour on a PX letter ---- */
/* the hatch to the Cellar: "Lodge cellar hatch", candidate 10, 32 by 32 narrowed to its tile. Its lid is the square inside the
   dark seam (rows 3 to 11, columns 3 to 12) */
const LODGE_HATCH=['..55555555.5550.','5576677766576760','5777677767676775','5770000000000775','5770666676670775','0770767676770775','.570767676o60775','067076767o6o0775','5770767675o50765','576076767666075.','5760667676770771','5760000000000775','5777777776777775','5777657775676775','.577656775577665','.6555.155..5555.'];
/* the ladder: "Lodge attic ladder", candidate 4, 18 by 45 narrowed to 16 by 34 (floor to ceiling on the back wall); its pure-dark
   outline taken a shade up to the wood's own dark (§3). Shut, the three rungs from LODGE_LADDER_GAPS are rotted out between the
   rails (LODGE_LADDER_IN, columns) */
const LODGE_LADDER=['..55........55..','.5y75......5u55.','.5uy5......5u55.','.5u55...5555u55.','.5u25555y7717y5.','.5u5y677y5557y5.','.5u5555555.5u75.','.5u55......5775.','.5555..5...55575','577o75585757oo55','.5555o776o75555o','57o767575777oo75','.55555555555655.','.5y55......5uu5.','.5y55..55555u65.','.5y1555uuu65y65.','.5y166y55555u55.','.5u5555....56u5.','.5u55......5645.','5u555......5645.','5755.......5665.','5u555555...5665.','5ry56yy75555665.','5u655557yy65665.','5u65...55555665.','5u55.......5665.','5665.......5655.','5y5555.....5655.','5r5557155555555.','5r555577y555555.','5y55..555555y15.','5655.......5655.','5755.......5525.','.55.........55..'];
const LODGE_LADDER_GAPS=[14,21,27], LODGE_LADDER_IN=[4,11], LODGE_LADDER_RUNG=4;
/* the Attic's round window: "Lodge attic round window", candidate 12, 28 by 28 narrowed to 24; its dark glass cleared so the rain
   shows through (lodgeWinRain()), and its pure-dark outline taken a shade up to the frame's own dark (§3) */
const LODGE_WINDOW=['.........555555.........','.......5566ee6655.......','.....556666uo666655.....','....5566665555666665....','...5666655oppp5566665...','..566665opo000pp666651..','..56665p70.33.07p56665..','.56665o70..rr..07o56665.','.5665o70..rrr...07o5665.','56665o0..3.rr....0o56665','5665oo0.3..43....0oo5665','5ee6o0rrrrr334rr330o5ee5','5uo6o033rrr3333rrr0o5uu5','5666o0.....33.....0o5665','5665oo0....r3...u0oo5665','.5665o70...r3.4.0oo5665.','.56655o7...r3.00oo56665.','..56655o7..r3.0oo55665..','..566655oo75.5oo556665..','...5666655oooo5566665...','....5566665665666665....','.....556666eo666655.....','.......5566oo6655.......','.........555555.........'];
/* a way's look: the ladder (ok: whole; not, three rungs rotted out) or the hatch ('shut', nailed down with a board, or 'open': the
   lid gone back, the dark below and the ladder's head in it). wet: art pixels of brine over its feet. Painted once each */
const LODGE_WAY_ART={};
function lodgeWayArt(kind,st,wet){
  const key=kind+st+(wet|0); if(LODGE_WAY_ART[key])return LODGE_WAY_ART[key];
  let cv;
  if(kind==='ladder'){const R=LODGE_LADDER, c=tCanvas(R[0].length,R.length); cv=c[0]; tRows(c[1],R,0,0);
    if(!st)for(const y of LODGE_LADDER_GAPS)c[1].clearRect(LODGE_LADDER_IN[0],y,LODGE_LADDER_IN[1]-LODGE_LADDER_IN[0],LODGE_LADDER_RUNG);
    if(wet)cv=lodgeWet(cv,wet,false);}
  else{const c=tCanvas(16,16); cv=c[0]; tRows(c[1],LODGE_HATCH,0,0);
    if(st==='open'){tp(c[1],4,4,'0',8,7); tp(c[1],5,4,'6',1,7); tp(c[1],10,4,'6',1,7); tp(c[1],5,5,'7',6,1); tp(c[1],5,8,'7',6,1); tp(c[1],4,4,'1',8,1);}
    else{tp(c[1],1,6,'7',14,2); tp(c[1],1,8,'5',14,1); tp(c[1],2,6,'4',1,1); tp(c[1],13,6,'4',1,1);}}
  return (LODGE_WAY_ART[key]=cv);
}
/* the Attic's round window: its frame, the glass inside it cleared so the rain behind shows through */
let LODGE_WIN_ART=null;
function lodgeWindowArt(){
  if(LODGE_WIN_ART)return LODGE_WIN_ART;
  const R=LODGE_WINDOW, [cv,c]=tCanvas(R[0].length,R.length); tRows(c,R,0,0);
  return (LODGE_WIN_ART=cv);
}
/* a piece standing in the Cellar's brine: the lowest n pixels of each column of it go under, a ripple at the waterline; a piece
   lying flat (the rug) is under the water all over, as the floor is */
function lodgeWet(src,n,flat){
  const w=src.width, h=src.height, [cv,c]=tCanvas(w,h); c.drawImage(src,0,0);
  const img=c.getImageData(0,0,w,h), d=img.data, put=(i,k)=>{const p=PX_RGB[k]; d[i]=p[0]; d[i+1]=p[1]; d[i+2]=p[2];};
  for(let x=0;x<w;x++){
    let low=-1; for(let y=h-1;y>=0;y--)if(d[(y*w+x)*4+3]){low=y; break;}
    if(low<0)continue;
    for(let y=flat?0:Math.max(0,low-n+1);y<=low;y++){const i=(y*w+x)*4; if(!d[i+3])continue;
      const L=d[i]*.3+d[i+1]*.59+d[i+2]*.11, B=tBayer(x,y);
      put(i,!flat&&y===low-n+1?'f':L<20?'t':L<45?'y':B>.5?'u':'y');}
  }
  c.putImageData(img,0,0); return cv;
}
