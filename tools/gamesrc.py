"""The game's source, for the Python tools (tools/build.js builds the page itself).

  text()          every file of src/ joined in order, as the page is, with its pictures still written @png(art/<file>.png)
  pix_src()       {group: {key: path of its PNG}}, the stair's pictures, from PIX_SRC's literal and the PIX_SRC.<group>= lines
Standard library only.
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')


def text(file='game.html', inside=()):
    if file in inside:
        raise ValueError('src/%s includes itself' % file)
    with open(os.path.join(SRC, *file.split('/')), encoding='utf8') as f:
        s = f.read()
    return re.sub(r'(?m)^@include (\S+)\n', lambda m: text(m.group(1), inside + (file,)), s)


def png_path(ref):
    """the file a picture's @png(art/<file>.png) names"""
    m = re.fullmatch(r'@png\(([^()\s]+\.png)\)', ref)
    if not m:
        raise ValueError('not a picture: ' + ref[:60])
    return os.path.join(SRC, *m.group(1).split('/'))


def pix_src():
    s = text()
    out = json.loads(re.search(r'const PIX_SRC=(\{.*?\});\n', s).group(1))
    for m in re.finditer(r'^PIX_SRC\.(\w+)=(\{.*?\});$', s, re.M):
        out[m.group(1)] = json.loads(m.group(2))
    return {g: {k: png_path(v) for k, v in d.items()} for g, d in out.items()}
