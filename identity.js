// Character appearance uses finite shared palettes, not arbitrary client assets.
export const COLORS=[[67,81,101],[118,62,48],[78,94,57],[116,91,64],[92,78,108],[151,133,101]];
export const SKINS=[[214,167,135],[196,142,116],[173,125,91],[165,106,78],[133,86,65],[100,67,52]];
export const HAIR=[[43,29,25],[80,53,36],[124,79,47],[163,134,77],[132,126,119]];
export const DEFAULT_LOOK=Object.freeze({body:0,face:0,skin:1,hair:1,hairColor:1,beard:0,outfit:0,color:0});
const caps={body:1,face:3,skin:5,hair:4,hairColor:4,beard:3,outfit:2,color:5};
export function appearance(value){
 const p={};for(const [k,max] of Object.entries(caps)){const n=value?.[k];p[k]=Number.isInteger(n)&&n>=0&&n<=max?n:DEFAULT_LOOK[k];}
 if(p.body)p.beard=0;return p;
}
export const validName=s=>typeof s==="string"&&/^\p{L}[\p{L} .'-]{1,23}$/u.test(s.trim())&&!/  /.test(s.trim());
export const SUPABASE_URL="https://tiohseyhyuvczlslvnzj.supabase.co";
export const SUPABASE_KEY="sb_publishable_Ybi6NO7xNEjeBXRm1L894Q_gcvvclcp";
export function makeClient(){return supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{
 global:{fetch:(input,options)=>fetch(input,{...options,signal:options?.signal||AbortSignal.timeout(9000)})},
 auth:{storageKey:"tcw.session",detectSessionInUrl:true,persistSession:true,autoRefreshToken:true,flowType:"implicit"},
 realtime:{params:{eventsPerSecond:20}}
});}
export const newProof=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("");
const enc=new TextEncoder();
const encode=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export async function makeSigner(){
 const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
 // The public key can be exported even though the private key cannot.
 const jwk=await crypto.subtle.exportKey("jwk",pair.publicKey);
 return {jwk,privateKey:pair.privateKey};
}
export async function signPacket(ctx,event,payload,now,seq){
 const body=JSON.stringify({id:ctx.character.id,generation:ctx.generation,event,at:now,seq,payload:{...payload,id:ctx.character.id}});
 const signature=encode(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},ctx.privateKey,enc.encode(body)));
 return {body,signature};
}
export function readPacket(raw,event,now){
 if(typeof raw?.body!=="string"||raw.body.length>10000||typeof raw.signature!=="string"||raw.signature.length!==88)return null;
 try{
   const p=JSON.parse(raw.body);
   if(!p||p.event!==event||typeof p.id!=="string"||!p.payload||p.payload.id!==p.id||typeof p.generation!=="string"||!Number.isSafeInteger(p.seq)||p.seq<1||!Number.isFinite(p.at)||Math.abs(now-p.at)>8000)return null;
   return p;
 }catch{return null;}
}
export async function verifyPacket(raw,record){
 if(!record)return false;
 try{
   record.cryptoKey??=await crypto.subtle.importKey("jwk",record.key,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
   return await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},record.cryptoKey,decode(raw.signature),enc.encode(raw.body));
 }catch{return false;}
}
