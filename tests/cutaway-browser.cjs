const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
let sp;try{sp=require('@sparticuz/chromium').default;}catch{}
const mock=`window.supabase={createClient:()=>{const auth={getSession:async()=>({data:{session:localStorage.session?{access_token:"test-session"}:null}}),onAuthStateChange(fn){this.cb=fn},async signUp(q){window.signup=q;return {data:{user:{id:"user"}}}},async signInWithPassword(q){localStorage.session="yes";return {data:{session:{access_token:"test-session"}}}},async resetPasswordForEmail(email,opts){window.recover={email,opts};return {}},async verifyOtp(q){localStorage.session="yes";return {data:{session:{access_token:"test-session"}}}},async updateUser(q){window.changedPassword=true;return{}},async signOut(){delete localStorage.session;return {}}};let channel={on(){return this},subscribe(fn){fn("SUBSCRIBED");return this},track(){},send:async(msg)=>{if(msg.event==="organ"){window.organMessages??=[];window.organMessages.push(JSON.parse(msg.payload.body).payload);}return "ok";}};return {auth,realtime:{async setAuth(){}},channel:()=>channel,rpc:(name,q)=>{let c=JSON.parse(localStorage.character||"null"),data=null,error=null;if(name==="tcw_character")data={character:c,canClaim:false};else if(name==="tcw_create_character"){c={id:"12345678-0000-4000-8000-000000000001",name:q.character_name,appearance:q.appearance};localStorage.character=JSON.stringify(c);data=c;}else if(name==="tcw_enter")data={character:c,generation:"session-a",directory:[],now:Date.now()};else if(name==="tcw_organ"){window.testLease??={};if(q.operation==="claim")window.testLease[q.station]={id:c.id,generation:"organ-lease",expires:Date.now()+16000};else if(q.operation==="release")delete window.testLease[q.station];data=window.testLease;}else if(name==="tcw_session_play")data={id:c.id,character:c,generation:"session-a",directory:[],now:Date.now(),x:-25.5,z:87.8,yaw:0,rev:0,bag:[{id:"gold",sku:"gold",count:20}],stock:[],floor:[],baker:{count:20},doors:{},cuts:{},boat:{x:33,z:19,yaw:0,crew:[]},horses:[],nourishment:100,effortMilli:0};else if(name==="tcw_leave")data=true;const response={data,error};return Object.assign(Promise.resolve(response),{abortSignal:async()=>response})}}}};`;
(async()=>{
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(sp?await sp.executablePath():undefined),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const page=await browser.newPage({viewport:{width:932,height:430},deviceScaleFactor:1,isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(/\.(mp3|ogg|wav|m4a)$/i.test(u.pathname))return r.abort();
if(u.hostname==='cdn.jsdelivr.net'){if(u.pathname.includes('babylon'))return r.fulfill({path:'node_modules/babylonjs/babylon.js',contentType:'application/javascript'});return r.fulfill({body:mock,contentType:'application/javascript'});}
if(u.hostname==='localhost'){if(u.pathname==='/release.txt')return r.fulfill({body:'1'.repeat(40)});const fn=u.pathname==='/'?'index.html':u.pathname.slice(1);if(fn==='main.js')return r.fulfill({body:fs.readFileSync(fn,'utf8')+'\nwindow.cutawayProbe=(x,y,z,a,p)=>{pos=V(x,y,z);yaw=a;pitch=p;facing=a;f.root.position=pos;f.root.rotation.y=a;}; window.cutawaySettle=()=>{for(let i=0;i<40;i++)shade(performance.now()/1000,pos,1.04,.033);scene.render();};',contentType:'application/javascript'});if(fs.existsSync(fn)&&fs.statSync(fn).isFile())return r.fulfill({path:fn,contentType:fn.endsWith('.js')?'application/javascript':fn.endsWith('.css')?'text/css':fn.endsWith('.html')?'text/html':undefined});}
return r.abort();});
await page.addInitScript(()=>{localStorage.session='yes';localStorage.character=JSON.stringify({id:'12345678-0000-4000-8000-000000000001',name:'Cutaway Tester',appearance:{body:0,face:0,skin:1,hair:1,hairColor:1,beard:0,outfit:0,color:0}})});
await page.goto('http://localhost:8040/',{waitUntil:'domcontentloaded',timeout:60000});
await page.getByRole('button',{name:'Enter the World',exact:true}).tap();
await page.locator('#hud:not([hidden])').waitFor({timeout:180000});

await page.waitForFunction(()=>typeof window.cutawayProbe==='function');
for(const [name,x,y,z,yaw,pitch] of [
 ['library',-25.5,0,87.8,0,.18],
 ['cell',-32.2,0,75,-Math.PI/2,.28],
 ['chapter',-14.43,0,95.2,Math.PI,.25],
 ['cloister',-7.85,0,82.4,Math.PI/2,.35],
 ['courtyard',-14.42,0,80.9,0,.25],
 ['bakery',14,0,31,Math.PI/2,.23]
].filter(row=>!process.env.CUTAWAY_QUICK||['cloister','bakery'].includes(row[0]))){
 await page.evaluate(a=>window.cutawayProbe(...a),[x,y,z,yaw,pitch]);
 await page.waitForTimeout(1500);
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await page.evaluate(()=>window.cutawaySettle());
 await page.screenshot({path:'/tmp/cutaway-'+name+'.png',timeout:120000});
}
if(!process.env.CUTAWAY_QUICK){
await page.setViewportSize({width:393,height:852});
await page.evaluate(()=>window.cutawayProbe(-25.5,0,87.8,0,.28));
await page.waitForTimeout(1500);
await page.evaluate(()=>window.cutawaySettle());
await page.screenshot({path:'/tmp/cutaway-library-portrait.png',timeout:120000});
}
assert(!errors.length,errors.join('; '));console.log('Actual world monastery and bakery cutaway screenshots in landscape and portrait complete.');
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
