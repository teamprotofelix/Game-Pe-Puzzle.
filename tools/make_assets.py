from PIL import Image,ImageDraw,ImageFilter,ImageEnhance,ImageOps
from pathlib import Path
import cairosvg, math, random, json, io, wave, struct
R=Path(__file__).resolve().parent.parent; A=R/'assets'; random.seed(17)
def webp(img,path,q=88):
 p=A/path;p.parent.mkdir(parents=True,exist_ok=True);img.save(p,'WEBP',quality=q,method=2)
def svg_image(s,w=256,h=256):return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=w,output_height=h))).convert('RGBA')
def tile_svg(kind, hue, glyph):
 shapes={'sensor':'<circle cx="128" cy="128" r="39" fill="none" stroke="#fff" stroke-width="12"/><circle cx="128" cy="128" r="12" fill="#fff"/><path d="M128 68V48 M128 188v20 M68 128H48 M188 128h20" stroke="#fff" stroke-width="9"/>',
 'control':'<rect x="84" y="84" width="88" height="88" rx="13" fill="none" stroke="#fff" stroke-width="11"/><path d="M108 108h40v40h-40z M96 66v19 M128 66v19 M160 66v19 M96 171v20 M128 171v20 M160 171v20 M66 96h19 M66 128h19 M171 128h20" fill="none" stroke="#fff" stroke-width="9"/>',
 'drive':'<path d="M112 58l-38 73h48l-8 69 68-98h-49l18-44z" fill="#fff" stroke="#fff2" stroke-width="5"/>',
 'comm':'<path d="M128 194V120 M91 194h74 M100 168l28-48 28 48 M96 103q32-36 64 0 M75 80q53-59 106 0" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/><circle cx="128" cy="120" r="11" fill="#fff"/>',
 'material':'<path d="M128 48l66 40v80l-66 40-66-40V88z M62 88l66 40 66-40 M128 128v80" stroke="#fff" stroke-width="11" fill="none" stroke-linejoin="round"/>',
 'energy':'<path d="M101 52h54l18 60-47 92-43-92z M98 113h55 M128 60l-13 56 31 13-19 59" stroke="#fff" stroke-width="9" fill="none" stroke-linejoin="round"/>'}
 body=shapes[kind]
 return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><radialGradient id="g" cx=".3" cy=".18" r=".96"><stop stop-color="#ffffff" stop-opacity=".9"/><stop offset=".18" stop-color="{hue}"/><stop offset=".7" stop-color="{hue}"/><stop offset="1" stop-color="#0b153c"/></radialGradient><linearGradient id="edge" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="{hue}"/><stop offset="1" stop-color="#071028"/></linearGradient></defs><ellipse cx="128" cy="224" rx="95" ry="18" fill="#010e20" opacity=".35"/><path d="M62 20H194 Q221 20 236 48V208 Q225 234 196 236H58Q20 226 20 197V60Q20 20 62 20Z" fill="#07162d" stroke="#dffaff" stroke-width="8"/><rect x="30" y="30" width="196" height="196" rx="39" fill="url(#g)" stroke="url(#edge)" stroke-width="12"/><path d="M54 64 Q73 39 107 44" fill="none" stroke="#fff" stroke-width="9" opacity=".8" stroke-linecap="round"/><path d="M58 201Q132 224 199 192" fill="none" stroke="#e0fbff" opacity=".38" stroke-width="8"/>{body}<circle cx="204" cy="53" r="8" fill="#fff" opacity=".8"/></svg>'''
tiles=[('sensor','#2bcdd6'),('control','#1b93fa'),('drive','#ffb629'),('comm','#54d886'),('material','#a45dff'),('energy','#ff578e')]
for name,color in tiles:
 im=svg_image(tile_svg(name,color,''),256,256);webp(im,f'tiles/{name}.webp',92)
# Powerup icons drawn distinct, no emoji
sp=[('laser','#28e2f8','<path d="M41 130h174 M128 43v170" stroke="#fff" stroke-width="17"/><circle cx="128" cy="128" r="24" fill="#fff"/>'),
('bomb','#fa6b6b','<circle cx="122" cy="140" r="63" fill="#16233d" stroke="#fff" stroke-width="13"/><path d="M153 91L181 50l20 18" fill="none" stroke="#fff" stroke-width="14"/>'),
('chain','#8b8dff','<path d="M108 89L87 110Q54 142 92 164Q108 174 132 150 M150 165l22-19Q207 113 165 90Q147 80 127 103 M104 128h50" stroke="#fff" stroke-width="17" fill="none" stroke-linecap="round"/>'),
('scanner','#39a5ff','<circle cx="120" cy="120" r="63" fill="none" stroke="#fff" stroke-width="13"/><path d="M163 165l41 40 M81 119h76 M119 80v79" stroke="#fff" stroke-width="13"/>'),
('prism','#e77dff','<path d="M128 54L195 117 128 208 61 117z" fill="#fff" opacity=".78"/><path d="M128 54V208 M61 117h134" stroke="#761da1" stroke-width="8"/>'),
('hammer','#edc375','<path d="M75 76h96v45H75z M127 120v88" stroke="#fff" stroke-width="19" stroke-linecap="round" fill="none"/><path d="M64 76h118v40H64z" stroke="#fff" stroke-width="9" fill="#6e4a30"/>'),
('markush','#a976ff','<path d="M128 51l67 39v78l-67 39-67-39V90z M61 90l67 39 67-39 M128 129v78" stroke="#fff" stroke-width="10" fill="none"/><circle cx="128" cy="129" r="16" fill="#fff"/>')]
for name,color,shape in sp:
 s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><radialGradient id="a"><stop stop-color="#ffffff"/><stop offset=".27" stop-color="{color}"/><stop offset="1" stop-color="#122244"/></radialGradient></defs><circle cx="128" cy="128" r="116" fill="#0a183b" stroke="{color}" stroke-width="11"/><circle cx="128" cy="128" r="99" fill="url(#a)" opacity=".85"/>{shape}<circle cx="70" cy="54" r="15" fill="#fff" opacity=".45"/></svg>'
 webp(svg_image(s,256,256),f'specials/{name}.webp',92)
# Boss illustrations, unique original SVG monsters, entirely transparent
bosses={
'slime':('''<path d="M58 150Q31 122 58 82Q91 45 129 66Q170 29 204 91Q242 158 206 197Q173 236 98 215Q31 223 58 150Z" fill="url(#body)" stroke="#8ff5ee" stroke-width="9"/><path d="M86 85q51-47 94 1" fill="none" stroke="#eaffff" opacity=".7" stroke-width="11"/><ellipse cx="99" cy="145" rx="17" ry="25" fill="#fff"/><ellipse cx="166" cy="145" rx="17" ry="25" fill="#fff"/><path d="M102 143l10 5 M160 143l-10 5" stroke="#0e2c4e" stroke-width="11"/><path d="M113 181q22 16 46-1" fill="none" stroke="#122a4b" stroke-width="8"/><path d="M88 72L83 41l34 17 17-37 17 36 39-17-11 40" fill="#ffd864" stroke="#fff1a3" stroke-width="7"/>''','#36cdd8'),
'golem':('''<path d="M91 63L164 57l26 31-8 79-29 44H95l-34-45 1-74Z" fill="url(#body)" stroke="#e6b665" stroke-width="10"/><path d="M58 95L25 101 15 158l45 24 M191 92l34 11 19 59-52 17" fill="url(#body)" stroke="#e4b878" stroke-width="9"/><path d="M84 215l-9 20h54v-26 M169 216l12 19h-46l-3-30" fill="#5b6680" stroke="#e6b665" stroke-width="8"/><path d="M78 107l42 9-26 22M171 107l-42 9 26 22" stroke="#ffe58c" stroke-width="11" fill="#f9a84c"/><path d="M108 154L150 154l-21 42z" fill="#22e7ff" stroke="#d8ffff" stroke-width="7"/><path d="M119 59l-20 47 28 6" stroke="#283454" stroke-width="6" fill="none"/>''','#b58b62'),
'phantom':('''<path d="M125 22Q61 23 39 115Q12 180 42 216l34-31 19 42 31-27 33 30 24-43 34 25q37-73-13-141Q172 22 125 22Z" fill="url(#body)" stroke="#d8adff" stroke-width="9"/><path d="M43 157q39-13 58-52l28 22 31-22q31 43 57 52" fill="none" stroke="#c465ff" stroke-width="14"/><path d="M78 124l37 7-20 17M173 124l-37 7 20 17" fill="#fff" stroke="#f3afff" stroke-width="8"/><path d="M90 177q40 21 75-1" fill="none" stroke="#8b43d5" stroke-width="8"/><circle cx="128" cy="72" r="20" fill="#e9afff" opacity=".75"/>''','#55318b'),
'chimera':('''<path d="M36 151Q27 96 84 65L110 40 148 55 177 38Q230 72 225 139l-27 63-74 34-70-38Z" fill="url(#body)" stroke="#ffbc7c" stroke-width="9"/><path d="M83 66L52 12l55 40 M176 65l37-53-17 74" fill="#f2b35f" stroke="#fff5c8" stroke-width="8"/><path d="M62 122l54 11-29 18 M196 122l-54 11 29 18" fill="#fffbe3" stroke="#ea8fff" stroke-width="8"/><path d="M100 171l29-17 29 17-28 38Z" fill="#130d3d" stroke="#fa8aff" stroke-width="8"/><path d="M105 174l10 20 10-24 10 23 9-19" fill="#fff"/><path d="M50 192l-36 40 62-13 M198 192l37 40-64-13" fill="url(#body)" stroke="#ffad85" stroke-width="8"/><path d="M128 34V7" stroke="#fff" stroke-width="8"/>''','#9c4ada')}
for name,(shape,col) in bosses.items():
 s=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><radialGradient id="body" cx=".32" cy=".22"><stop stop-color="#ffffff"/><stop offset=".17" stop-color="{col}"/><stop offset=".84" stop-color="#283155"/><stop offset="1" stop-color="#101427"/></radialGradient></defs><ellipse cx="130" cy="235" rx="95" ry="13" fill="#060e24" opacity=".3"/>{shape}</svg>'''
 webp(svg_image(s,512,512),f'bosses/{name}.webp',92)
