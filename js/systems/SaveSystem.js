const KEY='claim-match-save-v1';
export function defaultSave(){return {version:1,unlocked:1,stars:{},scores:{},chosen:'marie',achievements:{},inventory:{laser:3,bomb:3,chain:2,scanner:2,prism:2,hammer:3,markush:2},stats:{moves:0,combos:0,clears:0,bosses:0,quizzes:0,perfect:0},settings:{sfx:70,bgm:28,reduced:false,autoHints:true},lastLevel:1}}
export class SaveSystem{
 constructor(){this.warning=null;this.data=this.load()}
 load(){let base=defaultSave();try{const raw=localStorage.getItem(KEY);if(raw){const src=JSON.parse(raw);if(src.version===1&&src.stars&&src.scores){return {...base,...src,stats:{...base.stats,...src.stats},settings:{...base.settings,...src.settings},inventory:{...base.inventory,...src.inventory}}}}}catch(e){this.warning='브라우저 저장소에 접근하지 못했습니다.'}return base}
 save(){try{localStorage.setItem(KEY,JSON.stringify(this.data));return true}catch(e){this.warning='저장에 실패했습니다. 저장공간 또는 브라우저 권한을 확인하세요.';return false}}
 export(){return JSON.stringify(this.data,null,2)}
 import(text){const src=JSON.parse(text);if(!src||src.version!==1||!src.stars||typeof src.unlocked!=='number'||src.unlocked<1||src.unlocked>41)throw Error('지원하지 않는 저장 파일입니다.');this.data={...defaultSave(),...src};this.save()}
}
