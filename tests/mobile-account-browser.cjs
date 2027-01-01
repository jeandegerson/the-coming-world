// Account-era mobile regression against the actual static game. No production
// service, account, data, real email or realtime connection can be reached.
// WebKit by default; explicit Chromium fallback is browser emulation only.
const {webkit, chromium} = require("playwright");
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, ".."), build = "12345678".repeat(5);
const version = "v. " + fs.readFileSync(path.join(root,"version.txt"),"utf8").trim();
const useChromium = process.env.TCW_TEST_BROWSER === "chromium";

// Deliberately small, disposable state. Exercise actual signing, UI and world
// code, not a claim of real Supabase auth, transport or transaction correctness.
function fixture() {
  const character = {id:"11111111-1111-4111-8111-111111111111",name:"Mobile Tester",
    appearance:{body:0,face:0,skin:1,hair:1,hairColor:1,beard:0,outfit:0,color:0}};
  const s = JSON.parse(localStorage.mobileFixture || "null") || {
    x:0,z:-2.3,yaw:0,rev:0,hand:null,started:null,
    bag:[{id:"cheese",sku:"cheese",remaining:40000},{id:"bread",sku:"bread",remaining:40000},
      {id:"gold",sku:"gold",count:20}],floor:[]};
  // One-shot synthetic arrival for isolated world-navigation scenarios. This
  // overrides only the next fixture load, not the running client's position.
  const arrival=JSON.parse(localStorage.mobileFixtureArrival || "null");
  if(arrival){Object.assign(s,arrival);delete localStorage.mobileFixtureArrival;}
  // Start the merchant at a documented work phase, without moving or
  // freezing the NPC. The disposable server clock progresses normally.
  const anchor=s.clock,created=Date.now();
  const now=()=>anchor==null?Date.now():anchor+Date.now()-created;
  s.stock??=["ale-2"];
  const save=()=>localStorage.mobileFixture=JSON.stringify(s);
  const probe=window.mobileProbe={failChat:false,errors:[],sent:[],ops:[],state:s};
  const auth={getSession:async()=>({data:{session:{access_token:"synthetic-fixture-token"}}}),
    onAuthStateChange(){},signOut:async()=>({})};
  let generation="fixture-generation",proof=null;
  const channel={on(){return this},subscribe(fn){fn("SUBSCRIBED");return this},track(){},
    async send(m){probe.sent.push(m);return m.event==="say"&&probe.failChat?"error":"ok";}};
  window.supabase={createClient:()=>({auth,realtime:{setAuth:async()=>{}},channel:()=>channel,
    rpc(name,q){
      let data,error=null;
      if(name==="tcw_character")data={character,canClaim:false};
      else if(name==="tcw_enter"){proof=q.proof;data={character,generation,directory:[],now:now()};}
      else if(name==="tcw_leave")data=true;
      // Approaching the monastery reads shared organ occupancy. Only the
      // authenticated read is modeled; no claim/release is permitted here.
      else if(name==="tcw_organ"&&q.operation==="read"&&q.station==="play"&&proof&&q.proof===proof)data={};
      else if(name==="tcw_session_play"){
        const {op,px,pz,heading}=q;
        const target=(q.target||"").replace(/^!n:\d+:/,"");
        probe.ops.push({op,target});
        if(!proof||q.proof!==proof)error={message:"Missing fixture lease"};
        else if(op==="save"){s.x=px;s.z=pz;s.yaw=heading;}
        else if(op==="hold"){if(!s.bag.some(i=>i.id===target))error={message:"Missing item"};else s.hand=target;}
        else if(op==="stow")s.hand=null;
        else if(op==="drop"){
          const item=s.bag.find(i=>i.id===target);
          if(!item)error={message:"Missing item"};
          else {s.floor.push({...item,x:px+.75*Math.sin(heading),z:pz+.75*Math.cos(heading)});s.bag=s.bag.filter(i=>i.id!==target);s.hand=null;}
        }else if(op==="pickup"){
          const item=s.floor.find(i=>i.id===target);
          if(!item)error={message:"Missing floor item"};
          else {const {x,z,...held}=item;s.bag.push(held);s.floor=s.floor.filter(i=>i.id!==target);s.hand=target;}
        }else if(op==="trade"&&target==="0:ale"){
          const gold=s.bag.find(i=>i.sku==="gold"),id=s.stock.find(i=>i.startsWith("ale-"));
          if(!id||!gold||gold.count<3||Math.hypot(px-5,pz-14)>3)error={message:"Trade refused"};
          else {gold.count-=3;s.stock=s.stock.filter(i=>i!==id);s.bag.push({id,sku:"ale",remaining:180000});}
        }else if(op==="start")s.started=now();
        else if(op==="stop"){
          const item=s.bag.find(i=>i.id===target);
          if(!item||!s.started)error={message:"Nothing being consumed"};
          else {item.remaining=Math.max(1,item.remaining-(now()-s.started));s.started=null;}
        }else if(op!=="read"){probe.errors.push(op);error={message:"Unimplemented fixture action: "+op};}
        if(!error&&op!=="read"&&op!=="save")s.rev++;
        save();
        data={...s,id:character.id,character,generation,directory:[],now:now(),stock:s.stock,offers:[[0,"ale",3,null,null]],
          baker:{count:20},doors:{inn:true},housing:{properties:[],locks:{},keys:{},rings:{},chests:{},inn:{claim:0,rooms:[{id:"inn-west",name:"West guest room",available:true,mine:false,price:10,hours:24,until:0}]}},cuts:{},boat:{x:33,z:19,yaw:0,crew:[]},horses:[],nourishment:100,effortMilli:0};
      }else {probe.errors.push(name);error={message:"Unexpected fixture RPC: "+name};}
      const reply={data,error};return Object.assign(Promise.resolve(reply),{abortSignal:async()=>reply});
    }})};
}

