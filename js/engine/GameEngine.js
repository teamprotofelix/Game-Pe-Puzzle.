import {Board,TYPES,POWERUPS,OBSTACLES} from '../puzzle/Board.js';
export class GameEngine{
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
