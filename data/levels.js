export const WORLD_NAMES=['청구항 연구소','선행기술 도서관','진보성의 회랑','심사품질의 성'];
export const WORLD_SUBS=['기술구성의 빛을 찾아서','문헌과 구성의 연결','결합관계의 비밀','정확한 판단의 마지막 전투'];
export const BOSS_NAMES=['불명확성 슬라임 킹','구성누락 골렘','선행기술 미스매치 팬텀','거절이유 키메라'];
export const levels=Array.from({length:40},(_,i)=>{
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
