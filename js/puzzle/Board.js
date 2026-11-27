export const TYPES=['sensor','control','drive','comm','material','energy'];
export const POWERUPS=['laser','bomb','chain','scanner','prism','hammer','markush'];
export const OBSTACLES=['lock','ice','fog','crystal','ink','shield','chain','seal'];
let sequence=1;
function rand(n){return Math.floor(Math.random()*n)}
function cell(type,extra={}){return {id:sequence++,type,special:null,overlay:null,...extra}}
const key=(r,c)=>`${r},${c}`;
export class Board {
 constructor(level={}){this.rows=level.rows||8;this.cols=level.cols||8;this.level=level;this.grid=[];this.turn=0;this.shuffleCount=0;this.makeInitial();}
 inside(r,c){return r>=0&&c>=0&&r<this.rows&&c<this.cols}
 get(r,c){return this.inside(r,c)?this.grid[r][c]:null}
 snapshot(){return this.grid.map(row=>row.map(t=>t?({...t,overlay:t.overlay?{...t.overlay}:null}):null))}
 makeInitial(){for(let attempt=0;attempt<200;attempt++){
  this.grid=[];
  for(let r=0;r<this.rows;r++){
   this.grid.push([]);
   for(let c=0;c<this.cols;c++){
    const options=TYPES.filter(t=>!((c>1&&this.grid[r][c-1]?.type===t&&this.grid[r][c-2]?.type===t)||(r>1&&this.grid[r-1][c]?.type===t&&this.grid[r-2][c]?.type===t)));
    this.grid[r].push(cell(options[rand(options.length)] || TYPES[rand(6)]));
   }
  }
  if(this.findMoves().length)break;
 }
  const cnt=Math.min(this.level.obstacles||0,Math.floor(this.rows*this.cols*.14));let safety=0,placed=0;
  while(placed<cnt&&safety++<200){let r=rand(this.rows),c=rand(this.cols),t=this.get(r,c);if(!t||t.overlay)continue;const kind=OBSTACLES[(placed+Math.floor((this.level.world||1)/2))%OBSTACLES.length];t.overlay={kind,hp:kind==='shield'?2:1};placed++}
  if(!this.findMoves().length)this.shuffle();
 }
 matches(){const runs=[];
  for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;){let t=this.get(r,c);if(!t){c++;continue}let e=c+1;while(e<this.cols&&this.get(r,e)?.type===t.type)e++;if(e-c>=3)runs.push({axis:'h',cells:Array.from({length:e-c},(_,i)=>({r,c:c+i}))});c=e}
  for(let c=0;c<this.cols;c++)for(let r=0;r<this.rows;){let t=this.get(r,c);if(!t){r++;continue}let e=r+1;while(e<this.rows&&this.get(e,c)?.type===t.type)e++;if(e-r>=3)runs.push({axis:'v',cells:Array.from({length:e-r},(_,i)=>({r:r+i,c}))});r=e}
  if(!runs.length)return [];
  let parents=runs.map((_,i)=>i);const root=x=>parents[x]===x?x:(parents[x]=root(parents[x]));
  const owners=new Map();runs.forEach((run,i)=>run.cells.forEach(pos=>{let k=key(pos.r,pos.c);if(owners.has(k))parents[root(i)]=root(owners.get(k));else owners.set(k,i)}));
  const merged=new Map();runs.forEach((run,i)=>{let p=root(i);if(!merged.has(p))merged.set(p,[]);merged.get(p).push(run)});
  return [...merged.values()].map(rr=>{let pos=new Map();rr.forEach(run=>run.cells.forEach(p=>pos.set(key(p.r,p.c),p)));const positions=[...pos.values()];const axes=new Set(rr.map(run=>run.axis));let special=null;if(axes.size>1)special='bomb';else if(positions.length>=5)special='prism';else if(positions.length>=4)special=rr[0].axis==='h'?'laserH':'laserV';return {positions, runs:rr, special}})
 }
 isLocked(r,c){return ['lock','ice','crystal','seal'].includes(this.get(r,c)?.overlay?.kind)}
 swapOnly(a,b){const t=this.grid[a.r][a.c];this.grid[a.r][a.c]=this.grid[b.r][b.c];this.grid[b.r][b.c]=t}
 valid(a,b){return this.inside(a.r,a.c)&&this.inside(b.r,b.c)&&Math.abs(a.r-b.r)+Math.abs(a.c-b.c)===1&&!this.isLocked(a.r,a.c)&&!this.isLocked(b.r,b.c)}
 findMoves(){const result=[];for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;c++)for(const [dr,dc] of [[0,1],[1,0]]){let a={r,c},b={r:r+dr,c:c+dc};if(!this.valid(a,b))continue;const x=this.get(a.r,a.c),y=this.get(b.r,b.c);if(x.special||y.special){result.push([a,b]);continue}this.swapOnly(a,b);const valid=this.matches().length>0;this.swapOnly(a,b);if(valid)result.push([a,b])}return result}
 shuffle(){const safe=this.grid.flat().filter(t=>t&&!t.special&&!t.overlay);const types=safe.map(t=>t.type);let ok=false;for(let tries=0;tries<250;tries++){
  for(let i=types.length-1;i>0;i--){let j=rand(i+1);[types[i],types[j]]=[types[j],types[i]]}safe.forEach((t,i)=>t.type=types[i]);if(this.matches().length===0&&this.findMoves().length){ok=true;break}
 }
 if(!ok){for(let tries=0;tries<500;tries++){safe.forEach(t=>t.type=TYPES[rand(6)]);if(this.matches().length===0&&this.findMoves().length){ok=true;break}}}
 this.shuffleCount++;return ok
 }
 clearBySpecial(pos,kind,clear,queue,used,color=null,other=null){
  const add=(r,c)=>{if(!this.inside(r,c))return;clear.add(key(r,c));const t=this.get(r,c);if(t?.special&&!used.has(t.id))queue.push({pos:{r,c},kind:t.special,id:t.id})};
  const {r,c}=pos;add(r,c);
  if(kind==='laserH')for(let x=0;x<this.cols;x++)add(r,x);
  else if(kind==='laserV')for(let y=0;y<this.rows;y++)add(y,c);
  else if(kind==='bomb')for(let y=r-1;y<=r+1;y++)for(let x=c-1;x<=c+1;x++)add(y,x);
  else if(kind==='chain'||kind==='prism'){let target=color||other?.type||this.get(r,c)?.type;for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)if(this.get(y,x)?.type===target)add(y,x)}
  else if(kind==='laserBomb')for(let y=r-1;y<=r+1;y++)for(let x=0;x<this.cols;x++)add(y,x);
  else if(kind==='laserCross'){for(let y=0;y<this.rows;y++)add(y,c);for(let x=0;x<this.cols;x++)add(r,x)}
  else if(kind==='doubleBomb')for(let y=r-2;y<=r+2;y++)for(let x=c-2;x<=c+2;x++)add(y,x);
  else if(kind==='doublePrism')for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)add(y,x);
  else if(kind==='prismBomb'){let target=color||this.get(r,c)?.type;for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)if(this.get(y,x)?.type===target){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)add(y+dy,x+dx)}}
  else if(kind==='prismChain'||kind==='doubleChain'){let target=color||this.get(r,c)?.type;for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)if(this.get(y,x)?.type===target||this.get(y,x)?.type===TYPES[(TYPES.indexOf(target)+1)%6])add(y,x)}
  else if(kind==='laserChain'){let target=color||this.get(r,c)?.type;for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)if(this.get(y,x)?.type===target)for(let xx=0;xx<this.cols;xx++)add(y,xx)}
  else if(kind==='megaLaser'){for(let y=r-1;y<=r+1;y++)for(let x=0;x<this.cols;x++)add(y,x);for(let x=c-1;x<=c+1;x++)for(let yy=0;yy<this.rows;yy++)add(yy,x)}
  else if(kind==='prismLaser'){let target=color||other?.type||this.get(r,c)?.type;for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)if(this.get(y,x)?.type===target){for(let k=0;k<this.cols;k++)add(y,k)}}
  else if(kind==='chainBomb'){let target=color||this.get(r,c)?.type;for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)if(this.get(y,x)?.type===target)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)add(y+dy,x+dx)}
  else if(kind==='hammer')add(r,c);
 }
 damageOverlays(clear){let broken=0;const touched=new Set();for(const code of clear){const [r,c]=code.split(',').map(Number);for(const [dr,dc] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const rr=r+dr,cc=c+dc,k=key(rr,cc),t=this.get(rr,cc);if(!t?.overlay||touched.has(k))continue;touched.add(k);if(--t.overlay.hp<=0){t.overlay=null;broken++}}}return broken}
 resolve({swapDest=null,trigger=null}={}){
  const events=[],counts=Object.fromEntries(TYPES.map(t=>[t,0]));let score=0,cleared=0,broken=0,cascades=0,specialsCreated=0, specialActivations=0;
  for(let chain=0;chain<35;chain++){
   const groups=this.matches(),clear=new Set(),created=new Set(),createdInfo=[],queue=[];let combo=Boolean(trigger)&&chain===0;
   groups.forEach(group=>{let anchor=null;
    for(let cand of [swapDest,trigger?.pos,...group.positions]){if(cand&&group.positions.some(p=>p.r===cand.r&&p.c===cand.c)){anchor=cand;break}}
    if(group.special&&anchor){let t=this.get(anchor.r,anchor.c);t.special=group.special;created.add(key(anchor.r,anchor.c));createdInfo.push({r:anchor.r,c:anchor.c,special:group.special});specialsCreated++}
    group.positions.forEach(pos=>{if(!created.has(key(pos.r,pos.c)))clear.add(key(pos.r,pos.c))})
   });
   // Direct item/special activation only happens once; then matches may cascade.
   if(trigger&&chain===0){combo=true;const {pos,kind,color,other}=trigger;queue.push({pos,kind,id:-1,color,other});if(other?.special){let combined=kind;
     const a=new Set([kind,other.special]);const isLaser=k=>k==='laserH'||k==='laserV';
     if(kind==='prism'&&other.special==='prism')combined='doublePrism';
     else if(kind==='bomb'&&other.special==='bomb')combined='doubleBomb';
     else if(isLaser(kind)&&isLaser(other.special))combined=kind===other.special?'megaLaser':'laserCross';
     else if(a.has('prism')&&a.has('bomb'))combined='prismBomb';
     else if(a.has('prism')&&a.has('chain'))combined='prismChain';
     else if(a.has('prism')&&(a.has('laserH')||a.has('laserV')))combined='prismLaser';
     else if(a.has('chain')&&(a.has('laserH')||a.has('laserV')))combined='laserChain';
     else if(a.has('chain')&&a.has('bomb'))combined='chainBomb';
     else if(a.has('bomb')&&(a.has('laserH')||a.has('laserV')))combined='laserBomb';
     else if(kind==='chain'&&other.special==='chain')combined='doubleChain';
     queue[0].kind=combined;queue[0].color=other.type;
     clear.add(key(other.r,other.c))
    }}
   if(!groups.length&&!queue.length)break;
   cascades++;const used=new Set();let it=0;
   while(queue.length&&it++<this.rows*this.cols*4){let item=queue.shift();if(used.has(item.id)&&item.id!==-1)continue;used.add(item.id);specialActivations++;this.clearBySpecial(item.pos,item.kind,clear,queue,used,item.color,item.other)}
   // Trigger matched existing special tiles too.
   let additions=true, loops=0;while(additions&&loops++<5){additions=false;for(const code of [...clear]){let [r,c]=code.split(',').map(Number),tile=this.get(r,c);if(tile?.special&&!used.has(tile.id)&&!created.has(code)){queue.push({pos:{r,c},kind:tile.special,id:tile.id});additions=true}}
    while(queue.length&&it++<this.rows*this.cols*8){let item=queue.shift();if(used.has(item.id))continue;used.add(item.id);specialActivations++;this.clearBySpecial(item.pos,item.kind,clear,queue,used,item.color,item.other)}}
   if(!clear.size)break;
   const pre=this.snapshot();let brokenHere=this.damageOverlays(clear);broken+=brokenHere;
   for(const code of clear){let [r,c]=code.split(',').map(Number);if(created.has(code))continue;let t=this.get(r,c);if(!t)continue;counts[t.type]++;cleared++;this.grid[r][c]=null}
   const stepScore=Math.round((clear.size*60+groups.reduce((s,g)=>s+Math.max(0,g.positions.length-3)*100,0)+specialActivations*25)*(1+(chain*.42)));
   score+=stepScore;events.push({type:'explode',board:pre,cells:[...clear].map(v=>v.split(',').map(Number)),created:createdInfo,cascade:chain+1,score:stepScore});
   // vertical gravity, preserving tile UIDs and moving positions
   for(let c=0;c<this.cols;c++){let survivors=[];for(let r=this.rows-1;r>=0;r--){let t=this.get(r,c);if(t)survivors.push({...t,fromR:r})}for(let r=this.rows-1;r>=0;r--){let item=survivors[this.rows-1-r];if(!item)item=cell(TYPES[rand(6)],{fromR:-1-rand(5)});this.grid[r][c]=item}}
   events.push({type:'fall',board:this.snapshot(),cascade:chain+1});
   trigger=null;swapDest=null;
  }
  let shuffled=false;if(!this.findMoves().length)shuffled=this.shuffle();
  return {events,counts,score,cleared,broken,cascades,specialsCreated,specialActivations,shuffled,after:this.snapshot()};
 }
 move(a,b){if(!this.valid(a,b))return {valid:false,reason:'blocked'};let ta=this.get(a.r,a.c),tb=this.get(b.r,b.c);this.swapOnly(a,b);let matches=this.matches();let trigger=null;
  if(ta.special||tb.special){const spec=tb.special||ta.special;const source=tb.special?a:b;const other=tb.special?{...ta,r:b.r,c:b.c}:{...tb,r:a.r,c:a.c};trigger={pos:source,kind:spec,color:other.type,other};}
  if(!matches.length&&!trigger){this.swapOnly(a,b);return {valid:false,reason:'nomatch'}}
  this.turn++;return {valid:true,swap:[a,b],swapBoard:this.snapshot(),...this.resolve({swapDest:b,trigger})}
 }
 item(kind,r,c){if(!this.inside(r,c))return null;let target=this.get(r,c);if(!target)return null;if(kind==='scanner')return {valid:true,hint:this.findMoves()[0],events:[],score:0,counts:Object.fromEntries(TYPES.map(t=>[t,0])),cleared:0,broken:0,cascades:0,after:this.snapshot()};
  if(kind==='markush'){let wanted=target.type;for(let y=Math.max(0,r-1);y<=Math.min(this.rows-1,r+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(this.cols-1,c+1);x++)if(!this.get(y,x)?.overlay)this.grid[y][x].type=wanted;return {valid:true,...this.resolve({swapDest:{r,c}})}}
  const special=kind==='laser'?'laserH':kind;
  return {valid:true,...this.resolve({trigger:{pos:{r,c},kind:special,color:target.type}})}
 }
 static forTest(grid){let b=Object.create(Board.prototype);b.rows=grid.length;b.cols=grid[0].length;b.level={};b.grid=grid.map(row=>row.map(v=>v===null?null:typeof v==='string'?cell(v):cell(v.type||'sensor',v)));b.turn=0;b.shuffleCount=0;return b}
}
