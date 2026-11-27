// Convert CSS-pixel motion into one adjacent-cell exchange; no diagonal jumps.
export function dragGesture(pointer,clientX,clientY,metrics,board){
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
