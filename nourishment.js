// No passive drain. Rates in nourishment points, not per wall-clock hour.
export const MAX_REDUCTION=.10;
export const EFFORT=Object.freeze({sprintPerSecond:.05,swimPerSecond:.06,swing:.12,swingPower:.12,chopBlow:.20});
export const clampNourishment=n=>Number.isFinite(n)?Math.max(0,Math.min(100,n)):100;
export const physicalFactor=(n,max=MAX_REDUCTION)=>1-Math.max(0,Math.min(.10,max))*(1-clampNourishment(n)/100);
export const attackPace=m=>Number.isFinite(m?.physical)?Math.max(.9,Math.min(1,m.physical)):1;
// Walk and jog remain exactly as before. Fade in only above the jogging band.
export function footSpeed(pace,factor){
 const base=2.25+2.35*pace;
 return base-4.6*(1-factor)*Math.max(0,(pace-.5)*2);
}
export function waterSpeed(wet,factor,swimming){
 const base=2.25-.78*ease(wet.depth/.75)-.28*wet.swim;
 return base*(swimming?factor:1);
}
function ease(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
export function movementEffort(dt,pace,swimming,actualDistance){
 if(!(dt>0&&actualDistance>.005))return 0;
 return dt*(swimming?EFFORT.swimPerSecond*Math.min(1,actualDistance/(dt*.8)):EFFORT.sprintPerSecond*Math.max(0,(pace-.5)*2));
}
// The server acknowledges a cumulative milli-point counter. Retries send
// the same absolute value; a lost response cannot debit twice.
export function effortTarget(ack,pending){return ack+Math.max(0,Math.floor(pending*1000+1e-7))}
export function pendingAfter(target,ack){return Math.max(0,(target-ack)/1000)}
export const swingEffort=p=>EFFORT.swing+EFFORT.swingPower*Math.max(0,Math.min(1,p));