(async()=>{
  const browser = await (useChromium?chromium:webkit).launch(useChromium?{
    executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]}:{});
  try{
    const context=await browser.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true,
      deviceScaleFactor:1,serviceWorkers:"block"});
    const unexpected=[],errors=[];
    // Default deny; only the local checked-out files and two pinned dependency
    // URLs are served. Depart is explicitly intercepted, even on navigation.
    await context.routeWebSocket("**/*", ws=>{unexpected.push("websocket");ws.close();});
    await context.route("**/*",async r=>{
      const u=new URL(r.request().url()),p=u.pathname;
      if(u.origin==="https://cdn.jsdelivr.net"&&p==="/npm/babylonjs@8.56.2/babylon.js")
        return r.fulfill({path:path.join(root,"node_modules/babylonjs/babylon.js"),contentType:"application/javascript"});
      if(u.origin==="https://cdn.jsdelivr.net"&&p==="/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js")
        return r.fulfill({body:"("+fixture.toString()+")()",contentType:"application/javascript"});
      if(u.protocol==="https:"&&u.hostname.endsWith(".supabase.co")&&p==="/rest/v1/rpc/tcw_depart"&&r.request().method()==="POST")
        return r.fulfill({json:true,headers:{"access-control-allow-origin":"*"}});
      if(u.origin==="http://localhost:8040"){
        if(p==="/release.txt")return r.fulfill({body:build});
        const f=path.resolve(root,"."+ (p==="/"?"/index.html":p));
        if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()){
          if(/\.(mp3|ogg|wav|m4a)$/i.test(p))return r.abort();
          if(/\.(js|css)$/.test(p))assert.equal(u.searchParams.get("v"),build);
          return r.fulfill({path:f,contentType:p.endsWith(".js")?"application/javascript":p.endsWith(".css")?"text/css":p.endsWith(".html")?"text/html":undefined});
        }
      }
      unexpected.push(u.origin+p);return r.abort();
    });
    await context.addInitScript(()=>{
      Object.defineProperty(navigator,"userAgent",{value:"iPhone Safari"});
      for(const k of ["fullscreenEnabled","webkitFullscreenEnabled"])Object.defineProperty(document,k,{value:false});
    });
    const p=await context.newPage();p.setDefaultTimeout(30000);
    p.on("pageerror",e=>{errors.push(e.message);console.error("PAGEERROR",e.message);});
    await p.goto("http://localhost:8040/",{waitUntil:"domcontentloaded",timeout:60000});
    const enter=async()=>{
      await p.getByText("Mobile Tester",{exact:true}).waitFor();
      await p.getByRole("button",{name:"Enter the World",exact:true}).tap();
      await p.locator("#hud:not([hidden])").waitFor({timeout:180000});
      await p.locator("#bag").waitFor();
      await p.waitForFunction(v=>document.querySelector("#release").textContent===v,version);
    };
    // Test the actual active item panels, not synthetic markup. Fixed global
    // controls must not overlay their balance or Close/Cancel touch targets.
    const panelLayout=async(kind, sizes)=>{
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});
        await p.waitForFunction(([w,h])=>document.querySelector("#view").clientWidth===w&&document.querySelector("#view").clientHeight===h,[width,height]);
        const result=await p.evaluate(()=>{
          const panel=document.querySelector("#items"),header=panel.querySelector(".ledger"),close=header.querySelector("button"),balance=header.querySelector(".balance");
          const pr=panel.getBoundingClientRect(),hr=header.getBoundingClientRect(),cr=close.getBoundingClientRect(),br=balance?.getBoundingClientRect();
          const inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
          const visible=e=>!e.hidden&&getComputedStyle(e).display!=="none"&&getComputedStyle(e).visibility==="visible";
          const fixed=["#accountExit","#screenMode","#release"].map(q=>document.querySelector(q));
          const unobstructed=[.16,.5,.84].every(f=>close.contains(document.elementFromPoint(cr.left+f*cr.width,cr.top+cr.height/2)));
          return {open:!panel.hidden,globalHidden:fixed.every(e=>!visible(e)),headerInside:inside(hr,pr),closeInside:inside(cr,hr),balanceInside:!br||inside(br,hr),closeHit:unobstructed};
        });
        assert.deepEqual(result,{open:true,globalHidden:true,headerInside:true,closeInside:true,balanceInside:true,closeHit:true},kind+" "+width+"x"+height);
        console.log("ledger layout",kind,width,height);
      }
    };
    const restored=async()=>{
      await p.waitForFunction(()=>document.querySelector("#items").hidden&&["#accountExit","#screenMode","#release"].every(q=>{
        const e=document.querySelector(q);return !e.hidden&&getComputedStyle(e).display!=="none"&&getComputedStyle(e).visibility==="visible";
      }));
      assert.equal(await p.locator("#release").textContent(),version);
    };
    await enter();
    await p.tap("#screenMode");await p.tap("#screenHelp button");
    for(const [width,height] of [[844,390],[820,1180],[1180,820],[320,568],[390,760]]){
      await p.setViewportSize({width,height});
      await p.waitForFunction(([w,h])=>{
        const c=document.querySelector("#view");return c.clientWidth===w&&c.clientHeight===h&&Math.abs(c.width/c.height-w/h)<.02;
      },[width,height]);
      assert(await p.evaluate(v=>{
        const b=id=>document.querySelector("#"+id).getBoundingClientRect(),chat=b("chat"),bag=b("bag"),release=b("release");
        return chat.left<60&&innerHeight-chat.bottom<50&&bag.left===chat.left&&bag.bottom<chat.top&&
          release.right<=innerWidth&&release.top>=0&&document.querySelector("#release").textContent===v;
      },version));
      console.log("layout",width,height);
    }
    await p.evaluate(()=>{
      const c=document.querySelector("#view"),ring=document.querySelector("#stick");
      const fire=(type,id,x,target=c)=>target.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:"touch",
        isPrimary:id===11,clientX:x,clientY:250,bubbles:true}));
      const drag=()=>{fire("pointerdown",11,65);fire("pointermove",11,125);if(ring.hidden)throw Error("stick missing");};
      for(const event of ["pointerup","pointercancel","lostpointercapture"]){
        drag();fire("pointerdown",12,330);fire("pointermove",12,350);fire("pointercancel",12,350);
        if(ring.hidden)throw Error("second finger interrupted walking");
        fire(event,11,125,document.body);if(!ring.hidden||ring.firstChild.style.transform)throw Error(event);
      }
      for(const event of ["orientationchange","blur","touchend","touchcancel"]){
        drag();const e=new Event(event);Object.defineProperty(e,"touches",{value:[]});window.dispatchEvent(e);
        if(!ring.hidden)throw Error(event);
      }
    });
    console.log("independent pointer and reset paths");
    if(useChromium){
      const cdp=await context.newCDPSession(p);
      const touch=(id,x,y)=>({id,x,y,radiusX:4,radiusY:4});
      const dispatch=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
      const left=touch(11,65,250),right=touch(12,320,250),moved=touch(11,110,250);
      await dispatch("touchStart",[left]);
      await dispatch("touchMove",[moved]);
      await p.waitForFunction(()=>!document.querySelector("#stick").hidden);
      const camera=()=>p.evaluate(()=>BABYLON.EngineStore.LastCreatedScene.activeCamera.rotation.asArray());
      const before=await camera();
      await dispatch("touchStart",[moved,right]);
      await dispatch("touchMove",[moved,touch(12,350,270)]);
      assert(await p.evaluate(()=>!document.querySelector("#stick").hidden));
      await p.waitForFunction(v=>BABYLON.EngineStore.LastCreatedScene.activeCamera.rotation.asArray().some((n,i)=>Math.abs(n-v[i])>.015),before);
      await dispatch("touchEnd",[touch(12,350,270)]);
      assert(await p.evaluate(()=>!document.querySelector("#stick").hidden));
      await dispatch("touchEnd",[]);
      await p.waitForFunction(()=>document.querySelector("#stick").hidden);
      await cdp.detach();
      console.log("Chromium native two-touch walk/orbit; independent release");
    }
    await p.tap("#message");await p.keyboard.type("hello");await p.tap("#chat button");
    await p.waitForFunction(()=>document.querySelector("#lines").textContent.includes("hello"));
    await p.fill("#message","again");await p.press("#message","Enter");
    await p.waitForFunction(()=>document.querySelector("#lines").textContent.includes("again"));
    await p.evaluate(()=>window.mobileProbe.failChat=true);
    await p.fill("#message","retry");await p.tap("#chat button");await p.waitForSelector("#note:visible");
    assert.equal(await p.inputValue("#message"),"retry");
    const packets=await p.evaluate(()=>window.mobileProbe.sent.filter(m=>m.event==="say"));
    assert(packets.length>=3&&packets.every(m=>m.payload.signature.length===88&&JSON.parse(m.payload.body).generation==="fixture-generation"));
    console.log("signed chat success and failed-send draft retention");
    await p.locator("#message").blur();
    await p.tap("#bag");await p.locator("#items .goods").first().waitFor();
    await panelLayout("inventory",[[320,568],[780,360],[1280,800],[390,760]]);
    await p.locator("#items").getByRole("button",{name:"Close",exact:true}).tap();await restored();
    await p.tap("#bag");await p.locator("#items .goods").filter({hasText:"Gold"}).tap();
    await p.waitForFunction(()=>window.mobileProbe.state.hand==="gold");
    await p.getByRole("button",{name:"Drop",exact:true}).tap();
    await p.locator("#items.pack.amount").waitFor();
    await panelLayout("quantity",[[780,360],[390,760]]);
    await p.getByRole("button",{name:"+",exact:true}).tap();
    await p.getByRole("button",{name:"Drop 2",exact:true}).waitFor();
    await p.getByRole("button",{name:"Cancel",exact:true}).tap();await restored();
    assert.equal(await p.evaluate(()=>window.mobileProbe.state.bag.find(i=>i.sku==="gold").count),20);
    await p.getByRole("button",{name:"Stow",exact:true}).tap();
    await p.waitForFunction(()=>window.mobileProbe.state.hand===null);
    await p.tap("#bag");await p.locator("#items .goods").first().waitFor();
    await p.evaluate(()=>{window.firstCard=document.querySelector("#items .goods");document.dispatchEvent(new Event("visibilitychange"));});
    await p.waitForTimeout(850);
    assert(await p.evaluate(()=>window.firstCard===document.querySelector("#items .goods")));
    await p.locator("#items .goods").filter({hasText:"Cheese"}).tap();
    await p.getByRole("button",{name:"Drop",exact:true}).tap();
    await p.waitForFunction(()=>window.mobileProbe.state.floor.some(i=>i.id==="cheese"));
    await p.setViewportSize({width:760,height:344});
    await p.waitForFunction(()=>document.querySelector("#view").clientWidth===760);
    await p.tap("#bag");await p.locator("#items .goods").filter({hasText:"Bread"}).tap();
    await p.getByRole("button",{name:"Eat",exact:true}).tap();
    await p.waitForFunction(()=>!!window.mobileProbe.state.started);
    await p.getByRole("button",{name:"Stop eating",exact:true}).tap();
    await p.getByRole("button",{name:"Stow",exact:true}).tap();
    await p.waitForFunction(()=>window.mobileProbe.state.hand===null&&window.mobileProbe.state.started===null);
    assert(await p.evaluate(()=>window.mobileProbe.state.bag.find(i=>i.id==="bread").remaining<40000));
    assert.deepEqual(await p.evaluate(()=>window.mobileProbe.errors),[]);
    await p.setViewportSize({width:390,height:760});
    await p.reload();await enter();
    assert(await p.evaluate(()=>window.mobileProbe.state.floor.some(i=>i.id==="cheese")&&window.mobileProbe.state.bag.find(i=>i.id==="bread").remaining<40000));
    assert.deepEqual(await p.evaluate(()=>window.mobileProbe.errors),[]);
    const point=await p.evaluate(()=>{
      const B=BABYLON,scene=B.EngineStore.LastCreatedScene;
      const object=scene.transformNodes.find(n=>n.metadata?.id==="cheese"&&n.metadata.floor);
      if(!object)throw Error("Persisted floor object not rendered");
      const q=B.Vector3.Project(object.position,B.Matrix.IdentityReadOnly,
        scene.getTransformMatrix(),new B.Viewport(0,0,innerWidth,innerHeight)).asArray();
      return {q,object:object.position.asArray(),player:scene.getTransformNodeByName("Traveler").position.asArray(),
        target:document.elementFromPoint(q[0],q[1])?.id,actions:document.querySelector("#actions").innerText};
    });
    console.log("reloaded floor item",point);
    await p.screenshot({path:"/tmp/tcw-mobile-account-pickup.png"});
    await p.touchscreen.tap(point.q[0],point.q[1]);
    await p.getByRole("button",{name:"Pick up Cheese",exact:true}).tap();
    await p.waitForFunction(()=>window.mobileProbe.state.floor.length===0&&window.mobileProbe.state.bag.some(i=>i.id==="cheese"));
    assert.equal(await p.evaluate(()=>window.mobileProbe.state.bag.filter(i=>i.id==="cheese").length),1);
    await p.getByRole("button",{name:"Stow",exact:true}).tap();
    assert.deepEqual(await p.evaluate(()=>window.mobileProbe.errors),[]);
    console.log("inventory stability, drop, partial consumption in landscape, account reload, pickup");
    const arrive=async(x,z,yaw,clock=null)=>{
      assert.deepEqual(await p.evaluate(()=>window.mobileProbe.errors),[]);
      await p.evaluate(a=>localStorage.mobileFixtureArrival=JSON.stringify(a),{x,z,yaw,hand:null,clock});
      await p.reload();await enter();
    };
    const position=()=>p.evaluate(()=>BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName("Traveler").position.asArray());
    const walkUntil=async(key,axis,limit,direction=1)=>{
      await p.keyboard.down(key);
      try{
        await p.waitForFunction(([axis,limit,direction])=>{
          const traveler=BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName("Traveler");
          return (traveler.position[axis]-limit)*direction>=0;
        },[axis,limit,direction],{timeout:45000});
      }finally{await p.keyboard.up(key);}
    };
    const lookDown=async(pixels)=>{
      // Furniture is selected by gaze, not the dropped-item tap handler.
      await p.evaluate(dy=>{
        const canvas=document.querySelector("#view");
        const fire=(type,y)=>canvas.dispatchEvent(new PointerEvent(type,{pointerId:31,
          pointerType:"touch",isPrimary:true,clientX:600,clientY:y,bubbles:true}));
        fire("pointerdown",50);fire("pointermove",50+dy);fire("pointerup",50+dy);
      },pixels);
    };
    await p.setViewportSize({width:780,height:360});
    await arrive(-21.34,10,0);
    await walkUntil("w","z",18);
    assert.equal((await position())[1],2.525);
    await walkUntil("s","z",10.5,-1);
    assert.equal((await position())[1],0);
    console.log("gallery ascent and descent passed");
    await arrive(-18.34,40.9,0);
    await lookDown(190);
    await p.waitForFunction(()=>BABYLON.EngineStore.LastCreatedScene.activeCamera.rotation.x>.7);
    await p.screenshot({path:"/tmp/tcw03-orchard-before.png"});
    console.log("orchard arrival",await position(),await p.locator("#actions").innerText());
    await p.getByRole("button",{name:"Sit down",exact:true}).tap();
    await p.getByRole("button",{name:"Stand",exact:true}).waitFor();
    await p.waitForFunction(()=>Math.abs(BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName("Traveler").position.z-41.77)<.2);
    await p.screenshot({path:"/tmp/tcw03-orchard-seated.png"});
    await p.getByRole("button",{name:"Stand",exact:true}).tap();
    await p.waitForFunction(()=>Math.abs(BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName("Traveler").position.z-40.9)<.2);
    await arrive(-11.1,37.5,Math.PI/2);
    await walkUntil("w","x",-3.1);
    console.log("orchard bench, stand and return to main street passed");
    // Agnès is at the actual itinerary's inn work point for this clock
    // phase (rhythm(0,1797610357000), initial 130-second work stage).
    await arrive(5.05,14.2,Math.atan2(5-5.05,15.25-14.2),1797610357000);
    await p.screenshot({path:"/tmp/tcw04-trade-before.png"});
    console.log("Inn arrival",await position(),await p.locator("#actions").innerText());
    await p.getByRole("button",{name:"Trade",exact:true}).tap();
    const ledger=p.locator("#items");
    await ledger.getByText("Innkeeper",{exact:true}).waitFor();
    await panelLayout("trade",[[780,360]]);
    await p.screenshot({path:"/tmp/tcw05-fixed-market.png"});
    await panelLayout("trade",[[390,760],[1280,800],[780,360]]);
    const ale=ledger.locator(".counter").first().locator(".goods").filter({hasText:"Ale"});
    await ale.tap();
    await ledger.getByRole("button",{name:"Buy",exact:true}).tap();
    await p.waitForFunction(()=>window.mobileProbe.state.stock.length===0);
    const after=await p.evaluate(()=>({gold:window.mobileProbe.state.bag.find(i=>i.sku==="gold").count,
      items:window.mobileProbe.state.bag.filter(i=>i.sku==="ale"),trades:window.mobileProbe.ops.filter(i=>i.op==="trade")}));
    assert.equal(after.gold,17);
    assert.deepEqual(after.items,[{id:"ale-2",sku:"ale",remaining:180000}]);
    assert.deepEqual(after.trades,[{op:"trade",target:"0:ale"}]);
    await ledger.getByText(/You bought one ale for 3 gold/i).waitFor();
    assert(await ale.isDisabled(),"Sold-out stock must not allow another purchase");
    await p.screenshot({path:"/tmp/tcw04-trade-after.png"});
    await ledger.getByRole("button",{name:"Close",exact:true}).tap();await restored();
    await p.getByRole("button",{name:"Rooms",exact:true}).tap();
    await ledger.getByText("Guest chambers",{exact:true}).waitFor();
    await panelLayout("Inn rooms/housing",[[780,360],[390,760],[780,360]]);
    await p.screenshot({path:"/tmp/tcw05-fixed-rooms.png"});
    await ledger.getByRole("button",{name:"Close",exact:true}).tap();await restored();
    await p.tap("#bag");await p.locator("#items .goods").filter({hasText:"Ale"}).tap();
    await p.getByRole("button",{name:"Drink",exact:true}).tap();
    await p.waitForFunction(()=>!!window.mobileProbe.state.started);
    await p.getByRole("button",{name:"Stop drinking",exact:true}).tap();
    await p.getByRole("button",{name:"Stow",exact:true}).tap();
    await p.waitForFunction(()=>window.mobileProbe.state.hand===null&&window.mobileProbe.state.started===null);
    assert(await p.evaluate(()=>window.mobileProbe.state.bag.find(i=>i.id==="ale-2").remaining<180000));
    console.log("Inn merchant trade, exact stock and gold conservation, drink/stop/stow passed");
    await arrive(3.05,8.65,Math.PI/2);
    assert(await p.evaluate(()=>window.mobileProbe.state.stock.length===0&&
      window.mobileProbe.state.bag.find(i=>i.sku==="gold").count===17&&
      window.mobileProbe.state.bag.filter(i=>i.sku==="ale").length===1&&
      window.mobileProbe.state.bag.find(i=>i.id==="ale-2").remaining<180000));
    await lookDown(205);
    await p.screenshot({path:"/tmp/tcw04-bench-before.png"});
    console.log("Inn bench arrival",await position(),await p.locator("#actions").innerText());
    await p.getByRole("button",{name:"Sit down",exact:true}).tap();
    await p.waitForFunction(()=>Math.abs(BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName("Traveler").position.x-3.86)<.2);
    await p.getByRole("button",{name:"Stand",exact:true}).tap();
    await p.waitForFunction(()=>Math.abs(BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName("Traveler").position.x-3.05)<.2);
    console.log("Inn bench sitting and standing passed");
    assert.deepEqual(await p.evaluate(()=>window.mobileProbe.errors),[]);
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
    console.log("No page errors or unexpected network requests");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
