import B from 'babylonjs';
globalThis.BABYLON=B;
export const R=await import('../render.js'),T=await import('../town.js'),O=await import('../outdoors.js'),L=await import('../life.js');
const scene=new B.Scene(new B.NullEngine());
R.renderer(scene);T.town();O.stable();L.household();R.bake();
