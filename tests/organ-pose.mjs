import assert from 'node:assert/strict';
import B from 'babylonjs';
globalThis.BABYLON=B;
const R=await import('../render.js'),T=await import('../town.js');
const {ORGAN,ORGAN_KEYS,bit,limbNotes}=await import('../organ-spec.js');
const {buildOrgan,animateOrgan,organAnimation,organContact}=await import('../organ-model.js');
const scene=new B.Scene(new B.NullEngine());R.renderer(scene);buildOrgan();
const f=T.CreateFigure('Traveler',R.Surface('Test cloth',[90,90,100],2));
f.root.position=R.V(ORGAN.playerX,0,ORGAN.playerZ);f.root.rotation.y=Math.PI/2;
const point=(j,p)=>{j.computeWorldMatrix(true);return B.Vector3.TransformCoordinates(p,j.getWorldMatrix());};
function settle(mask,dt){
 for(let i=0;i<Math.ceil(.7/dt);i++){T.Animate(f,0,false,dt);animateOrgan(mask,1,false,i*dt*1000,dt);organAnimation(f,'play',mask,i*dt*1000,dt);}
}
function verify(mask){
 for(const row of [0,2])for(const [side,k] of limbNotes(mask,row).entries()){
  if(!k)continue;
  const c=organContact(k),pedal=row===2;
  const actual=pedal?point(f.boots[side],R.V(0,-.072,.17)):point(side?f.rightElbow:f.leftElbow,R.V(0,-.308,0));
  const expected=R.V(c.x-(pedal?0:.018),c.y+(pedal?0:.045),c.z);
  assert(B.Vector3.Distance(actual,expected)<.065,'key contact distance '+k.id+': '+B.Vector3.Distance(actual,expected));
 }
 assert(f.organContacts.every(v=>v&&Number.isFinite(v.x)));
}
for(const scale of [R.V(1,1,1),R.V(.88,1,.92)]){
 f.root.scaling=scale;f.organContacts=null;
 for(const dt of [1/30,1/60]){
  for(const k of ORGAN_KEYS){settle(bit(k.id),dt);verify(bit(k.id));}
  for(const mask of [bit(0)+bit(21)+bit(22)+bit(29),bit(1)+bit(3)+bit(18)+bit(24)+bit(25)]){
   settle(mask,dt);verify(mask);
  }
 }
}
console.log('All 30 actual key contacts, wide chords, simultaneous feet, two body sizes and 30/60 FPS motion passed');
