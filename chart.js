import {lofts,RiverCenter,riverWidth,crossings,roadX} from "./town.js";
import {walks,outerPaths} from "./countryside.js";

import {ways,brook,houses} from "./woodmap.js";
import {huts,roads as marchRoads,trailX,streamX} from "./alp.js";

// Continuous manuscript projection. Enlarge the settled valley and compress
// the long river reaches. Apply identical scales to landmarks and player.
function axis(n,knots){
  for(let i=1;i<knots.length;i++){
    const [a,x]=knots[i-1],[b,y]=knots[i];
    if(n<=b)return x+(y-x)*(n-a)/(b-a);
  }
  return knots.at(-1)[1];
}
export function survey(x,z){
 return [axis(x,[[-1465,57],[-165,302],[165,535],[1310,742]]),
         axis(z,[[-1560,742],[-420,640],[-138,580],[226,333],[996,127],[1610,57]])];
}
export function parchment(){
 const xy=survey, ink="#55331f";
 let seed=351;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 let out=`<svg viewBox="0 0 800 800" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <radialGradient id="skin"><stop stop-color="#fae8b9"/><stop offset=".82" stop-color="#ebcd92"/><stop offset="1" stop-color="#be8a50"/></radialGradient>
 <filter id="quill" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".075" numOctaves="3" seed="37" result="j"/>
 <feDisplacementMap in="SourceGraphic" in2="j" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
 <filter id="vellum" x="0" y="0" width="100%" height="100%">
 <feTurbulence type="fractalNoise" baseFrequency=".014 .021" numOctaves="6" seed="10"/>
 <feColorMatrix values="0 0 0 0 .28  0 0 0 0 .12  0 0 0 0 .03  1 0 0 0 -.31"/></filter>
 <g id="cloister" stroke="#532f1e" stroke-linejoin="round" stroke-width="1.7">
 <path d="M-48-7L-35-34 35-36 50-9 35 3-37 3Z" fill="#efe0b6"/>
 <path d="M-50-11L-38-41 35-43 52-14 43-13 31-33-31-31-42-10Z" fill="#976142"/>
 <path d="M-42-7L-29-26 28-28 40-9 31-4-30-3Z" fill="#949355"/>
 <path d="M-45-9L-33-21 31-22 45-11Z" fill="#a73f21"/>
 <path d="M-41-9L41-11 38 3-39 4Z" fill="#f5dfac"/>
 ${Array.from({length:11},(_,i)=>`<path fill="#60412e" d="M${i*7-37} 2v-6q2-6 4 0v6"/>`).join("")}
 </g>
 <g id="keep" stroke="#492b20" stroke-width="2">
 <path fill="#f1dbad" d="M-35 3V-35H-21V-51H-16V-46H-10V-52H-4V-47H2V-53H8V-47H14V-52H20V-32H34V2Z"/>
 <path d="M-34-17H32M-18-40H18M-18-37H18M-18-28H17M-34-14H32"/>
 <path fill="#543728" d="M-7 2V-6Q0-20 7-6V2M-12-30v-5h3v5M0-30v-5h3v5M10-30v-5h3v5"/>
 <use href="#tower" x="-29"/><use href="#tower" x="29"/>
 <path fill="#a13c22" d="M29-60v-21q15 7 25 1-12 13-25 9"/>
 </g>
 <g id="minster" stroke="#492b20" stroke-width="1.8" fill="#f9e7bd">
 <path d="M-40 2V-33L0-65 40-31V1Z"/>
 <path d="M-42-32L1-72 42-32 37-29 0-61-38-27Z" fill="#863924"/>
 <circle cy="-36" r="11" fill="#617979"/><circle cy="-36" r="7" fill="#bba355"/>
 <path d="M0-76V-91M-6-85H6M0-47V-25M-11-36H11M-7-43L7-29M7-43L-7-29"/>
 <path d="M-11 2V-10Q0-33 11-10V2Z" fill="#8b452c"/><path d="M0-20V2"/>
 <use href="#tower" x="-32"/><use href="#tower" x="32"/>
 </g>
 <g id="bough" stroke="#5b3a22" fill="#7b844b" stroke-width="1.25">
 <path fill="none" d="M0 0Q31 14 60-3T123 3Q152 15 172-4T238 1"/>
 ${Array.from({length:12},(_,i)=>`<g transform="translate(${i*20} ${Math.sin(i*1.1)*6}) scale(1 ${i%2?1:-1})"><path d="M0 0Q3-17 16-13Q9-3 0 0M0 0L12-10"/><circle r="4" fill="${i%3?"#972e20":"#305361"}"/><circle r="1.7" fill="#e6b554"/></g>`).join("")}
 </g>
 <clipPath id="field"><rect x="39" y="39" width="722" height="722"/></clipPath>
 <g id="oak" stroke="#463d26" stroke-width="1.5"><path d="M-3 1L-1-16H2L3 1" fill="#a86736"/><path d="M0-9C-13-6-15-18-9-21Q-11-28-5-29Q0-40 6-29Q13-27 10-20Q17-8 0-9Z" fill="#80804a"/><path d="M-6-15L0-10 6-18M0-8V-24M-6-22L0-18" fill="none"/></g>
 <g id="roof" stroke="#53321e" stroke-width="1.7"><path fill="#fae2af" d="M-14 2V-14L-6-24 14-14V1Z"/><path fill="#a94429" d="M-17-12L-7-26 10-25 18-12H1L-7-23Z"/><path fill="#614530" d="M-10 1V-7Q-7-11-4-7V1M5-8H9V-4H5Z"/><path d="M-2-23L4-15M4-23L10-15" stroke="#dca577"/></g>
 <g id="tower" stroke="#503627" stroke-width="2"><path fill="#f5dca7" d="M-12 0L-10-37H10L12 0Z"/><path fill="#425b61" d="M-14-36L0-63 14-36Z"/><path d="M0-29V-19M0-12V0" stroke-width="5"/></g>
 </defs>
 <g filter="url(#quill)">
 <path id="hide" d="M12 9Q90 14 182 6L280 9 290 14 322 8Q448 3 608 10L781 6 790 20Q782 98 795 142L790 269 795 413 784 429 792 436 789 682 795 738 785 792Q637 783 518 794L419 787 274 794 155 788 122 780 111 790 9 786 4 622 10 518 4 442 13 311 5 248 10 222 3 210Z" fill="url(#skin)" stroke="#885331" stroke-width="3"/>
 <rect x="36" y="35" width="727" height="729" fill="none" stroke="#8a3520" stroke-width="2"/>
 ${[0,90,180,270].map(a=>`<g transform="rotate(${a} 400 400)"><use href="#bough" x="48" y="23"/><use href="#bough" x="284" y="23"/><use href="#bough" x="520" y="23"/></g>`).join("")}
 <g clip-path="url(#field)">`;
 const line=(p,c,w,fill="none",extra="")=>out+=`<path d="M${p.map(([x,y])=>x.toFixed(1)+","+y.toFixed(1)).join("L")}" stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round" ${extra}/>`;
 const route=(points,c,w)=>line(points.map(p=>xy(...p)),c,w);
 const symbol=(name,x,z,s=1)=>{let [a,b]=xy(x,z);out+=`<use href="#${name}" transform="translate(${a} ${b}) rotate(${rand()*7-3.5}) scale(${s*(.91+rand()*.17)} ${s*(.86+rand()*.28)})"/>`};
 const label=(x,z,name,size=22,color=ink)=>{
   const [a,b]=xy(x,z);
   out+=`<text x="${a}" y="${b}" text-anchor="middle" font-family="Palatino Linotype,Palatino,serif" font-style="italic" font-size="${size}" stroke="#efd49f" stroke-width="5" paint-order="stroke" fill="${color}"><tspan fill="#942e19" font-size="${size*1.26}">${name[0]}</tspan>${name.slice(1)}</text>`;
 };
 for(let i=0;i<215;i++){
   const x=rand()*790,y=rand()*790;
   out+=`<path d="M${x} ${y}q5-7 8 0m-4-1 2-7m4 6 5-4" stroke="#92703d" fill="none" opacity=".45"/>`;
 }
 for(let i=0;i<520;i++){
   const x=800*rand(),y=800*rand();
   out+=`<ellipse cx="${x}" cy="${y}" rx="${rand()*18}" ry="${rand()*8}" fill="#743a18" opacity=".033"/>`;
 }
 // Keep the outer roads, river and high passes on the same vellum.
 for(const [x,z,w,h,n] of [[-940,43,470,426,235],[-411,21,207,399,85],[80,65,19,39,13],[495,643,210,150,37],[850,834,210,77,15]]){
   for(let j=0;j<n;j++)symbol("oak",x+(rand()*2-1)*w,z+(rand()*2-1)*h,.32+rand()*.38);
 }
 for(const [x,z] of [[143,948],[304,915],[499,980],[608,846],[716,969],[882,929],[1087,953],[1240,932],[905,410],[1130,520],[1222,667]]){
   const [a,b]=xy(x,z);
   out+=`<g transform="translate(${a} ${b}) scale(${.7+rand()*.55})" stroke="#614633" stroke-linejoin="round"><path d="M-33 2L-17-15-10-16 1-40 18-13 25-12 34 2" fill="#a88c61"/><path fill="#f7eccf" d="M-12-16L1-40 15-18 6-22 4-15 0-25-6-17Z"/><path d="M6-13L15-3M9-15L20-2M14-14L25-2M-13-10L-21-2" fill="none"/></g>`;
 }
 const river=Array.from({length:395},(_,i)=>{let z=Math.min(1610,i*8-1560);return [RiverCenter(z),z]});
 const streams=[river,Array.from({length:90},(_,i)=>[-i*16,brook(i*16)]),Array.from({length:76},(_,i)=>[streamX(244+10*i),244+10*i])];
 for(const [i,p] of streams.entries()){
   const w=i?3:8;
   route(p,ink,w+1.5);route(p,"#67928d",w);
   line(p.map(([x,z])=>xy(x,z)),"#f0e1b9",1,"none",'stroke-dasharray="7 5"');
 }
 const lake=Array.from({length:61},(_,j)=>xy(113+22*Math.sin(j*Math.PI/30),149+16*Math.cos(j*Math.PI/30)));
 line(lake,ink,1.5,"#729c99");
 const roads=[...Object.values(walks),...Object.values(outerPaths),[[0,-40],[0,68]],[[0,37],[-19,37]],[[0,69],[38,69]],[[0,36.6],[39,36.6],[38,89]],Array.from({length:45},(_,j)=>[roadX(j+89),89+j]),...ways.map(path=>path.map(([u,z])=>[-u,z])),...marchRoads,Array.from({length:78},(_,j)=>[trailX(224+j*10),224+j*10])];
 for(const p of roads){route(p,"#98754d",3);route(p,"#fae5b5",1.6)}
 for(const {z} of crossings)for(const dz of [-2,2])route([[13,z+dz],[39,z+dz]],ink,1.6);
 for(const [x,z] of lofts.map(h=>[h.x,h.z]))symbol("roof",x,z,.26);
 for(const [u,z] of houses)symbol("roof",-u,z,.53);
 for(const [x,z] of huts)symbol("roof",x,z,.41);
 symbol("cloister",-21,75,.46);
 symbol("minster",0,72,.41);
 symbol("keep",39,131,.57);
 symbol("roof",33,90,.47);
 symbol("minster",-947,183,.51);
 symbol("minster",101,622,.4);
 symbol("keep",143,822,.54);
 symbol("roof",957,778,.71);
 for(const [x,z,title,size=19] of [
   [202,1225,"The High Marches",28],[112,1015,"High Pass"],[344,798,"Keep"],[961,681,"Refuge"],[720,432,"Sheepfold"],[151,494,"Mountain village"],
   [-875,512,"The Longwood",29],[-960,91,"Chapel"],[-551,186,"Great Oaks"],[-676,-220,"Charcoal Grounds"],[-327,76,"Wood’s Edge"],
   [-135,110,"Abbey"],[13,176,"Castle"],[155,122,"Tarn"],[97,75,"Mill"],[-66,-27,"Village",24],[125,24,"East Wood"],[116,-52,"Boatyard"],[-102,174,"Orchard"],[35,-134,"Ferry"],
   [0,-854,"River valley",24],[0,1410,"Headwaters",18]
 ])label(x,z,title,size);
 out+=`<path d="M400 40V760M40 400H760" stroke="#663518" opacity=".09" stroke-width="3"/>
 <g transform="translate(704 105)" stroke="#60341f"><circle r="33" fill="#f6e3af"/><path d="M0-43L8-8 41 0 8 8 0 42-8 8-41 0-8-8Z" fill="#a23824"/><path d="M0-43V0L8-8ZM41 0H0L8 8ZM0 42V0L-8 8ZM-41 0H0L-8-8Z" fill="#e2b861"/><text y="-45" text-anchor="middle" font-family="serif" font-size="19">N</text></g>
 </g></g><path d="M13 15H785V783H13Z" filter="url(#vellum)" opacity=".68" fill="#a27741"/><g id="locator" fill="#b11918" stroke="#fff3c9"><circle r="15" fill="none" stroke="#7f1917" stroke-width="2"/><circle r="10" stroke-width="3"/></g></svg>`;
 return out;
}
export function openChart(position,valid,done){
 const d=document.createElement("dialog");
 d.id="folio";
 d.setAttribute("aria-label","World map");
 d.innerHTML='<div></div><footer><button>Fold map</button></footer>';
 d.firstChild.innerHTML=parchment();
 const dot=d.querySelector("#locator");
 function draw(){
   const {x,z}=position();
   dot.setAttribute("transform","translate("+survey(x,z).join(" ")+") scale(.66)");
 }
 d.querySelector("button").onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d)d.close()};
 d.onclose=()=>{clearInterval(timer);d.remove();done()};
 document.body.append(d);
 d.showModal();
 const timer=setInterval(()=>{if(!valid())d.close();else draw()},250);
 draw();
}
