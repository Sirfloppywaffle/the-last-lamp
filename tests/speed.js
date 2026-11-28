// How much to slow the CPU so a frame-time test means the same on every machine.
// loops.test.js and town.test.js time a frame on "a folded Fold": the page's CPU slowed four times on CI's runner. A slower machine
// (a laptop on battery) slowed four times is slower than that phone, and failed tests the game passes. So the slow-down is scaled by
// this machine's speed against the runner's: a fixed piece of work (the best of five) is timed, and the rate is 4 x the runner's time
// over this machine's, kept between 1 and 8. run.js measures it once and passes it to every test as LL_CPU_RATE.
/* the runner's time for bench(), from CI's log (the "CPU slow-down" line at the top of each slice): 16.2 to 20.5 ms on ubuntu-24.04,
   one busy runner 31.7 (28 Nov 2026, #196); the typical one is the reference. 0 would mean "not known": slow down 4 times */
const REF_MS=16.5;
function bench(){
  let best=Infinity;
  for(let k=0;k<5;k++){
    const t0=process.hrtime.bigint(), a=new Float64Array(4096); let s=0;
    for(let i=0;i<2e6;i++){const j=i&4095; a[j]=Math.sin(i*.001)*.5+a[(i*7)&4095]*.5; s+=a[j];}
    if(s===42)console.log('');
    best=Math.min(best,Number(process.hrtime.bigint()-t0)/1e6);
  }
  return best;
}
function rateFor(ms){return REF_MS?Math.max(1,Math.min(8,+(4*REF_MS/ms).toFixed(2))):4;}
function cpuRate(){return process.env.LL_CPU_RATE?+process.env.LL_CPU_RATE:rateFor(bench());}
module.exports={bench,rateFor,cpuRate,REF_MS};
