/* v13: the descent map (Gemini's design, Claude's review fixes; search "REVIEW(Claude)" for the reasoning behind each fix) */
(()=>{
'use strict';
const SAVEKEY='ll-save-v2';
let COLS=12, ROWS=14, ORIENT='port';
window.devNoDark=false;
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* RNG is Math.random, except while seeded() is drawing a stair roll (seeds, #95): then it is that roll's own stream */
let RNG=Math.random;
const rnd=(a,b)=>a+RNG()*(b-a);
const pick=a=>a[Math.floor(RNG()*a.length)];
const dst=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by);
const TAU=Math.PI*2;
/* shown on the title screen, so it's always clear which build is being played (bump it with each release) */
const GAME_VERSION='21.0.0';
const IS_IPHONE=/iPhone|iPod/.test(navigator.userAgent);
const reduceMotion=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const PAL={tallow:'#EDB45A',brine:'#6AA99F',mad:'#A97CE2',wound:'#DA5A4B',bone:'#E4DDCC'};
/* pull-request previews set window.LL_STORE_NS, so playing a preview never touches the real save */
const STORE_NS=(window.LL_STORE_NS||'');
const store={
  get(k,d){try{const v=localStorage.getItem(STORE_NS+k);return v===null?d:JSON.parse(v);}catch(e){return d;}},
  set(k,v){try{localStorage.setItem(STORE_NS+k,JSON.stringify(v));}catch(e){}}
};

