// Builds the game: joins the files in src/ into the one page players get.
//   node tools/build.js              writes dist/index.html
//   node tools/build.js <out.html>   writes it somewhere else
// src/game.html is the page. A line that is only "@include <file>" is swapped for that file's text, in place and in order, so
// everything still runs as one page with one shared scope. Nothing is changed, shrunk or reordered on the way.
// dist/ is not in git: the tests, the previews and the live site each build it fresh, so it can never be out of date.
const fs=require('fs'), path=require('path');
const ROOT=path.join(__dirname,'..'), SRC=path.join(ROOT,'src'), DIST=path.join(ROOT,'dist','index.html');
const INCLUDE=/^@include (\S+)$/;

// the page's text, and where each of its lines came from: lines[i] is {file, line} for the page's line i+1
function assemble(src=SRC){
  const out=[], lines=[], used=new Set();
  (function add(file){
    if(used.has(file))throw new Error(file+' is included twice');
    used.add(file);
    const full=path.resolve(src,file);
    if(!full.startsWith(path.resolve(src)+path.sep))throw new Error(file+' is outside src/');
    const text=fs.readFileSync(full,'utf8');
    if(text.includes('\r'))throw new Error('src/'+file+' has Windows line endings: save it with LF');
    if(!text.endsWith('\n'))throw new Error('src/'+file+' must end with a new line');
    text.slice(0,-1).split('\n').forEach((l,i)=>{
      const m=INCLUDE.exec(l);
      if(m)add(m[1]); else {out.push(l); lines.push({file:'src/'+file,line:i+1});}
    });
  })('game.html');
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
