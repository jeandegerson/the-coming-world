import {audio} from "./audio.js";
import {makeClient,newProof,makeSigner,appearance,DEFAULT_LOOK,validName} from "./identity.js";
const $=id=>document.getElementById(id),db=makeClient();
const menu=$("menu"),actions=$("accountActions"),form=$("accountForm"),creation=$("characterForm"),notice=$("warning");
let profile=null,session=null,mode="home",preview=null,busy=false,recovering=location.hash.includes("type=recovery");
const returnURL=new URL("./",location.href).href;
audio.PaintTownMenu(true);
const verifyForm=$("verifyForm");
const message=s=>notice.textContent=s||"";
const button=(text,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=text;b.onclick=fn;actions.append(b);return b;};
const legacy=()=>{try{return localStorage.getItem("tcw.guest.v1")}catch{return null}};
const call=async(name,args={})=>{const {data,error}=await db.rpc(name,args);if(error)throw error;return data;};
function stopPreview(){preview?.dispose();preview=null;}
function view(next){mode=next;actions.replaceChildren();form.hidden=true;creation.hidden=true;verifyForm.hidden=true;menu.classList.toggle("creating",next==="character");message("");if(next!=="character")stopPreview();}
function operation(fn){
 if(busy)return;busy=true;menu.classList.add("busy");
 return Promise.resolve().then(fn).catch(e=>message((e?.message||"Could not complete the request").slice(0,180))).finally(()=>{busy=false;menu.classList.remove("busy")});
}
async function readProfile(){profile=await call("tcw_character",{guest:legacy()});}
function home(){
 view("home");
 if(session){
   if(!profile?.character){button("Create a character",showCreation);}
   else{const p=document.createElement("p");p.className="character-name";p.textContent=profile.character.name;actions.append(p);button("Enter the World",()=>operation(enter));}
   button("Settings",settings);button("Log Out",()=>operation(async()=>{const {error}=await db.auth.signOut({scope:"local"});if(error)throw error;session=profile=null;home();}));
 }else{
   button("Enter the World",()=>showAuth("login"));button("Create an Account",()=>showAuth("register"));button("Settings",settings);
 }
}
function settings(){
 view("settings");
 button(localStorage.getItem("tcw.graphics")==="smooth"?"Frame rate: Smooth (60 FPS)":"Frame rate: Balanced (30 FPS)",()=>{localStorage.setItem("tcw.graphics",localStorage.getItem("tcw.graphics")==="smooth"?"balanced":"smooth");settings();});
 button("Back",home);
}
function showAuth(next){
 view(next);form.hidden=false;
 $("authTitle").textContent={login:"Enter the World",register:"Create an Account",recover:"Recover your account",reset:"Choose a new password"}[next];
 $("authEmail").hidden=next==="reset";$("authEmail").required=next!=="reset";
 $("authPassword").hidden=next==="recover";$("authPassword").required=next!=="recover";
 $("authPassword").autocomplete=next==="login"?"current-password":"new-password";
 $("authPassword").minLength=next==="login"?1:8;
 $("authConfirm").hidden=next!=="register"&&next!=="reset";$("authConfirm").required=!$("authConfirm").hidden;
 $("authSubmit").textContent={login:"Sign in",register:"Register",recover:"Send recovery email",reset:"Save password"}[next];
 $("authPassword").value=$("authConfirm").value="";
 if(next==="login"){button("Forgot password?",()=>showAuth("recover"));button("Use email verification link",()=>showVerification("signup"));}
 if(next!=="reset")button("Back",home);
}
form.onsubmit=e=>{
 e.preventDefault();operation(async()=>{
  const email=$("authEmail").value.trim(),password=$("authPassword").value;
  if((mode==="register"||mode==="reset")&&password!==$("authConfirm").value)throw Error("Passwords do not match.");
  if(mode==="register"){
    const {error}=await db.auth.signUp({email,password,options:{emailRedirectTo:returnURL}});if(error)throw error;
    showVerification("signup");message("Check your email. Paste the verification link here, or open it to confirm.");return;
  }
  if(mode==="recover"){
    const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:returnURL});if(error)throw error;
    showVerification("recovery");message("If an account exists, a recovery link has been sent. Paste the link here to continue securely.");return;
  }
  if(mode==="reset"){
    const {error}=await db.auth.updateUser({password});if(error)throw error;recovering=false;
    session=(await db.auth.getSession()).data.session;await readProfile();profile.character?home():showCreation();return;
  }
  const {data,error}=await db.auth.signInWithPassword({email,password});if(error)throw error;
  session=data.session;await readProfile();profile.character?home():showCreation();
 });
};
let verificationType="signup";
function showVerification(type){
 view("verify");verificationType=type;verifyForm.hidden=false;
 $("verifyTitle").textContent=type==="recovery"?"Recovery link":"Verify your email";
 $("verifyToken").value="";button("Back to sign in",()=>showAuth("login"));
}
verifyForm.onsubmit=e=>{e.preventDefault();operation(async()=>{
 const value=$("verifyToken").value.trim();
 let link;try{link=new URL(value);}catch{throw Error("Paste the full link from your email.");}
 if(link.origin!==new URL("https://tiohseyhyuvczlslvnzj.supabase.co").origin||link.pathname!=="/auth/v1/verify")throw Error("This is not a verification link for The Coming World.");
 const token_hash=link.searchParams.get("token"),type=link.searchParams.get("type");
 if(!token_hash||!["signup","email","recovery"].includes(type)||!/^[-_a-zA-Z0-9]{20,256}$/.test(token_hash))throw Error("The verification link is invalid.");
 const {data,error}=await db.auth.verifyOtp({token_hash,type});if(error)throw error;
 $("verifyToken").value="";session=data.session;
 if(type==="recovery"){recovering=true;showAuth("reset");return;}
 await readProfile();profile.character?home():showCreation();
});};
const values={
 body:["Masculine","Feminine"],face:["Round","Narrow","Broad","Long"],
 skin:["Fair","Light","Warm","Tan","Brown","Deep"],hair:["Cropped","Short","Bob","Long","Bound"],
 hairColor:["Black","Brown","Chestnut","Fair","Grey"],beard:["Clean-shaven","Short beard","Long beard","Moustache"],
 outfit:["Plain tunic","Wool mantle","Long coat and coif"],color:["Blue","Madder","Green","Earth","Plum","Linen"]
};
const selects={};
for(const [key,labels] of Object.entries(values)){const label=document.createElement("label");label.textContent=({body:"Body",face:"Face",skin:"Skin tone",hair:"Hair",hairColor:"Hair colour",beard:"Facial hair",outfit:"Clothing",color:"Clothing colour"})[key];const s=document.createElement("select");s.id="look-"+key;for(const [i,n] of labels.entries())s.add(new Option(n,i));s.value=DEFAULT_LOOK[key];selects[key]=s;label.append(s);$("appearanceFields").append(label);s.onchange=refreshLook;}
function look(){return appearance(Object.fromEntries(Object.entries(selects).map(([k,s])=>[k,Number(s.value)])));}
function refreshLook(){selects.beard.disabled=Number(selects.body.value)===1;if(selects.beard.disabled)selects.beard.value="0";preview?.update(look());}
async function showCreation(){
 view("character");creation.hidden=false;creation.querySelector("button[type=submit]").disabled=true;$("claimBox").hidden=!profile?.canClaim;$("claimGuest").checked=!!profile?.canClaim;
 button("Back",home);
 if(!preview){try{const {createPreview}=await import("./character-preview.js");if(mode!=="character")return;preview=createPreview($("characterPreview"));refreshLook();creation.querySelector("button[type=submit]").disabled=false;}catch(e){message("3D preview is unavailable on this device.");console.error(e);}}
}
$("rotateLeft").onclick=()=>preview?.rotate(.4);$("rotateRight").onclick=()=>preview?.rotate(-.4);
creation.onsubmit=e=>{e.preventDefault();operation(async()=>{
 const name=$("characterName").value.trim();if(!validName(name))throw Error("Choose a name of 2–24 letters, spaces, apostrophes or hyphens.");
 const keep=profile?.canClaim&&$("claimGuest").checked;
 const character=await call("tcw_create_character",{character_name:name,appearance:look(),guest:keep?legacy():null});
 profile={character,canClaim:false};if(keep)try{localStorage.removeItem("tcw.guest.v1")}catch{}
 await enter();
});};
async function enter(){
 if(!session||!profile?.character)throw Error("Sign in and create a character first");
 const {privateKey,jwk}=await makeSigner(),proof=newProof();
 const data=await call("tcw_enter",{proof,jwk});
 const context={db,character:data.character,generation:data.generation,privateKey,proof,jwk,accessToken:session.access_token};
 window.tcwSession=context;
 stopPreview();view("loading");$("enter").hidden=false;$("enter").disabled=true;$("enter").textContent="Preparing the village…";
 const heartbeat=setInterval(()=>db.rpc("tcw_enter",{proof,jwk}).catch(()=>{}),12000);
 try{const game=await import("./main.js");await game.readyToEnter;}
 catch(e){await db.rpc("tcw_leave",{proof});window.tcwSession=null;window.gameIssue?.("Could not enter. Reload the game to retry.");throw e;}
 finally{clearInterval(heartbeat);}
}
db.auth.onAuthStateChange((event,data)=>{
 session=data;if(window.tcwSession&&data)window.tcwSession.accessToken=data.access_token;
 if(event==="PASSWORD_RECOVERY"){recovering=true;setTimeout(()=>showAuth("reset"),0);}
 if(event==="SIGNED_OUT"){if(window.tcwSession)window.gameIssue?.("Signed out. Return to the menu.");else {profile=null;setTimeout(home,0);}}
});
(async()=>{try{
 const {data,error}=await db.auth.getSession();if(error)throw error;
 session=data.session;
 if(recovering&&session){showAuth("reset");return;}
 if(session){await readProfile();if(!profile.character){await showCreation();return;}}
 home();
}catch(e){home();message(e.message||"Account service unavailable.");}})();
