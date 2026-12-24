// Physical property catalogue. Door positions are taken from the existing
// architecture, not from a map icon; footprints are internal floor envelopes.
export const STEWARD=Object.freeze({id:1,x:-6.35,z:5.36,y:0,name:"Luc"});
export const PROPERTIES=Object.freeze([
 {id:"house-north-lane",name:"North Lane House",description:"A compact timber house with a hearth and open loft, near the northern gate.",location:"West of the main street, near the north gate",price:500,home:5,legacy:5,x:-4.15,z:40.33,cx:-6.4,cz:41,hx:2.25,hz:2.74,side:1,y:0,loft:2.2},
 {id:"house-west-court",name:"West Court House",description:"A two-storey stone and timber dwelling with a quiet upper room and an oak stair.",location:"The western side of the old courtyard, south house",price:800,home:11,legacy:11,x:-26.75,z:13.33,cx:-24.5,cz:14,hx:2.25,hz:2.74,side:-1,y:0,loft:2.2},
 {id:"house-pear-court",name:"Pear Court House",description:"A two-storey household beside the old court, with a muted wool hanging and a sheltered hearth.",location:"The western side of the old courtyard, north house",price:800,home:12,legacy:12,x:-26.75,z:24.33,cx:-24.5,cz:25,hx:2.25,hz:2.74,side:-1,y:0,loft:2.2},
 {id:"house-garden-lane",name:"Garden Lane House",description:"The quiet upper lane leads past the kitchen gardens to this two-storey house and its dresser.",location:"Behind the northern part of the west street",price:800,home:14,legacy:14,x:-18.16,z:45.77,cx:-20.41,cz:46.44,hx:2.25,hz:2.74,side:1,y:0,loft:2.2},
 {id:"house-bakers-cottage",name:"Old Baker's House",description:"The baker's former compact home, now vacant, with a bed, hearth and loft.",location:"East side of the main village street, south of the square",price:500,home:60,legacy:2,x:4.25,z:20.33,cx:6.5,cz:21,hx:2.25,hz:2.74,side:-1,y:0,loft:2.2},
 {id:"house-eastwood",name:"Eastwood Cottage",description:"A shingled cottage at the woodland edge, with a bed, work table and enclosed kitchen garden.",location:"East of the boatyard, at the edge of the woodland",price:300,home:61,x:72,z:8.3,cx:72,cz:11,hx:2.5,hz:2.7,side:0,y:0,bed:[70.65,12.08],style:"wood",path:[[59,10],[63,10],[64.5,8.5],[66,8.5],[67,7.5],[71,7.5],[72,7.5],[72,8.3]]},
 {id:"house-farmstead",name:"South Field Farmhouse",description:"A broad thatched farmhouse with a private kitchen garden, a long table and an open hearth.",location:"South of the wheat fields, beside the road toward the ferry",price:1200,home:62,x:-44,z:-47,cx:-44,cz:-44,hx:3.3,hz:3,side:0,y:0,bed:[-46.13,-42.58],style:"farm",path:[[-44,-49.8],[-44,-47]]},
 {id:"house-ferry-cottage",name:"Ferry Cottage",description:"A broad timber and lime-washed cottage overlooking the eastern landing, with a hearth, bed and enclosed kitchen garden.",location:"On the east bank, just north of the ferry landing",price:600,home:65,existing:"ferry",x:57,z:-107,cx:57,cz:-104,hx:3,hz:3,side:0,y:0,bed:[54.81,-102.38]},
 {id:"house-ferry-lodge",name:"Ferry Lodge",description:"A smaller thatched dwelling east of the landing, with a bed, hearth and sheltered kitchen garden.",location:"East of the ferry landing, beyond the quay path",price:500,home:66,existing:"lodge",x:68,z:-114,cx:68,cz:-111,hx:2.5,hz:3,side:0,y:0,bed:[66.31,-109.38]}
].map(p=>Object.freeze(p)));
// Two garden enclosures fit existing clear ground without altering roads,
 // resident routes or woodland anchors. A rear lock shares the house key,
 // but its physical opening is independent of the front door.
export const PRIVATE_GARDENS=Object.freeze([
 {id:"garden-eastwood",property:"house-eastwood",name:"Eastwood garden door",x:74.5,z:12.55,cx:76.25,cz:11,hx:1.75,hz:2.4,y:0,side:1,first:61,columns:[75.35,76.50],rows:[9.40,10.55,12.00]},
 {id:"garden-farmstead",property:"house-farmstead",name:"Farmhouse garden door",x:-40.7,z:-42.15,cx:-38.9,cz:-44,hx:1.8,hz:2.75,y:0,side:1,first:67,columns:[-39.85,-38.00],rows:[-45.85,-44.60,-43.35]},
 {id:"garden-ferry-cottage",property:"house-ferry-cottage",name:"Ferry Cottage garden door",x:57,z:-101,cx:57,cz:-98.4,hx:2.8,hz:2.6,y:0,side:0,first:73,columns:[55.6,57,58.4],rows:[-100.05,-98.4,-96.85]},
 {id:"garden-ferry-lodge",property:"house-ferry-lodge",name:"Ferry Lodge garden door",x:68,z:-108,cx:67.9,cz:-105.4,hx:2.2,hz:2.6,y:0,side:0,first:82,columns:[66.55,67.9,69.25],rows:[-107.05,-105.4,-103.85]}
].map(Object.freeze));
export const PRIVATE_CROP_PLOTS=Object.freeze(PRIVATE_GARDENS.flatMap(g=>
 g.rows.flatMap((z,j)=>g.columns.map((x,i)=>Object.freeze({
  id:g.first+j*g.columns.length+i,kind:["turnip","cabbage","leek"][j],x,z,garden:g.id
 })))));
export const gardenByHouse=id=>PRIVATE_GARDENS.find(g=>g.property===id);
export const gardenAt=(x,z)=>PRIVATE_GARDENS.find(g=>g.side===0?z>=g.cz-g.hz-.12&&z<g.cz+g.hz-.10&&Math.abs(x-g.cx)<g.hx-.10:x>=g.cx-g.hx-.12&&x<g.cx+g.hx-.10&&Math.abs(z-g.cz)<g.hz-.10);
export const propertyByDoor=id=>PROPERTIES.find(p=>p.id===id)||PRIVATE_GARDENS.find(g=>g.id===id)||INN_ROOMS.find(r=>r.id===id);
export const propertyByHome=id=>PROPERTIES.find(p=>p.home===id);
export const propertyInside=(p,pos,clearance=.15)=>
 Math.abs(pos.x-p.cx)<p.hx-clearance&&Math.abs(pos.z-p.cz)<p.hz-clearance;

// The existing inn loft, two modest chambers reached from the shared landing.
// Both locks use a single physical guest key; neither chest can be carried away.
export const INNKEEPER=Object.freeze({id:0,x:4.9,z:15.28,y:0,name:"Agnès"});
export const INN_ROOMS=Object.freeze([
 {id:"inn-west",name:"West guest room",chest:"inn-west-coffer",home:63,x:5.36,z:13.65,cx:5.36,cz:15.195,hx:1.07,hz:1.545,y:2.2,side:0,bed:[4.98,15.60],coffer:[6.05,16.18]},
 {id:"inn-east",name:"East guest room",chest:"inn-east-coffer",home:64,x:7.64,z:13.65,cx:7.64,cz:15.195,hx:1.07,hz:1.545,y:2.2,side:0,bed:[8.02,15.60],coffer:[6.95,16.18]}
].map(Object.freeze));
