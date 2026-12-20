import {lofts,RiverCenter,riverWidth,crossings,roadX} from "./town.js";
import {walks,outerPaths} from "./countryside.js";

// Both sheets share a survey grid. All decoration is in page units.
export function survey(wide,x,z){
  const k=wide?1.85:6.5;
  return [400+k*(x-(wide?0:6)),400-k*(z-(wide?52:43))];
}
export function parchment(wide){
 const xy=(x,z)=>survey(wide,x,z), ink="#55331f", red="#993825";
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
 for(const [x,z,w,h,n] of [[75,81,30,68,71],[-34,122,15,16,16],[-146,97,36,90,70],[107,-35,49,63,53],[-85,-73,30,40,28]]){
   for(let j=0;j<n;j++)symbol("oak",x+(rand()*2-1)*w,z+(rand()*2-1)*h,.52+rand()*.42);
 }
 for(let j=0;j<8;j++)route([[-40-j*2,53],[-48-j*2,70],[-40-j*2,87]],"#928343",2);
 const samples=Array.from({length:191},(_,i)=>i*2-134);
 const bank=s=>samples.map(z=>xy(RiverCenter(z)+s*riverWidth(z),z));
 line([...bank(-1),...bank(1).reverse()],ink,2,"#789c97");
 for(let j=-.8;j<1;j+=.4)line(bank(j).map(([x,y],i)=>[x+2*Math.sin(i*.7+j),y]),"#ccdbbe",1.5,"none",'stroke-dasharray="15 9 6 7"');
 const lake=Array.from({length:61},(_,j)=>xy(113+22*Math.sin(j*Math.PI/30),149+16*Math.cos(j*Math.PI/30)));
 line(lake,ink,2,"#789c97");
 const roads=[...Object.values(walks),...Object.values(outerPaths),[[0,-40],[0,68]],[[0,37],[-19,37]],[[0,69],[38,69]],[[0,36.6],[39,36.6],[38,89]],Array.from({length:45},(_,j)=>[roadX(j+89),89+j])];
 for(const p of roads){route(p,"#a88050",wide?3:9);route(p,"#fae5b5",wide?1.7:6)}
 for(const {z} of crossings){
   const x=RiverCenter(z);
   for(const dz of [-1,1])route([[x-10,z+dz],[x+10,z+dz]],ink,2);
   for(let j=-9;j<=9;j+=1.5)route([[x+j,z-1],[x+j,z+1]],ink,1);
 }
 for(const z of [0,56])for(const s of [-1,1]){
   route([[s*4,z],[s*12,z]],ink,5);
   symbol("tower",s*4,z,wide?.23:.53);
 }
 for(const h of lofts)symbol("roof",h.x,h.z-1.7,wide?.31:.94);
 for(const [x,z] of [[-14,-1],[-32,112],[58,19],[56,77],[33,90]])symbol("roof",x,z,wide?.65:1);
 symbol("cloister",-21,75,wide?.42:1.34);
 symbol("minster",0,72,wide?.44:1.08);
 symbol("keep",39,131,.95);
 if(!wide){
   for(let i=0;i<3;i++)symbol("oak",-36+i*2,47+i*2,.96);
   for(const z of [33,35])symbol("roof",4,z,.46);
   const [x,y]=xy(31,87);
   out+=`<g transform="translate(${x} ${y})" stroke="#4b3321" stroke-width="2"><circle r="13" fill="#bf8c4c"/>${Array.from({length:6},(_,i)=>`<path transform="rotate(${30*i})" d="M-16 0H16"/>`).join("")}</g>`;
 }
 if(wide){
   for(const row of [[39,117,"Castle"],[121,143,"Tarn"],[-60,136,"Orchard"],[-91,62,"Vineyards"],[-54,84,"Abbey"],[47,78,"Mill"],[92,44,"East Wood"],[-37,24,"Village",26,red],[-125,-17,"To Longwood"],[38,-101,"Ferry"],[74,203,"High Marches ↑"]])label(...row);
 }else{
   for(const row of [[0,62,"Church",25,red],[-23,69,"Monastery"],[37,80,"Mill"],[43,12,"Fisherman"],[-19,30,"West Court"],[1,24,"Market",20,red],[14,26,"Bakery",18],[12,13,"Inn"],[-14,5,"Scribe",22,red],[28,42,"Footbridge",23],[28,63,"Stone Bridge",23],[0,-6,"South Gate",22]])label(...row);
 }
 out+=`<path d="M400 40V760M40 400H760" stroke="#663518" opacity=".09" stroke-width="3"/>
 <g transform="translate(704 105)" stroke="#60341f"><circle r="33" fill="#f6e3af"/><path d="M0-43L8-8 41 0 8 8 0 42-8 8-41 0-8-8Z" fill="#a23824"/><path d="M0-43V0L8-8ZM41 0H0L8 8ZM0 42V0L-8 8ZM-41 0H0L-8-8Z" fill="#e2b861"/><text y="-45" text-anchor="middle" font-family="serif" font-size="19">N</text></g>
 </g></g><path d="M13 15H785V783H13Z" filter="url(#vellum)" opacity=".68" fill="#a27741"/><g id="locator" fill="#b11918" stroke="#fff3c9"><circle r="15" fill="none" stroke="#7f1917" stroke-width="2"/><circle r="10" stroke-width="3"/></g></svg>`;
 return out;
}
export function openChart(position,valid,done){
 const d=document.createElement("dialog");
 d.id="folio";
 d.setAttribute("aria-label","Village map");
 d.innerHTML='<div></div><footer><button></button><button>Fold map</button></footer>';
 const [scale,close]=d.querySelectorAll("button");
 let wide=survey(false,position().x,position().z).some(v=>v<55||v>745);
 function draw(){
   d.firstChild.innerHTML=parchment(wide);
   scale.textContent=wide?"Village":"Surroundings";
   const {x,z}=position(),p=survey(wide,x,z);
   const dot=d.querySelector("#locator");
   dot.setAttribute("transform","translate("+p.join(" ")+")");
   if(p.some(v=>v<54||v>746)){
     dot.remove();
     d.firstChild.insertAdjacentHTML("beforeend","<small>Beyond this sheet</small>");
   }
 }
 scale.onclick=()=>{wide=!wide;draw()};
 close.onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d)d.close()};
 d.onclose=()=>{clearInterval(timer);d.remove();done()};
 document.body.append(d);
 d.showModal();
 const timer=setInterval(()=>{if(!valid())d.close()},250);
 draw();
}
