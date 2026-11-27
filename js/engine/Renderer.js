import {TYPES} from '../puzzle/Board.js';
const now=()=>performance.now();
export class Renderer {
 constructor(canvas,assets){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.assets=assets;this.grid=[];this.phase=null;this.selected=null;this.hint=null;this.particles=[];this.active=false;this.screenShake=0;this.reduced=false;this.hovered=null;this.drag=null;this.animationStart=now();this.last=now();this.frame=this.frame.bind(this);this.fighters=null;this.actorActions={hero:{action:"idle",until:0},boss:{action:"idle",until:0}}}
 bindFighters(heroCanvas,bossCanvas,getNames){this.fighters={heroCanvas,bossCanvas,getNames}}
 action(actor,action,duration=600){this.actorActions[actor]={action,until:now()+duration}}
 drawFighters(t){if(!this.fighters)return;const {heroCanvas,bossCanvas,getNames}=this.fighters;const names=getNames();for(const [side,canvas,name] of [['hero',heroCanvas,names.hero],['boss',bossCanvas,names.boss]]){if(!canvas||!name)continue;const img=this.assets.get(`sheet:${name}`);if(!img)continue;const ctx=canvas.getContext('2d');if(canvas.width!==256)canvas.width=256;if(canvas.height!==256)canvas.height=256;ctx.clearRect(0,0,256,256);const st=this.actorActions[side];const action=t>=st.until?'idle':st.action;const actions=['idle','cheer','attack','power','ultimate','hurt','win','lose'];const row=actions.indexOf(action);const col=Math.floor(t/(action==='idle'?225:120))%4;ctx.drawImage(img,col*256,row*256,256,256,0,0,256,256)}}
 setGrid(grid){this.grid=grid;this.resize()}
 resize(){if(!this.grid.length)return;const w=this.grid[0].length,h=this.grid.length;if(this.canvas.width!==w*88)this.canvas.width=w*88;if(this.canvas.height!==h*88)this.canvas.height=h*88;this.canvas.style.aspectRatio=`${w}/${h}`;this.canvas.style.maxHeight='min(100%, 65dvh)'}
 start(){if(this.active)return;this.active=true;this.last=now();requestAnimationFrame(this.frame)}
 stop(){this.active=false}
 setPhase(type,duration=220,extra={}){this.phase={type,start:now(),duration,...extra}}
 finishPhase(){this.phase=null}
 setDrag(drag){this.drag=drag}
 clearDrag(){const drag=this.drag;this.drag=null;return drag}
 cellMetrics(){const rect=this.canvas.getBoundingClientRect();const sx=rect.width/(this.canvas.offsetWidth||rect.width||1),sy=rect.height/(this.canvas.offsetHeight||rect.height||1);const width=this.canvas.clientWidth*sx,height=this.canvas.clientHeight*sy;return {left:rect.left+this.canvas.clientLeft*sx,top:rect.top+this.canvas.clientTop*sy,width,height,cellW:width/(this.grid[0]?.length||1),cellH:height/(this.grid.length||1)}}
 burst(cells,color='#89f8fe'){if(this.reduced)return;for(const [r,c] of cells){for(let j=0;j<4;j++){const angle=(Math.PI*2*j)/4+Math.random()*1.2;this.particles.push({x:c+0.5,y:r+0.5,vx:Math.cos(angle)*(2+Math.random()*2),vy:Math.sin(angle)*(2+Math.random()*2),birth:now(),life:360+Math.random()*280,color,size:1+Math.random()*3})}}if(this.particles.length>280)this.particles.splice(0,this.particles.length-280)}
 frame(t){if(!this.active)return;const dt=Math.min(60,t-this.last);this.last=t;this.draw(t,dt);this.drawFighters(t);requestAnimationFrame(this.frame)}
 draw(t){const g=this.grid;if(!g.length)return;const ctx=this.ctx,C=this.canvas.width/g[0].length,R=this.canvas.height/g.length;ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
  const grad=ctx.createLinearGradient(0,0,0,this.canvas.height);grad.addColorStop(0,'#06213e');grad.addColorStop(1,'#121b41');ctx.fillStyle=grad;ctx.fillRect(0,0,this.canvas.width,this.canvas.height);
  const phase=this.phase;const p=phase?Math.max(0,Math.min(1,(t-phase.start)/phase.duration)):1;
  ctx.save();if(this.screenShake>0&&!this.reduced){ctx.translate((Math.random()-.5)*this.screenShake,(Math.random()-.5)*this.screenShake);this.screenShake=Math.max(0,this.screenShake-.5)}
  // Paint every cell first, then stationary tiles, then moving tiles above the board.
  const same=(q,r,c)=>q?.r===r&&q?.c===c;
  const ease=p=>1-Math.pow(1-p,3);
  const motion=this.drag || (phase?.type==='exchange'?{...phase,progress:phase.from+(phase.to-phase.from)*ease(p)}:null);
  const moving=motion?.a&&motion?.b&&motion.progress>0;
  const pair=Boolean(motion?.pair);
  for(let r=0;r<g.length;r++)for(let c=0;c<g[r].length;c++){
   ctx.fillStyle=(r+c)%2?'#102a4d':'#143355';ctx.fillRect(c*C+1,r*R+1,C-2,R-2);
  }
  if(motion?.b&&g[motion.b.r]?.[motion.b.c]){
   ctx.fillStyle=pair?'#7ce8ff30':'#ff688c35';ctx.fillRect(motion.b.c*C+2,motion.b.r*R+2,C-4,R-4);
   ctx.strokeStyle=pair?'#8efaff':'#ff8099';ctx.lineWidth=3;ctx.strokeRect(motion.b.c*C+3,motion.b.r*R+3,C-6,R-6);
  }
  const drawTile=(r,c)=>{
   const z=g[r][c];if(!z)return;
   let x=c*C,y=r*R,pulse=(Math.sin(t/390+r*.8+c*.6)+1)/2;
   const exploding=phase?.type==='explode'&&phase.cells?.some(q=>q[0]===r&&q[1]===c);
   if(exploding&&p>.62)return;
   let drawY=y,drawX=x;
   if(phase?.type==='fall'&&Number.isFinite(z.fromR)){drawY=(z.fromR+(r-z.fromR)*ease(p))*R;if(p>.83)drawY+=Math.sin((p-.83)/.17*Math.PI)*4;}
   const held=same(motion?.a,r,c),partner=pair&&same(motion?.b,r,c);
   if(moving&&(held||partner)){const dir=held?1:-1;drawX+=dir*(motion.b.c-motion.a.c)*C*motion.progress;drawY+=dir*(motion.b.r-motion.a.r)*R*motion.progress;}
   const isPicked=same(this.selected,r,c)||held,isHovered=same(this.hovered,r,c),isHint=this.hint?.some(q=>same(q,r,c));
   let scale=.92+Math.sin(t/540+z.id)*.008;
   if(isPicked)scale=held&&moving?1.03:.99;
   if(isHint&&!held)scale=.96+Math.sin(t/190)*.06;
   if(exploding){scale*=1+Math.sin(p*Math.PI)*.25;ctx.globalAlpha=Math.max(0,Math.min(1,(.7-p)/.3))}
   const w=C*scale,h=R*scale,xx=drawX+(C-w)/2,yy=drawY+(R-h)/2;
   const variant=(isPicked||isHovered||isHint)?'selected':z.special?'charged':z.overlay?.kind==='ice'?'frozen':null;
   const image=(variant&&this.assets.get(`${variant}:${z.type}`))||this.assets.get(`tile:${z.type}`);
   if(image){ctx.shadowColor=held?'#fff2a2':TYPES.indexOf(z.type)%2?'#70bdff':'#78eeed';ctx.shadowBlur=held?15:2+4*pulse;ctx.drawImage(image,xx,yy,w,h);ctx.shadowBlur=0}else{ctx.fillStyle='#55a3d8';ctx.fillRect(xx,yy,w,h)}
   ctx.globalAlpha=1;
   // Special emblems, obstacle overlays and selection follow the moving sprite.
   if(z.special){const kind=z.special.startsWith('laser')?'laser':z.special;const spec=this.assets.get(`power:${kind}`);if(spec){ctx.globalAlpha=.92;ctx.drawImage(spec,drawX+C*.14,drawY+R*.14,C*.72,R*.72);ctx.globalAlpha=1}ctx.strokeStyle='#ffe9a4';ctx.lineWidth=4;ctx.strokeRect(drawX+7,drawY+7,C-14,R-14)}
   if(z.overlay){const overlay=this.assets.get(`overlay:${z.overlay.kind}`);if(overlay){ctx.globalAlpha=z.overlay.kind==='fog'?.63:.89;ctx.drawImage(overlay,drawX+3,drawY+3,C-6,R-6);ctx.globalAlpha=1}}
   if(isPicked||isHint){ctx.strokeStyle=isPicked?'#ffed9e':'#8efaff';ctx.lineWidth=4;ctx.strokeRect(drawX+3,drawY+3,C-6,R-6)}
  };
  for(let r=0;r<g.length;r++)for(let c=0;c<g[r].length;c++)if(!moving||(!same(motion.a,r,c)&&!(pair&&same(motion.b,r,c))))drawTile(r,c);
  if(moving){if(pair&&g[motion.b.r]?.[motion.b.c])drawTile(motion.b.r,motion.b.c);drawTile(motion.a.r,motion.a.c)}
  if(phase?.type==='explode'&&phase.cells){let radius=20+p*55;const fx=this.assets.get(`impact:${Math.min(15,Math.floor(p*16))}`)||this.assets.get(`effect:${Math.min(23,Math.floor(p*8))}`);for(const [i,[r,c]] of phase.cells.entries()){if(p>.85)break;ctx.beginPath();ctx.arc((c+.5)*C,(r+.5)*R,radius*p,0,Math.PI*2);ctx.strokeStyle=`rgba(255,245,191,${(1-p)*.6})`;ctx.lineWidth=8*(1-p)+1;ctx.stroke();if(fx&&i<18){ctx.globalAlpha=Math.max(.15,1-p);ctx.drawImage(fx,(c-.35)*C,(r-.35)*R,C*1.7,R*1.7);ctx.globalAlpha=1}}}
  if(!motion&&this.hovered&&(!this.selected||this.selected.r!==this.hovered.r||this.selected.c!==this.hovered.c)){const {r,c}=this.hovered;ctx.strokeStyle='rgba(159,251,255,.75)';ctx.lineWidth=2;ctx.strokeRect(c*C+3,r*R+3,C-6,R-6)}
  if(phase?.type==='exchange'&&phase.rejected){ctx.strokeStyle='#ff8099';ctx.lineWidth=4;for(const q of [phase.a,phase.b])if(g[q.r]?.[q.c])ctx.strokeRect(q.c*C+3,q.r*R+3,C-6,R-6)}
  this.particles=this.particles.filter(a=>t-a.birth<a.life);for(const a of this.particles){const f=(t-a.birth)/a.life;ctx.globalAlpha=1-f;ctx.fillStyle=a.color;ctx.beginPath();ctx.arc((a.x+a.vx*f)*C,(a.y+a.vy*f)*R,Math.max(.01,a.size*(1-f)),0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
  ctx.restore()
 }
 locate(clientX,clientY){const rect=this.cellMetrics();if(!rect.width||!rect.height||!this.grid.length)return null;const c=Math.floor((clientX-rect.left)/rect.cellW),r=Math.floor((clientY-rect.top)/rect.cellH);return r>=0&&r<this.grid.length&&c>=0&&c<this.grid[0].length?{r,c}:null}
}
