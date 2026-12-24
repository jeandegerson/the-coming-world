const {chromium}=require("playwright"),fs=require("fs"),assert=require("assert/strict");
let sp;try{sp=require("@sparticuz/chromium").default}catch{}
(async()=>{
 const {PROPERTIES,PRIVATE_GARDENS,PRIVATE_CROP_PLOTS}=await import("../housing-spec.js");
 const prop="house-farmstead",gate="garden-farmstead";
 const mock=`window.supabase={createClient:()=>{const auth={getSession:async()=>({data:{session:{access_token:"test-session"}}}),onAuthStateChange(){}};const chan={on(){return this},subscribe(fn){fn("SUBSCRIBED");return this},track(){},send:async()=> "ok"};return {auth,realtime:{async setAuth(){}},channel:()=>chan,rpc:(name,q)=>{
 const c=JSON.parse(localStorage.character),now=Date.now();
 let data=null,error=null;
 if(name==="tcw_character")data={character:c,canClaim:false};
 else if(name==="tcw_enter")data={character:c,generation:"session-a",directory:[],now};
 else if(name==="tcw_session_play"){
 const st=window.privateGarden??={rev:0,door:"locked",bag:[{id:"key",sku:"houseKey",remaining:1}],crops:${JSON.stringify(PRIVATE_CROP_PLOTS.map(p=>({id:p.id,kind:p.kind,planted:null,ready:null})))}};
 if(!st.initial){const r=st.crops.find(c=>c.id===67);r.planted=now-800000;r.ready=now-1000;st.initial=true}
 const row=st.crops.find(c=>c.id===Number(q.target));
 if(q.target==="${gate}"&&q.op.startsWith("lock_")){st.door={lock_open:"open",lock_close:"closed",lock_lock:"locked",lock_unlock:"closed"}[q.op];st.rev++}
 if(q.op==="crop_harvest"&&row?.ready<=now){row.ready=row.planted=null;st.bag.push({id:"turnip",sku:"turnip",remaining:40000},{id:"seed-a",sku:"turnipSeed",remaining:1},{id:"seed-b",sku:"turnipSeed",remaining:1});st.rev++}
 if(q.op==="crop_sow"&&row?.planted==null){row.planted=now;row.ready=now+720000;st.bag=st.bag.filter(i=>i.id!=="seed-a");st.rev++}
 const doors=Object.fromEntries(${JSON.stringify(PROPERTIES.map(p=>p.id))}.map(id=>[id,id!=="${prop}"]));doors["${gate}"]=st.door==="open";doors["garden-eastwood"]=false;
 const locks={"${prop}":{name:"South Field Farmhouse",kind:"door",state:"locked",owner:true,hasKey:true,canUnlock:true},"${gate}":{name:"Farmhouse garden door",kind:"door",state:st.door,owner:false,hasKey:true,canUnlock:true}};
 data={id:c.id,character:c,generation:"session-a",directory:[],now,x:q.px??-41.75,z:q.pz??-42.15,yaw:q.heading||0,rev:st.rev,bag:[{id:"gold",sku:"gold",count:100},...st.bag],stock:[],floor:[],crops:st.crops,baker:{count:20},doors,housing:{properties:[],locks,keys:{key:{name:"Key to South Field Farmhouse",lock:"${prop}",valid:true}},rings:{},chests:{}},cuts:{},boat:{x:33,z:19,yaw:0,crew:[]},horses:[],nourishment:100,effortMilli:0};
 }else if(name==="tcw_leave")data=true;
 const res={data,error};return Object.assign(Promise.resolve(res),{abortSignal:async()=>res})}}}};`;
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(sp?await sp.executablePath():undefined),args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]});
 const page=await browser.newPage({viewport:{width:932,height:430},deviceScaleFactor:1,isMobile:true,hasTouch:true}),errors=[];
 page.on("pageerror",e=>{errors.push(e.message);console.error("PAGEERROR",e.message)});
 await page.route("**/*",async r=>{const u=new URL(r.request().url());if(/\.(mp3|ogg|wav|m4a)$/i.test(u.pathname))return r.abort();
 if(u.hostname==="cdn.jsdelivr.net"){if(u.pathname.includes("babylon"))return r.fulfill({path:"node_modules/babylonjs/babylon.js",contentType:"application/javascript"});return r.fulfill({body:mock,contentType:"application/javascript"});}
 if(u.hostname==="localhost"){if(u.pathname==="/release.txt")return r.fulfill({body:"1".repeat(40)});const fn=u.pathname==="/"? "index.html":u.pathname.slice(1);
 if(fn==="main.js")return r.fulfill({body:fs.readFileSync(fn,"utf8")+`\nwindow.probe=(x,z,a,p)=>{pos=V(x,T.floorHeight(x,z),z);yaw=a;pitch=p;facing=a;f.root.position=pos;f.root.rotation.y=a;}; window.gardenSelection=()=>selectedTarget();window.growingPlot=id=>{const r=cropTarget(id);return r?.name?.startsWith("Growing ")&&r.isEnabled()&&r.getChildMeshes().length>0;};window.doorOpen=()=>T.doors.find(d=>d.id==="garden-farmstead").open;`,contentType:"application/javascript"});
 if(fs.existsSync(fn)&&fs.statSync(fn).isFile())return r.fulfill({path:fn,contentType:fn.endsWith(".js")?"application/javascript":fn.endsWith(".css")?"text/css":fn.endsWith(".html")?"text/html":undefined});}
 return r.abort();});
 await page.addInitScript(()=>{localStorage.character=JSON.stringify({id:"12345678-0000-4000-8000-000000000001",name:"Private garden tester",appearance:{body:0,face:0,skin:1,hair:1,hairColor:1,beard:0,outfit:0,color:0}})});
 await page.goto("http://localhost:8040/",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("button",{name:"Enter the World",exact:true}).tap();await page.locator("#hud:not([hidden])").waitFor({timeout:180000});
 await page.evaluate(()=>window.probe(-41.80,-42.15,Math.PI/2,.24));
 await page.getByRole("button",{name:"Unlock",exact:true}).waitFor({timeout:30000});
 await page.getByRole("button",{name:"Unlock",exact:true}).tap();await page.getByRole("button",{name:"Open",exact:true}).waitFor({timeout:30000});
 await page.getByRole("button",{name:"Open",exact:true}).tap();await page.waitForFunction(()=>window.doorOpen()>.95,{timeout:30000});
 await page.evaluate(()=>window.probe(-39.85,-44.60,Math.PI,.62));
 await page.getByRole("button",{name:"Harvest turnip",exact:true}).waitFor({timeout:30000});
 await page.waitForFunction(()=>window.growingPlot(67),{timeout:15000});
 await page.screenshot({path:"/tmp/private-garden-landscape.png",timeout:120000});
 await page.getByRole("button",{name:"Harvest turnip",exact:true}).tap();await page.getByRole("button",{name:"Sow turnip",exact:true}).waitFor({timeout:30000});
 await page.setViewportSize({width:393,height:852});
 await page.getByRole("button",{name:"Sow turnip",exact:true}).tap();await page.getByText("Growing",{exact:true}).waitFor({timeout:30000});
 await page.waitForFunction(()=>window.growingPlot(67),{timeout:15000});
 await page.screenshot({path:"/tmp/private-garden-portrait.png",timeout:120000});
 assert.equal(await page.evaluate(()=>window.privateGarden.bag.filter(i=>i.sku==="turnipSeed").length),1);
 await page.evaluate(()=>window.probe(-36.6,-43.35,-Math.PI/2,.62));await page.waitForTimeout(1000);
 assert(!(await page.evaluate(()=>window.gardenSelection()))?.crop,"plot selected through fence");
 assert(!errors.length,errors.join("; "));console.log("Actual menu, key-based lock and opening, private harvest and replant in portrait/landscape, no crop selection through fence passed");
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
