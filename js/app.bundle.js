/* Claim Match v3 offline classic bundle: compiled from project source modules. */
(function(){
"use strict";

/* js/puzzle/Board.js */

const TYPES=['sensor','control','drive','comm','material','energy'];
const POWERUPS=['laser','bomb','chain','scanner','prism','hammer','markush'];
const OBSTACLES=['lock','ice','fog','crystal','ink','shield','chain','seal'];
let sequence=1;
function rand(n){return Math.floor(Math.random()*n)}
function cell(type,extra={}){return {id:sequence++,type,special:null,overlay:null,...extra}}
const key=(r,c)=>`${r},${c}`;
class Board {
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


/* data/levels.js */

const WORLD_NAMES=['청구항 연구소','선행기술 도서관','진보성의 회랑','심사품질의 성'];
const WORLD_SUBS=['기술구성의 빛을 찾아서','문헌과 구성의 연결','결합관계의 비밀','정확한 판단의 마지막 전투'];
const BOSS_NAMES=['불명확성 슬라임 킹','구성누락 골렘','선행기술 미스매치 팬텀','거절이유 키메라'];
const levels=Array.from({length:40},(_,i)=>{
 const world=Math.floor(i/10)+1,part=i%10+1,boss=part===10;
 const pattern=(i+world)%5;const goalType=['sensor','control','drive','comm','material','energy'][(i*3+world)%6];
 return {id:i+1,world,part,boss,bossId:boss?['slime','golem','phantom','chimera'][world-1]:null,
 title:boss?BOSS_NAMES[world-1]:['기술구성의 첫걸음','빛나는 문헌','유효한 교환','연쇄의 설계','기술요소 수집','정확한 대조','잠긴 기록','특수 기술','최종 보고서'][part-1],
 rows:(i===7||i===17||i===27)?7:8,cols:(i===12||i===24||i===35)?9:8,
 moves:boss?31+world*2:Math.max(15,26-(world-1)*2-(part%4)),
 obstacles:i<2?0:Math.min(3+(world-1)*2+Math.floor(part/3),10),
 goalType,goalCount:boss?0:8+Math.floor(part/3)+world*2,
 targetScore:boss?0:1200+world*350+part*170,
 bossHp:boss?470+world*280:0,
 difficulty:Math.min(5,1+(world-1)+Math.floor(part/5)),
 stars:[0,Math.floor((1200+world*350+part*170)*1.05),Math.floor((1200+world*350+part*170)*1.6)],
 tip:['3개 이상의 같은 기술 블록을 연결하세요.','4개 매치에서 라인 특수 블록을 만드세요.','5개 직선 매치에서 프리즘을 만드세요.','연쇄로 에너지를 모아 공격하세요.'][i%4]
 };
});


/* data/patent-cases.js */

const training='연습용 예시 · 최신 지식재산처 심사기준과 대조 전';
const cases=[
{id:'N-01',title:'하나의 문헌과 신규성',technicalField:'스마트 센서',claim:'센서 A, 제어기 B, 무선 모듈 C를 결합한 장치',priorArt:['문헌 1: A+B 결합 장치','문헌 2: B+C 결합 장치'],question:'이 자료만으로 청구항 A+B+C의 신규성 부정을 단정할 수 있을까요?',choices:['가능하다. 두 문헌의 구성을 모으면 된다.','단정할 수 없다. 개별 문헌의 개시 및 구성관계를 살펴야 한다.','A가 공지이면 자동으로 신규성이 없다.'],correctAnswer:1,explanation:'신규성은 하나의 선행기술에 청구항 발명의 구성 및 결합관계가 개시되어 있는지를 검토합니다. 서로 다른 문헌을 단순히 조립해 신규성을 부정하지 않습니다.',legalBasis:'특허법 제29조 제1항 관련 검토 원칙 (구체적 사안별 확인 필요)',source:'교육용 자체 작성 예시',sourceDate:'2026-11-21',reviewStatus:training},
{id:'I-01',title:'복수 문헌과 진보성',technicalField:'배터리 냉각',claim:'냉각핀 A와 열센서 B, 유량제어 C의 조합',priorArt:['문헌 1: A+B','문헌 2: B+C','결합 동기·기술상식에 관한 자료 없음'],question:'진보성을 평가하려면 무엇이 더 필요할까요?',choices:['문헌이 둘이면 자동 결합한다.','구성의 개수만 비교한다.','결합 동기, 기술적 과제, 효과 등 전체 맥락을 검토한다.'],correctAnswer:2,explanation:'진보성 판단에서는 해당 분야의 통상의 기술자가 용이하게 도출할 수 있었는지 전체 근거를 종합해 판단합니다.',legalBasis:'특허법 제29조 제2항 관련 일반 검토 원칙',source:'교육용 자체 작성 예시',sourceDate:'2026-11-21',reviewStatus:training},
{id:'C-01',title:'상대적 표현의 명확성',technicalField:'폴리머 조성물',claim:'비교적 높은 점도를 갖는 조성물',priorArt:['명세서에 측정법, 비교 기준 및 실시예가 기재되었다는 가정'],question:'상대적 표현이 있다는 사실만으로 바로 불명확할까요?',choices:['항상 불명확하다.','표현의 의미와 명세서의 문맥, 발명의 특정 가능성을 검토한다.','상대적 표현은 모두 허용된다.'],correctAnswer:1,explanation:'용어만 분리해 기계적으로 판단하기보다 명세서 전체와 해당 분야 기술상식 등을 고려해야 합니다.',legalBasis:'특허법 제42조 관련 명확성 검토의 일반적 관점',source:'교육용 자체 작성 예시',sourceDate:'2026-11-21',reviewStatus:training},
{id:'A-01',title:'보정과 기술적 사항',technicalField:'화학구조',claim:'최초 명세서에는 A의 특정 치환기가 예시된 상황',priorArt:['보정 후 청구항의 치환기 범위가 변경됨','최초 출원서류 전체의 개시 내용을 확인할 필요가 있음'],question:'신규사항 추가 여부를 무엇으로 검토할까요?',choices:['문구가 다르면 무조건 신규사항이다.','문자 수가 적어지면 언제나 허용된다.','최초 명세서 등에 기재된 기술적 사항과 보정내용의 관계를 검토한다.'],correctAnswer:2,explanation:'보정은 단순 문자열 일치가 아니라 최초 출원서류에서 통상의 기술자가 파악하는 기술적 사항을 바탕으로 판단합니다.',legalBasis:'특허법 제47조 관련 보정 검토의 일반적 관점',source:'교육용 자체 작성 예시',sourceDate:'2026-11-21',reviewStatus:training},
{id:'N-02',title:'구성의 개별 개시와 결합',technicalField:'광학 렌즈',claim:'렌즈 A, 센서 B 및 보정회로 C의 연동',priorArt:['문헌 1에서 A,B,C가 각기 언급됨','이들 사이 연동관계는 설명되지 않았다는 가정'],question:'어떤 접근이 적절할까요?',choices:['세 구성의 이름이 있으니 무조건 동일하다.','요소뿐 아니라 연결관계·작용을 검토한다.','C만 확인하면 된다.'],correctAnswer:1,explanation:'구성요소의 존재만으로 동일성 판단이 끝나지 않습니다. 청구항에서 특정한 결합관계도 중요한 요소입니다.',legalBasis:'특허법 제29조 제1항 관련 일반 검토 원칙',source:'교육용 자체 작성 예시',sourceDate:'2026-11-21',reviewStatus:training},
{id:'I-02',title:'사후적 고찰 주의',technicalField:'로봇 제어',claim:'예측 제어와 상태 피드백의 결합',priorArt:['문헌 A: 예측 제어','문헌 B: 상태 피드백'],question:'발명을 알고 난 후의 관점으로 문헌을 결합해도 될까요?',choices:['충분한 검토 없이 결론을 내릴 수 없다.','언제나 가능하다.','기술 분야가 같으면 자동이다.'],correctAnswer:0,explanation:'선행기술과 통상의 기술자 관점에서 결합 가능성 및 용이성을 판단해야 하며 사후적 고찰을 경계합니다.',legalBasis:'특허법 제29조 제2항 관련 일반 검토 원칙',source:'교육용 자체 작성 예시',sourceDate:'2026-11-21',reviewStatus:training},
{id:'C-02',title:'청구범위에 관한 의미',technicalField:'통신 네트워크',claim:'장치는 필요에 따라 전송부를 포함한다',priorArt:['명세서의 기능과 필수성 기재가 존재한다고 가정'],question:'어떤 검토가 우선일까요?',choices:['해당 문구가 특정하는 기술적 범위와 문맥을 평가한다.','선택이라는 표현이 무조건 금지다.','문제될 여지가 절대 없다.'],correctAnswer:0,explanation:'선택적인 표현의 결과 청구범위가 어떻게 특정되는지, 명세서가 어떠한 발명을 설명하는지 검토합니다.',legalBasis:'특허법 제42조 관련 일반 검토 원칙',source:'교육용 자체 작성 예시',sourceDate:'2026-11-21',reviewStatus:training},
{id:'A-02',title:'보정 후 구성 변경',technicalField:'소재 공학',claim:'최초 서류에는 특정 물질과 제조방법의 조합이 기재',priorArt:['보정으로 제조방법의 일부 조건 삭제','삭제 후의 넓은 기술적 범위가 최초 서류로 뒷받침되는지는 미확인'],question:'적절한 판단은 무엇일까요?',choices:['삭제는 무조건 허용된다.','최초 서류 전체의 개시를 확인하고 변경된 기술적 사항을 판단한다.','제조 조건 삭제는 모두 금지된다.'],correctAnswer:1,explanation:'보정으로 특정되는 기술적 내용이 최초 출원서류에 근거를 갖는지 확인할 필요가 있습니다.',legalBasis:'특허법 제47조 관련 일반 검토 원칙',source:'교육용 자체 작성 예시',sourceDate:'2026-11-21',reviewStatus:training}
];


/* js/systems/SaveSystem.js */

const KEY='claim-match-save-v1';
function defaultSave(){return {version:1,unlocked:1,stars:{},scores:{},chosen:'marie',achievements:{},inventory:{laser:3,bomb:3,chain:2,scanner:2,prism:2,hammer:3,markush:2},stats:{moves:0,combos:0,clears:0,bosses:0,quizzes:0,perfect:0},settings:{sfx:70,bgm:28,reduced:false,autoHints:true},lastLevel:1}}
class SaveSystem{
 constructor(){this.warning=null;this.data=this.load()}
 load(){let base=defaultSave();try{const raw=localStorage.getItem(KEY);if(raw){const src=JSON.parse(raw);if(src.version===1&&src.stars&&src.scores){return {...base,...src,stats:{...base.stats,...src.stats},settings:{...base.settings,...src.settings},inventory:{...base.inventory,...src.inventory}}}}}catch(e){this.warning='브라우저 저장소에 접근하지 못했습니다.'}return base}
 save(){try{localStorage.setItem(KEY,JSON.stringify(this.data));return true}catch(e){this.warning='저장에 실패했습니다. 저장공간 또는 브라우저 권한을 확인하세요.';return false}}
 export(){return JSON.stringify(this.data,null,2)}
 import(text){const src=JSON.parse(text);if(!src||src.version!==1||!src.stars||typeof src.unlocked!=='number'||src.unlocked<1||src.unlocked>41)throw Error('지원하지 않는 저장 파일입니다.');this.data={...defaultSave(),...src};this.save()}
}


/* js/engine/AssetManager.js */


class AssetManager {
 constructor(){this.images=new Map();this.errors=[]}
 async load(){const entries=[];
  for(const n of TYPES){entries.push([`tile:${n}`,`assets/tiles/${n}.webp`]);for(const mode of ['selected','charged','frozen'])entries.push([`${mode}:${n}`,`assets/tiles/${mode}-${n}.webp`])}
  for(const n of POWERUPS)entries.push([`power:${n}`,`assets/specials/${n}.webp`]);
  for(const n of OBSTACLES)entries.push([`overlay:${n}`,`assets/obstacles/${n}.webp`]);
  for(const n of ['marie','searcher','alchemist']){entries.push([`hero:${n}`,`assets/characters/${n}.webp`]);entries.push([`sheet:${n}`,`assets/spritesheets/${n}-v2.webp`])}
  for(const n of ['slime','golem','phantom','chimera']){entries.push([`boss:${n}`,`assets/bosses/${n}.webp`]);entries.push([`sheet:${n}`,`assets/spritesheets/${n}-v2.webp`])}
  for(let n=1;n<=4;n++)entries.push([`world:${n}`,`assets/backgrounds/world${n}.webp`]);
  for(let n=0;n<24;n++)entries.push([`effect:${n}`,`assets/effects/fx_${String(n).padStart(2,'0')}.webp`]);for(let n=0;n<16;n++)entries.push([`impact:${n}`,`assets/effects/impact_${String(n).padStart(2,'0')}.webp`]);
  await Promise.all(entries.map(([name,path])=>new Promise(resolve=>{const img=new Image();let done=false;const timer=setTimeout(()=>finish(false),6500);const finish=ok=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;if(ok)this.images.set(name,img);else this.errors.push(path);resolve()};img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=`./${path}`})));
  return this.errors.length===0
 }
 get(name){return this.images.get(name)}
}


/* js/engine/AudioManager.js */

class AudioManager{
 constructor(){this.context=null;this.sfx=.65;this.bgm=.28;this.lastBgm=0;this.musicTimer=null;this.musicStep=0;this.muted=false;this.samples={};this.bgmTrack=null;for(const k of ['select','swap','invalid','match','laser','bomb','chain','boss','ultimate','win','lose','shuffle','click']){try{let a=new Audio('./assets/audio/'+k+'.wav');a.preload='auto';this.samples[k]=a}catch(e){}}try{this.bgmTrack=new Audio('./assets/audio/bgm-original.wav');this.bgmTrack.loop=true;this.bgmTrack.preload='auto'}catch(e){}}
 init(){if(!this.context){const Audio=window.AudioContext||window.webkitAudioContext;if(Audio)this.context=new Audio();}if(this.context?.state==='suspended')this.context.resume().catch(()=>{})}
 tone(f,d=.15,{shape='sine',vol=.16,slide=0,delay=0}={}){if(!this.context||this.muted)return;const c=this.context,o=c.createOscillator(),g=c.createGain(),st=c.currentTime+delay;o.type=shape;o.frequency.setValueAtTime(f,st);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(50,f+slide),st+d);g.gain.setValueAtTime(.001,st);g.gain.exponentialRampToValueAtTime(Math.max(.001,vol*this.sfx),st+.008);g.gain.exponentialRampToValueAtTime(.001,st+d);o.connect(g).connect(c.destination);o.start(st);o.stop(st+d+.015)}
 effect(name,power=1){if(!this.context)this.init();const sample=this.samples[name];if(sample&&!this.muted){try{const sound=sample.cloneNode();sound.volume=Math.min(1,this.sfx*.75);sound.play().catch(()=>{});return}catch(e){}}const n=Math.min(8,power);if(name==='select')this.tone(630,.065,{vol:.09});else if(name==='invalid'){this.tone(220,.1,{shape:'triangle',vol:.16,slide:-115});this.tone(175,.1,{delay:.09,vol:.08})}else if(name==='swap')this.tone(500,.09,{shape:'triangle',vol:.13,slide:140});else if(name==='match'){this.tone(480+n*68,.16,{shape:'triangle',vol:.15,slide:280});this.tone(980+n*44,.13,{vol:.1,delay:.05})}else if(name==='laser'){[400,660,1080].forEach((f,i)=>this.tone(f,.15,{shape:'sawtooth',vol:.08,delay:i*.045,slide:430}))}else if(name==='bomb'){this.tone(160,.28,{shape:'sawtooth',vol:.20,slide:-80});this.tone(1050,.15,{vol:.14,slide:-620})}else if(name==='boss'){this.tone(245,.3,{shape:'sawtooth',vol:.14,slide:-120})}else if(name==='ultimate'){[392,523,659,784,1046].forEach((f,i)=>this.tone(f,.32,{shape:'triangle',vol:.14,delay:i*.08}))}else if(name==='win'){[523,659,784,1046].forEach((f,i)=>this.tone(f,.3,{vol:.18,delay:i*.13}))}else if(name==='lose'){[392,349,294,220].forEach((f,i)=>this.tone(f,.24,{shape:'triangle',vol:.12,delay:i*.17}))}else this.tone(420,.11,{vol:.12})}
 startMusic(){this.stopMusic();if(this.bgmTrack&&!this.muted){this.bgmTrack.volume=this.bgm*.7;this.bgmTrack.play().catch(()=>{});return}if(!this.context||this.muted)return;const melody=[0,4,7,12,7,4,2,7,0,4,9,7,5,4,2,-3];this.musicTimer=setInterval(()=>{if(this.bgm<=0||!this.context||document.hidden)return;const note=melody[this.musicStep++%melody.length],f=220*Math.pow(2,note/12);this.musicTone(f,.28);if(this.musicStep%4===1)this.musicTone(110,.45)},240)}
 musicTone(f,d){if(!this.context)return;const c=this.context,o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='sine';o.frequency.value=f;g.gain.value=Math.max(.0001,this.bgm*.035);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.02)}
 stopMusic(){if(this.bgmTrack)this.bgmTrack.pause();if(this.musicTimer){clearInterval(this.musicTimer);this.musicTimer=null}}
}


