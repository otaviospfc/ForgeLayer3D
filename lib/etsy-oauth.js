import { randomBytes, createHash, createCipheriv, createDecipheriv, timingSafeEqual } from "node:crypto";

const env = process.env;
export const origin = "https://forgelayer3d.vercel.app";
export const callback = origin + "/api/etsy-callback";
const cookieName = "__Host-forge-etsy-state";
const scope = "listings_r transactions_r";
const expectedShop = "forgelayer3dus";
export const etsyReady = () => ["ETSY_KEYSTRING","ETSY_SHARED_SECRET","SUPABASE_URL","SUPABASE_SERVICE_ROLE_KEY"].every(k=>Boolean(env[k]));
const key = () => createHash("sha256").update("ForgeLayer3D Etsy encryption v1\0").update(env.SUPABASE_SERVICE_ROLE_KEY).digest();
const b64 = b=>b.toString("base64url");
const random = ()=>b64(randomBytes(32));
export function seal(data, label) {
 const iv=randomBytes(12), c=createCipheriv("aes-256-gcm",key(),iv);
 c.setAAD(Buffer.from(label));
 return [b64(iv),b64(Buffer.concat([c.update(JSON.stringify(data),"utf8"),c.final()])),b64(c.getAuthTag())].join(".");
}
export function unseal(raw,label) {
 const parts=String(raw).split(".");
 if(parts.length!==3) throw Error("Invalid credential record");
 const [iv,payload,tag]=parts.map(p=>Buffer.from(p,"base64url"));
 const d=createDecipheriv("aes-256-gcm",key(),iv); d.setAAD(Buffer.from(label)); d.setAuthTag(tag);
 return JSON.parse(Buffer.concat([d.update(payload),d.final()]).toString("utf8"));
}
const same = (a,b)=>typeof a==="string"&&typeof b==="string"&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const dbHeaders=()=>({apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"Content-Type":"application/json"});
const dbUrl=()=>env.SUPABASE_URL.replace(/\/$/,"")+"/rest/v1/forge_etsy_auth";
async function request(url,opts={}) {
 const r=await fetch(url,{...opts,signal:AbortSignal.timeout(15000),redirect:"error"});
 if(!r.ok)throw Error("External service HTTP "+r.status);
 return r.json();
}
async function read(id) {
 const r=await request(dbUrl()+"?"+new URLSearchParams({id:"eq."+id,select:"sealed"}),{headers:dbHeaders()});
 return r[0]?.sealed || null;
}
async function write(id, sealed) {
 await request(dbUrl()+"?on_conflict=id",{method:"POST",headers:{...dbHeaders(),Prefer:"resolution=merge-duplicates,return=representation"},body:JSON.stringify({id,sealed,updated_at:new Date().toISOString()})});
}
async function swap(id,previous,sealed) {
 const r=await request(dbUrl()+"?"+new URLSearchParams({id:"eq."+id,sealed:"eq."+previous}),{method:"PATCH",headers:{...dbHeaders(),Prefer:"return=representation"},body:JSON.stringify({sealed,updated_at:new Date().toISOString()})});
 return r.length===1;
}
const cookie=(state,maxAge)=>cookieName+"="+state+"; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age="+maxAge;
export async function startEtsy(req,res) {
 if(!etsyReady()||req.headers.origin!==origin)return res.status(400).json({error:"Abra o painel oficial e configure as chaves Etsy."});
 const state=random(),verifier=random(), expires=Date.now()+600000;
 await write("state",seal({state,verifier,expires},"state"));
 res.setHeader("Set-Cookie",cookie(state,600));
 const params=new URLSearchParams({response_type:"code",redirect_uri:callback,scope,client_id:env.ETSY_KEYSTRING,state,code_challenge:b64(createHash("sha256").update(verifier).digest()),code_challenge_method:"S256"});
 return res.json({url:"https://www.etsy.com/oauth/connect?"+params});
}
const tokenRequest=params=>request("https://api.etsy.com/v3/public/oauth/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:env.ETSY_KEYSTRING,...params})});
export const etsyHeaders=access=>({"x-api-key":env.ETSY_KEYSTRING+":"+env.ETSY_SHARED_SECRET,Authorization:"Bearer "+access});
function parseToken(t, previous={}) {
 if(typeof t.access_token!=="string"||!/^\d+\./.test(t.access_token)||typeof (t.refresh_token||previous.refresh)!=="string"||!Number.isFinite(Number(t.expires_in))||Number(t.expires_in)<=0)throw Error("Invalid token");
 if(typeof t.scope==="string"&&(scope.split(" ").some(s=>!t.scope.split(/\s+/).includes(s))||t.scope.split(/\s+/).some(s=>s&&!scope.split(" ").includes(s))))throw Error("Unexpected permission");
 return {access:t.access_token,refresh:t.refresh_token||previous.refresh,expires:Date.now()+Number(t.expires_in)*1000,shopId:previous.shopId};
}
export async function finishEtsy(req,res) {
 res.setHeader("Cache-Control","no-store");res.setHeader("Referrer-Policy","no-referrer");
 res.setHeader("Set-Cookie",cookie("",0));
 const finish=result=>{res.setHeader("Location",origin+"/?etsy="+result+"#settings");return res.status(303).end();};
 if(req.method!=="GET"||!etsyReady())return finish("error");
 try {
  const fromCookie=(req.headers.cookie||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(cookieName+"="))?.slice(cookieName.length+1);
  const state=req.query.state;
  if(!same(state,fromCookie))return finish("error");
  const sealed=await read("state");if(!sealed)return finish("error");
  const stored=unseal(sealed,"state");
  if(stored.expires<Date.now()||!same(state,stored.state))return finish("error");
  if(!await swap("state",sealed,seal({used:true},"state")))return finish("error");
  if(req.query.error||typeof req.query.code!=="string")return finish("denied");
  const t=parseToken(await tokenRequest({grant_type:"authorization_code",redirect_uri:callback,code:req.query.code,code_verifier:stored.verifier}));
  const userId=t.access.split(".")[0];
  const shop=await request("https://api.etsy.com/v3/application/users/"+userId+"/shops",{headers:etsyHeaders(t.access)});
  if(String(shop.shop_name).toLowerCase()!==expectedShop||!/^\d+$/.test(String(shop.shop_id)))return finish("shop-mismatch");
  t.shopId=String(shop.shop_id);
  await write("token",seal(t,"token"));
  return finish("connected");
 }catch{return finish("error");}
}
export async function etsyConnection() {
 if(!etsyReady())return null;
 const sealed=await read("token"); if(!sealed)return null;
 const token=unseal(sealed,"token");
 if(!token.access||!token.refresh||!token.shopId)return null;
 return {sealed,token};
}
export async function activeEtsy() {
 const original=await etsyConnection();if(!original)throw Error("Authorize Etsy");
 let {token,sealed}=original;
 if(token.expires>Date.now()+60000)return token;
 if(token.refreshingUntil>Date.now())throw Error("Etsy refresh in progress");
 const locked=seal({...token,refreshingUntil:Date.now()+30000},"token");
 if(!await swap("token",sealed,locked))throw Error("Etsy refresh in progress");
 try {
  const refreshed=parseToken(await tokenRequest({grant_type:"refresh_token",refresh_token:token.refresh}),token);
  if(await swap("token",locked,seal(refreshed,"token")))return refreshed;
 }catch {
  await swap("token",locked,seal({...token,refreshingUntil:0},"token")).catch(()=>{});
  throw Error("Etsy authorization expired");
 }
 const latest=await etsyConnection();
 if(latest&&latest.token.expires>Date.now()+60000)return latest.token;
 throw Error("Etsy authorization refresh failed");
}
