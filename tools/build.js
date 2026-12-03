// Builds the game: joins the files in src/ into the one page players get.
//   node tools/build.js              writes dist/index.html
//   node tools/build.js <out.html>   writes it somewhere else
// src/game.html is the page. A line that is only "@include <file>" is swapped for that file's text, in place and in order, so
// everything still runs as one page with one shared scope. "@png(art/<file>.png)", anywhere in a line, is swapped for that picture
// as a data URI, so the page stays one file. Nothing is changed, shrunk or reordered on the way.
// dist/ is not in git: the tests, the previews and the live site each build it fresh, so it can never be out of date.
// tools/gamesrc.py reads src/ the same way for the Python tools.
const fs=require('fs'), path=require('path');
const ROOT=path.join(__dirname,'..'), SRC=path.join(ROOT,'src'), DIST=path.join(ROOT,'dist','index.html');
const INCLUDE=/^@include (\S+)$/, PNG=/@png\(([^()\s]+\.png)\)/g, PNG_START=Buffer.from([137,80,78,71,13,10,26,10]), PNG_END=Buffer.from([0,0,0,0,73,69,78,68,174,66,96,130]);

// every file in src/, as its path from there, spelled exactly as on the disk (Windows would take any upper or lower case)
function list(src,dir=''){
  return fs.readdirSync(path.join(src,dir),{withFileTypes:true}).filter(e=>!e.name.startsWith('.')).sort((a,b)=>a.name<b.name?-1:1)
    .flatMap(e=>e.isDirectory()?list(src,dir+e.name+'/'):[dir+e.name]);
}
// a source file's text. Anything that would quietly change the page stops the build instead
function read(src,file){
  const buf=fs.readFileSync(path.join(src,file)), bad=why=>{throw new Error('src/'+file+' '+why);};
  let text; try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buf);}catch(e){bad('is not valid UTF-8: save it as UTF-8');}
  if(text.includes('﻿'))bad('has a hidden byte order mark: save it as UTF-8 without one');
  if(text.includes('�'))bad('has a letter that was lost when it was saved (the question mark in a diamond)');
  if(text.includes('\r'))bad('has Windows line endings: save it with LF');
  if(!text.endsWith('\n'))bad('must end with a new line');
  return text;
}
// a picture, as the page holds it
function picture(src,file){
  const buf=fs.readFileSync(path.join(src,file));
  if(!buf.subarray(0,8).equals(PNG_START))throw new Error('src/'+file+' is not a PNG');
  if(!buf.subarray(-12).equals(PNG_END))throw new Error('src/'+file+' is cut short, or has something after its end: save it again');
  return 'data:image/png;base64,'+buf.toString('base64');
}
// the page's text, and where each of its lines came from: lines[i] is {file, line} for the page's line i+1
function assemble(src=SRC){
  const out=[], lines=[], used=new Set(), files=list(src);
  const find=(file,by)=>{
    if(files.includes(file))return;
    const near=files.find(f=>f.toLowerCase()===file.toLowerCase());
    throw new Error(by+'there is no src/'+file+(near?', only src/'+near+': upper and lower case must match':' (write the path from src/, like css/base.css)'));
  };
  (function add(file,by){
    find(file,by);
    if(used.has(file))throw new Error(by+'src/'+file+' is included twice');
    used.add(file);
    read(src,file).slice(0,-1).split('\n').forEach((l,i)=>{
      const here='src/'+file+':'+(i+1), m=INCLUDE.exec(l);
      if(m){add(m[1],here+': '); return;}
      if(l.includes('@include'))throw new Error(here+': an include must be the whole line, "@include <file>", with one space and nothing else');
      if(/@png/i.test(l.replace(PNG,'')))throw new Error(here+': a picture is written @png(art/<file>.png), with no spaces');
      if(l.includes('data:image/')&&file!=='css/ui-art.css')throw new Error(here+': a picture is a PNG file in src/art/, written @png(art/<file>.png), not pasted in as a data URI');
      out.push(l.replace(PNG,(_,f)=>{find(f,here+': '); used.add(f); return picture(src,f);}));
      lines.push({file:'src/'+file,line:i+1});
    });
  })('game.html','');
  const lost=files.filter(f=>!used.has(f));
  if(lost.length)throw new Error('nothing in the game uses '+lost.map(f=>'src/'+f).join(', '));
  return {html:out.join('\n')+'\n', lines, files:[...used]};
}
function build(out=DIST){
  const {html}=assemble();
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,html);
  return out;
}
module.exports={ROOT,SRC,DIST,assemble,build};
if(require.main===module){
  const out=build(process.argv[2]?path.resolve(process.argv[2]):DIST);
  const hash=require('crypto').createHash('sha256').update(fs.readFileSync(out)).digest('hex');
  console.log(`${path.relative(process.cwd(),out)||out}: ${fs.statSync(out).size} bytes, sha256 ${hash}`);
}
