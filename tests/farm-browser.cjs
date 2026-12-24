const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
let sp;try{sp=require('@sparticuz/chromium').default;}catch{}
const mock=`window.supabase={createClient:()=>{const auth={getSession:async()=>({data:{session:localStorage.session?{access_token:"test-session"}:null}}),onAuthStateChange(fn){this.cb=fn},async signUp(q){window.signup=q;return {data:{user:{id:"user"}}}},async signInWithPassword(q){localStorage.session="yes";return {data:{session:{access_token:"test-session"}}}},async resetPasswordForEmail(email,opts){window.recover={email,opts};return {}},async verifyOtp(q){localStorage.session="yes";return {data:{session:{access_token:"test-session"}}}},async updateUser(q){window.changedPassword=true;return{}},async signOut(){delete localStorage.session;return {}}};let channel={on(){return this},subscribe(fn){fn("SUBSCRIBED");return this},track(){},send:async(msg)=>{if(msg.event==="organ"){window.organMessages??=[];window.organMessages.push(JSON.parse(msg.payload.body).payload);}return "ok";}};return {auth,realtime:{async setAuth(){}},channel:()=>channel,rpc:(name,q)=>{let c=JSON.parse(localStorage.character||"null"),data=null,error=null;if(name==="tcw_character")data={character:c,canClaim:false};else if(name==="tcw_create_character"){c={id:"12345678-0000-4000-8000-000000000001",name:q.character_name,appearance:q.appearance};localStorage.character=JSON.stringify(c);data=c;}else if(name==="tcw_enter")data={character:c,generation:"session-a",directory:[],now:Date.now()};else if(name==="tcw_organ"){window.testLease??={};if(q.operation==="claim")window.testLease[q.station]={id:c.id,generation:"organ-lease",expires:Date.now()+16000};else if(q.operation==="release")delete window.testLease[q.station];data=window.testLease;}else if(name==="tcw_session_play"){window.cropMock??=Array.from({length:60},(_,i)=>({id:i+1,kind:["turnip","cabbage","leek"][i<27?Math.floor(i/9):Math.floor((i-27)/11)],planted:i>=27?null:[0,1,3,4,6].includes(i%9)?Date.now()-2000000:[5,7].includes(i%9)?Date.now()-500000:null,ready:i>=27?null:[0,1,3,4,6].includes(i%9)?Date.now()-1000:[5,7].includes(i%9)?Date.now()+300000:null}));window.mockGardenBag??=[{id:"gold",sku:"gold",count:20}];window.gardenRev??=0;const row=window.cropMock.find(r=>r.id===Number(q.target));if(q.op==="crop_harvest"&&row?.ready!=null){row.planted=row.ready=null;window.mockGardenBag.push({id:"turnip-a",sku:"turnip",remaining:40000},{id:"seed-a",sku:"turnipSeed",remaining:1},{id:"seed-b",sku:"turnipSeed",remaining:1});window.gardenRev++}if(q.op==="crop_sow"&&row?.planted==null){row.planted=Date.now();row.ready=Date.now()+720000;window.mockGardenBag=window.mockGardenBag.filter(i=>i.id!=="seed-a");window.gardenRev++}data={id:c.id,character:c,generation:"session-a",directory:[],now:Date.now(),x:8.3,z:-15.25,yaw:0,rev:window.gardenRev,bag:window.mockGardenBag,crops:window.cropMock,stock:[],floor:[{id:"gaze-stone",sku:"stone",x:0,z:-19,remaining:40000}],baker:{count:20},doors:{},cuts:{},boat:{x:33,z:19,yaw:0,crew:[]},horses:[],nourishment:100,effortMilli:0};}else if(name==="tcw_leave")data=true;const response={data,error};return Object.assign(Promise.resolve(response),{abortSignal:async()=>response})}}}};`;
(async()=>{
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(sp?await sp.executablePath():undefined),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const page=await browser.newPage({viewport:{width:932,height:430},deviceScaleFactor:1,isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(/\.(mp3|ogg|wav|m4a)$/i.test(u.pathname))return r.abort();
if(u.hostname==='cdn.jsdelivr.net'){if(u.pathname.includes('babylon'))return r.fulfill({path:'node_modules/babylonjs/babylon.js',contentType:'application/javascript'});return r.fulfill({body:mock,contentType:'application/javascript'});}
if(u.hostname==='localhost'){if(u.pathname==='/release.txt')return r.fulfill({body:'1'.repeat(40)});const fn=u.pathname==='/'?'index.html':u.pathname.slice(1);if(fn==='main.js')return r.fulfill({body:fs.readFileSync(fn,'utf8')+'\nwindow.gardenProbe=(x,z,a,p)=>{pos=V(x,T.floorHeight(x,z),z);yaw=a;pitch=p;facing=a;f.root.position=pos;f.root.rotation.y=a;}; window.groundHighlight=()=>{const a=selectedTarget();if(a?.id!=="gaze-stone")return null;const root=drops.get(a.id);if(litTarget!==root)return null;const mesh=root.getChildMeshes()[0],on=Array.from(mesh.getVerticesData("color"),Math.fround);highlightTarget(null);const base=mesh.getVerticesData("color");let err=0;for(let i=0;i<base.length;i++)err=Math.max(err,Math.abs(on[i]-base[i]*(i%4===3?1:1.3)));highlightTarget(a);return err;};window.gardenHighlight=()=>{const a=selectedTarget();if(a?.crop==null)return null;const root=cropTarget(a.crop),range=root.highlightRange,mesh=range?.mesh||root.getChildMeshes()[0];const on=Array.from(mesh.getVerticesData("color"),Math.fround);highlightTarget(null);const base=Array.from(mesh.getVerticesData("color"),Math.fround);let err=0;for(let i=0;i<base.length;i++)err=Math.max(err,Math.abs(on[i]-base[i]*(i%4!==3&&(!range||(i>=range.start&&i<range.end))?1.3:1)));highlightTarget(a);return {id:a.crop,err,empty:!!range};};',contentType:'application/javascript'});if(fs.existsSync(fn)&&fs.statSync(fn).isFile())return r.fulfill({path:fn,contentType:fn.endsWith('.js')?'application/javascript':fn.endsWith('.css')?'text/css':fn.endsWith('.html')?'text/html':undefined});}
return r.abort();});
await page.addInitScript(()=>{localStorage.session='yes';localStorage.character=JSON.stringify({id:'12345678-0000-4000-8000-000000000001',name:'Garden Tester',appearance:{body:0,face:0,skin:1,hair:1,hairColor:1,beard:0,outfit:0,color:0}})});
await page.goto('http://localhost:8040/',{waitUntil:'domcontentloaded',timeout:60000});
await page.getByRole('button',{name:'Enter the World',exact:true}).tap();
await page.locator('#hud:not([hidden])').waitFor({timeout:180000});

await page.waitForFunction(()=>typeof window.gardenProbe==='function');
await page.evaluate(()=>window.gardenProbe(8.3,-15.25,0,.52));
await page.getByRole('button',{name:'Harvest turnip',exact:true}).waitFor({timeout:60000});
await page.waitForTimeout(1100);
await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const ripe=await page.evaluate(()=>window.gardenHighlight());assert(ripe&&!ripe.empty&&ripe.err<.000002);
await page.screenshot({path:'/tmp/vegetable-fields-landscape.png',timeout:120000});
await page.getByRole('button',{name:'Harvest turnip',exact:true}).tap();
await page.getByRole('button',{name:'Sow turnip',exact:true}).waitFor({timeout:30000});
await page.waitForTimeout(900);
const empty=await page.evaluate(()=>window.gardenHighlight());assert(empty&&empty.empty&&empty.err<.000002);
assert.equal(await page.evaluate(()=>window.mockGardenBag.filter(i=>i.sku==='turnip').length),1);
await page.setViewportSize({width:393,height:852});
await page.getByRole('button',{name:'Sow turnip',exact:true}).tap();
await page.getByText('Growing',{exact:true}).waitFor({timeout:30000});
await page.waitForTimeout(900);
const young=await page.evaluate(()=>window.gardenHighlight());assert(young&&!young.empty&&young.err<.000002);
assert.equal(await page.evaluate(()=>window.mockGardenBag.filter(i=>i.sku==='turnipSeed').length),1);
await page.screenshot({path:'/tmp/vegetable-fields-portrait.png',timeout:120000});
await page.setViewportSize({width:932,height:430});
await page.evaluate(()=>window.gardenProbe(-.3,-20,Math.PI/2,.61));
await page.waitForTimeout(1500);
await page.screenshot({path:'/tmp/gardens-road-overview.png',timeout:120000});
await page.evaluate(()=>window.gardenProbe(10.55,91.8,0,.42));
await page.waitForTimeout(1900);
await page.screenshot({path:'/tmp/churchyard-cemetery.png',timeout:120000});
// Ground item focus needs no tap. Sweep the actual camera pitch to
// look directly at one loose stone lying on the village road.
let ground;
for(const pitch of [.38,.50,.64,.78,.92,1.02]){
 await page.evaluate(p=>window.gardenProbe(0,-21,0,p),pitch);
 await page.waitForTimeout(1500);
 ground=await page.evaluate(()=>window.groundHighlight());if(ground!==null)break;
}
assert(ground!==null&&ground<.000002,"loose stone gaze should activate exactly +30%");
await page.getByRole('button',{name:/Pick up stone/i}).waitFor({timeout:5000});
assert(!errors.length,errors.join('; '));console.log('Actual authenticated browser harvest, sow, growth, mobile layouts and cemetery rendering passed');
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
