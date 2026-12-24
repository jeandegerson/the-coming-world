// Exercise actual menu/world/UI entry with a controlled authenticated shared
// state. Server concurrency/authorization is tested separately in economy.mjs.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
let sp;try{sp=require('@sparticuz/chromium').default;}catch{}
(async()=>{
const {PROPERTIES,INN_ROOMS}=await import('../housing-spec.js');
const mock=`window.supabase={createClient:()=>{const auth={getSession:async()=>({data:{session:{access_token:"test-session"}}}),onAuthStateChange(fn){this.cb=fn},async signOut(){delete localStorage.session;return {}}};let channel={on(){return this},subscribe(fn){fn("SUBSCRIBED");return this},track(){},send:async()=> "ok"};return {auth,realtime:{async setAuth(){}},channel:()=>channel,rpc:(name,q)=>{
let c=JSON.parse(localStorage.character),data=null,error=null;
if(name==="tcw_character")data={character:c,canClaim:false};
else if(name==="tcw_enter")data={character:c,generation:"session-a",directory:[],now:Date.now()};
else if(name==="tcw_session_play"){
 const st=window.housingMock??={gold:5000,hand:null,bag:[],floor:${JSON.stringify(INN_ROOMS.map(r=>({id:r.chest,sku:"smallChest",remaining:1,x:r.coffer[0],z:r.coffer[1],loft:true})))},rev:0,inn:{rooms:${JSON.stringify(INN_ROOMS.map(r=>({id:r.id,name:r.name,available:true,mine:false,price:10,hours:24,until:0})))},claim:0},properties:${JSON.stringify(PROPERTIES.map(p=>({id:p.id,name:p.name,description:p.description,location:p.location,price:p.price,x:p.x,z:p.z,owned:false,available:true})))},locks:${JSON.stringify(Object.fromEntries(PROPERTIES.map(p=>[p.id,{state:"open",name:p.name,kind:"door",owner:false,hasKey:false,canUnlock:false}])))},keys:{},rings:{},chests:${JSON.stringify(Object.fromEntries(INN_ROOMS.map(r=>[r.chest,{capacity:40,count:null,items:null,place:"floor",loft:true,x:r.coffer[0],z:r.coffer[1]}])))}}; 
 for(const r of ${JSON.stringify(INN_ROOMS)}){st.locks[r.id]??={state:"locked",name:r.name,kind:"door",owner:false,hasKey:false,canUnlock:false};st.locks[r.chest]??={state:"locked",name:r.name+" coffer",kind:"chest",owner:false,hasKey:false,canUnlock:false};}
 if(q.op==="inn_rent"){const r=st.inn.rooms.find(r=>r.id===q.target);r.mine=true;r.available=false;r.until=1797610000000+86400000;st.gold-=10;st.rev++;st.keys["guest-key"]={id:"guest-key",name:"Key to "+r.name,lock:r.id,valid:true};st.bag.push({id:"guest-key",sku:"houseKey",remaining:1});st.locks[r.id].hasKey=true;st.locks[r.id+"-coffer"].hasKey=true;}
 if(q.op==="inn_checkout"){const r=st.inn.rooms.find(r=>r.id===q.target);r.mine=false;r.available=true;r.until=0;st.inn.claim=3;st.locks[r.id].hasKey=false;st.keys["guest-key"].valid=false;st.rev++;}
 if(q.op==="inn_claim"){st.gold+=st.inn.claim;st.inn.claim=0;st.rev++;}
 
 const op=q.op,t=q.target,p=st.properties.find(p=>p.id===t);
 if(op==="house_buy"&&p&&p.available){p.available=false;p.owned=true;st.locks[t].owner=true;st.locks[t].hasKey=true;st.keys["key-1"]={id:"key-1",name:"Key to "+p.name,lock:t,valid:true};st.bag.push({id:"key-1",sku:"houseKey",remaining:1});st.gold-=p.price;st.rev++;}
 if(op==="locksmith_buy"){if(t==="keyRing"){st.bag.push({id:"ring-1",sku:t,remaining:1});st.rings["ring-1"]=[];st.gold-=5;}else{st.bag.push({id:"chest-1",sku:t,remaining:1},{id:"key-chest",sku:"houseKey",remaining:1});st.locks["chest-1"]={state:"closed",name:"Small oak chest 1234",kind:"chest",owner:true,hasKey:true,canUnlock:true};st.chests["chest-1"]={capacity:40,count:0,items:null,place:"bag"};st.keys["key-chest"]={id:"key-chest",name:"Key to small oak chest",lock:"chest-1",valid:true};st.gold-=40;}st.rev++;}
 if(op==="hold")st.hand=t;
 if(op==="stow")st.hand=null;
 if(op==="drop"&&t==="chest-1"){st.floor.push({id:t,sku:"smallChest",remaining:1,x:q.px+.95*Math.sin(q.heading),z:q.pz+.95*Math.cos(q.heading),loft:false});st.bag=st.bag.filter(i=>i.id!==t);st.hand=null;Object.assign(st.chests[t],{x:st.floor[0].x,z:st.floor[0].z,loft:false,place:"floor"});st.rev++;}
 if(op.startsWith("lock_")&&st.locks[t]){st.locks[t].state={lock_open:"open",lock_close:"closed",lock_lock:"locked",lock_unlock:"closed"}[op];if(st.chests[t]){st.chests[t].items=op==="lock_open"?[]:null;if(op==="lock_open")st.chests[t].count=0;}st.rev++;}
 if(op==="ring_attach"){const [r,k]=JSON.parse(t);st.rings[r].push(st.keys[k]);st.bag=st.bag.filter(i=>i.id!==k);if(st.hand===k)st.hand=null;st.rev++;}
 if(op==="ring_remove"){const [r,k]=JSON.parse(t);st.rings[r]=st.rings[r].filter(a=>a.id!==k);st.bag.push({id:k,sku:"houseKey",remaining:1});st.rev++;}
 if(op==="chest_deposit"){const [id,k,n]=JSON.parse(t);if(k==="gold"){st.gold-=n;st.chests[id].items=Array.from({length:n},(_,i)=>({id:"coin-"+i,sku:"gold",remaining:1}));st.chests[id].count=n;}st.rev++;}
 if(op==="chest_withdraw"){const [id,k,n]=JSON.parse(t);st.gold+=n;st.chests[id].items=st.chests[id].items.slice(n);st.chests[id].count-=n;st.rev++;}
 data={id:c.id,character:c,generation:"session-a",directory:[],now:Date.now(),x:q.px??0,z:q.pz??-2.3,yaw:q.heading||0,rev:st.rev,hand:st.hand,bag:[{id:"gold",sku:"gold",count:st.gold},...st.bag],stock:[],floor:st.floor,baker:{count:20},doors:{inn:true,...Object.fromEntries(Object.entries(st.locks).filter(([id,l])=>l.kind==="door").map(([id,l])=>[id,l.state==="open"]))},housing:{inn:st.inn,properties:st.properties,locks:st.locks,keys:st.keys,rings:st.rings,chests:st.chests},cuts:{},boat:{x:33,z:19,yaw:0,crew:[]},horses:[],nourishment:100,effortMilli:0};
}else if(name==="tcw_leave")data=true;const response={data,error};return Object.assign(Promise.resolve(response),{abortSignal:async()=>response})}}}};`;
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(sp?await sp.executablePath():undefined),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const page=await browser.newPage({viewport:{width:932,height:430},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(/\.(mp3|ogg|wav|m4a)$/i.test(u.pathname))return r.abort();
if(u.hostname==='cdn.jsdelivr.net'){if(u.pathname.includes('babylon'))return r.fulfill({path:'node_modules/babylonjs/babylon.js',contentType:'application/javascript'});return r.fulfill({body:mock,contentType:'application/javascript'});}
if(u.hostname==='localhost'){if(u.pathname==='/release.txt')return r.fulfill({body:'1'.repeat(40)});const fn=u.pathname==='/'?'index.html':u.pathname.slice(1);
if(fn==='main.js')return r.fulfill({body:fs.readFileSync(fn,'utf8')+`\nwindow.housingProbe=(x,z,a,p=.30,y=0)=>{pos=V(x,y,z);yaw=a;pitch=p;facing=a;f.root.position=pos;f.root.rotation.y=a;}; window.housingNpc=(id,x,z)=>{nextFocus=Infinity;if(id===1||id===0){const t=performance.now();world.now=()=>1797610000000+performance.now()-t;}const n=id===60?smith:homes[id].worker.f; n.root.position=V(x,0,z);if(id!==60){homes[id].worker.asleep=false;homes[id].worker.common=false;}choose({person:id});}; window.serviceState=id=>({active:activeService?.npc??null,position:(id===60?smith.root:homes[id].worker.f.root).position.asArray(),talk:!!conversation(id,world.now())}); window.housingChoose=a=>{nextFocus=Infinity;choose(a);}; window.housingActivity=activity;window.innPos=()=>pos.asArray();window.innGaze=()=>{choose(null);nextFocus=0;}; window.housingDrops=drops;`,contentType:'application/javascript'});
if(fs.existsSync(fn)&&fs.statSync(fn).isFile())return r.fulfill({path:fn,contentType:fn.endsWith('.js')?'application/javascript':fn.endsWith('.css')?'text/css':fn.endsWith('.html')?'text/html':undefined});}
return r.abort();});
await page.addInitScript(()=>{localStorage.session='yes';localStorage.character=JSON.stringify({id:'12345678-0000-4000-8000-000000000001',name:'Housing Tester',appearance:{body:0,face:0,skin:1,hair:1,hairColor:1,beard:0,outfit:0,color:0}})});
await page.goto('http://localhost:8040/',{waitUntil:'domcontentloaded',timeout:60000});
await page.getByRole('button',{name:'Enter the World',exact:true}).tap();
await page.locator('#hud:not([hidden])').waitFor({timeout:180000});
await page.waitForFunction(()=>typeof window.housingProbe==='function');

await page.evaluate(()=>{window.housingProbe(5.05,14.2,0,.25);window.housingNpc(0,4.9,15.28);});
await page.getByRole('button',{name:'Rooms',exact:true}).tap({timeout:30000});
await page.getByText('Guest chambers',{exact:true}).waitFor({timeout:30000});
await page.getByRole('button',{name:'Rent · 10 gold / 24 h',exact:true}).first().tap();
await page.getByRole('button',{name:'Confirm 10 gold',exact:true}).tap();
await page.getByRole('button',{name:'Check out',exact:true}).waitFor({timeout:30000});
assert.equal(await page.evaluate(()=>window.housingMock.gold),4990);
await page.screenshot({path:'/tmp/inn-landscape-ui.png',timeout:120000});
await page.setViewportSize({width:393,height:852});
await page.screenshot({path:'/tmp/inn-portrait-ui.png',timeout:120000});
await page.locator('#items').getByRole('button',{name:'Close',exact:true}).tap();
await page.evaluate(()=>{window.housingProbe(5.36,13.07,0,.22,2.2);window.innGaze();});
await page.getByRole('button',{name:'Unlock',exact:true}).tap({timeout:30000});
await page.evaluate(()=>window.housingChoose({door:'inn-west'}));
await page.getByRole('button',{name:'Open',exact:true}).tap();
await page.evaluate(()=>{window.housingProbe(5.86,14.78,0,.42,2.2);window.housingChoose(null);});
await page.screenshot({path:'/tmp/inn-room-portrait.png',timeout:120000});
await page.evaluate(()=>{const i=window.housingMock.floor.find(i=>i.id==="inn-west-coffer");window.housingChoose({...i,floor:true,housingChest:i.id});});
await page.getByRole('button',{name:'Unlock',exact:true}).tap();
await page.evaluate(()=>{const i=window.housingMock.floor.find(i=>i.id==="inn-west-coffer");window.housingChoose({...i,floor:true,housingChest:i.id});});
await page.getByRole('button',{name:'Open',exact:true}).tap();
await page.getByText('Chest · 0/40',{exact:true}).waitFor({timeout:30000});
await page.getByRole('button',{name:/Gold.*Store/i}).tap();
await page.getByRole('button',{name:'Store 1',exact:true}).tap();
await page.getByText('Chest · 1/40',{exact:true}).waitFor({timeout:30000});
await page.screenshot({path:'/tmp/inn-coffer-ui.png',timeout:120000});
assert(!errors.length,errors.join('; '));console.log('Actual game mobile landscape/portrait: Agnès Rooms ledger, rent and key, upstairs door unlock, fixed coffer open and deposit passed');
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
