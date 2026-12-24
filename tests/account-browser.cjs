const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
let sp;try{sp=require('@sparticuz/chromium').default;}catch{}
const mock=`window.supabase={createClient:()=>{const auth={getSession:async()=>({data:{session:localStorage.session?{access_token:"test-session"}:null}}),onAuthStateChange(fn){this.cb=fn},async signUp(q){window.signup=q;return {data:{user:{id:"user"}}}},async signInWithPassword(q){localStorage.session="yes";return {data:{session:{access_token:"test-session"}}}},async resetPasswordForEmail(email,opts){window.recover={email,opts};return {}},async verifyOtp(q){localStorage.session="yes";return {data:{session:{access_token:"test-session"}}}},async updateUser(q){window.changedPassword=true;return{}},async signOut(){delete localStorage.session;return {}}};let channel={on(){return this},subscribe(fn){fn("SUBSCRIBED");return this},track(){},send:async()=>"ok"};return {auth,realtime:{async setAuth(){}},channel:()=>channel,rpc:(name,q)=>{let c=JSON.parse(localStorage.character||"null"),data=null,error=null;if(name==="tcw_character")data={character:c,canClaim:false};else if(name==="tcw_create_character"){c={id:"12345678-0000-4000-8000-000000000001",name:q.character_name,appearance:q.appearance};localStorage.character=JSON.stringify(c);data=c;}else if(name==="tcw_enter")data={character:c,generation:"session-a",directory:[],now:Date.now()};else if(name==="tcw_session_play")data={id:c.id,character:c,generation:"session-a",directory:[],now:Date.now(),x:0,z:-2.3,yaw:0,rev:0,bag:[{id:"gold",sku:"gold",count:20}],stock:[],floor:[],baker:{count:20},doors:{},cuts:{},boat:{x:33,z:19,yaw:0,crew:[]},horses:[],nourishment:100,effortMilli:0};else if(name==="tcw_leave")data=true;const response={data,error};return Object.assign(Promise.resolve(response),{abortSignal:async()=>response})}}}};`;
(async()=>{
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(sp?await sp.executablePath():undefined),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const page=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:1,isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(/\.(mp3|ogg|wav|m4a)$/i.test(u.pathname))return r.abort();
if(u.hostname==='cdn.jsdelivr.net'){if(u.pathname.includes('babylon'))return r.fulfill({path:'node_modules/babylonjs/babylon.js',contentType:'application/javascript'});return r.fulfill({body:mock,contentType:'application/javascript'});}
if(u.hostname==='localhost'){if(u.pathname==='/release.txt')return r.fulfill({body:'1'.repeat(40)});const fn=u.pathname==='/'?'index.html':u.pathname.slice(1);if(fs.existsSync(fn)&&fs.statSync(fn).isFile())return r.fulfill({path:fn,contentType:fn.endsWith('.js')?'application/javascript':fn.endsWith('.css')?'text/css':fn.endsWith('.html')?'text/html':undefined});}
return r.abort();});
await page.goto('http://localhost:8040/',{waitUntil:'domcontentloaded',timeout:60000});
await page.getByRole('button',{name:'Create an Account',exact:true}).waitFor();
await page.screenshot({path:'/tmp/account-menu.png'});
await page.getByRole('button',{name:'Create an Account',exact:true}).tap();
await page.locator('#authEmail').fill('test@example.test');await page.locator('#authPassword').fill('example1234');await page.locator('#authConfirm').fill('example1234');await page.locator('#authSubmit').tap();
await page.locator('#verifyForm').waitFor();assert((await page.evaluate(()=>window.signup.options.emailRedirectTo)).includes('localhost'));
await page.getByRole('button',{name:'Back to sign in'}).tap();await page.getByRole('button',{name:'Forgot password?'}).tap();
await page.locator('#authEmail').fill('test@example.test');await page.locator('#authSubmit').tap();await page.locator('#verifyForm').waitFor();assert(await page.evaluate(()=>!!window.recover));
await page.locator('#verifyToken').fill('https://tiohseyhyuvczlslvnzj.supabase.co/auth/v1/verify?token='+'a'.repeat(64)+'&type=recovery');await page.locator('#verifyForm button').tap()
await page.waitForFunction(()=>document.querySelector('#authTitle').textContent==='Choose a new password');
await page.locator('#authPassword').fill('newpassword123');await page.locator('#authConfirm').fill('newpassword123');await page.locator('#authSubmit').tap();
await page.locator('#characterForm').waitFor();
await page.locator('#characterForm button[type=submit]:enabled').waitFor({timeout:120000});
await page.locator('#characterName').fill('Elise');await page.locator('#look-body').selectOption('1');await page.locator('#look-hair').selectOption('3');await page.locator('#look-skin').selectOption('4');await page.locator('#look-color').selectOption('2');
await page.screenshot({path:'/tmp/account-portrait.png',timeout:120000});
await page.setViewportSize({width:932,height:430});await page.waitForTimeout(900);await page.screenshot({path:'/tmp/account-landscape.png',timeout:120000});
await page.locator('#characterForm button[type=submit]').tap();await page.locator('#hud:not([hidden])').waitFor({timeout:180000});
console.log('Entered game',await page.evaluate(()=>JSON.parse(localStorage.character)));
await page.locator('#accountExit').tap();await page.getByRole('button',{name:'Create an Account',exact:true}).waitFor({timeout:120000});assert(!await page.evaluate(()=>!!localStorage.session));
await page.getByRole('button',{name:'Enter the World',exact:true}).tap();await page.locator('#authEmail').fill('test@example.test');await page.locator('#authPassword').fill('newpassword123');await page.locator('#authSubmit').tap();await page.locator('.character-name').waitFor();assert.equal(await page.locator('.character-name').innerText(),'Elise');
await page.reload();await page.locator('.character-name').waitFor();assert.equal(await page.locator('.character-name').innerText(),'Elise');
console.log('Registration form, recovery link, preview customization, world entry, logout, login and reload verified',errors);
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
