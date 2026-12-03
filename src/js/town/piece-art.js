const TOWN_PIECE_ART={};
/* one piece's picture and the glow letters it burns (only a piece with light has any), and where its light falls: the middle of
   what burns, in its rows */
function townPieceArt(id,g,mir){
  g=g|0; const key=id+g+(mir?'m':''); if(TOWN_PIECE_ART[key])return TOWN_PIECE_ART[key];
  const D=TOWN_DECOS[id]; let R=(g&&(TOWN_PIECE_TURN[D.art]||{})[g])||TOWN_PIECE_ROWS[D.art];
  /* a facing drawn only as its mirror: the same rows read from the right */
  if(mir)R=R.map(r=>[...r].reverse().join(''));
  const [cv,c]=tCanvas(R[0].length,R.length); tRows(c,R,0,0);
  let em=null, gx=0, gy=0, n=0;
  if(D.light){for(let y=0;y<R.length;y++)for(let x=0;x<R[y].length;x++)if('abc'.includes(R[y][x])){gx+=x; gy+=y; n++;}
    if(n){const [e,ec]=tCanvas(cv.width,cv.height); tRows(ec,R,0,0,null,'abc'); em=e;}}
  return (TOWN_PIECE_ART[key]={cv,em,lx:n?Math.round(gx/n):cv.width>>1,ly:n?Math.round(gy/n):cv.height>>1});
}
