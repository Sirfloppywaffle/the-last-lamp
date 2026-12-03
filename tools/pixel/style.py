"""The stair's palette, and a check that new pixel art keeps to it (docs/STYLE.md).

  python tools/pixel/style.py palette --set floor:heart [src/game.html]
      learn a set's palette again from the art in the game, when Criss approves that set's new art, and write art/palette.json
      and art/palette.png (a swatch sheet); every other set is kept exactly as it is. Repeat --set for more. Without --set,
      every set is learned again: one per floor with art (its tiles and props), creatures, pieces (lamps, wards, marks), and a
      proposed palette for each floor without art yet: the Nave's turned to that floor's own hue (FLOORS[].hue), same lightness
      and colourfulness. The same art always gives the same file, and new art moves only its own set. The file is reviewed like
      code.
  python tools/pixel/style.py check <png> [<png> ...] --set <set>
      does a piece keep to the style: its colours near the set's palette, no half-transparent pixels, not too bright, not too
      many colours. Prints what it found; exits 1 if a rule fails. --snap <out.png> writes it with every colour moved to the
      nearest in the palette (and alpha made whole), which usually fixes a PixelLab piece that drifted.
  python tools/pixel/style.py audit [src/game.html]
      check every piece of stair art already in src/game.html against its set. npm run check runs this.

Sets: floor:cistern, floor:ossuary, floor:nave, floor:throat, floor:heart, descent:carry, descent:mirror, descent:binding, descent:cast, descent:smother, descent:winch, descent:bones, descent:map (a descent's sheet each, ruled as a floor),
creatures, pieces. Needs numpy and Pillow.
On Windows call Python as python; on Linux and macOS, python3.
"""
import argparse, base64, io, json, os, re, sys, zlib
import numpy as np
from PIL import Image

ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PALETTE=os.path.join(ROOT,'art','palette.json')
FLOOR_KEYS=['cistern','ossuary','nave','throat','heart']          # FLOORS order; a floor's art is tiles.<key> and props.<key>
SIZES={'floor':24,'creatures':56,'pieces':80}
# the rules, by the kind of set. off: the share of a piece's pixels that may sit far (ΔE over FAR) from every palette colour.
# bright: the most a piece's mean brightness (HSV value, 0 to 1) may be; the stair is lit by one lamp. cols: the most colours.
# semi: the most half-transparent pixels (a share of the opaque ones); the art is either there or not.
FAR=12.0
RULES={'floor':{'off':.05,'bright':.40,'cols':160,'semi':.08},
       'creatures':{'off':.05,'bright':.55,'cols':160,'semi':.02},
       'pieces':{'off':.08,'bright':.85,'cols':160,'semi':.02}}
# pieces that lie on the path see-through on purpose (the floor shows through them): their half-clear pixels are the design
TRANSLUCENT={'wards.salt','wards.trap','marks.tangle'}
# a creature's effects (PIX_SRC.fx, since step 10: the Primordial's motes) are light, as the glow is: checked against the creatures'
# colours but not for brightness, and left out when the palette is learned, so a few bright motes do not pull the creatures' colours
LIGHT_GROUPS={'fx'}

# ---- colour: sRGB <-> CIE Lab (D65), and LCh for turning a hue ----
def _lin(c): return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def _gam(c): return np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
M=np.array([[.4124564,.3575761,.1804375],[.2126729,.7151522,.0721750],[.0193339,.1191920,.9503041]]); MI=np.linalg.inv(M)
WP=np.array([.95047,1.,1.08883])
def _f(t): return np.where(t>(6/29)**3,np.cbrt(t),t/(3*(6/29)**2)+4/29)
def _fi(t): return np.where(t>6/29,t**3,3*(6/29)**2*(t-4/29))
def lab(rgb):
    xyz=_lin(np.asarray(rgb,float)/255)@M.T/WP; f=_f(xyz)
    return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def rgb(lab_):
    L,a,b=lab_[...,0],lab_[...,1],lab_[...,2]; fy=(L+16)/116
    xyz=np.stack([_fi(fy+a/500),_fi(fy),_fi(fy-b/200)],-1)*WP
    return np.clip(np.round(_gam(xyz@MI.T)*255),0,255).astype(int)
def hexs(c): return '#%02x%02x%02x'%tuple(int(v) for v in c)
def unhex(h): h=h.lstrip('#'); return [int(h[i:i+2],16) for i in (0,2,4)]

# ---- the art in src/game.html ----
def stair_art(html):
    """every stair image: {(group,key): PIL image}, from PIX_SRC's literal and the PIX_SRC.<group>= lines after it"""
    s=open(html,encoding='utf8').read(); out={}
    def add(g,obj):
        for k,v in obj.items():
            if isinstance(v,str) and v.startswith('data:image/png'):
                out[(g,k)]=Image.open(io.BytesIO(base64.b64decode(v.split(',',1)[1]))).convert('RGBA')
    m=re.search(r'const PIX_SRC=(\{.*?\});\n',s)
    for g,obj in json.loads(m.group(1)).items(): add(g,obj)
    for mm in re.finditer(r'^PIX_SRC\.(\w+)=(\{.*?\});$',s,re.M): add(mm.group(1),json.loads(mm.group(2)))
    return out
