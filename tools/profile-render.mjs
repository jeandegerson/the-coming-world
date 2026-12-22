import {R,T,L} from "./scene.mjs";
import {trips} from "../routes.js";
import {populateAnimals} from "../animals.js";
L.populate(trips);T.forge();R.bake();populateAnimals()
const s=T.people[0].getScene(),c=new BABYLON.FreeCamera("test",R.V(2.7,2,6.6),s);c.maxZ=170;
L.routines(.017,1800000000000);R.partition(s);
for(const [x,z] of [[2.7,6.6],[39,136],[-622,68],[110,620]]){
 c.position.set(x,T.floorHeight(x,z)+2,z);
 for(let i=0;i<6;i++)s.render();
 const times=[],candidates=[];
 for(let i=0;i<40;i++){
  c.rotation.y=i*Math.PI/20;s.updateTransformMatrix(true);
  candidates.push(s.getActiveMeshCandidates().length);
  const t=performance.now();s.render();times.push(performance.now()-t);
 }
 times.sort((a,b)=>a-b);
 console.log(x,z, "mean candidates",Math.round(candidates.reduce((a,b)=>a+b)/40),"median CPU render",times[20].toFixed(2),"p95",times[38].toFixed(2))
}
