from pathlib import Path
import numpy as np,wave,math,json
from PIL import Image
R=Path(__file__).resolve().parent.parent;A=R/'assets';rate=22050
SOUNDS={'select':([600,900],.10),'swap':([460,650],.14),'invalid':([250,180],.25),'match':([440,660,880],.24),'match4':([523,784,1047],.25),'match5':([660,988,1320],.28),'explode':([180,120],.34),'fall':([240,340],.18),'laser':([350,1100],.31),'bomb':([150,85],.38),'chain':([390,520,790],.33),'boss':([150,220],.42),'bossHit':([490,160],.29),'ultimate':([392,523,659,784,1046],.8),'win':([523,659,784,1046],.75),'lose':([330,294,247,220],.7),'shuffle':([360,480,720],.3),'click':([490],.07)}
def write(name,data):
 data=(np.clip(data,-1,1)*30000).astype('<i2');path=A/'audio'/name
 with wave.open(str(path),'wb') as wf:wf.setnchannels(1);wf.setsampwidth(2);wf.setframerate(rate);wf.writeframes(data.tobytes())
for name,(tones,length)in SOUNDS.items():
 N=int(rate*length);t=np.arange(N)/rate;out=np.zeros(N,dtype=float)
 for i,f in enumerate(tones):
  start=i*length/(len(tones)*1.8);idx=t>=start;s=t[idx]-start;d=length-start
  env=np.exp(-5*s/d)*(1-np.exp(-90*s))
  wave_=np.sin(2*np.pi*(f*s+f*.16*s*s))*env
  if name in ('bomb','explode','boss'):
   rng=np.random.default_rng(17+i);wave_+=rng.standard_normal(len(s))*.22*np.exp(-11*s/d)
  out[idx]+=wave_*(.55/len(tones))
 out*=.72
 write(f'{name}.wav',out)
# Original 16s music: self-composed non-copyrighted ambient melody; no borrowing.
length=16;n=rate*length;t=np.arange(n)/rate;mix=np.zeros(n)
melody=[(0,4),(2,4),(4,5),(7,4),(12,3),(9,5),(7,4),(4,4),(2,4),(5,4),(9,4),(7,4),(4,6),(0,6),(-3,4),(0,4)]
scale=1
for k,(semitone,beats) in enumerate(melody):
 start=k*.95;end=min(start+.87,length)
 if start>=length:break
 idx1=int(start*rate);idx2=int(end*rate);dur=(idx2-idx1)/rate;ts=np.arange(idx2-idx1)/rate
 freq=220*2**(semitone/12)
 env=(1-np.exp(-28*ts))*np.exp(-3*ts/dur)*.16
 mix[idx1:idx2]+= (np.sin(2*np.pi*freq*ts)+.3*np.sin(2*np.pi*2*freq*ts))*env
for i,chord in enumerate([0,5,7,4]):
 start=i*4;idx1=start*rate;idx2=min((start+4)*rate,n);tt=np.arange(idx2-idx1)/rate
 for sem in [chord-12,chord-5,chord]:
  f=110*2**(sem/12);env=np.minimum(1,tt*2)*np.minimum(1,(4-tt)*.9)
  mix[idx1:idx2]+=np.sin(2*np.pi*f*tt)*env*.022
write('bgm-original.wav',mix)
paths=list(A.rglob('*.webp'))+list((A/'audio').rglob('*.wav'))+list((A/'spritesheets').rglob('*.json'))+list((A/'icons').rglob('*.png'))
(A/'asset-manifest.json').write_text(json.dumps(['./'+str(p.relative_to(R)).replace('\\','/') for p in paths],ensure_ascii=False),encoding='utf-8')
print('wav:',len(SOUNDS)+1,'asset files:',len(paths))