def set_of(g,k):
    if g in ('tiles','props','rifts'): return 'floor:'+k   # rifts: each floor's rift alive (step 11)
    if g=='descents': return 'descent:'+k   # a descent's sheet (step 12: the Carry's drowned stair), its own palette, ruled as a floor
    if g in ('foes','fx'): return 'creatures'   # fx: a creature's effects (the Primordial's aura, step 10)
    return 'pieces'
def kind(st): return 'floor' if st.startswith(('floor:','descent:')) else st

def opaque(im):
    a=np.asarray(im.convert('RGBA')); m=a[...,3]>0; return a[m][:,:3], a[...,3][m]

# ---- learning a palette: k-means in Lab, seeded so the same art gives the same palette ----
def kmeans(X,k,seed=7,iters=25):
    rng=np.random.default_rng(seed); X=X[rng.permutation(len(X))[:60000]]
    C=[X[rng.integers(len(X))]]
    for _ in range(1,k):                                            # k-means++ seeding
        d=np.min(((X[:,None,:]-np.array(C)[None])**2).sum(-1),1); C.append(X[rng.choice(len(X),p=d/d.sum())])
    C=np.array(C)
    for _ in range(iters):
        lab_=np.argmin(((X[:,None,:]-C[None])**2).sum(-1),1)
        for j in range(k):
            if (lab_==j).any(): C[j]=X[lab_==j].mean(0)
    return C[np.argsort(C[:,0])]                                   # dark to light

def learn(html,only=None):
    """every set's palette from the art in html; with only (a list of sets), those sets learned again and every other set kept as
    art/palette.json has it, proposals included"""
    art=stair_art(html); sets={}
    # every piece counts the same when its set's palette is learned, however big its sheet: a small ward's few colours would
    # otherwise be lost under the floors and the creature sheets. Each piece draws its sample from its own seed (its name), so new
    # art moves only its own set: with one stream for all (until 29 Nov 2026), the Throat's new tiles shifted every later piece's
    # sample and every set came out a little different, enough to fail the Bellringer's lamp
    for (g,k),im in art.items():
        st=set_of(g,k)
        if (only and st not in only) or g in LIGHT_GROUPS: continue
        rng=np.random.default_rng(zlib.crc32((g+'.'+k).encode()))
        px=opaque(im)[0]; sets.setdefault(st,[]).append(px[rng.choice(len(px),min(len(px),4000),replace=False)] if len(px) else px)
    if only:
        for st in only:
            if st not in sets: sys.exit('no art in the game for %s yet; sets with art: %s'%(st,', '.join(sorted({set_of(g,k) for g,k in art}))))
    pal={}
    for st,chunks in sorted(sets.items()):
        X=lab(np.concatenate(chunks)); n=SIZES[kind(st)]
        pal[st]={'colors':[hexs(c) for c in rgb(kmeans(X,n))],'from':'the approved art'}
    if only:
        old=load()
        for st in only: old[st]=pal[st]
        return old
    # a floor with no art yet: the Nave's palette with the Nave's own hue (its blues, within 50 degrees of FLOORS[2].hue) turned to
    # the new floor's hue, saturation and value kept; lamplight, bone and grey stay as they are, since every floor shares them
    import colorsys
    hues=[int(h) for h in re.findall(r"name:'[^']+',hue:(\d+)",open(html,encoding='utf8').read())]
    base=pal.get('floor:nave')
    for i,k in enumerate(FLOOR_KEYS):
        st='floor:'+k
        if st in pal or not base: continue
        out=[]
        for h in base['colors']:
            r,g,b=[v/255 for v in unhex(h)]; hh,ss,vv=colorsys.rgb_to_hsv(r,g,b)
            if ss>.12 and abs((hh*360-hues[2]+180)%360-180)<=50: hh=((hh*360+hues[i]-hues[2])%360)/360
            out.append(hexs([round(c*255) for c in colorsys.hsv_to_rgb(hh,ss,vv)]))
        pal[st]={'colors':out,'from':"proposed: the Nave's blues turned from hue %d to %d; its lamplight and greys kept"%(hues[2],hues[i])}
    return pal

