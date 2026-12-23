const {chromium}=require("playwright"),fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE, headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 const p=await b.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const errs=[];p.on("pageerror",e=>errs.push(e.message));
 const build="ba".repeat(20);
 await p.route("https://cdn.jsdelivr.net/npm/**",r=>r.fulfill({path:path.join(process.cwd(),"node_modules",r.request().url().split("/npm/")[1].replace(/@[0-9.]+\//,"/"))}));
 await p.route("https://fixture.test/**",r=>{
  const u=new URL(r.request().url());
  if(u.pathname==="/release.txt")return r.fulfill({body:build});
  if(u.pathname==="/main.js")return r.fulfill({contentType:"application/javascript",body:`
    import {ui,choose,draw,speech} from "./ui.js";
    import {world} from "./network.js";
    import {homes} from "./life.js";
    import {activity} from "./outdoors.js";
    homes[0]={worker:{name:"Agnès"}};homes[6]={worker:{name:"Anne"}};
    activity.talk=id=>{window.talked=id;speech("npc:"+id,"Good to see another face.",0,id===0?"Agnès":id===6?"Anne":"Sword master");};
    activity.look=()=>window.looked=true; activity.chop=()=>window.chopped=true;
    world.state={bag:[],stock:[],floor:[]};
    document.querySelector("#menu").hidden=true;
    document.querySelector("#hud").hidden=false;
    document.querySelector("#jump").hidden=false;
    ui({sit(){},stand(){},currentSeat:()=>null});
    window.fixture=(sku,target,mount=null)=>{
      const s=world.state;s.bag=sku?[{sku,id:sku,remaining:40000}]:[];
      s.hand=sku;s.mount=mount;choose(target)
    };
    window.refresh=draw;
  `});
  const f=path.join(process.cwd(),u.pathname.slice(1)||"index.html");
  return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
 });
 await p.goto("https://fixture.test/");await p.waitForFunction(()=>window.fixture);
 for(const [w,h] of [[320,568],[390,760],[844,390],[820,1180],[1280,900]]){
   await p.setViewportSize({width:w,height:h});
   for(const [sku,target,mount,expected] of [
      ["map",null,null,["Map:"]],
      ["cookedMeat",{person:0},null,["Agnès:","Cooked meat:"]],
      ["axe",{tree:"1",treeLabel:"Oak"},null,["Oak:","Axe:"]],
      ["map",null,"Ash",["Ash:","Map:"]],
      [null,{person:6},null,["Anne:"]],
      ["sword",{practice:true},null,["Sword master:","Sword:"]],
      [null,null,null,[]]
   ]){
      await p.evaluate(args=>fixture(...args),[sku,target,mount]);
      assert.deepEqual(await p.locator(".actionSubject").allTextContents(),expected);
      if(expected.length)assert(await p.evaluate(()=>{
        const a=document.querySelector("#actions"),r=a.getBoundingClientRect(),bag=document.querySelector("#bag").getBoundingClientRect();
        return r.left>=bag.right-1 && r.right<=innerWidth && r.top>=0 && [...a.querySelectorAll("button")].every(b=>{const t=b.getBoundingClientRect();return t.left>=r.left-1&&t.right<=r.right+1&&t.height>=38})
      }),"fit "+w+" "+sku);
      if(target?.person!=null||target?.practice){await p.getByRole("button",{name:"Talk",exact:true}).tap();assert.equal(await p.evaluate(()=>window.talked),target.person??61);assert.match(await p.locator("#lines").last().textContent(),/Good to see another face/);}
      if(sku==="map"&&!mount){await p.getByRole("button",{name:"Look",exact:true}).tap();assert(await p.evaluate(()=>window.looked));}
   }
 }
 assert.deepEqual(errs,[]);console.log("Real action DOM + CSS in Chromium: five viewport sizes, seven states, action tap and grouped layout passed");
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
