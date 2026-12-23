import test from "node:test";
import assert from "node:assert/strict";
import { startEtsy,finishEtsy,activeEtsy,etsyConnection,seal,unseal,origin } from "../lib/etsy-oauth.js";
test("Etsy read-only OAuth uses PKCE, state, verified shop, sealed tokens and refresh",async()=>{
 Object.assign(process.env,{ETSY_KEYSTRING:"test-key",ETSY_SHARED_SECRET:"test-secret",SUPABASE_URL:"https://test.supabase.co",SUPABASE_SERVICE_ROLE_KEY:"test-server-secret"});
 const db=new Map(); let tokenCalls=0, shopName="ForgeLayer3Dus", refresh=false;
 const oldFetch=global.fetch;
 global.fetch=async(url,opts={})=>{
  const u=new URL(url);const response=x=>new Response(JSON.stringify(x),{status:200});
  if(u.hostname==="test.supabase.co"){
   let id=u.searchParams.get("id")?.slice(3);
   if(opts.method==="POST"){let row=JSON.parse(opts.body);db.set(row.id,row.sealed);return response([row]);}
   if(opts.method==="PATCH"){if(db.get(id)!==u.searchParams.get("sealed").slice(3))return response([]);db.set(id,JSON.parse(opts.body).sealed);return response([{id}]);}
   return response(db.has(id)?[{sealed:db.get(id)}]:[]);
  }
  if(u.pathname==="/v3/public/oauth/token"){
   tokenCalls++;const p=new URLSearchParams(opts.body);
   assert.equal(p.get("client_id"),"test-key");
   if(p.get("grant_type")==="authorization_code"){assert.equal(p.get("code"),"example-code");assert.match(p.get("code_verifier"),/^[A-Za-z0-9_-]{43}$/);}
   else{assert.equal(p.get("grant_type"),"refresh_token");assert.equal(p.get("refresh_token"),"1.mock-refresh");refresh=true;}
   return response({access_token:"1.mock-access",refresh_token:"1.mock-refresh",expires_in:3600,scope:"listings_r transactions_r"});
  }
  if(u.pathname==="/v3/application/users/1/shops")return response({shop_id:123,shop_name:shopName});
  throw Error("unexpected request");
 };
 const res=()=>({headers:{},statusCode:200,setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(x){this.body=x;return this},end(){return this}});
 try{
  let a=res();await startEtsy({headers:{origin:"https://other.example"}},a);assert.equal(a.statusCode,400);
  a=res();await startEtsy({headers:{origin}},a);const u=new URL(a.body.url);assert.equal(u.searchParams.get("scope"),"listings_r transactions_r");assert.equal(u.searchParams.get("code_challenge_method"),"S256");assert.match(a.headers["Set-Cookie"],/HttpOnly; SameSite=Lax/);
  let q={state:u.searchParams.get("state"),code:"example-code"},c=a.headers["Set-Cookie"].split(";")[0];
  let b=res();await finishEtsy({method:"GET",query:{...q,state:"wrong"},headers:{cookie:c}},b);assert.match(b.headers.Location,/etsy=error/);assert.equal(tokenCalls,0);
  b=res();await finishEtsy({method:"GET",query:q,headers:{cookie:c}},b);assert.match(b.headers.Location,/etsy=connected/);assert.equal(tokenCalls,1);
  assert.ok(!db.get("token").includes("mock-access"));assert.equal((await etsyConnection()).token.shopId,"123");
  b=res();await finishEtsy({method:"GET",query:q,headers:{cookie:c}},b);assert.match(b.headers.Location,/etsy=error/);assert.equal(tokenCalls,1);
  let t=unseal(db.get("token"),"token");t.expires=1;db.set("token",seal(t,"token"));assert.equal((await activeEtsy()).access,"1.mock-access");assert.equal(refresh,true);
  a=res();await startEtsy({headers:{origin}},a);const u2=new URL(a.body.url);shopName="other-shop";b=res();await finishEtsy({method:"GET",query:{state:u2.searchParams.get("state"),code:"example-code"},headers:{cookie:a.headers["Set-Cookie"].split(";")[0]}},b);assert.match(b.headers.Location,/shop-mismatch/);
 }finally{global.fetch=oldFetch;}
});
