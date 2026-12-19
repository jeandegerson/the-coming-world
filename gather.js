import {V,Block,Oval,Form,Surface} from "./render.js";
export const finds={
  apples:["Apple","🍎",true],pear:["Pear","🍐",true],blackberry:["Blackberries","🫐",true],
  strawberry:["Wild strawberries","🍓",true],grapes:["Grapes","🍇",true],
  chestnut:["Chestnut","🌰",true],mushroom:["Mushroom","🍄"],chamomile:["Chamomile","🌼"],
  flower:["Wildflowers","💐"],branch:["Fallen branch","🌿"],log:["Log","🪵"],
  stone:["River stone","🪨"],feather:["Feather","🪶"]
};
const dye=(...rgb)=>Surface("Gathered",rgb,2);
const leaf=dye(96,132,61),cream=dye(245,226,180),red=dye(207,44,37),purple=dye(131,81,155),
  gold=dye(235,178,55),nut=dye(144,68,32),wood=dye(114,75,44);
export function specimen(root,k,wild){
  const oval=(x,y,z,w,h,d,m)=>Oval(k,root,V(x,y,z),V(w,h,d),m);
  const stick=(x,y,z,w,h,m)=>Block(k,V(x,y,z),V(w,h,w),m,false,root);
  if(k==="branch"){
    stick(0,0,0,.04,.61,wood);
    stick(.065,.095,0,.029,.25,wood).rotation.z=-.62;
    if(wild)root.rotation.x=1.55;
  }else if(k==="feather"){
    stick(0,0,0,.009,.29,cream);
    for(let s of [-1,1])oval(s*.019,.025,0,.039,.21,.014,s>0?cream:gold).rotation.z=-s*.12;
    if(wild)root.rotation.x=1.53;
  }else if(k==="stone") oval(0,0,0,.21,.104,.157,dye(158,152,139));
  else if(k==="mushroom"){
    Form(root,"Stem",cream,[-.11,.042,.042],[.02,.027,.027]);
    Form(root,"Cap",nut,[.005,.1,.1],[.066,.078,.078],[.088,.026,.026]);
  }else if(k==="chamomile"||k==="flower"){
    for(let i=-1;i<=1;i++){
      const y=.13-.045*Math.abs(i);
      stick(i*.036,-.036,0,.012,.34,leaf).rotation.z=-i*.24;
      for(let j=0;j<5;j++)oval(i*.078+.031*Math.cos(j*1.257),y+.031*Math.sin(j*1.257),0,.047,.05,.044,k==="flower"?purple:cream);
      oval(i*.078,y,.015,.05,.05,.05,gold);
    }
  }else if(k==="grapes"||k==="blackberry"||k==="strawberry"){
    const r=k==="grapes"?.057:.043;
    for(let i=0;i<10;i++){
      const a=i*2.4,d=(10-i)*.005;
      oval(Math.sin(a)*d,.074-i*.016,Math.cos(a)*d,r,r,r,k==="grapes"?purple:k==="strawberry"?red:berry);
    }
    oval(.026,.1,0,.122,.027,.069,leaf);
    if(wild && k!=="grapes"){
      const h=k==="blackberry"?.34:.115;
      stick(0,-h/2,0,.022,h,leaf);
      for(let i=-1;i<=1;i++)oval(.115*i,-h*.66,0,.205,h*.62,.18,leaf);
    }
  }else if(k==="chestnut"){
    oval(0,0,0,.133,.128,.125,nut);
    oval(0,-.04,0,.113,.059,.114,gold);
  }else{
    const pear=k==="pear";
    oval(0,-.012,0,.15,.153,.148,pear?gold:red);
    if(pear)oval(0,.036,0,.105,.151,.105,gold);
    stick(0,.10,0,.013,.082,wood);
    oval(.034,.119,0,.085,.02,.047,leaf);
  }
}
const berry=dye(69,48,90);
