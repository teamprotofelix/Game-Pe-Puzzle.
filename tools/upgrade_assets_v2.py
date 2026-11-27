"""Create self-contained playable v2 WebP sprite assets from shipped original art and new original Marie poses."""
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
from pathlib import Path
import math,random,json
random.seed(2602)
R=Path(__file__).resolve().parents[1]
A=R/'assets'
POSE=Path('/mnt/data/a_clean_transparent_background_illustration_sheet.png')
POSES=[]
if POSE.exists():
    sheet=Image.open(POSE).convert('RGBA')
    w,h=sheet.size
    for iy in range(2):
        for ix in range(2):
            p=sheet.crop((ix*w//2,iy*h//2,(ix+1)*w//2,(iy+1)*h//2))
            alpha=p.getchannel('A')
            bbox=alpha.point(lambda v:255 if v>9 else 0).getbbox()
            # Keep only the dominant connected alpha subject per quadrant. This removes
            # small fragments from a neighboring pose bleeding across the cell edge.
            import numpy as np
            from scipy.ndimage import label, binary_dilation
            ar=np.asarray(alpha)
            ids,num=label(ar>20)
            if num:
                sizes=np.bincount(ids.ravel());sizes[0]=0
                dominant=ids==sizes.argmax()
                keep=binary_dilation(dominant,iterations=5)
                aa=np.array(p)
                aa[:,:,3]=np.where(keep,aa[:,:,3],0)
                p=Image.fromarray(aa,'RGBA')
                bbox=p.getchannel('A').getbbox()
            POSES.append(p.crop(bbox) if bbox else p)

def fit(im,cell=256,scale=.98):
    im=im.convert('RGBA'); b=im.getchannel('A').getbbox()
    if b:im=im.crop(b)
    target=int(cell*scale)
    rat=min(target/im.width,target/im.height)
    im=im.resize((max(1,int(im.width*rat)),max(1,int(im.height*rat))),Image.Resampling.LANCZOS)
    out=Image.new('RGBA',(cell,cell));out.alpha_composite(im,((cell-im.width)//2,(cell-im.height)//2));return out

def save(img,path,quality=88):
    path.parent.mkdir(parents=True,exist_ok=True)
    img.save(path,'WEBP',quality=quality,method=5)

def circle_ring(draw,cx,cy,r,color,width=3,start=0,end=355):
    draw.arc((cx-r,cy-r,cx+r,cy+r),start,end,fill=color,width=width)

for k,src in [('marie',A/'characters/marie.webp'),('searcher',A/'characters/searcher.webp'),('alchemist',A/'characters/alchemist.webp'),('slime',A/'bosses/slime.webp'),('golem',A/'bosses/golem.webp'),('phantom',A/'bosses/phantom.webp'),('chimera',A/'bosses/chimera.webp')]:
    origin=Image.open(src).convert('RGBA')
    ishero=k in ('marie','searcher','alchemist')
    seq={'idle':0,'cheer':3,'attack':1,'power':2,'ultimate':2,'hurt':0,'win':3,'lose':0}
    actions=list(seq)
    atlas=Image.new('RGBA',(1024,2048),(0,0,0,0))
    metas={}
    color={'marie':(45,236,237),'searcher':(69,171,255),'alchemist':(181,93,255),'slime':(45,227,234),'golem':(247,160,58),'phantom':(151,82,255),'chimera':(255,74,153)}[k]
    for ri,action in enumerate(actions):
        metas[action]=[]
        for col in range(4):
            base=POSES[seq[action]] if k=='marie' and POSES else origin
            orig=fit(base,256,.96 if ishero else .90)
            # Four frames use morph/transforms, cropped and precisely centered in identical cells.
            sw=1+([0,.023,-.018,.013][col] if action not in ('attack','hurt') else [0,.04,.09,-.025][col]);
            sh=1+([0,-.018,.024,.006][col] if action not in ('attack','hurt') else [0,-.025,.025,0][col]);
            nw=int(orig.width*sw);nh=int(orig.height*sh)
            if (nw,nh)!=(256,256):
                layer=orig.resize((nw,nh),Image.Resampling.BICUBIC)
                place=Image.new('RGBA',(256,256));place.alpha_composite(layer,((256-nw)//2,(256-nh)//2))
            else:place=orig.copy()
            if action in ('attack','power','ultimate'):
                dx=[-9,-2,8,2][col]
            else:dx=[0,1,0,-1][col]
            dy=[0,-3,-5,-2][col] if action in ('idle','cheer','win') else [2,0,-2,0][col]
            placed=Image.new('RGBA',(256,256));placed.alpha_composite(place,(dx,dy))
            tile=Image.new('RGBA',(256,256));
            effect=Image.new('RGBA',(256,256));d=ImageDraw.Draw(effect,'RGBA')
            if action in ('attack','power','ultimate'):
                strength={'attack':.75,'power':.9,'ultimate':1.0}[action]
                for j in range(7):
                    an=(j/7*math.tau+col*.27)
                    rr=76+(j%3)*18 + col*4
                    x=int(128+math.cos(an)*rr);y=int(112+math.sin(an)*rr)
                    d.ellipse((x-2-j%2,y-2-j%2,x+3+j%2,y+3+j%2),fill=(*color,int(160*strength)))
                for j in range(2):
                    circle_ring(d,128,119,90+j*14,(*color,125),3,start=(col*40+j*85)%360,end=(col*40+j*85+145)%360)
                if action=='attack':
                    d.arc((6,25,249,217),-80+col*22,45+col*22,fill=(*color,200),width=5)
                    d.arc((10,31,245,207),-90+col*22,36+col*22,fill=(255,255,255,160),width=2)
            if action in ('cheer','win'):
                for j in range(10):
                    x=random.randrange(12,245);y=random.randrange(8,240);r=random.randint(2,5)
                    d.polygon([(x,y-r),(x+r//2,y),(x,y+r),(x-r//2,y)],fill=(*color,190))
            if action=='hurt':
                d.ellipse((80,90,176,174),fill=(255,64,99,28))
                if col==2:d.arc((28,30,227,225),60,290,fill=(255,100,148,200),width=5)
            if action=='lose':
                d.ellipse((35,209,220,235),fill=(34,24,64,85))
            glow=effect.filter(ImageFilter.GaussianBlur(9))
            tile.alpha_composite(glow);tile.alpha_composite(placed);tile.alpha_composite(effect)
            atlas.alpha_composite(tile,(col*256,ri*256))
            metas[action].append({'x':col*256,'y':ri*256,'w':256,'h':256,'durationMs':(95 if action in ('attack','power','hurt') else 160 if action=='idle' else 130)})
    save(atlas,A/'spritesheets'/f'{k}-v2.webp',quality=87)
    (A/'spritesheets'/f'{k}-v2.json').write_text(json.dumps({'image':f'spritesheets/{k}-v2.webp','frameWidth':256,'frameHeight':256,'columns':4,'actions':metas},indent=2),encoding='utf-8')
    print('sprite',k,(A/'spritesheets'/f'{k}-v2.webp').stat().st_size)

# 18 genuinely encoded WebP block states used by game renderer.
for kind in ['sensor','control','drive','comm','material','energy']:
    im=Image.open(A/'tiles'/f'{kind}.webp').convert('RGBA').resize((256,256),Image.Resampling.LANCZOS)
    col={'sensor':(0,234,244),'control':(56,177,255),'drive':(255,110,169),'comm':(99,255,174),'material':(185,99,255),'energy':(255,205,66)}[kind]
    for variant in ['selected','charged','frozen']:
        out=Image.new('RGBA',(320,320));draw=Image.new('RGBA',(320,320));d=ImageDraw.Draw(draw,'RGBA')
        if variant=='selected':
            for r in (146,152):circle_ring(d,160,160,r,(*col,200),3)
            for j in range(10):
                a=(j+.3)*math.tau/10;x=int(160+150*math.cos(a));y=int(160+150*math.sin(a));d.ellipse((x-4,y-4,x+4,y+4),fill=(255,251,205,240))
        elif variant=='charged':
            for j in range(6):
                a=j*math.tau/6;r=150;x=int(160+r*math.cos(a));y=int(160+r*math.sin(a));
                d.line([(160,160),(x,y)],fill=(*col,115),width=3)
            for r in (130,150):circle_ring(d,160,160,r,(255,245,194,130),4,start=40,end=290)
        else:
            d.ellipse((16,16,304,304),fill=(148,232,255,46))
            d.line([(30,200),(90,157),(142,182),(174,90),(250,36)],fill=(220,250,255,200),width=5)
            d.line([(142,182),(192,246),(276,258)],fill=(220,250,255,175),width=3)
        out.alpha_composite(draw.filter(ImageFilter.GaussianBlur(12)));out.alpha_composite(im.resize((304,304),Image.Resampling.LANCZOS),(8,8));out.alpha_composite(draw)
        save(out,A/'tiles'/f'{variant}-{kind}.webp',quality=88)

# Match-impact animation, rendered as transparent radial spark frames.
for i in range(16):
    im=Image.new('RGBA',(384,384));d=ImageDraw.Draw(im,'RGBA')
    progress=i/15
    cx=cy=192
    r=25+progress*153
    fade=int((1-progress)**.55*230)
    for j in range(3):
        rr=r+j*3
        d.arc((cx-rr,cy-rr,cx+rr,cy+rr), (i*9+j*90)%360, (i*9+j*90+150)%360,fill=(255,233,155,max(0,fade-j*32)),width=max(1,int((1-progress)*9)))
    for j in range(24):
        a=j*math.tau/24+i*.035;dd=r*(.72+(j%6)*.055)
        x=int(cx+math.cos(a)*dd);y=int(cy+math.sin(a)*dd)
        sz=max(1,int(4*(1-progress)+1))
        d.ellipse((x-sz,y-sz,x+sz,y+sz),fill=((80,241,255) if j%3 else (255,215,109))+(fade,))
    save(im,A/'effects'/f'impact_{i:02d}.webp',quality=88)

# Original hand-composited menu adornment ribbons.
for i,c in enumerate([(72,230,249),(255,211,116),(182,119,255),(255,111,176)]):
    im=Image.new('RGBA',(512,256));d=ImageDraw.Draw(im,'RGBA')
    for j in range(25):
        x=random.randrange(28,480);y=random.randrange(14,243);r=random.randrange(2,11)
        d.polygon(((x,y-r),(x+r//3,y),(x,y+r),(x-r//3,y)),fill=c+(random.randrange(70,240),))
    for rr in (69,88,110):d.arc((256-rr,128-rr//2,256+rr,128+rr//2),30,310,fill=c+(110,),width=3)
    save(im,A/'ui'/f'constellation_{i}.webp')
print('v2 assets generated')
