// Runs the whole suite: static checks first, then every t/*.test.js in a headless browser.
//   node run.js                 everything
//   node run.js --only map      just tests whose name contains "map"
//   node run.js --shots         keep going and print where screenshots went
//   node run.js --shard 2/6     the 2nd of 6 equal slices (CI runs the slices side by side; see checks.yml)
//   node run.js --save-timings  after a full run, write each test's time to timings.json, which --shard balances by
// A test fails if it exits non-zero, prints "FAIL", or the guard reports a page/console error.
const {spawnSync}=require('child_process'), fs=require('fs'), path=require('path');
const {build}=require('./hook');
const args=process.argv.slice(2), arg=k=>args.includes(k)?args[args.indexOf(k)+1]:null;
const only=arg('--only'), shard=arg('--shard');

if(!shard||shard.startsWith('1/')){
  const check=spawnSync(process.execPath,[path.join(__dirname,'check.js')],{stdio:'inherit'});
  if(check.status!==0&&!only){console.error('\nStatic checks failed; fix those first.'); process.exit(1);}
}

const {hooked,raw}=build();
/* the frame-time tests' CPU slow-down, scaled to this machine (speed.js) */
const {bench,rateFor,REF_MS}=require('./speed');
const benchMs=bench(), cpuRate=process.env.LL_CPU_RATE||String(rateFor(benchMs));
console.log(`CPU slow-down for frame times: x${cpuRate} (bench ${benchMs.toFixed(2)} ms here, ${REF_MS} ms on CI)`);
const shotsRoot=path.join(__dirname,'.build','shots'); fs.mkdirSync(shotsRoot,{recursive:true});
let tests=fs.readdirSync(path.join(__dirname,'t')).filter(f=>f.endsWith('.test.js')).filter(f=>!only||f.includes(only)).sort()
  .map(f=>({f,name:f.replace('.test.js',''),part:null}));
if(shard){
  /* Slices are balanced by the times in timings.json (a test not in it counts 5 s). The longest tests are cut into parts,
     each of which runs some of the test's screens (LL_PART=k/n, read by the test itself). Longest first, each onto the
     lightest slice so far: the same files always give the same slices. */
  const [k,n]=shard.split('/').map(Number);
  if(!(n>=1&&k>=1&&k<=n)){console.error('--shard wants k/n, like 2/6'); process.exit(1);}
  const PARTS={devices:4};
  let secs={}; try{secs=JSON.parse(fs.readFileSync(path.join(__dirname,'timings.json'),'utf8'));}catch(e){}
  const items=[];
  for(const t of tests){const m=PARTS[t.name]||1, w=(secs[t.name]||5)/m;
    for(let i=1;i<=m;i++)items.push({...t,part:m>1?i+'/'+m:null,w});}
  items.sort((a,b)=>b.w-a.w||(a.name+a.part<b.name+b.part?-1:1));
  const load=Array(n).fill(0), mine=[];
  for(const it of items){const j=load.indexOf(Math.min(...load)); load[j]+=it.w; if(j===k-1)mine.push(it);}
  tests=mine.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  console.log(`Slice ${k}/${n}: ${tests.length} tests, about ${load[k-1].toFixed(0)}s`);
}
const results=[]; const t0=Date.now();
for(const {f,name,part} of tests){
  const shots=path.join(shotsRoot,name); fs.mkdirSync(shots,{recursive:true});
  const s=Date.now(), label=name+(part?' '+part:'');
  const r=spawnSync(process.execPath,['-r',path.join(__dirname,'guard.js'),path.join(__dirname,'t',f),hooked,shots],
    {cwd:shots,encoding:'utf8',env:{...process.env,LL_RAW:raw,LL_CPU_RATE:cpuRate,...(part?{LL_PART:part}:{})},timeout:10*60*1000,maxBuffer:64*1024*1024});
  const out=(r.stdout||'')+(r.stderr||'');
  const bad=out.split('\n').filter(l=>/^(FAIL|PAGEERR|CONSOLEERR)\b/.test(l.trim()));
  const pass=r.status===0&&!bad.length;
  results.push({name:label,pass,secs:((Date.now()-s)/1000).toFixed(1),bad,out,status:r.status,signal:r.signal});
  console.log((pass?'✓':'✗')+' '+label.padEnd(16)+' '+results.at(-1).secs+'s'+(pass?'':'  ← '+(bad[0]||('exit '+r.status+(r.signal?' '+r.signal:'')))));
}
const failed=results.filter(r=>!r.pass);
for(const r of failed){console.log('\n──── '+r.name+' output ────\n'+r.out.split('\n').slice(-40).join('\n'));}
console.log(`\n${results.length-failed.length}/${results.length} passed in ${((Date.now()-t0)/1000).toFixed(0)}s. Screenshots: ${shotsRoot}`);
fs.writeFileSync(path.join(__dirname,'.build','results.json'),JSON.stringify(results.map(({out,...r})=>r),null,1));
if(args.includes('--save-timings')){
  if(only||shard){console.error('--save-timings needs a full run (no --only or --shard)'); process.exit(1);}
  const o={}; for(const r of results)o[r.name]=+r.secs;
  fs.writeFileSync(path.join(__dirname,'timings.json'),JSON.stringify(o,null,1)+'\n');
}
process.exit(failed.length?1:0);
