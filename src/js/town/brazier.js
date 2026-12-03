/* the brazier: a fire basket on an iron post; the A1 flame (TOWN_FIRE.brazier, 16 by 15) burns in its basket, BRZ_FLAME above
   the tile's top, the basket BRZ_Y */
const BRZ_Y=16-TOWN_BRAZIER_ROWS.length, BRZ_FLAME=BRZ_Y+5-15;
function townBrazier(){const R=TOWN_BRAZIER_ROWS, [cv,c]=tCanvas(16,R.length); tRows(c,R,0,0); return cv;}
