// A local biological process, not a global game clock. Defaults also used for
// offline inspection; the live server sends the current configurable values.
export const SHEAR_MS=10000,REGROW_MS=3600000,REACH=2.35,RESUME_MS=14000;
export const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
export function woolGrowth(row,now,regrow=REGROW_MS){
 return row?.shorn>0?clamp((now-row.shorn)/regrow):1;
}
export function occupied(row,now){return !!row?.holder&&now<row.end}
export function sheepClock(row,now){
 if(!row?.start||now<row.start)return now;
 if(now<=row.end)return row.frozen;
 return now-(row.end-row.frozen)*(1-ease((now-row.end)/RESUME_MS));
}
export function sheepPosition(a,clock){
 const t=clock/1000+a.id*19.731,half=a.walk+a.rest,phase=t%(2*half);
 const q=clamp((phase%half)/a.walk),u=phase>=half?1-q:q;
 return {x:a.x+a.dx*u+.24*Math.sin(u*Math.PI*2+a.id),z:a.z+a.dz*u};
}
export function canShear(a,row,now,regrow=REGROW_MS){
 return a.kind==="sheep"&&!occupied(row,now)&&woolGrowth(row,now,regrow)>=1;
}
