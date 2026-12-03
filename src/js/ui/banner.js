/* ---------------- UI ---------------- */
let bannerTimer=0, hintTimer=0;
function banner(title,cls,sub){
  const b=$('#banner');
  $('#bannerB').textContent=title; $('#bannerS').textContent=sub||'';
  b.className='banner show'+(cls?' is-'+cls:''); /* prefixed so a banner never borrows another element's styles */
  clearTimeout(bannerTimer); if(!tipUp)bannerTimer=setTimeout(()=>b.classList.remove('show'),2300);
}
function hint(txt,ms){
  const h=$('#hint'); h.textContent=txt; h.classList.add('show'); hintMs=ms||1800;
  /* with room under the board (a folded Fold), the hint sits there, as low as it goes, not over the tiles it asks you to tap */
  const room=$('#stage').getBoundingClientRect().bottom-cv.getBoundingClientRect().bottom, hh=h.offsetHeight;
  h.style.bottom=room>=24?Math.max(4,Math.round((room-hh)/2))+'px':'';
  clearTimeout(hintTimer); if(!tipUp)hintTimer=setTimeout(()=>h.classList.remove('show'),hintMs);
}
/* while a tip is being read, a hint or a banner stays where it is and its clock does not run: playtesters read the tip first and
   found the line under it gone (Criss, 10 Nov 2026). It starts counting when the tip is put away, and gets a fair time then */
let tipUp=false, hintMs=1800;
function tipHolds(on){
  if(tipUp===on)return; tipUp=on;
  clearTimeout(hintTimer); clearTimeout(bannerTimer);
  if(on)return;
  const h=$('#hint'), b=$('#banner');
  if(h.classList.contains('show'))hintTimer=setTimeout(()=>h.classList.remove('show'),Math.max(hintMs,2600));
  if(b.classList.contains('show'))bannerTimer=setTimeout(()=>b.classList.remove('show'),2300);
}
/* any tap on the board puts a hint away at once, so it never stands between you and a tile */
function hideHint(){clearTimeout(hintTimer); $('#hint').classList.remove('show');}
/* a ward's full description shows by itself only the first time you pick it; tap the card for it again */
let descSeen=store.get('ll-desc',[]); if(!Array.isArray(descSeen))descSeen=[];
