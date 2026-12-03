// Fast checks that need no browser: the game script must parse, and the traps we've already fallen into
// (AGENTS.md section 6) must not come back. Run: node check.js
const fs=require('fs'), path=require('path'), vm=require('vm');
let page; try{page=require('../tools/build').assemble();}catch(e){console.log('FAIL  the game does not build: '+e.message); process.exit(1);}
const {html,lines}=page;   // the page as built, and the source file and line each of its lines came from
const problems=[], warnings=[];
const at=n=>{const l=lines[n-1]; return l?l.file+':'+l.line:'the built page:'+n;};
const lineOf=(i,s=html)=>s.slice(0,i).split('\n').length, whereOf=(i,s=html)=>at(lineOf(i,s));

// 0. the game is written in src/: an index.html here is an old copy, or an edit made in the old place, which no player would get
if(fs.existsSync(path.join(__dirname,'..','index.html')))problems.push('there is an index.html in the main folder: the game is in src/ now (AGENTS.md section 5). Move the edit there and delete this file');

// 1. every script file parses by itself, so a missing bracket is reported in its own file and not at the end of the page; then every
// inline <script> as a whole (two files that declare the same const or let; 1b looks for functions). start.js opens the game's one shared function and loop.js closes it
let badFile=false;
{const js=page.files.filter(f=>f.endsWith('.js')), inner=fs.readFileSync(path.join(__dirname,'..','src','game.html'),'utf8').split('\n');
  if(js[0]!=='js/core/start.js')problems.push('src/game.html: js/core/start.js must be the first script file, it opens the game\'s one shared function');
  if(js[js.length-1]!=='js/core/loop.js')problems.push('src/game.html: js/core/loop.js must be the last script file, it closes the game\'s one shared function');
  const a=inner.indexOf('<script>'), b=inner.indexOf('</script>'); inner.slice(a+1,b).forEach((l,i)=>{if(!/^@include js\//.test(l))problems.push(`src/game.html:${a+i+2}: between <script> and </script> there is only the list of script files. Put code in one of them`);});}
for(const f of page.files.filter(f=>f.endsWith('.js'))){
  let t=fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
  if(f==='js/core/start.js')t=t.replace('(()=>{','     ');
  if(f==='js/core/loop.js'){const i=t.lastIndexOf('})();'), after=t.slice(i+5).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g,'').trim();
    if(i<0){badFile=true; problems.push('src/js/core/loop.js has lost its last line, })();, which closes the game\'s one shared function'); continue;}
    if(after){badFile=true; problems.push('src/js/core/loop.js has code after })();, outside the game\'s one shared function: '+after.slice(0,60)); continue;}
    t=t.slice(0,i);}
  try{new vm.Script('(function(){"use strict";'+t+'\n})',{filename:'src/'+f});}
  catch(e){badFile=true; const n=/:(\d+)\b/.exec((e.stack||'').split('\n')[0]), last=t.trimEnd().split('\n').length;
    problems.push(`syntax error in src/${f}, line ${n?Math.min(+n[1],last):'?'}: ${e.message}. A file must hold whole functions and tables: if this is the end of the file, a bracket above is not closed`);}
}
const scripts=[...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
if(!scripts.length)problems.push('no inline <script> found');
for(const m of scripts){const first=lineOf(m.index+m[0].indexOf(m[1])); if(!badFile)try{new vm.Script(m[1],{filename:'page',lineOffset:first-1});}catch(e){const n=/^page:(\d+)/.exec(e.stack||''); problems.push(`syntax error at ${at(n?+n[1]:first)}: ${e.message}`);}}
let js=html.replace(/[^\n]/g,' ');                          // the page with everything but the scripts blanked out, so line numbers hold
for(const m of scripts){const i=m.index+m[0].indexOf(m[1]); js=js.slice(0,i)+m[1]+js.slice(i+m[1].length);}
js=js
  .replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g,' '))   // blank out block comments (keep line numbers)
  .replace(/^[ \t]*\/\/.*$/gm,m=>' '.repeat(m.length));            // and whole-line // comments

// 1b. no top-level function is written twice: the page would quietly use the later one. KNOWN: Saltmouth's two townCostText() do the
// same; it goes once the split is done, since taking one out changes the page
{const KNOWN={townCostText:2}, n={}, seen={}, text=html.split('\n'); lines.forEach((l,i)=>{const m=/^(?:async\s+)?function\s*\*?\s*([\w$]+)/.exec(text[i]); if(!m)return;
    n[m[1]]=(n[m[1]]||0)+1; if(n[m[1]]<=(KNOWN[m[1]]||1)){seen[m[1]]=at(i+1); return;}
    problems.push(`function ${m[1]} is written twice: ${seen[m[1]]} and ${at(i+1)}`);});}

// 2. hash(a,b,s) needs all three arguments (with two it returns NaN and things silently vanish)
for(const m of js.matchAll(/\bhash\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)){
  const argc=m[1].split(',').length;
  if(!/function\s+hash/.test(js.slice(Math.max(0,m.index-9),m.index+5))&&argc!==3)problems.push(`${whereOf(m.index,js)}: hash() called with ${argc} argument(s): hash(${m[1].slice(0,60)}) — it takes (a,b,s)`);
}

// 3. no inline on*="…" handlers in markup or markup strings
for(const m of html.matchAll(/\son(click|pointerdown|touchstart|mousedown|load|error)\s*=\s*["']/gi))problems.push(`inline ${m[0].trim()} at ${whereOf(m.index)}: use data- attributes and JS handlers`);

// 4. no external scripts (the game must stay a single self-contained file); fonts are the only outside resource
for(const m of html.matchAll(/<script[^>]*\bsrc=["']([^"']+)/g))problems.push(`${whereOf(m.index)}: external script ${m[1]}: keep the game self-contained`);

// 5. overlays should dismiss on click, not pointerdown (touch ghost-taps)
for(const m of js.matchAll(/\$\(['"]#(mapOverlay|modal|bossCard)['"]\)\.addEventListener\(\s*['"]pointerdown/g))problems.push(`${whereOf(m.index,js)}: #${m[1]} listens on pointerdown: use click (AGENTS.md rule 5)`);

// 5b. a loop over F.foes that hurts must fix its length first (AGENTS.md rule 12): a dying Wretch pushes two skitters onto F.foes,
// and a for...of, a forEach or an i<F.foes.length loop goes on to hit them the moment they appear. Only direct calls are seen
{const body=(i)=>{while(/\s/.test(js[i]))i++; const open=js[i]==='{'; let d=0;
    for(let j=i;j<js.length;j++){const c=js[j]; if('{(['.includes(c))d++; else if('})]'.includes(c)){d--; if(open&&!d)return js.slice(i,j+1);} else if(c===';'&&!d&&!open)return js.slice(i,j+1);}
    return js.slice(i);};
  const hurts=/\b(hurt|killFoe|gridShock)\(/;
  const where=i=>whereOf(i,js)+': ';
  for(const m of js.matchAll(/for\s*\(\s*(?:const|let|var)\s+\w+\s+of\s+F\.foes\s*\)|for\s*\([^;()]*;[^;()]*<\s*F\.foes\.length[^;()]*;[^()]*\)/g))
    if(hurts.test(body(m.index+m[0].length)))problems.push(`${where(m.index)}${m[0].replace(/\s+/g,' ')} calls hurt() and also visits creatures born mid-loop: use for(let i=0,n=F.foes.length;i<n;i++) (AGENTS.md rule 12)`);
  for(const m of js.matchAll(/F\.foes\.forEach\(/g)){let d=0,j=m.index+m[0].length-1; for(;j<js.length;j++){if(js[j]==='(')d++; else if(js[j]===')'&&!--d)break;}
    if(hurts.test(js.slice(m.index,j)))problems.push(`${where(m.index)}F.foes.forEach calls hurt(): use a fixed-length index loop (AGENTS.md rule 12)`);}}

// 6. the placement card must stay out of the stage (AGENTS.md rule 1)
const stage=html.match(/<main class="stage"[\s\S]*?<\/main>/);
if(stage&&/id="modebar"/.test(stage[0]))problems.push('#modebar is inside the stage again: it covered the board in v13 (AGENTS.md rule 1)');

// 7. sizes worth knowing about
const kb=Math.round(Buffer.byteLength(html)/1024);
if(kb>600)warnings.push(`the built page is ${kb} KB: consider whether something can be trimmed`);

// 8. the descent's pixel UI (tools/ui-art.py) is what its sources in art/ui/ make: nobody edited src/css/ui-art.css by hand, and new art was packed
// (Windows has no python3: its python.exe is called python, and "python3" there is the Store's stand-in, which only fails)
{const py=process.platform==='win32'?'python':'python3';
  const r=require('child_process').spawnSync(py,[path.join(__dirname,'..','tools','ui-art.py'),'--check'],{encoding:'utf8'});
  if(r.error||/Python was not found/.test(r.stdout+r.stderr))warnings.push(py+' not found: the ui-art block was not checked');
  else if(r.status!==0)problems.push('src/css/ui-art.css is out of date or edited by hand: run '+py+' tools/ui-art.py ('+(r.stdout+r.stderr).trim()+')');}

// 9. history notes waiting in docs/changes/ (tools/changes.py folds them into docs/HISTORY.md): each is one bullet line
{const dir=path.join(__dirname,'..','docs','changes');
  for(const f of fs.existsSync(dir)?fs.readdirSync(dir):[]){
    if(f==='README.md')continue;
    if(!f.endsWith('.md')){problems.push('docs/changes/'+f+': a note is a .md file');continue;}
    const t=fs.readFileSync(path.join(dir,f),'utf8');
    if(/\r/.test(t)||!/^- \*\*[^\n]+\n?$/.test(t))problems.push('docs/changes/'+f+': a note is one line, starting "- **" (docs/changes/README.md)');}}

// 10. the stair's pixel art keeps to its palette and the style (tools/pixel/style.py, docs/STYLE.md): its colours near the
// set's palette (art/palette.json), not too bright, no stray half-transparent pixels. It needs numpy and Pillow
{const py=process.platform==='win32'?'python':'python3';
  const r=require('child_process').spawnSync(py,[path.join(__dirname,'..','tools','pixel','style.py'),'audit'],{encoding:'utf8'});
  const out=(r.stdout||'')+(r.stderr||'');
  if(r.error||/Python was not found|No module named '(numpy|PIL)/.test(out))warnings.push(py+' with numpy and Pillow not found: the stair art was not checked against its palette');
  else if(r.status!==0){const ls=out.trim().split(/\r?\n/), why=ls.filter(l=>/^FAIL/.test(l));
    problems.push(why.length?'stair art breaks the style (docs/STYLE.md): '+why.join(' | '):'the stair art check did not finish: '+ls[ls.length-1]);}}

for(const w of warnings)console.log('warn  '+w);
if(problems.length){for(const p of problems)console.log('FAIL  '+p); process.exit(1);}
console.log(`static checks ok (${scripts.length} script block, ${kb} KB)`);
