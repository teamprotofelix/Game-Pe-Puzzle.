import {TYPES,POWERUPS,OBSTACLES} from '../puzzle/Board.js';
export class AssetManager {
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
