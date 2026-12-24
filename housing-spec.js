// Physical property catalogue. Door positions are taken from the existing
// architecture, not from a map icon; footprints are internal floor envelopes.
export const STEWARD=Object.freeze({id:1,x:-6.35,z:5.36,y:0,name:"Luc"});
export const PROPERTIES=Object.freeze([
 {id:"house-north-lane",name:"North Lane House",description:"A compact timber house with a hearth and open loft, near the northern gate.",location:"West of the main street, near the north gate",price:500,home:5,legacy:5,x:-4.15,z:40.33,cx:-6.4,cz:41,hx:2.25,hz:2.74,side:1,y:0,loft:2.2},
 {id:"house-west-court",name:"West Court House",description:"A two-storey stone and timber dwelling with a quiet upper room and an oak stair.",location:"The western side of the old courtyard, south house",price:800,home:11,legacy:11,x:-26.75,z:13.33,cx:-24.5,cz:14,hx:2.25,hz:2.74,side:-1,y:0,loft:2.2},
 {id:"house-pear-court",name:"Pear Court House",description:"A two-storey household beside the old court, with a muted wool hanging and a sheltered hearth.",location:"The western side of the old courtyard, north house",price:800,home:12,legacy:12,x:-26.75,z:24.33,cx:-24.5,cz:25,hx:2.25,hz:2.74,side:-1,y:0,loft:2.2},
 {id:"house-garden-lane",name:"Garden Lane House",description:"The quiet upper lane leads past the kitchen gardens to this two-storey house and its dresser.",location:"Behind the northern part of the west street",price:800,home:14,legacy:14,x:-18.16,z:45.77,cx:-20.41,cz:46.44,hx:2.25,hz:2.74,side:1,y:0,loft:2.2},
 {id:"house-bakers-cottage",name:"Old Baker's House",description:"The baker's former compact home, now vacant, with a bed, hearth and loft.",location:"East side of the main village street, south of the square",price:500,home:60,legacy:2,x:4.25,z:20.33,cx:6.5,cz:21,hx:2.25,hz:2.74,side:-1,y:0,loft:2.2},
 {id:"house-eastwood",name:"Eastwood Cottage",description:"A single-room shingled cottage in the trees just beyond the boatyard, with a bed and small work table.",location:"East of the boatyard, at the edge of the woodland",price:300,home:61,x:72,z:8.3,cx:72,cz:11,hx:2.5,hz:2.7,side:0,y:0,bed:[70.65,12.08],style:"wood",path:[[59,10],[63,10],[64.5,8.5],[66,8.5],[67,7.5],[71,7.5],[72,7.5],[72,8.3]]},
 {id:"house-farmstead",name:"South Field Farmhouse",description:"A broad thatched farmhouse with a private kitchen garden, a long table and an open hearth.",location:"South of the wheat fields, beside the road toward the ferry",price:1200,home:62,x:-44,z:-47,cx:-44,cz:-44,hx:3.3,hz:3,side:0,y:0,bed:[-46.13,-42.58],style:"farm",path:[[-44,-49.8],[-44,-47]]}
].map(p=>Object.freeze(p)));
export const propertyByDoor=id=>PROPERTIES.find(p=>p.id===id);
export const propertyByHome=id=>PROPERTIES.find(p=>p.home===id);
export const propertyInside=(p,pos,clearance=.15)=>
 Math.abs(pos.x-p.cx)<p.hx-clearance&&Math.abs(pos.z-p.cz)<p.hz-clearance;
