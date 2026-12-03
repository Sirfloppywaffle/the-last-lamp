// The build (tools/build.js): it joins src/ in order, says where each line came from, and stops on anything that would quietly
// change the page (the review of #228). No browser.
const fs=require('fs'), os=require('os'), path=require('path'), {spawnSync}=require('child_process');
const {assemble,SRC}=require('../../tools/build');
const dirs=[];
const make=o=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'ll-build-')); dirs.push(d);
  for(const f in o){fs.mkdirSync(path.dirname(path.join(d,f)),{recursive:true}); fs.writeFileSync(path.join(d,f),o[f]);} return d;};
const fail=(m,d)=>console.log('FAIL '+m+(d!==undefined?' '+JSON.stringify(d):''));
const stops=(m,o,re)=>{try{assemble(make(o)); fail(m+': it built');}catch(e){if(!re.test(e.message))fail(m,e.message);}};
try{
  const r=assemble(make({'game.html':'a\n@include js/b.js\nd\n','js/b.js':'b\n@include c.js\n','c.js':'c\n'}));
  if(r.html!=='a\nb\nc\nd\n')fail('files are joined in place and in order',r.html);
  if(r.lines.map(l=>l.file+':'+l.line).join()!=='src/game.html:1,src/js/b.js:1,src/c.js:1,src/game.html:3')fail('each line knows where it came from',r.lines);
  for(const l of [' @include b.js','\t@include b.js','@include  b.js','@include\tb.js','@include b.js ','@include my b.js','@include','x @include b.js'])
    stops('an include that is not the whole line: '+JSON.stringify(l),{'game.html':l+'\n','b.js':'b\n'},/src\/game\.html:1: an include must be/);
  stops('a file used twice',{'game.html':'@include b.js\n@include b.js\n','b.js':'b\n'},/src\/game\.html:2: src\/b\.js is included twice/);
  stops('the same file by another path',{'game.html':'@include b.js\n@include ./b.js\n','b.js':'b\n'},/there is no src\/\.\/b\.js/);
  stops('the wrong case',{'game.html':'@include B.js\n','b.js':'b\n'},/only src\/b\.js/);
  stops('a missing file',{'game.html':'a\n@include no.js\n'},/src\/game\.html:2: there is no src\/no\.js/);
  stops('a file outside src/',{'game.html':'@include ../b.js\n'},/there is no/);
  stops('a file that includes the page',{'game.html':'@include b.js\n','b.js':'@include game.html\n'},/included twice/);
  stops('a file nothing includes',{'game.html':'a\n','js/b.js':'b\n'},/nothing in the game uses src\/js\/b\.js/);
  const png=Buffer.from([137,80,78,71,13,10,26,10,1,2,0,0,0,0,73,69,78,68,174,66,96,130]), pic='data:image/png;base64,'+png.toString('base64');
  const p=assemble(make({'game.html':'a="@png(art/x.png)",b="@png(art/x.png)"\n','art/x.png':png,'.DS_Store':'x'}));
  if(p.html!=='a="'+pic+'",b="'+pic+'"\n')fail('a picture is written into the page',p.html);
  const q=assemble(make({'game.html':'a  \n@include js/b.js\n','js/b.js':'"@png(art/x.png)" \n','art/x.png':png}));
  if(q.html!=='a  \n"'+pic+'" \n')fail('a picture in an included file is written in, and a line keeps its last spaces',q.html);
  if(p.lines.length!==1)fail('a picture keeps its line',p.lines);
  stops('a missing picture',{'game.html':'a\n@png(art/x.png)\n'},/src\/game\.html:2: there is no src\/art\/x\.png/);
  stops('a picture in the wrong case',{'game.html':'@png(art/X.png)\n','art/x.png':png},/only src\/art\/x\.png/);
  for(const l of ['@png (art/x.png)','@png( art/x.png)','@png(art/x.jpg)','@png art/x.png','@png(art/x.png','@PNG(art/x.png)'])
    stops('a mistyped picture: '+l,{'game.html':l+'\n','art/x.png':png},/game\.html:1: a picture is written/);
  stops('a picture that is not a PNG',{'game.html':'@png(art/x.png)\n','art/x.png':'no'},/art\/x\.png is not a PNG/);
  stops('a picture cut short',{'game.html':'@png(art/x.png)\n','art/x.png':png.subarray(0,-4)},/art\/x\.png is cut short/);
  stops('a picture pasted into the code',{'game.html':'a="'+pic+'"\n'},/game\.html:1: a picture is a PNG file/);
  stops('a picture pasted into another file',{'game.html':'@include css/a.css\n','css/a.css':pic+'\n'},/css\/a\.css:1: a picture is a PNG file/);
  stops('a picture with something after its end',{'game.html':'@png(art/x.png)\n','art/x.png':Buffer.concat([png,Buffer.from('x')])},/art\/x\.png is cut short/);
  if(!assemble(make({'game.html':'@include css/ui-art.css\n','css/ui-art.css':pic+'\n'})).html.includes(pic))fail('the generated HUD icons may hold data URIs');
  stops('a picture nothing uses',{'game.html':'a\n','art/x.png':png},/uses src\/art\/x\.png/);
  stops('a letter that was lost',{'game.html':'a\ufffd\n'},/lost when it was saved/);
  stops('Windows line endings',{'game.html':'a\r\n'},/Windows line endings/);
  stops('no last new line',{'game.html':'a'},/must end with a new line/);
  stops('a byte order mark',{'game.html':'\ufeffa\n'},/byte order mark/);
  stops('bytes that are not UTF-8',{'game.html':Buffer.from([97,0xff,10])},/not valid UTF-8/);
  // the page the tests play is what the command builds, from any folder
  const out=path.join(make({}),'page.html'), run=spawnSync(process.execPath,[path.join(SRC,'..','tools','build.js'),out],{cwd:os.tmpdir(),encoding:'utf8'});
  if(run.status!==0||fs.readFileSync(out,'utf8')!==assemble().html)fail('node tools/build.js writes the page',run.stderr);
}finally{for(const d of dirs)fs.rmSync(d,{recursive:true,force:true});}
console.log('build: ok unless FAIL above');