def swatch(pal,path):
    rows=list(pal.items()); w=48*12; h=0
    for st,p in rows: h+=22+16*((len(p['colors'])+47)//48)
    im=Image.new('RGB',(w,h+8),(12,13,16)); from PIL import ImageDraw; d=ImageDraw.Draw(im); y=4
    for st,p in rows:
        d.text((6,y),st+'  ('+p['from']+')',fill=(220,210,190)); y+=16
        for i,c in enumerate(p['colors']):
            x=(i%48)*12; yy=y+(i//48)*16; d.rectangle([x+1,yy,x+11,yy+13],fill=tuple(unhex(c)))
        y+=16*((len(p['colors'])+47)//48)+6
    im.save(path)

# ---- the check ----
def load():
    with open(PALETTE,encoding='utf8') as f: return json.load(f)
def check(im,st,pal=None,name=None):
    pal=pal or load(); P=lab(np.array([unhex(h) for h in pal[st]['colors']])); R=dict(RULES[kind(st)])
    if name in TRANSLUCENT: R['semi']=1
    if name and name.split('.')[0] in LIGHT_GROUPS: R['bright']=1
    px,al=opaque(im)
    if not len(px): return {'ok':True,'notes':['empty']}
    X=lab(px); d=np.sqrt(((X[:,None,:]-P[None])**2).sum(-1)).min(1)
    v=px.max(1)/255
    r={'cols':int(len(np.unique(px,axis=0))),'off':float((d>FAR).mean()),'bright':float(v.mean()),'semi':float(((al>0)&(al<255)).mean()),'dE':float(np.percentile(d,95))}
    fails=[]
    if r['off']>R['off']: fails.append('%.0f%% of its pixels are far from the %s palette (the most is %.0f%%)'%(100*r['off'],st,100*R['off']))
    if r['bright']>R['bright']: fails.append('too bright: mean %.2f (the most for %s is %.2f)'%(r['bright'],kind(st),R['bright']))
    if r['cols']>R['cols']: fails.append('%d colours (the most is %d)'%(r['cols'],R['cols']))
    if r['semi']>R['semi']: fails.append('%.1f%% half-transparent pixels (the most is %.1f%%)'%(100*r['semi'],100*R['semi']))
    r['ok']=not fails; r['fails']=fails; return r
def snap(im,st,pal=None):
    pal=pal or load(); Pr=np.array([unhex(h) for h in pal[st]['colors']]); P=lab(Pr)
    a=np.array(im.convert('RGBA')); m=a[...,3]>0
    X=lab(a[m][:,:3]); j=np.sqrt(((X[:,None,:]-P[None])**2).sum(-1)).argmin(1)
    a[m,:3]=Pr[j]; a[...,3]=np.where(a[...,3]>=128,255,0); a[a[...,3]==0]=0
    return Image.fromarray(a.astype(np.uint8),'RGBA')

def line(name,r):
    return '%-4s %-26s cols %4d  far %5.1f%%  bright %.2f  half-clear %4.1f%%%s'%('ok' if r['ok'] else 'FAIL',name[:26],r['cols'],100*r['off'],r['bright'],100*r['semi'],'' if r['ok'] else '  <- '+'; '.join(r['fails']))

def main():
    ap=argparse.ArgumentParser(); sub=ap.add_subparsers(dest='cmd',required=True)
    p=sub.add_parser('palette'); p.add_argument('html',nargs='?',default=os.path.join(ROOT,'src','game.html'))
    p.add_argument('--set',action='append',help='learn only this set again (repeat for more); every other set is kept as it is')
    c=sub.add_parser('check'); c.add_argument('png',nargs='+'); c.add_argument('--set',required=True); c.add_argument('--snap')
    a=sub.add_parser('audit'); a.add_argument('html',nargs='?',default=os.path.join(ROOT,'src','game.html')); a.add_argument('-v',action='store_true',help='every piece, not only those that fail')
    o=ap.parse_args()
    if o.cmd=='palette':
        pal=learn(o.html,o.set); os.makedirs(os.path.dirname(PALETTE),exist_ok=True)
        with open(PALETTE,'w',encoding='utf8',newline='\n') as f:
            f.write('{\n'+',\n'.join(' %s: {"from": %s,\n  "colors": %s}'%(json.dumps(k),json.dumps(v['from']),json.dumps(v['colors'])) for k,v in pal.items())+'\n}\n')
        swatch(pal,os.path.join(ROOT,'art','palette.png')); print('wrote art/palette.json and art/palette.png:',', '.join('%s %d'%(k,len(v['colors'])) for k,v in pal.items()))
    elif o.cmd=='check':
        pal=load()
        if o.set not in pal: sys.exit('no set %s; sets: %s'%(o.set,', '.join(pal)))
        bad=0
        for f in o.png:
            im=Image.open(f); r=check(im,o.set,pal); print(line(os.path.basename(f),r)); bad+=not r['ok']
            if o.snap:
                out=o.snap if len(o.png)==1 else os.path.splitext(o.snap)[0]+'-'+os.path.basename(f)
                snap(im,o.set,pal).save(out); print('     snapped to the palette:',out,'->',line('',check(Image.open(out),o.set,pal)).split(None,1)[1])
        sys.exit(1 if bad else 0)
    else:
        pal=load(); bad=0
        for (g,k),im in stair_art(o.html).items():
            r=check(im,set_of(g,k),pal,g+'.'+k); bad+=not r['ok']
            if not r['ok'] or o.v: print(line(g+'.'+k,r))
        print('stair art: %s'%('every piece keeps to its palette' if not bad else '%d piece(s) break the style (docs/STYLE.md)'%bad))
        sys.exit(1 if bad else 0)

if __name__=='__main__': main()