/* js/engine/Renderer.js */


const now=()=>performance.now();
class Renderer {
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


/* js/engine/GameEngine.js */


class GameEngine{
 constructor(renderer,audio,save,ui){this.renderer=renderer;this.audio=audio;this.save=save;this.ui=ui;this.board=null;this.mode='story';this.level=null;this.score=0;this.moves=0;this.collected=0;this.bossHp=0;this.maxBossHp=0;this.energy=0;this.locked=false;this.paused=false;this.finished=false;this.active=false;this.lastInput=performance.now();this.itemMode=null;this.timer=0;this.clockId=null;this.warnAttack=false;this.defense=0;this.bossPhase=1;this.session=0}
 start(level,mode='story',seconds=0){this.stop();this.level=level;this.mode=mode;this.board=new Board(level);this.score=0;this.moves=level.moves;this.collected=0;this.bossHp=level.bossHp||0;this.maxBossHp=this.bossHp;this.energy=0;this.finished=false;this.paused=false;this.locked=false;this.active=true;this.timer=seconds;this.initialTime=seconds;this.defense=0;this.warnAttack=false;this.bossPhase=1;this.itemMode=null;this.lastInput=performance.now();this.renderer.setGrid(this.board.snapshot());this.renderer.selected=null;this.renderer.hint=null;this.renderer.start();this.ui.stage(level,mode,seconds);this.ui.update(this);if(seconds>0){this.clockId=setInterval(()=>{if(!this.paused&&!this.finished){this.timer=Math.max(0,this.timer-1);this.ui.update(this);if(this.timer<=0&&!this.locked)this.finish(true)}},1000)}this.audio.startMusic()}
 stop(){this.session++;this.renderer.clearDrag();this.renderer.finishPhase();if(this.clockId){clearInterval(this.clockId);this.clockId=null}this.audio.stopMusic();this.active=false;this.renderer.selected=null;this.renderer.hint=null}
 canPlay(){return this.active&&!this.paused&&!this.finished&&!this.locked}
 // One visual transaction: keep the old snapshot visible until the exchange arrives.
 async animateExchange(a,b,from,to,pair,rejected=false){
  const duration=this.save.data.settings.reduced?Math.max(55,Math.round(95*Math.abs(to-from))):Math.max(80,Math.round(190*Math.abs(to-from)));
  this.renderer.setPhase('exchange',duration,{a,b,from,to,pair,rejected});await this.wait(duration);
 }
 async returnDrag(drag){if(!drag||!drag.progress||!this.canPlay())return;this.locked=true;const session=this.session;await this.animateExchange(drag.a,drag.b,drag.progress,0,drag.pair);if(session!==this.session)return;this.renderer.finishPhase();this.locked=false;this.checkFinish()}
 async swap(a,b,preview=null){if(!this.canPlay())return;this.audio.init();this.lastInput=performance.now();this.renderer.hint=null;this.renderer.selected=null;this.renderer.hovered=null;this.renderer.clearDrag();
  this.locked=true;const session=this.session;
  const pair=this.board.valid(a,b);const from=preview?.progress||0;
  if(!pair){this.audio.effect('invalid');this.ui.toast(this.board.inside(b.r,b.c)?'잠긴 블록입니다':'보드 밖으로 이동할 수 없습니다');const peak=Math.max(from,.18);if(from<peak){await this.animateExchange(a,b,from,peak,false,true);if(session!==this.session)return false}await this.animateExchange(a,b,peak,0,false,true);if(session!==this.session)return false;this.renderer.finishPhase();this.locked=false;this.checkFinish();return false}
  this.audio.effect('swap');if(from<1){await this.animateExchange(a,b,from,1,true);if(session!==this.session)return false}
  // Validate only after the two tiles visually arrive. An invalid move keeps the logical board intact.
  const result=this.board.move(a,b);
  if(!result.valid){this.audio.effect('invalid');this.ui.toast('매치 없음 · 원위치');const hold=this.save.data.settings.reduced?35:65;this.renderer.setPhase('exchange',hold,{a,b,from:1,to:1,pair:true,rejected:true});await this.wait(hold);if(session!==this.session)return false;await this.animateExchange(a,b,1,0,true,true);if(session!==this.session)return false;this.renderer.finishPhase();this.locked=false;this.checkFinish();return false}
  this.renderer.finishPhase();this.renderer.setGrid(result.swapBoard);await this.consume(result);if(session!==this.session)return false;
  if(this.mode!=='endless'&&this.mode!=='time')this.moves=Math.max(0,this.moves-1);
  this.save.data.stats.moves++;this.save.save();
  if(this.level.boss&&this.level.world===4&&this.bossPhase===1&&this.bossHp>0&&this.bossHp<=this.maxBossHp*.5){this.bossPhase=2;this.renderer.action('boss','power',700);this.audio.effect('boss');this.ui.toast('키메라 2페이즈! 심사 오류 융합!');await this.wait(500);if(session!==this.session)return false}
  if(this.level.boss&&this.mode==='story'&&this.bossHp>0&&(this.level.moves-this.moves)%3===0)await this.bossAttack();
  else if(this.level.boss&&this.mode==='story'&&this.bossHp>0&&(this.level.moves-this.moves)%3===2)this.ui.toast('⚠ 다음 턴 보스 공격 예고!');
  if(session!==this.session)return false;this.locked=false;this.ui.update(this);this.checkFinish();return true
 }
 async consume(result){if(!result?.valid&&result?.valid!==undefined)return;
  const session=this.session;let explosion=0;for(const ev of result.events||[]){if(ev.type==='explode'){
    const names=['MATCH!','GREAT!','AMAZING!','EXCELLENT!','PATENT COMBO!'];this.ui.toast(names[Math.min(names.length-1,ev.cascade-1)]);
    this.audio.effect(ev.cascade>1?'match':'match',ev.cascade);
    this.renderer.setGrid(ev.board);this.renderer.burst(ev.cells,'#ffe4ad');this.renderer.screenShake=this.save.data.settings.reduced?0:Math.min(7,ev.cascade+2);this.renderer.setPhase('explode',this.save.data.settings.reduced?70:230,{cells:ev.cells});
    this.renderer.action('hero',ev.cascade>2?'power':'attack',360);
    this.ui.hit('hero');
    let damage=ev.cells.length*9+ev.cascade*16+(result.specialActivations||0)*7;
    if(this.maxBossHp){this.bossHp=Math.max(0,this.bossHp-damage);this.ui.damage(damage)}
    await this.wait(this.save.data.settings.reduced?55:215);if(session!==this.session)return;this.renderer.finishPhase();explosion++;
   }else if(ev.type==='fall'){
    this.renderer.setGrid(ev.board);this.renderer.setPhase('fall',this.save.data.settings.reduced?70:220);await this.wait(this.save.data.settings.reduced?75:220);if(session!==this.session)return;this.renderer.finishPhase();
   }}
  this.renderer.setGrid(result.after||this.board.snapshot());this.score+=result.score||0;this.collected+=(result.counts?.[this.level.goalType]||0);
  this.energy=Math.min(100,this.energy+(result.cleared||0)*4+(result.cascades||0)*6+(result.specialsCreated||0)*12);
  this.save.data.stats.clears+=(result.cleared||0);this.save.data.stats.combos+=(result.cascades||0)>1?result.cascades-1:0;
  if(result.shuffled)this.ui.toast('이동 가능 조합이 없어 자동 셔플!');
  this.ui.update(this)
 }
 async useItem(kind,r,c){if(!this.canPlay())return false;let inventory=this.save.data.inventory;if((inventory[kind]||0)<=0)return false;if(kind==='scanner'){const h=this.board.findMoves()[0];if(h)this.renderer.hint=h;inventory[kind]--;this.audio.effect('select');this.ui.toast('가능한 이동을 표시합니다');this.ui.update(this);this.save.save();return true}
  if(!Number.isInteger(r)||!Number.isInteger(c))return false;
  this.locked=true;const result=this.board.item(kind,r,c);if(!result){this.locked=false;return false};inventory[kind]--;this.itemMode=null;
  this.ui.toast(({laser:'구성대비 레이저!',bomb:'신규성 폭탄!',chain:'진보성 체인!',prism:'명확성 프리즘!',hammer:'심사품질 해머!',markush:'마쿠시 변환!'}[kind]||'SPECIAL!'));this.audio.effect(['bomb','hammer'].includes(kind)?'bomb':'laser');
  await this.consume(result);this.locked=false;this.ui.update(this);this.save.save();this.checkFinish();return true
 }
 async ultimate(){if(!this.canPlay()||this.energy<100)return;this.locked=true;this.energy=0;this.renderer.action('hero','ultimate',1000);this.audio.effect('ultimate');this.ui.toast(({marie:'CLAIM BURST!',searcher:'PRIOR ART STORM!',alchemist:'MARKUSH REACTION!'}[this.save.data.chosen]));this.ui.hit('hero');this.ui.flash();await this.ui.cutscene();
  const pos={r:Math.floor(this.board.rows/2),c:Math.floor(this.board.cols/2)};const target=this.board.get(pos.r,pos.c);const result=this.board.item('prism',pos.r,pos.c);if(result)await this.consume(result);
  this.score+=1200;if(this.maxBossHp){this.bossHp=Math.max(0,this.bossHp-175);this.ui.damage(175)}this.locked=false;this.ui.update(this);this.checkFinish()
 }
 async bossAttack(){if(this.bossHp<=0)return;const kind=this.level.world===4&&this.bossPhase===2?['lock','fog','seal','ink'][(this.level.moves-this.moves)%4]:['fog','lock','ink','seal'][this.level.world-1];this.ui.toast(`보스 공격! ${kind==='fog'?'안개':kind==='lock'?'잠금':kind==='ink'?'교란':'봉인'} 발생`);this.audio.effect('boss');this.renderer.action('boss','attack',530);this.ui.hit('boss');await this.wait(320);
  let applied=0;for(let k=0;k<70&&applied<2+(this.level.world>=4?1:0)+(this.bossPhase===2?1:0);k++){const r=Math.floor(Math.random()*this.board.rows),c=Math.floor(Math.random()*this.board.cols),t=this.board.get(r,c);if(t&&!t.special&&!t.overlay){t.overlay={kind,hp:1};applied++}}
  if(!this.board.findMoves().length)this.board.shuffle();this.renderer.setGrid(this.board.snapshot());this.ui.update(this)
 }
 checkFinish(){if(this.finished||!this.active)return;
  if(this.mode==='time'){if(this.timer<=0)this.finish(true);return}
  if(this.mode==='endless')return;
  const success=this.level.boss?this.bossHp<=0:this.collected>=this.level.goalCount&&this.score>=this.level.targetScore;
  if(success){this.finish(true);return}
  if(this.mode==='time')return;
  if(this.moves<=0)this.finish(false)
 }
 finish(won){if(this.finished)return;this.finished=true;this.stop();if(won){this.audio.effect('win');this.renderer.action('hero','win',2200)}else{this.audio.effect('lose');this.renderer.action('hero','lose',2200)}
  const cap=this.level.targetScore||3000;const stars=won?this.moves>this.level.moves*.36&&this.score>=cap*1.5?3:this.score>=cap?2:1:0;
  if(this.mode==='story'&&won){let d=this.save.data;d.unlocked=Math.max(d.unlocked,Math.min(40,this.level.id+1));d.stars[this.level.id]=Math.max(d.stars[this.level.id]||0,stars);d.scores[this.level.id]=Math.max(d.scores[this.level.id]||0,this.score);d.lastLevel=Math.min(40,this.level.id+1);if(this.level.boss)d.stats.bosses++;if(stars===3)d.stats.perfect++;d.inventory.laser=Math.min(9,(d.inventory.laser||0)+1);if(this.level.boss){d.inventory.bomb=Math.min(9,d.inventory.bomb+1);d.inventory.prism=Math.min(9,d.inventory.prism+1)}}
  if(this.mode==='time'){let k=`time${this.initialTime||60}`;this.save.data.scores[k]=Math.max(this.score,this.save.data.scores[k]||0)}
  this.save.save();this.ui.result({won,stars,score:this.score,moves:this.moves,level:this.level,mode:this.mode,seconds:this.timer})
 }
 pause(){if(!this.active||this.finished)return;this.paused=true;this.audio.stopMusic()}
 resume(){if(!this.active||this.finished)return;this.paused=false;this.lastInput=performance.now();this.audio.startMusic()}
 wait(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
 updateIdle(t){if(!this.canPlay()||!this.save.data.settings.autoHints)return;if(t-this.lastInput>9000&&!this.renderer.hint){this.renderer.hint=this.board.findMoves()[0]||null}}
}


/* js/engine/DragGesture.js */

// Convert CSS-pixel motion into one adjacent-cell exchange; no diagonal jumps.
function dragGesture(pointer,clientX,clientY,metrics,board){
 const dx=(clientX-pointer.x)/Math.max(1,metrics.cellW),dy=(clientY-pointer.y)/Math.max(1,metrics.cellH);
 const ax=Math.abs(dx),ay=Math.abs(dy),distance=Math.max(ax,ay);
 // A small dead zone filters taps; once chosen, keep the axis for this gesture.
 if(!pointer.axis&&distance>=.055&&Math.max(ax,ay)>=Math.min(ax,ay)*1.15)pointer.axis=ax>=ay?'x':'y';
 if(!pointer.axis)return {motion:null,distance,commit:false};
 const delta=pointer.axis==='x'?dx:dy,amount=Math.abs(delta),sign=Math.sign(delta)||1;
 const a=pointer.at,b={r:a.r+(pointer.axis==='y'?sign:0),c:a.c+(pointer.axis==='x'?sign:0)};
 const pair=board.valid(a,b);
 const progress=pair?Math.min(1,amount):Math.min(.20,amount*.32);
 return {motion:{a,b,progress,pair},distance,commit:amount>=.27};
}


/* js/main.js */










const $=(s)=>document.querySelector(s), $$=(s)=>[...document.querySelectorAll(s)];
const assets=new AssetManager(),audio=new AudioManager(),save=new SaveSystem();
const renderer=new Renderer($('#puzzle-canvas'),assets);
const chars=[{id:'marie',name:'심사관 마리',detail:'홀로그램 청구항과 청록 에너지 검 · 연쇄 보너스',skill:'Claim Burst',accent:'#39e3dd'}, {id:'searcher',name:'선행기술 탐색관',detail:'푸른 탐색 드론 · 힌트와 스캐너 강화',skill:'Prior Art Storm',accent:'#53b9ff'}, {id:'alchemist',name:'마쿠시 연금술사',detail:'보라색 분자 마법 · 연쇄 반응 강화',skill:'Markush Reaction',accent:'#ce8eff'}];
const ui={
 stage(l,mode,seconds){$('#level-label').textContent=mode==='story'?`월드 ${l.world} · ${l.part}단계`:mode==='time'?'타임어택':mode==='endless'?'무한 아케이드':'심사관 챌린지';$('#mode-label').textContent=mode==='story'?'STORY':mode==='time'?'TIME ATTACK':mode==='challenge'?'CHALLENGE':'ENDLESS';$('#fighter-name').textContent=chars.find(c=>c.id===save.data.chosen)?.name||'심사관 마리';$('#boss-name').textContent=l.boss?BOSS_NAMES[l.world-1]:'훈련용 기술 오류';$('#battle-arena').style.backgroundImage=`linear-gradient(90deg,#0b4262aa,#17306090,#40275a85),url('./assets/backgrounds/world${l.world}.webp')`;$('#goal-desc').textContent=l.boss?'⚔ 퍼즐 에너지로 보스를 격퇴하세요':`◈ ${tileLabels[l.goalType]} ${l.goalCount}개 수집 · 목표 점수 ${l.targetScore.toLocaleString()}`;$('#fighter-boss').style.display='';$('#fighter-name').title=save.data.chosen;$('#boss-name').textContent=l.boss?BOSS_NAMES[l.world-1]:'오류 개체';$('#boss-hp-fill').style.width='100%';buildTools();showScreen('game')},
 update(e){$('#moves-value').textContent=e.mode==='time'?`${e.timer}s`:e.mode==='endless'?'∞':e.moves;$('#score-value').textContent=e.score.toLocaleString();$('#goal-value').textContent=e.level.boss?`${Math.ceil(100*e.bossHp/Math.max(1,e.maxBossHp))}%`:`${e.collected}/${e.level.goalCount}`;$('#energy-fill').style.width=`${e.energy}%`;$('#boss-hp-fill').style.width=`${e.maxBossHp?e.bossHp/e.maxBossHp*100:100}%`;$('#ultimate-value').textContent=`${e.energy}%`;$('#ultimate-button').disabled=e.energy<100;$('#power-tools').querySelectorAll('button').forEach(b=>{let type=b.dataset.power;b.disabled=(save.data.inventory[type]||0)<=0;b.querySelector('small').textContent=save.data.inventory[type]||0});$('.board-shell')?.classList.toggle('item-mode',Boolean(e.itemMode));$('#stars-total').textContent=`★ ${Object.values(save.data.stars).reduce((a,b)=>a+Number(b||0),0)}`},
 toast(text){const el=$('#game-toast');el.textContent=text;el.classList.remove('show');void el.offsetWidth;el.classList.add('show')},
 hit(who){const actor=$(who==='hero'?'#fighter-hero':'#fighter-boss'),victim=$(who==='boss'?'#fighter-hero':'#fighter-boss');actor?.classList.remove('attack');victim?.classList.remove('hurt');void actor?.offsetWidth;actor?.classList.add('attack');if(who==='boss')victim?.classList.add('hurt');setTimeout(()=>{actor?.classList.remove('attack');victim?.classList.remove('hurt')},390);const p=$('#battle-projectile');p.classList.remove('fly','reverse');void p.offsetWidth;p.classList.add(who==='hero'?'fly':'reverse')},
 damage(d){renderer.action('boss','hurt',320);const el=$('#fighter-boss');el?.classList.add('hurt');setTimeout(()=>el?.classList.remove('hurt'),310);const e=$('#battle-message');e.textContent=`−${d}`;e.style.opacity='1';e.animate([{transform:'translate(-50%,8px) scale(.8)',opacity:0},{transform:'translate(-50%,-12px) scale(1.2)',opacity:1},{transform:'translate(-50%,-35px) scale(1)',opacity:0}],{duration:650,fill:'forwards'}).onfinish=()=>{e.textContent=''}},
 flash(){const el=$('#battle-arena');if(!save.data.settings.reduced)el.animate([{filter:'brightness(1)'},{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:440})},
 async cutscene(){const name=save.data.chosen,labels={marie:'CLAIM BURST!',searcher:'PRIOR ART STORM!',alchemist:'MARKUSH REACTION!'},root=$('#ultimate-scene');$('#ultimate-art').src=`./assets/characters/${name}.webp`;$('#ultimate-caption').textContent=labels[name]||'ULTIMATE!';root.hidden=false;root.classList.remove('playing');void root.offsetWidth;root.classList.add('playing');await new Promise(r=>setTimeout(r,save.data.settings.reduced?170:720));root.hidden=true},
 result:(data)=>data.mode==='challenge'?quizModal(data):showResult(data)
};
const engine=new GameEngine(renderer,audio,save,ui);let worldSelected=1, pointer=null, lastModal='';
const tileLabels={sensor:'센서',control:'제어',drive:'구동',comm:'통신',material:'소재',energy:'에너지'};
const powerLabels={laser:'레이저',bomb:'폭탄',chain:'체인',scanner:'스캐너',prism:'프리즘',hammer:'해머',markush:'마쿠시'};
function el(tag,attrs={},children=[]){const x=document.createElement(tag);for(const [k,v]of Object.entries(attrs)){if(k==='text')x.textContent=v;else if(k==='html')x.innerHTML=v;else x.setAttribute(k,v)}for(const child of children)x.append(child);return x}
function showScreen(name){if(pointer)cancelPointer();renderer.hovered=null;$$('.screen').forEach(s=>s.classList.toggle('active',s.id===`screen-${name}`));$('#app').dataset.currentScreen=name;window.scrollTo({top:0,behavior:'instant'});if(name!=='game'){renderer.stop();audio.stopMusic()}}
function syncHeader(){ui.update(engine.board?engine:{mode:'story',level:levels[0],moves:0,score:0,collected:0,bossHp:0,maxBossHp:0,energy:0,itemMode:null})}
function buildWorlds(){const root=$('#world-cards');root.replaceChildren();for(let w=1;w<=4;w++){const first=(w-1)*10+1,available=save.data.unlocked>=first;let earned=0;for(let i=first;i<=first+9;i++)earned+=save.data.stars[i]||0;
 const b=el('button',{class:`world-card ${available?'':'locked'} ${worldSelected===w?'selected':''}`,style:`background-image:url('./assets/backgrounds/world${w}.webp')`, 'aria-label':`${WORLD_NAMES[w-1]} ${available?'선택':'잠금'}`});b.innerHTML=`<div class="world-copy"><small>WORLD ${String(w).padStart(2,'0')} ${available?'✦':'◇ LOCKED'}</small><strong>${WORLD_NAMES[w-1]}</strong><span>${WORLD_SUBS[w-1]} · ★ ${earned}/30</span></div>`;
 b.addEventListener('click',()=>{if(!available){alert('이전 월드를 먼저 완료하면 해금됩니다.');return}worldSelected=w;buildWorlds();buildLevels()});root.append(b)}buildLevels()}
function buildLevels(){const root=$('#level-list'),chosen=levels.filter(l=>l.world===worldSelected);root.innerHTML=`<h3>✦ ${WORLD_NAMES[worldSelected-1]} <small style="font-size:12px;color:#9ad2eb">스테이지를 선택하세요</small></h3>`;const grid=el('div',{class:'stage-grid'});for(const l of chosen){const unlocked=l.id<=save.data.unlocked,star=save.data.stars[l.id]||0;const b=el('button',{class:`stage-btn ${l.boss?'boss':''} ${unlocked?'':'locked'} ${star?'done':''}`,text:l.boss?'⚔':String(l.part).padStart(2,'0'),title:l.title});b.append(el('small',{text:unlocked?(star?'★'.repeat(star):l.boss?'BOSS':'도전'):'🔒'}));b.disabled=!unlocked;b.onclick=()=>startGame(l.id);grid.append(b)}root.append(grid)}
function buildTools(){const root=$('#power-tools');root.replaceChildren();for(const kind of POWERUPS){const b=el('button',{class:'power-tool','data-power':kind,title:powerLabels[kind], 'aria-label':`${powerLabels[kind]} 사용`});b.append(el('img',{src:`./assets/specials/${kind}.webp`,alt:powerLabels[kind]}),el('small',{text:String(save.data.inventory[kind]||0)}));b.onclick=async()=>{if(pointer||!engine.canPlay())return;audio.init();if(kind==='scanner'){await engine.useItem(kind,0,0);return}engine.itemMode=engine.itemMode===kind?null:kind;syncItemMode()};root.append(b)}}
function syncItemMode(){$$('#power-tools .power-tool').forEach(b=>b.classList.toggle('selected',b.dataset.power===engine.itemMode));$('.board-shell').classList.toggle('item-mode',Boolean(engine.itemMode));if(engine.itemMode)ui.toast(`${powerLabels[engine.itemMode]} · 대상 블록 선택`)}
function startGame(id=1,mode='story',seconds=0){if(pointer)cancelPointer();audio.init();closeModal();if(mode==='story'&&id>save.data.unlocked)id=save.data.unlocked;const level=levels[Math.max(0,Math.min(39,id-1))];engine.start(level,mode,seconds);renderer.action('hero','idle',0);renderer.action('boss','idle',0);syncItemMode();if(mode==='story')save.data.lastLevel=level.id;save.save()}
function modal(html){$('#modal-content').innerHTML=html;$('#modal-layer').hidden=false;lastModal=html}
function closeModal(){$('#modal-layer').hidden=true;$('#modal-content').innerHTML=''}
function showResult({won,stars,score,moves,level,mode}){const output=mode==='story'?`<div class="star-score">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div>`:`<div class="star-score">✦</div>`;
 modal(`<div class="kicker">${won?'STAGE CLEAR':'TRY AGAIN'}</div><h2>${won?mode==='time'?'타임어택 종료!':'스테이지 클리어!':'도전 실패'}</h2>${output}<p><strong>${score.toLocaleString()}점</strong> · ${mode==='time'?'시간 종료':`남은 이동 ${moves}회`}</p>${mode==='challenge'?`<p>구성대비 판단 보너스 +${(arguments[0]?.quizBonus||0).toLocaleString()}점</p>`:''}<p>${won?'반짝이는 기술구성을 정교하게 연결했습니다.':'이동 횟수를 모두 사용했습니다. 다시 도전하세요.'}</p><div class="modal-actions"><button id="result-retry" class="secondary-button">↻ 다시 도전</button>${won&&mode==='story'&&level.id<40?'<button id="result-next" class="primary-button">다음 스테이지 ▶</button>':''}<button id="result-map" class="secondary-button">월드 맵</button></div><div class="modal-actions"><button class="glass-button" id="result-quiz">◈ 심사 개념 연습</button></div>`);
 $('#result-retry').onclick=()=>startGame(level.id,mode,engine.initialTime);$('#result-next')?.addEventListener('click',()=>startGame(level.id+1));$('#result-map').onclick=()=>{closeModal();engine.stop();worldSelected=level.world;buildWorlds();showScreen('map')};$('#result-quiz').onclick=()=>quizModal()}
function pauseModal(){if(!engine.active||engine.finished)return;if(pointer)cancelPointer();if(engine.locked){ui.toast('교환 및 연쇄 처리 중');return}engine.pause();modal(`<div class="kicker">PAUSED</div><h2>일시정지</h2><p>퍼즐은 잠시 멈췄습니다.</p><div class="modal-actions"><button class="primary-button" id="resume">▶ 계속 플레이</button><button class="secondary-button" id="pause-restart">↻ 다시 시작</button><button class="secondary-button" id="pause-map">월드 맵</button></div>`);$('#resume').onclick=()=>{closeModal();engine.resume()};$('#pause-restart').onclick=()=>startGame(engine.level.id,engine.mode,engine.initialTime);$('#pause-map').onclick=()=>{closeModal();engine.stop();worldSelected=engine.level.world;buildWorlds();showScreen('map')}}
function quizModal(challengeResult=null){const q=cases[Math.floor(Math.random()*cases.length)],id=q.id;let answered=false,correctChoice=false;modal(`<div class="kicker">EXAMINER CHALLENGE</div><h2>${escapeHtml(q.title)}</h2><p class="case-status">${escapeHtml(q.reviewStatus)} / ${q.sourceDate}</p><div class="case-data"><b>기술분야</b> ${escapeHtml(q.technicalField)}<p><b>청구항</b> ${escapeHtml(q.claim)}</p><b>자료</b> ${q.priorArt.map(escapeHtml).join(' / ')}</div><p><b>${escapeHtml(q.question)}</b></p><div id="quiz-choices">${q.choices.map((v,i)=>`<button class="answer-button" data-answer="${i}">${String.fromCharCode(65+i)}. ${escapeHtml(v)}</button>`).join('')}</div><div id="quiz-explanation"></div><div class="modal-actions"><button id="quiz-return" class="secondary-button">완료 / 건너뛰기</button></div>`);
 $$('#quiz-choices .answer-button').forEach(b=>b.onclick=()=>{if(answered)return;answered=true;const index=Number(b.dataset.answer),correct=index===q.correctAnswer;correctChoice=correct;b.classList.add(correct?'correct':'wrong');$$('#quiz-choices .answer-button').find(x=>Number(x.dataset.answer)===q.correctAnswer)?.classList.add('correct');$('#quiz-explanation').innerHTML=`<p><b>${correct?'✓ 적절한 판단입니다.':'핵심 근거를 다시 확인하세요.'}</b></p><p>${escapeHtml(q.explanation)}</p><p class="case-status">${escapeHtml(q.legalBasis)}<br>${escapeHtml(q.source)} · 교육용 미검토 사례</p>`;if(correct){save.data.stats.quizzes++;save.data.inventory.scanner=Math.min(9,(save.data.inventory.scanner||0)+1);save.save();audio.effect('win')}else audio.effect('invalid')});$('#quiz-return').onclick=()=>{closeModal();if(challengeResult){const bonus=correctChoice?1500:0;engine.score+=bonus;save.data.scores.challenge=Math.max(engine.score,save.data.scores.challenge||0);save.save();showResult({...challengeResult,score:engine.score,quizBonus:bonus});return}if(engine.finished||!engine.active){worldSelected=engine.level.world;buildWorlds();showScreen('map')}}}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function showCollection(){const root=$('#character-cards');root.replaceChildren();for(const c of chars){const b=el('button',{class:`character-card ${save.data.chosen===c.id?'chosen':''}`});b.append(el('img',{src:`./assets/characters/${c.id}.webp`,alt:c.name}),el('b',{text:c.name}),el('small',{text:c.detail}),el('strong',{text:save.data.chosen===c.id?'✓ 선택됨':'캐릭터 선택'}));b.onclick=()=>{save.data.chosen=c.id;save.save();showCollection();syncHeader()};root.append(b)}}
const achievements=[['first','첫 번째 청구항','스토리 스테이지 1개 클리어',()=>Object.keys(save.data.stars).length>=1],['combo','연쇄의 달인','연쇄 보너스 10회',()=>save.data.stats.combos>=10],['boss','오류 정화','보스 1회 격파',()=>save.data.stats.bosses>=1],['scholar','선행기술 탐구가','심사 개념 연습 정답 3개',()=>save.data.stats.quizzes>=3],['master','황금별 수집가','3성 클리어 8개',()=>save.data.stats.perfect>=8],['epic','지식재산의 수호자','최종 40스테이지 클리어',()=>!!save.data.stars[40]],['match','퍼즐 마스터','총 100회 블록 교환',()=>save.data.stats.moves>=100]];
function showAchievements(){const root=$('#achievement-list');root.replaceChildren();for(const [id,title,desc,test] of achievements){const done=test();root.append(el('div',{class:`achievement-item ${done?'':'unearned'}`,html:`<div class="achievement-glyph">${done?'★':'◇'}</div><div><b>${escapeHtml(title)}</b><small>${escapeHtml(desc)} · ${done?'달성':'진행 중'}</small></div>`}))}}
function showSettings(){let s=save.data.settings;$('#sfx-volume').value=s.sfx;$('#bgm-volume').value=s.bgm;$('#reduced-motion').checked=s.reduced;$('#auto-hints').checked=s.autoHints}
function openFromMenu(name){if(name==='collection')showCollection();if(name==='achievements')showAchievements();if(name==='settings')showSettings();showScreen(name)}
// Live drag preview. Only release commits a move; pointer capture handles release outside canvas.
const boardCanvas=$('#puzzle-canvas');
function cancelPointer(animate=false){const old=pointer;pointer=null;const drag=renderer.clearDrag();renderer.hovered=null;if(old){renderer.selected=old.previous||null;try{if(boardCanvas.hasPointerCapture(old.id))boardCanvas.releasePointerCapture(old.id)}catch{}}if(animate&&drag)void engine.returnDrag(drag)}
function previewPointer(e){const state=dragGesture(pointer,e.clientX,e.clientY,renderer.cellMetrics(),engine.board);if(!engine.itemMode){renderer.setDrag(state.motion);renderer.hovered=state.motion?.b||pointer.at}return state}
boardCanvas.addEventListener('pointerdown',e=>{if(pointer||!e.isPrimary||e.button!==0||!engine.canPlay())return;const at=renderer.locate(e.clientX,e.clientY);if(!at)return;audio.init();engine.lastInput=performance.now();renderer.hint=null;pointer={x:e.clientX,y:e.clientY,at,id:e.pointerId,previous:renderer.selected,axis:null};renderer.selected=at;renderer.hovered=at;audio.effect('select');try{boardCanvas.setPointerCapture(e.pointerId)}catch{}e.preventDefault()});
boardCanvas.addEventListener('pointermove',e=>{if(pointer){if(pointer.id!==e.pointerId)return;if(!engine.canPlay()){cancelPointer();return}engine.lastInput=performance.now();previewPointer(e);e.preventDefault()}else if(engine.canPlay()){renderer.hovered=e.pointerType==='mouse'?renderer.locate(e.clientX,e.clientY):null}});
boardCanvas.addEventListener('pointerup',async e=>{if(!pointer||pointer.id!==e.pointerId)return;if(!engine.canPlay()){cancelPointer();return}e.preventDefault();const state=previewPointer(e),from=pointer.at,previous=pointer.previous;const drag=renderer.clearDrag();pointer=null;renderer.hovered=null;try{if(boardCanvas.hasPointerCapture(e.pointerId))boardCanvas.releasePointerCapture(e.pointerId)}catch{}
 if(engine.itemMode){await engine.useItem(engine.itemMode,from.r,from.c);renderer.selected=null;syncItemMode();return}
 if(state.commit&&drag){renderer.selected=null;const ok=await engine.swap(from,drag.b,drag);if(ok&&navigator.vibrate)try{navigator.vibrate(15)}catch{}return}
 // Short or ambiguous swipes are cancelled; only a real tap selects a cell.
 if(state.distance>=.12||drag?.progress>=.055){renderer.selected=null;await engine.returnDrag(drag);return}
 if(previous&&previous.r===from.r&&previous.c===from.c){renderer.selected=null;return}
 if(previous&&Math.abs(previous.r-from.r)+Math.abs(previous.c-from.c)===1){renderer.selected=null;await engine.swap(previous,from)}else renderer.selected=from;
});
boardCanvas.addEventListener('pointerleave',()=>{if(!pointer)renderer.hovered=null});
for(const event of ['pointercancel','lostpointercapture'])boardCanvas.addEventListener(event,e=>{if(pointer?.id===e.pointerId)cancelPointer(true)});
boardCanvas.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',()=>{if(pointer)cancelPointer(true)});
window.addEventListener('resize',()=>{if(pointer)cancelPointer(true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pointer)cancelPointer(true)});
// Buttons and state
$('#start-game').onclick=()=>{buildWorlds();showScreen('map')};$('#continue-game').onclick=()=>startGame(Math.max(1,save.data.lastLevel||1));$('#go-home').onclick=()=>{if(engine.active&&!engine.finished&&$('#app').dataset.currentScreen==='game'){pauseModal();return}engine.stop();closeModal();showScreen('title')};
$$('[data-screen]').forEach(b=>b.onclick=()=>openFromMenu(b.dataset.screen));$$('.return-home').forEach(b=>b.onclick=()=>showScreen('title'));
$('#mode-story').onclick=()=>{buildWorlds();showScreen('map')};$$('[data-time]').forEach(b=>b.onclick=()=>startGame(Math.max(1,save.data.lastLevel), 'time', Number(b.dataset.time)));$('#mode-challenge').onclick=()=>startGame(Math.max(1,save.data.lastLevel),'challenge');$('#mode-endless').onclick=()=>startGame(Math.max(1,save.data.lastLevel),'endless');
$('#game-back').onclick=pauseModal;$('#hint-button').onclick=()=>{if(!pointer&&engine.canPlay()){engine.lastInput=performance.now();const hint=engine.board.findMoves()[0];renderer.hint=hint||null;ui.toast(hint?'◈ 가능한 이동을 표시했습니다':'셔플이 필요합니다')}};
$('#shuffle-button').onclick=()=>{if(pointer||!engine.canPlay())return;const ok=engine.board.shuffle();renderer.setGrid(engine.board.snapshot());engine.lastInput=performance.now();engine.moves=Math.max(engine.mode==='story'?1:0,engine.moves-1);ui.toast(ok?'보드를 섞었습니다!':'가능한 움직임을 복구하지 못했습니다');ui.update(engine);engine.checkFinish()};
$('#ultimate-button').onclick=()=>{if(!pointer)engine.ultimate()};$('#sound-toggle').onclick=()=>{audio.init();audio.muted=!audio.muted;$('#sound-toggle').textContent=audio.muted?'♩':'♫';if(audio.muted)audio.stopMusic();else if(engine.active)audio.startMusic()};
$('#sfx-volume').oninput=e=>{save.data.settings.sfx=+e.target.value;audio.sfx=save.data.settings.sfx/100;save.save()};$('#bgm-volume').oninput=e=>{save.data.settings.bgm=+e.target.value;audio.bgm=save.data.settings.bgm/100;save.save()};$('#reduced-motion').onchange=e=>{save.data.settings.reduced=e.target.checked;renderer.reduced=e.target.checked;save.save()};$('#auto-hints').onchange=e=>{save.data.settings.autoHints=e.target.checked;save.save()};
$('#export-save').onclick=()=>{let blob=new Blob([save.export()],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Claim_Match_Save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('#import-save').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{save.import(await file.text());alert('저장 데이터를 불러왔습니다.');syncHeader()}catch(err){alert(err.message)}e.target.value=''};
document.addEventListener('keydown',e=>{if($('#app').dataset.currentScreen==='game'&&!pointer&&engine.canPlay()&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const delta={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];const here=renderer.selected||{r:Math.floor(engine.board.rows/2),c:Math.floor(engine.board.cols/2)};const target={r:here.r+delta[0],c:here.c+delta[1]};if(engine.board.inside(target.r,target.c)){renderer.selected=null;engine.swap(here,target)}return;}if(e.key==='Escape'&&$('#app').dataset.currentScreen==='game'){if($('#modal-layer').hidden)pauseModal();else if(engine.paused){closeModal();engine.resume()}}});
let lastAnimation=0;function loop(t){if(t-lastAnimation>400){if(!pointer)engine.updateIdle(t);lastAnimation=t}requestAnimationFrame(loop)}
async function init(){let hero=$('#fighter-hero'),boss=$('#fighter-boss'),h=el('canvas',{id:'fighter-hero','aria-label':'플레이어 애니메이션'}),b=el('canvas',{id:'fighter-boss','aria-label':'보스 애니메이션'});hero.replaceWith(h);boss.replaceWith(b);renderer.bindFighters(h,b,()=>({hero:save.data.chosen,boss:engine.level?.bossId||'slime'}));
 audio.sfx=save.data.settings.sfx/100;audio.bgm=save.data.settings.bgm/100;renderer.reduced=save.data.settings.reduced;$('#sound-toggle').textContent='♫';
 $('#loading-label').textContent='고화질 WebP 스프라이트를 불러오는 중…';try{await assets.load()}catch(e){console.error('asset loading error',e)}
 if(assets.errors.length){console.warn('Missing assets:',assets.errors);const note=document.createElement('div');note.className='boot-warning';note.textContent=`이미지 ${assets.errors.length}개를 불러오지 못했습니다. 기본 도형으로 플레이를 계속할 수 있습니다.`;document.body.append(note);setTimeout(()=>note.remove(),8000)}$('#loading-mask').style.display='none';$('#app').classList.remove('loading');syncHeader();buildWorlds();requestAnimationFrame(loop);
 if('serviceWorker'in navigator&&location.protocol==='https:'){try{await navigator.serviceWorker.register('./service-worker.js',{scope:'./'})}catch(e){console.warn('service worker unavailable',e)}}
 if(save.warning)console.warn(save.warning)
}
init().catch(e=>{console.error('게임 시작 오류',e);const label=$('#loading-label');if(label)label.textContent='로딩 오류: '+e.message;const mask=$('#loading-mask');if(mask){mask.classList.add('load-failed');mask.onclick=()=>location.reload()}});

})();
