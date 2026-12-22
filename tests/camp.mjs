import {R,T} from "../tools/scene.mjs";
import assert from "node:assert/strict";
import * as camp from "../camp.js";
import {prop,portion} from "../actors.js";
const p=R.V(-75,T.floorHeight(-75,60),60);
assert(!camp.site(R.V(),0,()=>true));
assert(camp.site(p,0,()=>true));
const row={id:1000,x:-75,z:61.55,lit:null,fade:null,expires:4500000};
camp.sync([row]);
const c=camp.camps.get(1000);
assert(!camp.site(p,0,()=>true));
camp.tick(0,p,1000);
assert(!c.flame.isEnabled());
camp.sync([{...row,lit:1,fade:610001}]);
camp.tick(15000,p);
assert.equal(c.flame.getTotalIndices(),72);
assert(c.flame.isEnabled()&&R.campLight.w>.5);
camp.tick(620000,p);
assert(!c.flame.isEnabled()&&c.heat.isEnabled());
camp.tick(810000,p);
assert(!c.heat.isEnabled());
for(const sku of ["flint","branch","stone"]){
 const item={sku,remaining:1,wild:true};
 assert.equal(portion(item,null,0),1);
 prop(item,null,p,1);
}
R.bake();camp.sync([]);assert(c.root.isDisposed());
console.log("Camp placement, phases, light, cleanup and props passed");
