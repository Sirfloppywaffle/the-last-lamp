/* ---------------- canvas ---------------- */
const cv=$('#board'), g=cv.getContext('2d');
const dark=document.createElement('canvas'), dg=dark.getContext('2d');
const floorCv=document.createElement('canvas'), fg=floorCv.getContext('2d');
let T=30, DPR=1;
/* short, wide screens (phones held sideways) put the stats and build tools in side columns,
   so the board gets the full height instead of a thin strip */
function applyShape(){
  const w=window.innerWidth, h=window.innerHeight;
  const side=h<500&&w>=600&&w>=h*1.45;
  const app=$('#app');
  if(app.classList.contains('side')!==side)app.classList.toggle('side',side);
}
function layout(){
  DPR=Math.min(2,window.devicePixelRatio||1);
  applyShape();
  const o=bestOrient();
  if(o!==ORIENT){if(F)setOrient(o); else setDims(o);}
  const {W,H}=stageSize();
  if(W<40||H<40)return;
  T=Math.max(14,Math.floor(Math.min((W-2)/COLS,(H-2)/ROWS)));
  cv.style.width=T*COLS+'px'; cv.style.height=T*ROWS+'px';
  const pw=T*COLS*DPR, ph=T*ROWS*DPR;
  cv.width=dark.width=floorCv.width=pw;
  cv.height=dark.height=floorCv.height=ph;
  setArtRes(T*DPR);
  if(F)paintFloor();
  sheetKey=''; modeKey='';
}
function hash(a,b,s){const h=Math.sin(a*127.1+b*311.7+s*74.7)*43758.5453; return h-Math.floor(h);}
