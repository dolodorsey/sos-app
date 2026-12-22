import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.112.0";
import Stripe from "npm:stripe@18.5.0";
const URL=Deno.env.get("SUPABASE_URL")!, KEY=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db=createClient(URL,KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const site="https://superherosonstandby.com";
const origins=new Set([site,"https://www.superherosonstandby.com","https://thesuperherosonstandby.com","https://www.thesuperherosonstandby.com","capacitor://localhost","http://localhost","https://localhost"]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const channels=new Set(["phone","in_person","provider_link","qr","repeat_customer","other"]);
const fields="id,hero_id,source,service,customer_name,customer_contact,service_address,scheduled_at,status,amount_cents,commission_bps,platform_fee_cents,hero_share_cents,currency,created_at,updated_at";
const paymentFields="booking_id,status,mode,settlement_type,amount_cents,platform_fee_cents,hero_share_cents,refund_cents,dispute_open,paid_at,reconciled_at";
const sha=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("");
function needData<T>(r:{data:T,error:any}):T {if(r.error)throw new Error("Database operation failed");return r.data;}
function clean(x:unknown,n:number){return typeof x==="string"?x.trim().slice(0,n):""}
function scheduled(x:unknown){if(!x)return null; const d=new Date(String(x));if(!Number.isFinite(d.valueOf())||d.valueOf()<Date.now()-60000||d.valueOf()>Date.now()+365*86400000)throw new Error("Invalid schedule");return d.toISOString();}
function amount(x:unknown){if(!Number.isSafeInteger(x)||Number(x)<100||Number(x)>1000000)throw new Error("Enter a price between $1 and $10,000.");return Number(x);}
async function stripeRuntime(){let k=Deno.env.get("STRIPE_SECRET_KEY")||"";if(!k){const {data,error}=await db.rpc("sos_get_runtime_secret",{secret_name:"STRIPE_SECRET_KEY"});if(!error&&typeof data==="string")k=data.trim();}const mode=/^(sk|rk)_live_/.test(k)?"live":/^(sk|rk)_test_/.test(k)?"test":null;if(!mode)throw new Error("Payment configuration unavailable");return {client:new Stripe(k,{httpClient:Stripe.createFetchHttpClient()}),mode};}
async function stripe(){return (await stripeRuntime()).client;}
async function payoutRoute(hero:any){const profile=needData(await db.from("sos_hero_payout_profiles").select("payout_preference,tax_form_status,mail_name,mail_line1,mail_city,mail_state,mail_zip").eq("hero_id",hero.id).maybeSingle());const ready=profile?.payout_preference==="mailed_check"&&profile.tax_form_status==="received"&&["mail_name","mail_line1","mail_city","mail_state","mail_zip"].every(k=>typeof profile[k]==="string"&&profile[k].trim());if(ready)return {settlement_type:"mailed_check",stripe_connect_id:null};if(hero.stripe_connect_id&&profile?.payout_preference!=="mailed_check")return {settlement_type:"stripe_connect",stripe_connect_id:hero.stripe_connect_id};return null;}
async function bridge(req:Request){const k=req.headers.get("x-sos-admin-key")||"";if(k.length<32)return false;const env=Deno.env.get("SOS_ADMIN_BRIDGE_KEY")||"";if(env&&await sha(env)===await sha(k))return true;const {data}=await db.from("sos_admin_bridge_keys").select("label").eq("key_hash",await sha(k)).is("revoked_at",null).maybeSingle();return !!data;}
async function actor(req:Request){const h=req.headers.get("authorization")||"";if(!h.startsWith("Bearer "))return null;const {data,error}=await db.auth.getUser(h.slice(7));if(error||!data.user)return null;const {data:hero}=await db.from("sos_heroes").select("id,verification_status,is_demo,stripe_connect_id,services_enabled").eq("user_id",data.user.id).maybeSingle();return hero?.verification_status==="verified"&&!hero.is_demo?hero:null;}
async function record(id:string,type:string,key:string,actor:string,details:object={}){const {error}=await db.from("sos_direct_events").upsert({booking_id:id,event_type:type,event_key:key,actor_type:actor,details},{onConflict:"event_key",ignoreDuplicates:true});if(error)throw new Error("Audit write failed");}
async function reconcile(row:any,s:Stripe){
 if(!row.stripe_checkout_session_id)return;
 const session=await s.checkout.sessions.retrieve(row.stripe_checkout_session_id,{expand:["payment_intent.latest_charge"]});
 if(session.metadata?.sos_direct_booking_id!==row.booking_id||session.amount_total!==Number(row.amount_cents)||session.currency!=="usd"||session.livemode!==(row.mode==="live"))throw new Error("Checkout identity mismatch");
 const pi:any=session.payment_intent;const charge:any=pi?.latest_charge;
 let status=row.status, paidAt=row.paid_at, refund=Number(row.refund_cents)||0, dispute=row.dispute_open, transfer=row.stripe_transfer_id;
 if(session.payment_status==="paid"&&pi?.status==="succeeded"&&charge?.paid){
  const destination=typeof pi.transfer_data?.destination==="string"?pi.transfer_data.destination:pi.transfer_data?.destination?.id;
  const check=row.settlement_type==="mailed_check";
  if(pi.amount_received!==Number(row.amount_cents)||pi.metadata?.sos_direct_booking_id!==row.booking_id||(pi.metadata?.settlement_type||"stripe_connect")!==row.settlement_type||(!check&&(pi.application_fee_amount!==Number(row.platform_fee_cents)||destination!==row.stripe_connect_id))||(check&&(pi.application_fee_amount!=null||destination!=null)))throw new Error("Settlement mismatch");
  paidAt=paidAt||new Date(charge.created*1000).toISOString();refund=charge.amount_refunded||0;dispute=charge.disputed===true;
  transfer=typeof charge.transfer==="string"?charge.transfer:charge.transfer?.id||null;
  status=dispute?"disputed":refund===Number(row.amount_cents)?"refunded":refund>0?"partially_refunded":"paid";
 }else if(!paidAt&&session.status==="expired")status="expired";else if(!paidAt&&pi?.status==="canceled")status="failed";
 needData(await db.from("sos_direct_payments").update({status,paid_at:paidAt,refund_cents:refund,dispute_open:dispute,stripe_payment_intent_id:pi?.id||null,stripe_charge_id:charge?.id||null,stripe_transfer_id:transfer,reconciled_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("booking_id",row.booking_id));
 if(status!==row.status||refund!==Number(row.refund_cents)||dispute!==row.dispute_open)await record(row.booking_id,"payment_"+status,"stripe:"+session.id+":"+status+":"+refund+":"+dispute,"stripe",{refund_cents:refund});
}
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":origins.has(origin)?origin:site,"Access-Control-Allow-Headers":"authorization,apikey,x-client-info,content-type,x-sos-admin-key","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
 const json=(v:any,status=200)=>new Response(JSON.stringify(v),{status,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
 const raw=await req.text();if(raw.length>8192)return json({error:"Request too large"},413);
 const body=JSON.parse(raw);const action=body.action;
 const cfg=needData(await db.from("sos_direct_config").select("guest_booking_enabled,checkout_enabled,commission_bps").eq("singleton",true).single());
 if(action==="activity"){
  if(!await bridge(req))return json({error:"Forbidden"},403);
  const page=body.page===undefined?0:body.page;
  if(!Number.isSafeInteger(page)||page<0||page>1000000)return json({error:"Invalid page"},400);
  const result=await db.from("v_sos_direct_activity_v1").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("booking_id",{ascending:false}).range(page*100,page*100+99);
  return json({brand_key:"SOS",page,page_size:100,total:result.count??0,rows:needData(result),source_at:new Date().toISOString()});
 }
 if(action==="summary"){
  if(!await bridge(req))return json({error:"Forbidden"},403);
  // Reconcile only existing direct sessions; no new payments are created here.
  let reconciliation_errors=0;
  const rows=needData(await db.from("sos_direct_payments").select("*").not("stripe_checkout_session_id","is",null).order("reconciled_at",{ascending:true,nullsFirst:true}).limit(50));
  if(rows.length){try{const s=await stripe();for(const row of rows){try{await reconcile(row,s)}catch{reconciliation_errors++}}}catch{reconciliation_errors=rows.length;}}
  return json({summary:{...needData(await db.from("v_sos_direct_command_v1").select("*").single()),...needData(await db.from("v_sos_direct_payout_command_v1").select("*").single())},daily:needData(await db.from("v_sos_direct_daily_v1").select("*").order("report_date",{ascending:false}).limit(800)),recent:needData(await db.from("v_sos_direct_activity_v1").select("*").order("created_at",{ascending:false}).limit(200)),reconciliation_errors});
 }
 if(action==="public_profile"||action==="request"){
  if(!cfg.guest_booking_enabled)return json({error:"Direct online booking is not available yet."},503);
  const slug=clean(body.slug,64);
  const profile=needData(await db.from("sos_direct_profiles").select("hero_id,slug,display_name").eq("slug",slug).eq("published",true).maybeSingle());
  if(!profile)return json({error:"Booking page unavailable"},404);
  const hero=needData(await db.from("sos_heroes").select("verification_status,is_demo,services_enabled").eq("id",profile.hero_id).single());
  if(hero.verification_status!=="verified"||hero.is_demo)return json({error:"Booking page unavailable"},404);
  if(action==="public_profile")return json({profile:{slug:profile.slug,display_name:profile.display_name,services:hero.services_enabled||[]}});
  const service=clean(body.service,150), contact=clean(body.customer_contact,254),name=clean(body.customer_name,150);
  if(!service||!contact||!name||!uuid.test(body.request_key||""))return json({error:"Name, contact, service and request key are required"},400);
  const {count,error}=await db.from("sos_direct_bookings").select("id",{count:"exact",head:true}).eq("hero_id",profile.hero_id).eq("source","provider_link").gte("created_at",new Date(Date.now()-3600000).toISOString());
  if(error||Number(count)>=25)return json({error:"Please contact the Superhero directly."},429);
  const existing=needData(await db.from("sos_direct_bookings").select("id").eq("hero_id",profile.hero_id).eq("request_key",body.request_key).maybeSingle());
  if(existing)return json({booking_id:existing.id,status:"requested"});
  const b=needData(await db.from("sos_direct_bookings").insert({hero_id:profile.hero_id,source:"provider_link",service,customer_name:name,customer_contact:contact,service_address:clean(body.service_address,500)||null,scheduled_at:scheduled(body.scheduled_at),request_key:body.request_key}).select("id,status").single());
  await record(b.id,"booking_requested","request:"+b.id,"guest");return json({booking_id:b.id,status:b.status},201);
 }
 const hero=await actor(req);if(!hero)return json({error:"Verified Superhero sign-in required"},403);
 if(action==="list"){
  return json({config:cfg,profile:needData(await db.from("sos_direct_profiles").select("slug,display_name,published").eq("hero_id",hero.id).maybeSingle()),bookings:needData(await db.from("sos_direct_bookings").select(fields).eq("hero_id",hero.id).order("created_at",{ascending:false}).limit(100)),payments:needData(await db.from("sos_direct_payments").select(paymentFields).eq("hero_id",hero.id).order("created_at",{ascending:false}).limit(100)),connected:!!hero.stripe_connect_id,payout_ready:!!await payoutRoute(hero),payout_route:(await payoutRoute(hero))?.settlement_type||null});
 }
 if(action==="profile"){
  const slug=clean(body.slug,64), name=clean(body.display_name,100);if(!/^[a-z0-9][a-z0-9-]{2,63}$/.test(slug)||name.length<2)return json({error:"Choose a valid slug and display name"},400);
  const profile=needData(await db.from("sos_direct_profiles").upsert({hero_id:hero.id,slug,display_name:name,published:cfg.guest_booking_enabled&&body.published===true,updated_at:new Date().toISOString()},{onConflict:"hero_id"}).select("slug,display_name,published").single());
  return json({profile});
 }
 if(action==="create"){
  const service=clean(body.service,150);if(!channels.has(body.source)||service.length<2||!uuid.test(body.request_key||""))return json({error:"Service, source and request key are required"},400);
  const existing=needData(await db.from("sos_direct_bookings").select(fields).eq("hero_id",hero.id).eq("request_key",body.request_key).maybeSingle());if(existing)return json({booking:existing});
  const cents=body.amount_cents==null?null:amount(body.amount_cents);
  const b=needData(await db.from("sos_direct_bookings").insert({hero_id:hero.id,source:body.source,service,customer_name:clean(body.customer_name,150)||null,customer_contact:clean(body.customer_contact,254)||null,service_address:clean(body.service_address,500)||null,scheduled_at:scheduled(body.scheduled_at),amount_cents:cents,status:cents?"quoted":"requested",request_key:body.request_key}).select(fields).single());
  await record(b.id,"booking_created","create:"+b.id,"hero");return json({booking:b},201);
 }
 if(!uuid.test(body.booking_id||""))return json({error:"Invalid booking"},400);
 const b=needData(await db.from("sos_direct_bookings").select(fields).eq("id",body.booking_id).eq("hero_id",hero.id).maybeSingle());if(!b)return json({error:"Booking not found"},404);
 let p=needData(await db.from("sos_direct_payments").select("*").eq("booking_id",b.id).maybeSingle());
 if(action==="quote"){
  if(p||!["requested","quoted"].includes(b.status))return json({error:"Quote locked"},409);
  const updated=needData(await db.from("sos_direct_bookings").update({amount_cents:amount(body.amount_cents),status:"quoted",updated_at:new Date().toISOString()}).eq("id",b.id).eq("updated_at",b.updated_at).select(fields).maybeSingle());
  if(!updated)return json({error:"Booking changed; refresh"},409);
  await record(b.id,"quoted","quote:"+b.id+":"+updated.updated_at,"hero");return json({booking:updated});
 }
 if(action==="status"){
  const allowed:any={requested:["cancelled"],quoted:["confirmed","cancelled"],confirmed:["in_progress","cancelled"],in_progress:["completed"]};
  if(!allowed[b.status]?.includes(body.status)||body.status==="cancelled"&&p)return json({error:"Invalid status transition; paid or checkout bookings require support cancellation"},409);
  const updated=needData(await db.from("sos_direct_bookings").update({status:body.status,updated_at:new Date().toISOString()}).eq("id",b.id).eq("updated_at",b.updated_at).select(fields).maybeSingle());if(!updated)return json({error:"Booking changed; refresh"},409);
  await record(b.id,"status_"+updated.status,"status:"+b.id+":"+updated.status,"hero");return json({booking:updated});
 }
 if(action==="refresh_payment"){
  if(p?.stripe_checkout_session_id)await reconcile(p,await stripe());
  return json({payment:needData(await db.from("sos_direct_payments").select(paymentFields).eq("booking_id",b.id).maybeSingle())});
 }
 if(action==="checkout"){
  if(!cfg.checkout_enabled)return json({error:"Direct checkout is awaiting payout and payment QA."},503);
  const route=await payoutRoute(hero);if(!route)return json({error:"Complete your approved payout setup first."},409);
  if(!["quoted","confirmed","in_progress","completed"].includes(b.status)||!b.amount_cents)return json({error:"A valid quote is required."},409);
  const {client:s,mode}=await stripeRuntime();
  if(route.settlement_type==="stripe_connect"){const account=await s.accounts.retrieve(route.stripe_connect_id);if(!account.payouts_enabled||!account.charges_enabled||account.capabilities?.transfers!=="active")return json({error:"Payout account is not ready."},409);}
  if(!p){const result=await db.from("sos_direct_payments").insert({booking_id:b.id,hero_id:hero.id,amount_cents:b.amount_cents,stripe_connect_id:route.stripe_connect_id,settlement_type:route.settlement_type,mode}).select("*").single();if(result.error)p=needData(await db.from("sos_direct_payments").select("*").eq("booking_id",b.id).single());else p=result.data;}
  if(Number(p.amount_cents)!==Number(b.amount_cents)||p.stripe_connect_id!==route.stripe_connect_id||p.settlement_type!==route.settlement_type||p.mode!==mode)return json({error:"Payment configuration changed; contact support"},409);
  if(p.stripe_checkout_session_id){const prior=await s.checkout.sessions.retrieve(p.stripe_checkout_session_id);if(prior.status==="open"&&prior.url)return json({checkout_url:prior.url});return json({error:"Checkout already finished or expired. Contact support."},409);}
  const meta={sos_direct_booking_id:b.id,source:"sos_direct",hero_id:hero.id,settlement_type:p.settlement_type};
  const session=await s.checkout.sessions.create({mode:"payment",payment_method_types:["card"],line_items:[{price_data:{currency:"usd",unit_amount:Number(p.amount_cents),product_data:{name:"S.O.S. Direct – "+b.service}},quantity:1}],payment_intent_data:{...(p.settlement_type==="stripe_connect"?{application_fee_amount:Number(p.platform_fee_cents),transfer_data:{destination:p.stripe_connect_id}}:{}),metadata:meta},metadata:meta,success_url:site+"/direct/payment-result?session_id={CHECKOUT_SESSION_ID}",cancel_url:site+"/direct/payment-result?cancelled=1"},{idempotencyKey:"sos_direct_"+b.id});
  if(session.livemode!==(mode==="live"))throw new Error("Stripe mode mismatch");
  needData(await db.from("sos_direct_payments").update({stripe_checkout_session_id:session.id,status:"open",checkout_expires_at:new Date(session.expires_at*1000).toISOString(),updated_at:new Date().toISOString()}).eq("booking_id",b.id));
  await record(b.id,"checkout_created","checkout:"+session.id,"hero");
  return json({checkout_url:session.url});
 }
 return json({error:"Unknown action"},400);
 }catch(e){console.error("S.O.S. Direct request failed",e instanceof Error?e.name:"unknown");return json({error:"Request could not be completed. Confirm details or contact support."},400);}
});