# Extract 3 user-requested original heroine sprites from generated character sheet
hero_source=R/'tools'/'hero-trio-source.png'
if hero_source.exists():
 sheet=Image.open(hero_source).convert('RGBA')
 for i,name in enumerate(['marie','searcher','alchemist']):
  l=round(i*sheet.width/3);r=round((i+1)*sheet.width/3)
  im=sheet.crop((l,0,r,sheet.height));a=im.getchannel('A'); bbox=a.getbbox();im=im.crop(bbox) if bbox else im
  im.thumbnail((500,740),Image.Resampling.LANCZOS)
  webp(im,f'characters/{name}.webp',90)
else:
 for name in ['marie','searcher','alchemist']:
  if not (A/'characters'/f'{name}.webp').exists():
   raise FileNotFoundError(f'Missing original character WebP for {name}; include assets/characters or provide tools/hero-trio-source.png')
# 8 animation actions x 4 frames spritesheets, with actual pose transformations and effects per frame
ACTIONS=['idle','cheer','attack','power','ultimate','hurt','win','lose']
for category,names in [('characters',['marie','searcher','alchemist']),('bosses',list(bosses))]:
 for name in names:
  source=Image.open(A/category/f'{name}.webp').convert('RGBA'); side=176;canvas=Image.new('RGBA',(side*4,side*len(ACTIONS)))
  for ai,action in enumerate(ACTIONS):
   for frame in range(4):
    tile=Image.new('RGBA',(side,side)); layer=source.copy(); layer.thumbnail((184 if category=='characters' else 202,197),Image.Resampling.LANCZOS)
    scale=1+((frame-1.5)*.032 if action in ['cheer','power','ultimate','win'] else math.sin(frame*1.5)*.018)
    if action=='hurt': angle=[-10,11,-8,0][frame]
    elif action in ['attack','power','ultimate']:angle=[-8,8,15,-2][frame]
    elif action=='lose':angle=[-5,-18,-34,-35][frame]
    else:angle=[-2,1,3,-1][frame]
    if scale!=1:layer=layer.resize((max(1,round(layer.width*scale)),max(1,round(layer.height*scale))),Image.Resampling.LANCZOS)
    layer=layer.rotate(angle,Image.Resampling.BICUBIC,expand=True)
    x=(side-layer.width)//2 +([0,5,10,0][frame] if action in ('attack','ultimate') else 0)
    y=side-layer.height-6 + ([-1,-5,-3,0][frame] if action in ['idle','cheer','win'] else 0)
    tile.alpha_composite(layer,(x,y)) if x>=0 and y>=0 and x+layer.width<=side and y+layer.height<=side else tile.paste(layer,(x,y),layer)
    d=ImageDraw.Draw(tile,'RGBA'); cx=side//2;cy=side//2
    if action in ['attack','power','ultimate']:
     rad=40+frame*28;clr=(68,232,255,255) if category=='characters' else (239,114,252,255)
     for k in range(3):d.arc((cx-rad-k*5,cy-rad-k*4,cx+rad+k*5,cy+rad+k*4),start=210+frame*12,end=355+frame*12,fill=clr,width=3)
     if action=='ultimate':
      for k in range(4):d.ellipse((cx+math.cos(k*1.57+frame)*rad-4,cy+math.sin(k*1.57+frame)*rad-4,cx+math.cos(k*1.57+frame)*rad+4,cy+math.sin(k*1.57+frame)*rad+4),fill=(255,226,143,230))
    if action in ['cheer','win']:
     for k in range(9):
      xx=(k*41+frame*19)%side; yy=(k*67+frame*29)%side
      d.polygon([(xx,yy-5),(xx+3,yy),(xx,yy+5),(xx-3,yy)],fill=(255,223,124,245))
    if action=='hurt':d.arc((19,18,side-18,side-18),70,270,fill=(255,74,111,210),width=8)
    if action=='lose':tile=Image.blend(tile,Image.new('RGBA',(side,side),(12,22,50,0)),0.1)
    canvas.alpha_composite(tile,(frame*side,ai*side))
  rel=f'spritesheets/{name}.webp';webp(canvas,rel,85)
  metadata={'image':rel,'frameWidth':side,'frameHeight':side,'columns':4,'actions':{action:[{'x':f*side,'y':a*side,'w':side,'h':side,'durationMs':140 if action not in ['idle','lose'] else 230} for f in range(4)] for a,action in enumerate(ACTIONS)}}
  (A/'spritesheets'/f'{name}.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf-8')
