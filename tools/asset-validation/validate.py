from pathlib import Path
from PIL import Image
import json,sys
root=Path(__file__).resolve().parents[2]
assets=root/'assets';manifest=json.loads((assets/'asset-manifest.json').read_text())
errors=[];count=0
for rel in manifest:
 p=root/rel
 if not p.exists():errors.append('missing '+rel);continue
 if p.suffix=='.webp':
  try:
   with Image.open(p) as im:
    if im.format!='WEBP':errors.append('not webp '+rel)
    im.load();count+=1
    if im.width<64 or im.height<64:errors.append('undersized '+rel)
  except Exception as e:errors.append('decode '+rel+' '+str(e))
for n in ['marie','searcher','alchemist','slime','golem','phantom','chimera']:
 j=json.loads((assets/'spritesheets'/f'{n}-v2.json').read_text());im=Image.open(assets/j['image']);fw=j['frameWidth'];fh=j['frameHeight']
 if im.size!=(fw*4,fh*8):errors.append('sheet size '+n)
 for action,frames in j['actions'].items():
  if len(frames)!=4:errors.append('frame count '+n+' '+action)
  for fr in frames:
   if fr['x']+fr['w']>im.width or fr['y']+fr['h']>im.height:errors.append('cropped frame '+n)
print('Verified WebP:',count,'manifest entries:',len(manifest),'v2 sprite sheets:',7,'errors:',len(errors))
for err in errors:print('ERROR',err)
sys.exit(bool(errors))
