import {previewRenderer,bake,V} from "./render.js";
import {CreateFigure,figureMaterials,Animate} from "./town.js";
import {appearance} from "./identity.js";
export function createPreview(canvas){
 const B=BABYLON,engine=new B.Engine(canvas,true,{stencil:false,preserveDrawingBuffer:false}),scene=new B.Scene(engine);
 engine.maxFPS=31;scene.clearColor=new B.Color4(.10,.12,.15,1);scene.ambientColor=new B.Color3(.36,.32,.27);
 previewRenderer(scene);figureMaterials();
 const target=V(0,.88,0),camera=new B.ArcRotateCamera("Portrait",Math.PI*.47,Math.PI*.49,2.68,target,scene);
 camera.lowerBetaLimit=.40;camera.upperBetaLimit=1.65;camera.lowerRadiusLimit=1.75;camera.upperRadiusLimit=4.3;
 camera.panningSensibility=0;camera.wheelPrecision=45;camera.attachControl(canvas,true);camera.useNaturalPinchZoom=true;
 const light=new B.HemisphericLight("Overcast sky",V(-.5,1,.5),scene);light.intensity=1.30;light.groundColor=new B.Color3(.27,.23,.22);
 const lamp=new B.PointLight("Window light",V(1.8,2.25,2.2),scene);lamp.intensity=.85;lamp.diffuse=new B.Color3(.95,.79,.60);lamp.range=5;
 const material=(name,col)=>{const m=new B.StandardMaterial(name,scene);m.diffuseColor=new B.Color3(...col);m.specularColor=B.Color3.Black();return m;};
 const stone=material("stone", [.32,.30,.27]),floor=material("oak", [.21,.15,.11]),wall=material("old lime", [.32,.29,.25]);
 const box=(name,x,y,z,w,h,d,m)=>{let o=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);o.position.set(x,y,z);o.material=m;return o;};
 box("Stone threshold",0,-.12,0,4,.22,4,stone);
 for(let i=0;i<9;i++)box("Floorboard",-1.78+i*.445,.012,0,.438,.035,3.9,floor);
 // Broken rear wall and two beams suggest an ordinary sheltered room.
 for(let j=0;j<5;j++)for(let i=0;i<7;i++){
  if(j>=2&&i>=3&&i<=4)continue;
  box("Dressed masonry",-1.7+i*.55,.21+j*.34,-1.73,.53,.32,.26,j%2?wall:stone);
 }
 box("Oak post",-1.9,1,-1.6,.14,2,.16,floor);box("Oak post",1.9,1,-1.6,.14,2,.16,floor);
 let figure=null;const resize=()=>engine.resize();const ro=new ResizeObserver(resize);ro.observe(canvas);
 function update(a){
   figure?.root.dispose();
   figure=CreateFigure("Traveler",null,17491,appearance(a));figure.root.position.y=.025;bake();
   Animate(figure,0,false,.05);
 }
 update(appearance({}));
 engine.runRenderLoop(()=>{if(!document.hidden){Animate(figure,0,false,.033);scene.render();}});
 return {update,rotate(delta){camera.alpha+=delta;},dispose(){ro.disconnect();engine.stopRenderLoop();camera.detachControl();scene.dispose();engine.dispose();}};
}
