// Terrain colours are authored per vertex, not per rectangular map tile.
// A smooth noisy mask makes the forest floor, grass, scree and snow meet
// according to elevation and local clearing rather than region coordinates.
import {clearing} from "./woodmap.js";
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const rgb=(r,g,b)=>[r/255,g/255,b/255];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const grass=rgb(96,91,64),heath=rgb(102,99,63),leaf=rgb(70,61,39),
      scree=rgb(125,115,99),snow=rgb(192,201,213),cart=rgb(139,115,83);
const drift=(x,z)=>.53*Math.sin(x*.043+z*.031)+.29*Math.sin(x*.086-z*.039)+.18*Math.cos(x*.019+z*.071);
export function terrainTint(x,y,z){
 let c=grass;
 const n=drift(x,z);
 if(x< -125){
   const u=-x;
   const edge=smooth((u-125+n*16)/130);
   const woodland=smooth((u-235+n*32)/115)*(1-smooth((u-1140+n*38)/160));
   const understorey=smooth((clearing(u,z)-2+n*7)/29);
   c=mix(grass,mix(heath,leaf,woodland*understorey),edge);
 }
 // Height matters more than the old 64m tile coordinates. Sheltered
 // hollows remain grassy and patches of snow feather out over bare stone.
 if(x>35){
   const region=smooth((x-35)/87)*Math.max(smooth((z-170)/75),smooth((x-175)/95)*smooth((y-20)/60));
   const rock=Math.max(smooth((y-105+n*19)/105),smooth((x-970+n*36)/170),smooth((z-805+n*28)/130)*smooth((x-70)/115));
   const frost=smooth((y-210+n*24)/58);
   c=mix(c,mix(scree,snow,frost),region*Math.max(rock,frost));
 }
 return c;
}
export function woodlandTrackTint(x,y,z,base){
  const u=-x;
  return mix(cart,base,smooth((u-176+drift(x,z)*2)/54));
}

export function alpineTrackTint(x,y,z,base){
 const cold=smooth((y-200+drift(x,z)*13)/78);
 return mix(base,rgb(154,149,141),cold*.78);
}
