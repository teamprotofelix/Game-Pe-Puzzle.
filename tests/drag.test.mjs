import test from 'node:test';
import assert from 'node:assert/strict';
import {dragGesture} from '../js/engine/DragGesture.js';
import {Board} from '../js/puzzle/Board.js';
import {GameEngine} from '../js/engine/GameEngine.js';
const metrics={cellW:40,cellH:50};
const pointer=(at={r:2,c:2})=>({at,x:100,y:100,axis:null});
const board=new Board({rows:8,cols:8});
test('drag follows the finger before the release threshold, and preserves one axis',()=>{
 const p=pointer();let a=dragGesture(p,108,101,metrics,board);assert.equal(a.motion.progress,.2);assert.equal(a.commit,false);assert.deepEqual(a.motion.b,{r:2,c:3});
 a=dragGesture(p,124,145,metrics,board);assert.equal(a.motion.progress,.6);assert.equal(a.commit,true);assert.deepEqual(a.motion.b,{r:2,c:3});
 a=dragGesture(p,88,100,metrics,board);assert.deepEqual(a.motion.b,{r:2,c:1});assert.equal(a.motion.progress,.3);
});
test('diagonal slips and taps do not commit; fast vertical and horizontal drags clamp to one cell',()=>{
 assert.equal(dragGesture(pointer(),101,100,metrics,board).motion,null);
 assert.equal(dragGesture(pointer(),120,125,metrics,board).commit,false);
 for(const [x,y,b] of [[100,600,{r:3,c:2}],[700,100,{r:2,c:3}]]){const a=dragGesture(pointer(),x,y,metrics,board);assert.equal(a.motion.progress,1);assert.deepEqual(a.motion.b,b);assert.equal(a.commit,true)}
});
test('edge and locked neighbor show resistance instead of moving the neighbor',()=>{
 let a=dragGesture(pointer({r:0,c:0}),30,100,metrics,board);assert.equal(a.motion.pair,false);assert.equal(a.motion.progress,.2);
 const b=new Board({});b.get(2,3).overlay={kind:'lock',hp:1};a=dragGesture(pointer(),170,100,metrics,b);assert.equal(a.motion.pair,false);assert.equal(a.motion.progress,.2);
});
function harness(){const phases=[],renderer={setPhase:(type,duration,x)=>phases.push({type,duration,...x}),finishPhase(){},clearDrag(){},setGrid(){}};const e=new GameEngine(renderer,{init(){},effect(){}},{data:{settings:{reduced:false},stats:{moves:0}},save(){}},{toast(){},update(){}});e.active=true;e.board=new Board({});e.moves=20;e.level={moves:20};e.wait=async()=>{};e.checkFinish=()=>{};e.consume=async()=>{};return {e,phases}}
test('rejected swap animates forward, holds, then reverses without charging a turn',async()=>{
 const {e,phases}=harness();const a={r:0,c:0},b={r:0,c:1};e.board.move=()=>({valid:false});const before=e.board.snapshot();assert.equal(await e.swap(a,b,{progress:.42}),false);assert.deepEqual(phases.map(p=>[p.from,p.to]),[[.42,1],[1,1],[1,0]]);assert.equal(e.moves,20);assert.deepEqual(e.board.snapshot(),before);assert.equal(e.locked,false);
});
test('cancelled and blocked drags roll back without spending moves',async()=>{
 const {e,phases}=harness();const a={r:0,c:0},b={r:0,c:-1};await e.returnDrag({a,b,progress:.12,pair:false});assert.equal(e.moves,20);assert.deepEqual(phases.map(p=>[p.from,p.to]),[[.12,0]]);phases.length=0;assert.equal(await e.swap(a,b,{progress:.2}),false);assert.deepEqual(phases.map(p=>[p.from,p.to]),[[.2,0]]);assert.equal(e.moves,20);
});
test('valid swap starts at drag progress and consumes exactly one turn',async()=>{
 const {e,phases}=harness();const [a,b]=e.board.findMoves()[0];assert.equal(await e.swap(a,b,{progress:.5}),true);assert.deepEqual(phases.map(p=>[p.from,p.to]),[[.5,1]]);assert.equal(e.moves,19);assert.equal(e.save.data.stats.moves,1);assert.equal(e.locked,false);
});
