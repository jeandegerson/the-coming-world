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
 <pattern id="braid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 12L12 1 24 12 12 23Z" fill="#893725"/><path d="M5 12L12 5 19 12 12 19Z" fill="#d2a448"/><circle cx="12" cy="12" r="3" fill="#314d56"/></pattern>
 <clipPath id="field"><rect x="39" y="39" width="722" height="722"/></clipPath>
 <g id="oak" stroke="#463d26" stroke-width="1.5"><path d="M-3 1L-1-16H2L3 1" fill="#a86736"/><path d="M0-9C-13-6-15-18-9-21Q-11-28-5-29Q0-40 6-29Q13-27 10-20Q17-8 0-9Z" fill="#80804a"/><path d="M-6-15L0-10 6-18M0-8V-24M-6-22L0-18" fill="none"/></g>
 <g id="roof" stroke="#53321e" stroke-width="1.7"><path fill="#fae2af" d="M-14 2V-14L-6-24 14-14V1Z"/><path fill="#a94429" d="M-17-12L-7-26 10-25 18-12H1L-7-23Z"/><path fill="#614530" d="M-10 1V-7Q-7-11-4-7V1M5-8H9V-4H5Z"/><path d="M-2-23L4-15M4-23L10-15" stroke="#dca577"/></g>
 <g id="tower" stroke="#503627" stroke-width="2"><path fill="#f5dca7" d="M-12 0L-10-37H10L12 0Z"/><path fill="#425b61" d="M-14-36L0-63 14-36Z"/><path d="M0-29V-19M0-12V0" stroke-width="5"/></g>
 </defs>
 <rect x="4" y="4" width="792" height="792" rx="11" fill="url(#skin)"/>
 <path fill="url(#braid)" fill-rule="evenodd" stroke="#694023" stroke-width="2" d="M13 13H787V787H13Z M36 36V764H764V36Z"/>
 <g clip-path="url(#field)">`;
 const line=(p,c,w,fill="none",extra="")=>out+=`<path d="M${p.map(([x,y])=>x.toFixed(1)+","+y.toFixed(1)).join("L")}" stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round" ${extra}/>`;
 const route=(points,c,w)=>line(points.map(p=>xy(...p)),c,w);
 const symbol=(name,x,z,s=1)=>{let [a,b]=xy(x,z);out+=`<use href="#${name}" transform="translate(${a} ${b}) scale(${s})"/>`};
 const label=(x,z,name,size=22,color=ink)=>{
   const [a,b]=xy(x,z);
   out+=`<text x="${a}" y="${b}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="${size}" stroke="#efd49f" stroke-width="5" paint-order="stroke" fill="${color}">${name}</text>`;
 };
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
 for(let j=-.8;j<1;j+=.4)line(bank(j),"#ccdbbe",1,"none",'stroke-dasharray="15 9 6 7"');
 const lake=Array.from({length:61},(_,j)=>xy(113+22*Math.sin(j*Math.PI/30),149+16*Math.cos(j*Math.PI/30)));
 line(lake,ink,2,"#789c97");
 const roads=[...Object.values(walks),...Object.values(outerPaths),[[0,-40],[0,68]],[[0,37],[-19,37]],[[0,69],[38,69]],[[0,36.6],[39,36.6],[38,89]],Array.from({length:45},(_,j)=>[roadX(j+89),89+j])];
 for(const p of roads){route(p,"#a88050",wide?5:12);route(p,"#fae5b5",wide?3:9)}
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
 for(const x of [-29,-17])symbol("roof",x,77,wide?.48:1.6);
 symbol("roof",0,75,wide?.6:1.68);
 for(const x of [-4,4])symbol("tower",x,71,wide?.39:1.03);
 for(const x of [30,48])symbol("tower",x,132,.87);
 symbol("roof",39,132,1.13);
 if(wide){
   for(const row of [[39,117,"Castle"],[121,143,"Tarn"],[-60,136,"Orchard"],[-91,62,"Vineyards"],[-54,84,"Abbey"],[47,78,"Mill"],[92,44,"East Wood"],[-37,24,"Village",26,red],[-125,-17,"To Longwood"],[38,-101,"Ferry"],[74,203,"High Marches ↑"]])label(...row);
 }else{
   for(const row of [[0,63,"Church",25,red],[-23,70,"Monastery"],[37,79,"Mill"],[43,12,"Fisherman"],[-19,30,"West Court"],[1,24,"Market",20,red],[14,26,"Bakery",18],[12,13,"Inn"],[-14,5,"Scribe",22,red],[28,42,"Footbridge",23],[28,63,"Stone Bridge",23],[0,-6,"South Gate",22]])label(...row);
 }
 out+=`<path d="M400 40V760M40 400H760" stroke="#663518" opacity=".09" stroke-width="3"/>
 <g transform="translate(704 105)" stroke="#60341f"><circle r="33" fill="#f6e3af"/><path d="M0-43L8-8 41 0 8 8 0 42-8 8-41 0-8-8Z" fill="#a23824"/><path d="M0-43V0L8-8ZM41 0H0L8 8ZM0 42V0L-8 8ZM-41 0H0L-8-8Z" fill="#e2b861"/><text y="-45" text-anchor="middle" font-family="serif" font-size="19">N</text></g>
 <g id="locator" fill="#b11918" stroke="#fff3c9"><circle r="15" fill="none" stroke="#7f1917" stroke-width="2"/><circle r="10" stroke-width="3"/></g></g></svg>`;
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
