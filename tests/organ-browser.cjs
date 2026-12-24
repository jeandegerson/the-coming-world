const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
let sp;try{sp=require('@sparticuz/chromium').default;}catch{}
const mock=`window.supabase={createClient:()=>{const auth={getSession:async()=>({data:{session:localStorage.session?{access_token:"test-session"}:null}}),onAuthStateChange(fn){this.cb=fn},async signUp(q){window.signup=q;return {data:{user:{id:"user"}}}},async signInWithPassword(q){localStorage.session="yes";return {data:{session:{access_token:"test-session"}}}},async resetPasswordForEmail(email,opts){window.recover={email,opts};return {}},async verifyOtp(q){localStorage.session="yes";return {data:{session:{access_token:"test-session"}}}},async updateUser(q){window.changedPassword=true;return{}},async signOut(){delete localStorage.session;return {}}};let channel={on(){return this},subscribe(fn){fn("SUBSCRIBED");return this},track(){},send:async(msg)=>{if(msg.event==="organ"){window.organMessages??=[];window.organMessages.push(JSON.parse(msg.payload.body).payload);}return "ok";}};return {auth,realtime:{async setAuth(){}},channel:()=>channel,rpc:(name,q)=>{let c=JSON.parse(localStorage.character||"null"),data=null,error=null;if(name==="tcw_character")data={character:c,canClaim:false};else if(name==="tcw_create_character"){c={id:"12345678-0000-4000-8000-000000000001",name:q.character_name,appearance:q.appearance};localStorage.character=JSON.stringify(c);data=c;}else if(name==="tcw_enter")data={character:c,generation:"session-a",directory:[],now:Date.now()};else if(name==="tcw_organ"){window.testLease??={};if(q.operation==="claim")window.testLease[q.station]={id:c.id,generation:"organ-lease",expires:Date.now()+16000};else if(q.operation==="release")delete window.testLease[q.station];data=window.testLease;}else if(name==="tcw_session_play")data={id:c.id,character:c,generation:"session-a",directory:[],now:Date.now(),x:3.0,z:Number(localStorage.organTestZ||82.675),yaw:Math.PI/2,rev:0,bag:[{id:"gold",sku:"gold",count:20}],stock:[],floor:[],baker:{count:20},doors:{},cuts:{},boat:{x:33,z:19,yaw:0,crew:[]},horses:[],nourishment:100,effortMilli:0};else if(name==="tcw_leave")data=true;const response={data,error};return Object.assign(Promise.resolve(response),{abortSignal:async()=>response})}}}};`;
(async()=>{
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(sp?await sp.executablePath():undefined),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const page=await browser.newPage({viewport:{width:932,height:430},deviceScaleFactor:1,isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(/\.(mp3|ogg|wav|m4a)$/i.test(u.pathname))return r.abort();
if(u.hostname==='cdn.jsdelivr.net'){if(u.pathname.includes('babylon'))return r.fulfill({path:'node_modules/babylonjs/babylon.js',contentType:'application/javascript'});return r.fulfill({body:mock,contentType:'application/javascript'});}
if(u.hostname==='localhost'){if(u.pathname==='/release.txt')return r.fulfill({body:'1'.repeat(40)});const fn=u.pathname==='/'?'index.html':u.pathname.slice(1);if(fs.existsSync(fn)&&fs.statSync(fn).isFile())return r.fulfill({path:fn,contentType:fn.endsWith('.js')?'application/javascript':fn.endsWith('.css')?'text/css':fn.endsWith('.html')?'text/html':undefined});}
return r.abort();});
await page.addInitScript(()=>{localStorage.session='yes';localStorage.character=JSON.stringify({id:'12345678-0000-4000-8000-000000000001',name:'Organ Tester',appearance:{body:0,face:0,skin:1,hair:1,hairColor:1,beard:0,outfit:0,color:0}})});
await page.goto('http://localhost:8040/',{waitUntil:'domcontentloaded',timeout:60000});
await page.getByRole('button',{name:'Enter the World',exact:true}).tap();
await page.locator('#hud:not([hidden])').waitFor({timeout:180000});
await page.getByRole('button',{name:'Play',exact:true}).waitFor({timeout:30000});
await page.waitForTimeout(2000);
await page.screenshot({path:'/tmp/norrlanda-church.png',timeout:120000});
await page.getByRole('button',{name:'Play',exact:true}).tap();
await page.locator('#organPanel:not([hidden])').waitFor({timeout:30000});
assert.equal(await page.locator('#organPanel strong').count(),0);assert.equal(await page.locator('#organPanel select').count(),0);assert.equal(await page.getByRole('button',{name:'MIDI',exact:true}).count(),0);
assert.equal(await page.locator('.organManual button').count(),22);assert.equal(await page.locator('.organPedals button').count(),8);assert.equal(await page.locator('.pedalRosette').count(),8);assert.equal(await page.locator('.woodLever').count(),30);
await page.waitForTimeout(1200);
await page.screenshot({path:'/tmp/norrlanda-landscape.png',timeout:120000});
await page.keyboard.down('KeyA'); await page.keyboard.down('KeyS'); await page.keyboard.down('KeyZ');
await page.waitForTimeout(400);
assert.equal(await page.locator('#organPanel .pressed').count(),3);
await page.keyboard.up('KeyS');assert.equal(await page.locator('#organPanel .pressed').count(),2);
await page.keyboard.up('KeyA');await page.keyboard.up('KeyZ');
await page.waitForTimeout(300);assert.equal(await page.locator('#organPanel .pressed').count(),0);
const a=await page.locator('[data-note="0"]').boundingBox(),b=await page.locator('[data-note="4"]').boundingBox();
await page.dispatchEvent('[data-note="0"]','pointerdown',{pointerId:11,button:0,pointerType:'touch'});
await page.dispatchEvent('[data-note="4"]','pointerdown',{pointerId:12,button:0,pointerType:'touch'});
await page.waitForTimeout(200);assert.equal(await page.locator('#organPanel .pressed').count(),2);
await page.dispatchEvent('[data-note="0"]','pointercancel',{pointerId:11,button:0,pointerType:'touch'});assert.equal(await page.locator('#organPanel .pressed').count(),1);
await page.dispatchEvent('body','pointerup',{pointerId:12,button:0,pointerType:'touch'});assert.equal(await page.locator('#organPanel .pressed').count(),0);
// Native TouchEvent path (including the incomplete events seen on Safari).
// One finger may sustain a note while the other plays or touches Leave.
await page.evaluate(()=>{
 window.organTestTouch=(type,changed,active)=>{
  const make=([id,sel])=>{const target=document.querySelector(sel),r=target.getBoundingClientRect();return new Touch({identifier:id,target,clientX:r.x+r.width/2,clientY:r.y+r.height*.8});};
  const changedTouches=changed.map(make),touches=active.map(make);
  (changedTouches[0]?.target||document.body).dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,changedTouches,touches,targetTouches:touches}));
 };
});
const touch=(type,c,a)=>page.evaluate(([t,c,a])=>window.organTestTouch(t,c,a),[type,c,a]);
const count=()=>page.locator('#organPanel .pressed').count();
const low=[21,'[data-note="0"]'],high=[22,'[data-note="21"]'],same=[23,'[data-note="0"]'];
await touch('touchstart',[low],[low]);await touch('touchstart',[high],[low,high]);assert.equal(await count(),2);
await touch('touchend',[low],[high]);assert.equal(await count(),1);
await touch('touchstart',[low],[low,high]);await touch('touchstart',[same],[low,high,same]);assert.equal(await count(),2);
await touch('touchend',[low],[high,same]);assert.equal(await count(),2);
await touch('touchmove',[same],[same]);assert.equal(await count(),1); // missing end of high
await touch('touchcancel',[same],[]);assert.equal(await count(),0);
await touch('touchstart',[low],[low]);await page.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal(await count(),0);
// Real trusted multitouch in Chromium, not just manufactured PointerEvents.
const cdp=await page.context().newCDPSession(page);
async function point(sel,id){const r=await page.locator(sel).boundingBox();return {id,x:r.x+r.width*.5,y:r.y+r.height*.82};}
const p1=await point('[data-note="0"]',1),p2=await point('[data-note="21"]',2);
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p1]});
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p1,p2]});
assert.equal(await count(),2);
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
assert.equal(await count(),0);
await page.setViewportSize({width:393,height:852});await page.waitForTimeout(600);await page.screenshot({path:'/tmp/norrlanda-portrait.png',timeout:120000});
// Leave must complete even if a different finger is still holding a key.
const leave=[24,'#organPanel .organHead button'];
await touch('touchstart',[low],[low]);await touch('touchstart',[leave],[low,leave]);await touch('touchend',[leave],[low]);
assert(await page.locator('#organPanel').isHidden());assert.equal(await count(),0);await page.waitForTimeout(400);
const packets=await page.evaluate(()=>window.organMessages||[]);assert(packets.some(p=>p.mask!==0));assert.equal(packets.at(-1).mask,0);
await page.evaluate(()=>localStorage.organTestZ='79.285');
await page.reload();await page.getByRole('button',{name:'Enter the World',exact:true}).tap();
await page.locator('#hud:not([hidden])').waitFor({timeout:180000});
await page.getByRole('button',{name:'Pump',exact:true}).waitFor({timeout:30000});
await page.getByRole('button',{name:'Pump',exact:true}).tap();await page.locator('#organPanel:not([hidden])').waitFor();
await page.waitForTimeout(800);
assert.equal(await page.locator('#organPanel strong').innerText(),'Bellows');
assert((await page.evaluate(()=>window.organMessages||[])).some(p=>p.role==='pump'&&p.pump));
await page.getByRole('button',{name:'Leave',exact:true}).tap();assert(await page.locator('#organPanel').isHidden());
await page.waitForTimeout(300);assert((await page.evaluate(()=>window.organMessages||[])).some(p=>p.role==='pump'&&!p.pump));
assert(!errors.length,errors.join('; '));console.log('Bellows contextual Pump and release verified. Actual world contextual Play, 30 keys, keyboard chord, independent native multitouch, missing-release reconciliation, global capture fallback, leaving while a note is held, compact note snapshots, portrait/landscape and release verified');
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