# atmospheric 4 world sceneries, procedural painted landscapes
pal=[('#0c2550','#167591','#41d5d7','#a4ecdc'),('#131941','#42508e','#ae8de9','#c8ddf9'),('#20133f','#68478f','#ec86d3','#cbb1ef'),('#1b1c38','#b66756','#ffdb9a','#f4af7c')]
for idx,(top,bot,mtn,highlight) in enumerate(pal):
 W,H=1100,700;im=Image.new('RGBA',(W,H));p=ImageDraw.Draw(im)
 from PIL import ImageColor
 t=ImageColor.getrgb(top);b=ImageColor.getrgb(bot)
 for y in range(H):
  frac=y/H;p.line([(0,y),(W,y)],fill=tuple(round(t[k]*(1-frac)+b[k]*frac) for k in range(3))+(255,))
 p.ellipse((680,35,910,265),fill=ImageColor.getrgb(highlight)+(50,))
 for j in range(100):
  x=random.randrange(W);y=random.randrange(0,400);r=random.randint(1,3);p.ellipse((x,y,x+r,y+r),fill=(255,255,255,random.randint(50,160)))
 for layer in range(4):
  ybase=300+layer*90;coords=[(0,H)];
  for x in range(-100,W+150,100):coords.append((x,ybase+random.randrange(-120,95)))
  coords.append((W,H));base=ImageColor.getrgb(mtn); shade=tuple(max(0,int(c*(.35+layer*.15))) for c in base)+(255,)
  p.polygon(coords,fill=shade)
 # floating fortress / library / crystals per world
 for j in range(13):
  x=random.randrange(70,W-90);y=random.randrange(300,580);ww=random.randrange(55,125)
  if idx==0:
   p.rectangle((x,y-60,x+ww,y+4),fill=(169,236,242,110),outline=(232,253,253,130),width=3)
   p.polygon([(x-8,y-62),(x+ww//2,y-130),(x+ww+8,y-62)],fill=(183,247,242,230))
  elif idx==1:
   p.rectangle((x,y-68,x+ww,y),fill=(128,137,202,145),outline=(216,230,255,190),width=3)
   for k in range(4):p.line((x+10+k*int(ww/4),y-60,x+10+k*int(ww/4),y-7),fill=(222,218,252,200),width=7)
   p.line((x-10,y-75,x+ww+10,y-75),fill=(234,226,255,210),width=7)
  elif idx==2:
   p.polygon([(x+ww//2,y-120),(x+ww,y-15),(x+ww//2,y+18),(x,y-15)],fill=(174,85,246,135),outline=(242,172,255,255))
  else:
   p.rectangle((x,y-68,x+ww,y),fill=(182,120,108,180),outline=(255,207,143,220),width=4)
   p.polygon([(x-8,y-68),(x+ww//2,y-112),(x+ww+8,y-68)],fill=(253,218,152,240))
 # a luminous path
 for k in range(5):
  y=H-45-k*54;xc=W//2+int(math.sin(k*.85)*200);p.ellipse((xc-140,y-15,xc+140,y+24),fill=(214,230,255,65))
 im=im.filter(ImageFilter.GaussianBlur(.48));webp(im,f'backgrounds/world{idx+1}.webp',87)
# title background is a visually coherent new scene avoiding faux official logo
im=Image.open(A/'backgrounds/world1.webp').convert('RGBA');overlay=Image.new('RGBA',im.size,(0,0,0,0));d=ImageDraw.Draw(overlay)
for j in range(24):
 x=random.randint(0,1090);y=random.randint(0,670);rad=random.randint(7,37);d.ellipse((x-rad,y-rad,x+rad,y+rad),outline=(90,234,251,95),width=3)
im=Image.alpha_composite(im,overlay);webp(im,'backgrounds/title.webp',88)
# 8 obstacle icons drawn using their own glyph + colors
obstacles=[('lock','#a4c2ec','M75 115V90a53 53 0 0 1 106 0v25 M70 114h116v93H70z'),('ice','#94e6fa','M128 38V216 M42 128h172 M61 62l134 134 M196 62L61 196'),('fog','#b4bcda','M52 157q-25-45 28-65q15-55 57-27q55-20 78 30q25 44-25 78H61'),('crystal','#e9a4ff','M126 35L206 122l-79 99-77-99z'),('ink','#a798d9','M126 42q-58 69-65 117q1 64 66 64q68 0 66-65q-5-48-67-116'),('shield','#f4d5a0','M128 40L209 76l-11 100-70 48-71-48L47 76z'),('chain','#9dc7ff','M67 80L96 52l48 47-24 26 M116 156l35 35 40-42-35-35'),('seal','#e79ec7','M128 44l23 48 53 8-39 38 8 57-45-26-45 26 8-57-39-38 53-8z')]
for name,col,path in obstacles:
 webp(svg_image(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><circle cx="128" cy="128" r="110" fill="#0d1b39" stroke="{col}" stroke-width="10"/><path d="{path}" fill="none" stroke="{col}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/></svg>'),f'obstacles/{name}.webp')
# 24 frame effects exported as separate WebPs with transparent alpha
for k in range(24):
 im=Image.new('RGBA',(256,256));d=ImageDraw.Draw(im,'RGBA');rad=14+(k%8)*14;cx=128;cy=128
 if k<8: 
  d.ellipse((cx-rad,cy-rad,cx+rad,cy+rad),outline=(118,244,255, max(30,255-k*25)),width=max(2,15-k))
 elif k<16:
  for j in range(10):
   a=j*math.pi/5+k*.12;rr=rad+40;xx=cx+math.cos(a)*rr;yy=cy+math.sin(a)*rr
   d.polygon([(xx,yy-12),(xx+7,yy),(xx,yy+12),(xx-7,yy)],fill=(255,217,122,220))
 else:
  d.line((35,cy+math.sin(k)*30,219,cy-math.sin(k)*30),fill=(230,120,255,215),width=15)
  d.ellipse((cx-rad,cy-rad,cx+rad,cy+rad),outline=(253,193,255,140),width=7)
 webp(im,f'effects/fx_{k:02}.webp',82)
# 34 native UI pictograms
uiicons=['play','pause','home','map','star','trophy','book','settings','sound','music','hint','retry','next','back','check','close','shield','heart','energy','clock','target','moves','shuffle','medal','gift','rank','unlock','save','download','upload','info','warning','sparkle','swords']
for i,name in enumerate(uiicons):
 im=Image.new('RGBA',(128,128));d=ImageDraw.Draw(im)
 c=[(39,215,232),(249,201,111),(159,121,247),(242,113,174)][i%4]
 d.ellipse((7,7,121,121),fill=(8,24,57,232),outline=c+(255,),width=7)
 if name in ['play','next']: d.polygon([(49,32),(100,64),(49,96)],fill=(255,255,255))
 elif name=='pause':d.rounded_rectangle((46,34,59,94),radius=5,fill='white');d.rounded_rectangle((73,34,86,94),radius=5,fill='white')
 elif name in ['close','back']: d.line([(38,38),(90,90)],fill='white',width=12);d.line([(90,38),(38,90)],fill='white',width=12)
 elif name in ['star','sparkle']:d.regular_polygon((64,64,39),5,rotation=270,fill=(255,230,135))
 elif name in ['clock','retry','shuffle']:d.arc((30,30,98,98),40,330,fill='white',width=10);d.polygon([(84,43),(104,48),(95,66)],fill='white')
 elif name in ['book','map']:d.polygon([(23,32),(61,42),(64,97),(23,87)],fill='white');d.polygon([(66,42),(104,32),(104,87),(66,97)],fill=(196,230,255))
 elif name in ['heart']: d.polygon([(63,99),(27,63),(33,40),(50,34),(64,48),(80,34),(98,42),(100,62)],fill='white')
 else:
  d.rounded_rectangle((36,35,92,93),radius=12,outline='white',width=9)
  d.line((45,66,81,66),fill='white',width=8)
 webp(im,f'ui/{name}.webp',88)
# PWA icons rendered as blue gradient, C badge
for w in [192,512]:
 im=Image.new('RGBA',(w,w),(10,27,69,255));d=ImageDraw.Draw(im)
 d.rounded_rectangle((w*.07,w*.07,w*.93,w*.93),radius=int(w*.23),fill=(20,89,151),outline=(117,243,255),width=max(5,int(w*.03)))
 d.ellipse((w*.2,w*.2,w*.8,w*.8),outline=(253,210,129),width=max(10,int(w*.065)))
 d.line([(w*.49,w*.25),(w*.49,w*.75)],fill=(255,255,255),width=max(8,int(w*.055)))
 d.line([(w*.29,w*.5),(w*.7,w*.5)],fill=(255,255,255),width=max(8,int(w*.055)))
 webp(im,f'icons/icon-{w}.webp',90)
# all images report and sprite metadata sanity
paths=list(A.rglob('*.webp'));report={'webpCount':len(paths),'webpBytes':sum(p.stat().st_size for p in paths),'characters':3,'bosses':4,'tiles':6,'powerups':7,'obstacles':8,'effectFrames':24,'uiIcons':len(uiicons),'spritesheetFrames':7*8*4}
for p in paths:
 with Image.open(p) as z:z.verify()
(R/'tools'/'asset-validation'/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(report)
